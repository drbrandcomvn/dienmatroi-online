import "server-only";
import type { NextRequest } from "next/server";
import { z } from "zod";
import { safeEqual } from "@/lib/leads/sync-core";
import { createServiceClient } from "@/lib/supabase/service";

/**
 * Đồng bộ với phần mềm Omni Bot (chạy trên máy chủ dự án, giữ phiên Zalo…).
 * Omni Bot gửi header "Authorization: Bearer <OMNI_SYNC_SECRET>". Không có biến này → tắt hẳn tính năng.
 */
export function omniAuthorized(req: NextRequest): boolean {
  const secret = process.env.OMNI_SYNC_SECRET;
  if (!secret || secret.length < 24) return false;
  return safeEqual(req.headers.get("authorization") ?? "", `Bearer ${secret}`);
}

export const CHANNELS = ["zalo", "messenger", "instagram", "telegram", "whatsapp"] as const;
export const CHANNEL_LABELS: Record<(typeof CHANNELS)[number], string> = {
  zalo: "Zalo", messenger: "Messenger", instagram: "Instagram", telegram: "Telegram", whatsapp: "WhatsApp",
};

const PHONE_RE = /(?:\+?84|0)(?:[\s.-]?\d){9}/;

export const omniEventSchema = z.object({
  channel: z.enum(CHANNELS),
  accountId: z.string().trim().min(1).max(100),
  accountName: z.string().trim().max(200).optional(),
  chatId: z.string().trim().min(1).max(300),
  customerName: z.string().trim().max(200).optional(),
  // customer: khách nhắn · bot: bot tự trả lời · staff: chủ/nhân viên trả lời từ điện thoại (không qua web)
  from: z.enum(["customer", "bot", "staff"]),
  text: z.string().trim().min(1).max(4000),
  at: z.iso.datetime({ offset: true }).optional(),
  // bot chỉ gửi câu mặc định ("đã nhận tin…") → vẫn cần người trả lời
  fallback: z.boolean().optional(),
  botOff: z.boolean().optional(),
});
export const omniBatchSchema = z.object({ events: z.array(omniEventSchema).min(1).max(50) });
export type OmniEvent = z.infer<typeof omniEventSchema>;

export function phoneFrom(text: string): string | null {
  const m = text.match(PHONE_RE);
  if (!m) return null;
  let p = m[0].replace(/\D/g, "");
  if (p.startsWith("84")) p = `0${p.slice(2)}`;
  return /^0\d{9}$/.test(p) ? p : null;
}

/** Ghi 1 lô sự kiện tin nhắn. Trả về số tin đã ghi. */
export async function ingestEvents(events: OmniEvent[]) {
  const db = createServiceClient();
  let saved = 0;
  for (const e of events) {
    const key = { channel: e.channel, account_id: e.accountId, chat_id: e.chatId };
    const { data: existing, error: findErr } = await db.from("chat_conversations")
      .select("id, customer_name, customer_phone").match(key).maybeSingle();
    if (findErr) throw findErr;
    let convId = existing?.id as string | undefined;
    const phone = e.from === "customer" ? phoneFrom(e.text) : null;
    if (!convId) {
      const { data, error } = await db.from("chat_conversations").upsert({
        ...key, account_name: e.accountName ?? null, customer_name: e.customerName || null, customer_phone: phone,
        ...(e.botOff !== undefined ? { bot_off: e.botOff } : {}),
      }, { onConflict: "channel,account_id,chat_id" }).select("id").single();
      if (error) throw error;
      convId = data.id as string;
    } else {
      const patch: Record<string, unknown> = {};
      if (e.customerName && e.from === "customer" && e.customerName !== existing?.customer_name) patch.customer_name = e.customerName;
      if (phone && !existing?.customer_phone) patch.customer_phone = phone;
      if (e.accountName) patch.account_name = e.accountName;
      if (Object.keys(patch).length) await db.from("chat_conversations").update(patch).eq("id", convId);
    }
    const { error: msgErr } = await db.from("chat_messages").insert({
      conversation_id: convId, direction: e.from, body: e.text, sender_name: e.from === "customer" ? e.customerName || null : null,
      status: "sent", ...(e.at ? { created_at: e.at } : {}),
    });
    if (msgErr) throw msgErr;
    if (e.from === "bot" && e.fallback) await db.from("chat_conversations").update({ needs_reply: true }).eq("id", convId);
    saved++;
  }
  return saved;
}

/** Câu trả lời nhân viên đang chờ gửi + danh sách hội thoại đã tắt bot. */
export async function claimOutbox(limit = 20) {
  const db = createServiceClient();
  const { data, error } = await db.rpc("claim_chat_outbox", { p_limit: limit });
  if (error) throw error;
  const { data: off, error: offErr } = await db.from("chat_conversations")
    .select("channel, account_id, chat_id").eq("bot_off", true).limit(1000);
  if (offErr) throw offErr;
  return {
    items: ((data ?? []) as { id: number; channel: string; account_id: string; chat_id: string; body: string }[])
      .map((m) => ({ id: m.id, channel: m.channel, accountId: m.account_id, chatId: m.chat_id, text: m.body })),
    botOff: ((off ?? []) as { channel: string; account_id: string; chat_id: string }[])
      .map((c) => ({ channel: c.channel, accountId: c.account_id, chatId: c.chat_id })),
  };
}

export const ackSchema = z.object({
  results: z.array(z.object({ id: z.number().int().positive(), ok: z.boolean(), error: z.string().max(500).optional() })).min(1).max(50),
});

export async function ackOutbox(results: z.infer<typeof ackSchema>["results"]) {
  const db = createServiceClient();
  for (const r of results) {
    await db.from("chat_messages")
      .update(r.ok ? { status: "sent", error: null } : { status: "failed", error: r.error || "Gửi không thành công" })
      .eq("id", r.id).eq("status", "sending");
  }
}
