import "server-only";
import { createServiceClient } from "@/lib/supabase/service";
import { phoneFrom } from "@/lib/omni/sync";
import { pancakeAccountId, type PancakeEvent } from "@/lib/pancake/parse";

/**
 * Fanpage qua Pancake (pages.fm): Pancake đẩy tin vào /api/pancake/webhook/, CRM trả lời qua
 * Public API của Pancake. Dùng chung bảng chat_conversations / chat_messages với Zalo (Omni Bot),
 * nên tin hiện ngay trong Admin › Nhắn tin và CRM › Hub chat đa kênh.
 *
 * Biến môi trường (Vercel):
 *   PANCAKE_WEBHOOK_KEY  – chuỗi bí mật nằm trong địa chỉ webhook (?key=…)
 *   PANCAKE_PAGE_TOKEN   – Page Access Token (Pancake › Cài đặt › Công cụ › Public API)
 *   PANCAKE_PAGE_NAME    – (tuỳ chọn) tên hiển thị, mặc định "Fanpage"
 */

const API = "https://pages.fm/api/public_api/v1";

export function isPancakeConfigured() {
  return Boolean(process.env.PANCAKE_WEBHOOK_KEY && process.env.PANCAKE_PAGE_TOKEN);
}

export async function ingestPancake(e: PancakeEvent): Promise<"saved" | "duplicate" | "matched"> {
  const db = createServiceClient();
  const key = { channel: e.channel, account_id: pancakeAccountId(e.pageId), chat_id: e.conversationId };
  const { data: existing, error: findErr } = await db.from("chat_conversations")
    .select("id, customer_name, customer_phone").match(key).maybeSingle();
  if (findErr) throw findErr;
  const phone = e.from === "customer" ? e.phone || phoneFrom(e.text) : null;
  let convId = existing?.id as string | undefined;
  if (!convId) {
    const { data, error } = await db.from("chat_conversations").upsert({
      ...key, account_name: process.env.PANCAKE_PAGE_NAME || "Fanpage", customer_name: e.customerName, customer_phone: phone,
    }, { onConflict: "channel,account_id,chat_id" }).select("id").single();
    if (error) throw error;
    convId = data.id as string;
  } else {
    const patch: Record<string, unknown> = {};
    if (!existing?.customer_name && e.customerName) patch.customer_name = e.customerName;
    if (phone && !existing?.customer_phone) patch.customer_phone = phone;
    if (Object.keys(patch).length) await db.from("chat_conversations").update(patch).eq("id", convId);
  }

  const { data: dup } = await db.from("chat_messages").select("id").eq("conversation_id", convId).eq("external_id", e.mid).maybeSingle();
  if (dup) return "duplicate";

  if (e.from === "page") {
    // Tin vọng lại của câu trả lời do chính CRM gửi qua API: gắn mã tin, không ghi thêm
    const since = new Date(Date.now() - 10 * 60_000).toISOString();
    const { data: mine } = await db.from("chat_messages").select("id")
      .eq("conversation_id", convId).eq("direction", "staff").is("external_id", null).in("status", ["sending", "sent"])
      .eq("body", e.text).gte("created_at", since).order("created_at", { ascending: false }).limit(1);
    if (mine?.length) {
      await db.from("chat_messages").update({ external_id: e.mid }).eq("id", mine[0].id);
      return "matched";
    }
  }

  const { error } = await db.from("chat_messages").insert({
    conversation_id: convId, direction: e.from === "page" ? "staff" : "customer", body: e.text, external_id: e.mid,
    status: "sent", created_at: e.at,
    sender_name: e.from === "page" ? "Fanpage (Botcake / Pancake)" : e.customerName,
  });
  if (error && error.code !== "23505") throw error;
  return "saved";
}

/** Gửi các câu trả lời nhân viên đang chờ cho hội thoại Pancake. Mỗi tin gửi đúng 1 lần (đổi sang "sending"). */
export async function sendPendingPancake(onlyId?: number, limit = 20) {
  const db = createServiceClient();
  let q = db.from("chat_messages")
    .select("id, body, chat_conversations!inner(account_id, chat_id)")
    .eq("direction", "staff").eq("status", "pending")
    .like("chat_conversations.account_id", "pancake:%")
    .order("created_at").limit(limit);
  if (onlyId) q = q.eq("id", onlyId);
  const { data, error } = await q;
  if (error) throw error;
  let sent = 0, failed = 0;
  for (const row of (data ?? []) as unknown as { id: number; body: string; chat_conversations: { account_id: string; chat_id: string } }[]) {
    const { data: claimed } = await db.from("chat_messages").update({ status: "sending", claimed_at: new Date().toISOString() })
      .eq("id", row.id).eq("status", "pending").select("id");
    if (!claimed?.length) continue;
    const pageId = row.chat_conversations.account_id.slice("pancake:".length);
    const url = `${API}/pages/${encodeURIComponent(pageId)}/conversations/${encodeURIComponent(row.chat_conversations.chat_id)}/messages`
      + `?page_access_token=${encodeURIComponent(process.env.PANCAKE_PAGE_TOKEN ?? "")}`;
    try {
      const res = await fetch(url, {
        method: "POST", headers: { "Content-Type": "application/json" }, cache: "no-store", signal: AbortSignal.timeout(15_000),
        body: JSON.stringify({ action: "reply_inbox", message: row.body.slice(0, 2000) }),
      });
      const json = (await res.json().catch(() => ({}))) as { success?: boolean; id?: string; message?: string; message_code?: string };
      if (!res.ok || json.success !== true) {
        const why = res.status === 401 || res.status === 403 ? "Mã Pancake sai hoặc đã đổi — cập nhật PANCAKE_PAGE_TOKEN trên Vercel."
          : res.status === 429 ? "Pancake đang giới hạn tốc độ — thử gửi lại sau ít giây."
          : (json.message || json.message_code || `Pancake báo lỗi ${res.status}`);
        throw new Error(String(why).slice(0, 400));
      }
      await db.from("chat_messages").update({ status: "sent", error: null, ...(json.id ? { external_id: json.id } : {}) }).eq("id", row.id);
      sent++;
    } catch (e) {
      await db.from("chat_messages").update({ status: "failed", error: (e as Error).message?.slice(0, 400) || "Gửi không thành công" }).eq("id", row.id);
      failed++;
    }
  }
  return { sent, failed };
}
