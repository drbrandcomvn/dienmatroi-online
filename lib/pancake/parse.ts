/**
 * Đọc webhook Pancake (pages.fm) – sự kiện "messaging".
 * Tài liệu: https://developer.pancake.biz/webhook#/webhooks/messaging/post
 * Tách riêng (không "server-only") để kiểm thử được.
 */

export type PancakeChannel = "messenger" | "instagram" | "zalo";

export interface PancakeEvent {
  pageId: string;
  channel: PancakeChannel;
  /** ID hội thoại Pancake – dùng để gửi tin trả lời */
  conversationId: string;
  /** customer = khách nhắn · page = Fanpage gửi (Botcake, nhân viên trên Pancake, hoặc chính CRM) */
  from: "customer" | "page";
  customerName: string | null;
  mid: string;
  text: string;
  at: string;
  phone: string | null;
}

/** Kênh theo tiền tố page_id của Pancake. Trả null cho kênh CRM chưa hỗ trợ (TikTok, Shopee…). */
export function pancakeChannel(pageId: string): PancakeChannel | null {
  if (/^\d+$/.test(pageId)) return "messenger";
  if (pageId.startsWith("igo_") || pageId.startsWith("ig_")) return "instagram";
  if (pageId.startsWith("pzl_") || pageId.startsWith("zl_")) return "zalo";
  return null;
}

export const pancakeAccountId = (pageId: string) => `pancake:${pageId}`;

const ATTACH: Record<string, string> = {
  photo: "🖼 Hình ảnh", image: "🖼 Hình ảnh", video: "🎬 Video", audio: "🎤 Tin nhắn thoại",
  file: "📎 Tệp", sticker: "Nhãn dán", location: "📍 Vị trí",
};

interface RawAttachment { type?: string; url?: string; payload?: { url?: string } | null }
interface RawMessage {
  id?: string; conversation_id?: string; page_id?: string; message?: string | null; original_message?: string | null;
  type?: string; inserted_at?: string; is_removed?: boolean;
  from?: { id?: string; name?: string; page_customer_id?: string };
  attachments?: RawAttachment[]; phone_info?: { phone_number?: string; phone?: string }[];
}
interface RawPayload {
  page_id?: string; event_type?: string;
  data?: { conversation?: { id?: string; type?: string; from?: { id?: string; name?: string } }; message?: RawMessage };
}

function stripHtml(s: string): string {
  return s.replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim();
}

function attachText(list: RawAttachment[] | undefined): string {
  if (!Array.isArray(list) || !list.length) return "";
  return list.map((a) => {
    const label = ATTACH[a.type ?? ""] ?? "📎 Tệp đính kèm";
    const url = a.url || a.payload?.url;
    return url && /^https:\/\//.test(url) && a.type !== "sticker" ? `${label}: ${url}` : label;
  }).join("\n");
}

/** Thời gian Pancake gửi ở UTC nhưng không kèm múi giờ ("2024-12-25T11:06:07.000000"). */
function toIso(s: string | undefined): string {
  if (!s) return new Date().toISOString();
  const withZone = /[zZ]|[+-]\d\d:?\d\d$/.test(s) ? s : `${s.replace(/(\.\d{3})\d+$/, "$1")}Z`;
  const d = new Date(withZone);
  return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
}

/** Đổi 1 tin nhắn Pancake (webhook hoặc API danh sách tin) thành sự kiện; null nếu không dùng được. */
export function toPancakeEvent(pageId: string, conv: { id?: string; type?: string; from?: { id?: string; name?: string } } | undefined, m: RawMessage): PancakeEvent | null {
  const conversationId = String(m.conversation_id ?? conv?.id ?? "");
  if (!pageId || !conversationId || !m.id || m.is_removed) return null;
  if ((m.type ?? conv?.type ?? "INBOX") !== "INBOX") return null;
  const channel = pancakeChannel(pageId);
  if (!channel) return null;
  const fromPage = String(m.from?.id ?? "") === pageId;
  const raw = (m.original_message ?? m.message ?? "").toString();
  const parts = [stripHtml(raw), attachText(m.attachments)].filter(Boolean);
  const text = parts.join("\n").slice(0, 4000) || "(tin nhắn không có nội dung)";
  const p = m.phone_info?.find((x) => x?.phone_number || x?.phone);
  return {
    pageId, channel, conversationId, from: fromPage ? "page" : "customer",
    customerName: (fromPage ? conv?.from?.name : m.from?.name)?.slice(0, 200) || null,
    mid: String(m.id), text, at: toIso(m.inserted_at),
    phone: p ? String(p.phone_number ?? p.phone).replace(/\D/g, "").slice(0, 15) || null : null,
  };
}

/** Một tin nhắn INBOX từ webhook; null nếu không phải tin nhắn riêng hoặc kênh chưa hỗ trợ. */
export function parsePancakeWebhook(body: unknown): PancakeEvent | null {
  const b = body as RawPayload | null;
  if (!b || b.event_type !== "messaging" || !b.data?.message) return null;
  const m = b.data.message;
  const conv = b.data.conversation;
  if ((m.type ?? conv?.type) !== "INBOX") return null;
  return toPancakeEvent(String(b.page_id ?? m.page_id ?? ""), conv, m);
}

export type { RawMessage as PancakeRawMessage };
