import "server-only";
import { createServiceClient } from "@/lib/supabase/service";
import { phoneFrom } from "@/lib/omni/sync";
import { pageAccountId, type MessengerEvent } from "@/lib/meta/parse";

/**
 * Messenger Fanpage qua app Meta riêng (API chính thức, quyền pages_messaging).
 * Tin vào/ra dùng chung bảng chat_conversations / chat_messages với Zalo (Omni Bot),
 * nên hiện ngay trong Admin › Nhắn tin và CRM › Hub chat đa kênh.
 *
 * Biến môi trường (Vercel):
 *   META_APP_SECRET    – App Secret của app Meta (kiểm chữ ký webhook)
 *   META_VERIFY_TOKEN  – chuỗi tự đặt, nhập giống hệt khi đăng ký webhook trên Meta
 *   META_PAGE_TOKEN    – Page access token (dài hạn) của Fanpage
 *   META_APP_ID        – (tuỳ chọn) để bỏ qua tin vọng lại do chính web gửi
 *   META_PAGE_NAME     – (tuỳ chọn) tên hiển thị của Fanpage, mặc định "Fanpage"
 */

const GRAPH = `https://graph.facebook.com/${process.env.META_GRAPH_VERSION || "v23.0"}`;

export function isMetaConfigured() {
  return Boolean(process.env.META_APP_SECRET && process.env.META_PAGE_TOKEN && process.env.META_VERIFY_TOKEN);
}

async function graph<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${GRAPH}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${process.env.META_PAGE_TOKEN}`, "Content-Type": "application/json", ...(init?.headers ?? {}) },
    signal: AbortSignal.timeout(10_000),
    cache: "no-store",
  });
  const json = (await res.json().catch(() => ({}))) as T & { error?: { message?: string; code?: number; error_subcode?: number } };
  if (!res.ok || json.error) {
    const e = json.error;
    throw Object.assign(new Error(e?.message || `Graph API lỗi ${res.status}`), { code: e?.code, subcode: e?.error_subcode });
  }
  return json;
}

/** Tên khách theo PSID (cần quyền pages_messaging; lỗi thì bỏ qua). */
async function customerName(psid: string): Promise<string | null> {
  try {
    const p = await graph<{ name?: string; first_name?: string; last_name?: string }>(`/${encodeURIComponent(psid)}?fields=name,first_name,last_name`);
    const n = p.name || [p.last_name, p.first_name].filter(Boolean).join(" ");
    return n ? n.slice(0, 200) : null;
  } catch {
    return null;
  }
}

/** Ghi các tin từ webhook. Trùng mid (Meta gửi lại) thì bỏ qua. Trả về số tin mới. */
export async function ingestMessenger(events: MessengerEvent[]) {
  const db = createServiceClient();
  const ownApp = process.env.META_APP_ID;
  let saved = 0;
  for (const e of events) {
    // Tin vọng lại của câu trả lời do chính web gửi → đã có trong hộp thư
    if (e.from === "staff" && ownApp && e.appId === ownApp) continue;
    const key = { channel: "messenger", account_id: pageAccountId(e.pageId), chat_id: e.psid };
    const { data: existing, error: findErr } = await db.from("chat_conversations")
      .select("id, customer_name, customer_phone").match(key).maybeSingle();
    if (findErr) throw findErr;
    let convId = existing?.id as string | undefined;
    const phone = e.from === "customer" ? phoneFrom(e.text) : null;
    if (!convId) {
      const name = await customerName(e.psid);
      const { data, error } = await db.from("chat_conversations").upsert({
        ...key, account_name: process.env.META_PAGE_NAME || "Fanpage", customer_name: name, customer_phone: phone,
      }, { onConflict: "channel,account_id,chat_id" }).select("id").single();
      if (error) throw error;
      convId = data.id as string;
    } else {
      const patch: Record<string, unknown> = {};
      if (!existing?.customer_name) { const n = await customerName(e.psid); if (n) patch.customer_name = n; }
      if (phone && !existing?.customer_phone) patch.customer_phone = phone;
      if (Object.keys(patch).length) await db.from("chat_conversations").update(patch).eq("id", convId);
    }
    const { data: dup } = await db.from("chat_messages").select("id").eq("conversation_id", convId).eq("external_id", e.mid).maybeSingle();
    if (dup) continue;
    const { error: msgErr } = await db.from("chat_messages").insert({
      conversation_id: convId, direction: e.from, body: e.text, external_id: e.mid, status: "sent", created_at: e.at,
      sender_name: e.from === "staff" ? "Fanpage (Business Suite / app)" : existing?.customer_name ?? null,
    });
    if (msgErr && msgErr.code !== "23505") throw msgErr;
    if (!msgErr) saved++;
  }
  return saved;
}

function sendError(e: unknown): string {
  const err = e as { message?: string; code?: number; subcode?: number };
  if (err.code === 10 || err.subcode === 2018278) return "Quá 24 giờ từ tin cuối của khách — Facebook không cho Fanpage nhắn nữa. Hãy gọi / Zalo khách.";
  if (err.code === 190) return "Mã truy cập Fanpage hết hạn — cập nhật META_PAGE_TOKEN trên Vercel.";
  if (err.code === 551 || err.subcode === 1545041) return "Khách này hiện không nhận tin nhắn từ Fanpage.";
  return (err.message || "Gửi không thành công").slice(0, 400);
}

/**
 * Gửi các câu trả lời nhân viên đang chờ cho hội thoại Fanpage.
 * Chỉ gửi tin direction=staff, status=pending; nhận tin bằng cách đổi sang "sending" (không gửi trùng).
 */
export async function sendPendingMessenger(onlyId?: number, limit = 20) {
  const db = createServiceClient();
  let q = db.from("chat_messages")
    .select("id, body, conversation_id, chat_conversations!inner(channel, account_id, chat_id)")
    .eq("direction", "staff").eq("status", "pending")
    .eq("chat_conversations.channel", "messenger").like("chat_conversations.account_id", "page:%")
    .order("created_at").limit(limit);
  if (onlyId) q = q.eq("id", onlyId);
  const { data, error } = await q;
  if (error) throw error;
  let sent = 0, failed = 0;
  for (const row of (data ?? []) as unknown as { id: number; body: string; chat_conversations: { chat_id: string } }[]) {
    const { data: claimed } = await db.from("chat_messages").update({ status: "sending", claimed_at: new Date().toISOString() })
      .eq("id", row.id).eq("status", "pending").select("id");
    if (!claimed?.length) continue;
    try {
      const r = await graph<{ message_id?: string }>("/me/messages", {
        method: "POST",
        body: JSON.stringify({ recipient: { id: row.chat_conversations.chat_id }, messaging_type: "RESPONSE", message: { text: row.body.slice(0, 2000) } }),
      });
      await db.from("chat_messages").update({ status: "sent", error: null, external_id: r.message_id ?? null }).eq("id", row.id);
      sent++;
    } catch (e) {
      await db.from("chat_messages").update({ status: "failed", error: sendError(e) }).eq("id", row.id);
      failed++;
    }
  }
  return { sent, failed };
}
