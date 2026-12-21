import { NextResponse, type NextRequest } from "next/server";
import { isMetaConfigured, sendPendingMessenger } from "@/lib/meta/messenger";
import { isServiceConfigured } from "@/lib/supabase/service";

/**
 * Gửi câu trả lời nhân viên (đang chờ) tới khách Fanpage qua Messenger.
 * Supabase gọi đường này ngay khi có câu trả lời mới (trigger chat_meta_send_notify, migration 0008).
 * Không cần khoá: đường này chỉ gửi những tin nhân viên đã lưu ở trạng thái chờ, mỗi tin đúng 1 lần.
 */
async function handle(req: NextRequest) {
  if (!isMetaConfigured() || !isServiceConfigured()) return NextResponse.json({ error: "Chưa cấu hình" }, { status: 503 });
  let id: number | undefined;
  if (req.method === "POST") {
    try { const b = (await req.json()) as { id?: unknown }; if (Number.isInteger(b?.id) && (b.id as number) > 0) id = b.id as number; } catch { /* không có body → gửi hết tin chờ */ }
  }
  try {
    return NextResponse.json({ ok: true, ...(await sendPendingMessenger(id)) });
  } catch (e) {
    console.error("[meta] gửi tin lỗi", e);
    return NextResponse.json({ error: "Lỗi máy chủ" }, { status: 500 });
  }
}

export const GET = handle;
export const POST = handle;
