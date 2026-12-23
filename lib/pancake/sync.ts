import "server-only";
import { createServiceClient } from "@/lib/supabase/service";
import { phoneFrom } from "@/lib/omni/sync";
import { pancakeAccountId, toPancakeEvent, type PancakeEvent, type PancakeRawMessage } from "@/lib/pancake/parse";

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

// ---------- Đồng bộ lịch sử (hội thoại cũ) ----------

const API_V2 = "https://pages.fm/api/public_api/v2";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** Pancake giới hạn 5 lệnh / giây / page → giữ khoảng cách ≥ 250 ms giữa các lệnh */
let lastCall = 0;
async function pancakeGet<T>(url: string): Promise<T> {
  for (let attempt = 0; attempt < 4; attempt++) {
    const wait = lastCall + 260 - Date.now();
    if (wait > 0) await sleep(wait);
    lastCall = Date.now();
    const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(20_000) });
    if (res.status === 429) { await sleep(1500 * (attempt + 1)); continue; }
    const json = (await res.json().catch(() => ({}))) as T & { success?: boolean; message?: string };
    if (!res.ok || json.success === false) throw new Error(json.message || `Pancake báo lỗi ${res.status}`);
    return json;
  }
  throw new Error("Pancake giới hạn tốc độ (429) — thử lại sau");
}

interface RawConv { id?: string; type?: string; updated_at?: string; from?: { id?: string; name?: string } }

/**
 * Kéo hội thoại INBOX cũ của 1 page về CRM, mỗi lần một lô (từ mới tới cũ).
 * Trả về cursor để gọi lô tiếp theo; cursor = null là đã hết.
 * Hội thoại có tin cuối cũ hơn 48 giờ không bị gắn "cần trả lời", và không tính "chưa đọc".
 */
export async function backfillPancake(pageId: string, opts: { cursor?: string | null; maxConversations?: number; maxMessages?: number; sinceDays?: number; poll?: boolean } = {}) {
  const token = encodeURIComponent(process.env.PANCAKE_PAGE_TOKEN ?? "");
  const pid = encodeURIComponent(pageId);
  const maxConv = Math.min(Math.max(opts.maxConversations ?? 30, 1), 60);
  const maxMsg = Math.min(Math.max(opts.maxMessages ?? 120, 30), 500);
  let url = `${API_V2}/pages/${pid}/conversations?page_access_token=${token}&type=INBOX`;
  if (opts.cursor) url += `&last_conversation_id=${encodeURIComponent(opts.cursor)}`;
  if (opts.sinceDays) url += `&since=${Math.floor(Date.now() / 1000) - opts.sinceDays * 86400}&until=${Math.floor(Date.now() / 1000)}`;
  const list = await pancakeGet<{ conversations?: RawConv[] }>(url);
  let convs = (list.conversations ?? []).filter((c) => c.id && (c.type ?? "INBOX") === "INBOX").slice(0, maxConv);
  const db = createServiceClient();
  if (opts.poll && convs.length) {
    // Chế độ hỏi định kỳ: chỉ kéo hội thoại có cập nhật mới hơn tin cuối đã lưu
    const { data: known } = await db.from("chat_conversations").select("chat_id, last_at")
      .eq("account_id", pancakeAccountId(pageId)).in("chat_id", convs.map((c) => String(c.id)));
    const lastAt = new Map((known ?? []).map((k) => [String(k.chat_id), new Date(String(k.last_at)).getTime()]));
    convs = convs.filter((c) => {
      const seen = lastAt.get(String(c.id));
      if (seen === undefined || !c.updated_at) return true;
      const upd = new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(c.updated_at) ? c.updated_at : `${c.updated_at}Z`).getTime();
      return Number.isNaN(upd) || upd > seen + 1000;
    });
  }
  let messages = 0, conversations = 0;
  const errors: string[] = [];
  for (const c of convs) {
    try {
      const all: PancakeRawMessage[] = [];
      let count: number | undefined;
      while (all.length < maxMsg) {
        const murl = `${API}/pages/${pid}/conversations/${encodeURIComponent(c.id!)}/messages?page_access_token=${token}` + (count ? `&current_count=${count}` : "");
        const r = await pancakeGet<{ messages?: PancakeRawMessage[] }>(murl);
        const batch = r.messages ?? [];
        if (!batch.length) break;
        all.push(...batch);
        if (batch.length < 25) break;
        count = all.length;
      }
      const seen = new Set<string>();
      const events = all.map((m) => toPancakeEvent(pageId, c, m)).filter((e): e is PancakeEvent => Boolean(e))
        .filter((e) => (seen.has(e.mid) ? false : (seen.add(e.mid), true)))
        .sort((a, b) => a.at.localeCompare(b.at));
      for (const e of events) { if ((await ingestPancake(e)) === "saved") messages++; }
      if (events.length) {
        conversations++;
        const last = events[events.length - 1];
        const stale = Date.now() - new Date(last.at).getTime() > 48 * 3600_000;
        if (!opts.poll || stale) await db.from("chat_conversations").update({ unread: 0, ...(stale ? { needs_reply: false } : {}) })
          .match({ channel: last.channel, account_id: pancakeAccountId(pageId), chat_id: last.conversationId });
      }
    } catch (e) {
      errors.push(`${c.id}: ${(e as Error).message}`.slice(0, 200));
    }
  }
  const raw = list.conversations ?? [];
  if (opts.poll) return { conversations, messages, fetched: raw.length, cursor: null, errors: errors.slice(0, 10) };
  const next = raw.length >= 60 && convs.length === raw.length ? String(raw[raw.length - 1].id) : (convs.length < raw.length ? String(convs[convs.length - 1]?.id ?? "") || null : null);
  return { conversations, messages, fetched: raw.length, cursor: next, errors: errors.slice(0, 10) };
}
