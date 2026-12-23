import { after, NextResponse, type NextRequest } from "next/server";
import { safeEqual } from "@/lib/leads/sync-core";
import { parsePancakeWebhook } from "@/lib/pancake/parse";
import { ingestPancake, isPancakeConfigured, sendPendingPancake } from "@/lib/pancake/sync";
import { isServiceConfigured } from "@/lib/supabase/service";

const MAX_BODY = 512 * 1024;

function keyOk(req: NextRequest) {
  const key = process.env.PANCAKE_WEBHOOK_KEY;
  return Boolean(key && safeEqual(req.nextUrl.searchParams.get("key") ?? "", key));
}

/** Pancake kiểm tra địa chỉ khi lưu cài đặt webhook. */
export async function GET(req: NextRequest) {
  if (!keyOk(req)) return NextResponse.json({ error: "Sai khoá" }, { status: 401 });
  return NextResponse.json({ ok: true });
}

/**
 * Pancake đẩy sự kiện (tin khách nhắn Fanpage, tin Botcake / nhân viên gửi).
 * Phải trả 200 nhanh: Pancake tạm ngưng webhook nếu lỗi nhiều. Tin không dùng tới cũng trả 200.
 */
export async function POST(req: NextRequest) {
  if (!keyOk(req)) return NextResponse.json({ error: "Sai khoá" }, { status: 401 });
  if (!isPancakeConfigured() || !isServiceConfigured()) return NextResponse.json({ error: "Chưa cấu hình" }, { status: 503 });
  const raw = await req.text();
  if (raw.length > MAX_BODY) return NextResponse.json({ ok: true, skipped: "too_large" });
  let json: unknown;
  try { json = JSON.parse(raw); } catch { return NextResponse.json({ ok: true, skipped: "invalid_json" }); }
  const ev = parsePancakeWebhook(json);
  if (!ev) return NextResponse.json({ ok: true, skipped: true });
  try {
    const result = await ingestPancake(ev);
    after(() => sendPendingPancake().catch((e) => console.error("[pancake] gửi tin chờ lỗi", e)));
    return NextResponse.json({ ok: true, result });
  } catch (e) {
    console.error("[pancake] ghi tin nhắn lỗi", e);
    return NextResponse.json({ error: "Không lưu được tin nhắn" }, { status: 500 });
  }
}
