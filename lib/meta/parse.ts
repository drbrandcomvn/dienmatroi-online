import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Đọc sự kiện webhook Messenger của Fanpage (Meta gửi tới /api/meta/webhook/).
 * Tách riêng (không "server-only") để kiểm thử được.
 */

/** Meta ký body bằng App Secret: header X-Hub-Signature-256 = "sha256=<hex>". */
export function verifyMetaSignature(rawBody: string, header: string | null, appSecret: string): boolean {
  if (!header || !header.startsWith("sha256=") || !appSecret) return false;
  const expected = createHmac("sha256", appSecret).update(rawBody, "utf8").digest();
  let got: Buffer;
  try { got = Buffer.from(header.slice(7), "hex"); } catch { return false; }
  return got.length === expected.length && timingSafeEqual(got, expected);
}

export interface MessengerEvent {
  pageId: string;
  /** Mã khách (PSID) — luôn là phía khách, kể cả tin do Page gửi. */
  psid: string;
  /** customer = khách nhắn · staff = Page gửi (Business Suite, app điện thoại, hoặc chính web này) */
  from: "customer" | "staff";
  mid: string;
  text: string;
  at: string;
  /** app_id của ứng dụng đã gửi tin (chỉ có ở tin do Page gửi) */
  appId?: string;
}

const ATTACH_LABEL: Record<string, string> = {
  image: "🖼 Hình ảnh", video: "🎬 Video", audio: "🎤 Tin nhắn thoại", file: "📎 Tệp",
  sticker: "Nhãn dán", location: "📍 Vị trí", fallback: "🔗 Liên kết", template: "Mẫu tin",
};

interface RawAttachment { type?: string; payload?: { url?: string; sticker_id?: number } | null }
interface RawMessaging {
  sender?: { id?: string }; recipient?: { id?: string }; timestamp?: number;
  message?: { mid?: string; text?: string; is_echo?: boolean; app_id?: number | string; attachments?: RawAttachment[]; is_deleted?: boolean };
}
interface RawEntry { id?: string; time?: number; messaging?: RawMessaging[] }

function attachText(list: RawAttachment[] | undefined): string {
  if (!list?.length) return "";
  return list.map((a) => {
    const label = ATTACH_LABEL[a.type ?? ""] ?? "📎 Tệp đính kèm";
    const url = a.payload?.url;
    return url && /^https:\/\//.test(url) && a.type !== "sticker" ? `${label}: ${url}` : label;
  }).join("\n");
}

/** Gom các tin nhắn (khách nhắn + Page gửi) từ body webhook. Bỏ qua sự kiện đã đọc / đã nhận / postback… */
export function parseMessengerWebhook(body: unknown): MessengerEvent[] {
  const b = body as { object?: string; entry?: RawEntry[] } | null;
  if (!b || b.object !== "page" || !Array.isArray(b.entry)) return [];
  const out: MessengerEvent[] = [];
  for (const entry of b.entry) {
    const pageId = String(entry.id ?? "");
    for (const m of entry.messaging ?? []) {
      const msg = m.message;
      if (!msg?.mid || msg.is_deleted) continue;
      const echo = Boolean(msg.is_echo);
      const psid = String((echo ? m.recipient?.id : m.sender?.id) ?? "");
      if (!pageId || !psid || psid === pageId) continue;
      const parts = [msg.text?.trim() ?? "", attachText(msg.attachments)].filter(Boolean);
      const text = parts.join("\n").slice(0, 4000) || "(tin nhắn không có nội dung)";
      out.push({
        pageId, psid, from: echo ? "staff" : "customer", mid: String(msg.mid), text,
        at: new Date(typeof m.timestamp === "number" ? m.timestamp : Date.now()).toISOString(),
        ...(echo && msg.app_id != null ? { appId: String(msg.app_id) } : {}),
      });
    }
  }
  return out;
}

/** Mã tài khoản lưu trong chat_conversations.account_id cho hội thoại Fanpage (Omni Bot không đụng tới). */
export const pageAccountId = (pageId: string) => `page:${pageId}`;
