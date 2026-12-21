import { after, NextResponse, type NextRequest } from "next/server";
import { safeEqual } from "@/lib/leads/sync-core";
import { ingestMessenger, isMetaConfigured, sendPendingMessenger } from "@/lib/meta/messenger";
import { parseMessengerWebhook, verifyMetaSignature } from "@/lib/meta/parse";
import { isServiceConfigured } from "@/lib/supabase/service";

const MAX_BODY = 512 * 1024;

/** Meta kiểm tra địa chỉ webhook khi đăng ký: trả lại hub.challenge nếu đúng META_VERIFY_TOKEN. */
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const token = process.env.META_VERIFY_TOKEN;
  if (p.get("hub.mode") === "subscribe" && token && safeEqual(p.get("hub.verify_token") ?? "", token)) {
    return new NextResponse(p.get("hub.challenge") ?? "", { status: 200, headers: { "Content-Type": "text/plain" } });
  }
  return NextResponse.json({ error: "Forbidden" }, { status: 403 });
}

/** Meta đẩy tin nhắn Fanpage (khách nhắn + Page gửi). Phải trả 200 nhanh, nếu không Meta gửi lại. */
export async function POST(req: NextRequest) {
  if (!isMetaConfigured()) return NextResponse.json({ error: "Chưa cấu hình Meta" }, { status: 503 });
  if (!isServiceConfigured()) return NextResponse.json({ error: "Chưa cấu hình Supabase" }, { status: 503 });
  const raw = await req.text();
  if (raw.length > MAX_BODY) return NextResponse.json({ error: "Dữ liệu quá lớn" }, { status: 413 });
  if (!verifyMetaSignature(raw, req.headers.get("x-hub-signature-256"), process.env.META_APP_SECRET!)) {
    return NextResponse.json({ error: "Sai chữ ký" }, { status: 401 });
  }
  let json: unknown;
  try { json = JSON.parse(raw); } catch { return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 }); }
  const events = parseMessengerWebhook(json);
  try {
    const saved = events.length ? await ingestMessenger(events) : 0;
    // Gửi luôn câu trả lời nào còn kẹt ở trạng thái chờ (phòng khi Supabase chưa gọi được /api/meta/send/)
    after(() => sendPendingMessenger().catch((e) => console.error("[meta] gửi tin chờ lỗi", e)));
    return NextResponse.json({ ok: true, saved });
  } catch (e) {
    console.error("[meta] ghi tin nhắn lỗi", e);
    return NextResponse.json({ error: "Không lưu được tin nhắn" }, { status: 500 });
  }
}
