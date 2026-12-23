import { NextResponse, type NextRequest } from "next/server";
import { isPancakeConfigured, sendPendingPancake } from "@/lib/pancake/sync";
import { isServiceConfigured } from "@/lib/supabase/service";

/**
 * Gửi câu trả lời nhân viên (đang chờ) tới khách Fanpage qua Pancake.
 * Supabase gọi đường này ngay khi có câu trả lời mới (trigger chat_meta_send_notify, migration 0009).
 * Không cần khoá: chỉ gửi những tin nhân viên đã lưu ở trạng thái chờ, mỗi tin đúng 1 lần.
 */
async function handle(req: NextRequest) {
  if (!isPancakeConfigured() || !isServiceConfigured()) return NextResponse.json({ error: "Chưa cấu hình" }, { status: 503 });
  let id: number | undefined;
  if (req.method === "POST") {
    try { const b = (await req.json()) as { id?: unknown }; if (Number.isInteger(b?.id) && (b.id as number) > 0) id = b.id as number; } catch { /* gửi hết tin chờ */ }
  }
  try {
    return NextResponse.json({ ok: true, ...(await sendPendingPancake(id)) });
  } catch (e) {
    console.error("[pancake] gửi tin lỗi", e);
    return NextResponse.json({ error: "Lỗi máy chủ" }, { status: 500 });
  }
}

export const GET = handle;
export const POST = handle;
