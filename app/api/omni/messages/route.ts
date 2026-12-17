import { NextResponse, type NextRequest } from "next/server";
import { ingestEvents, omniAuthorized, omniBatchSchema } from "@/lib/omni/sync";
import { isServiceConfigured } from "@/lib/supabase/service";

const MAX_BODY = 256 * 1024;

/** Omni Bot đẩy tin nhắn mới (khách nhắn / bot trả lời / chủ trả lời từ điện thoại) lên hộp thư. */
export async function POST(req: NextRequest) {
  if (!omniAuthorized(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!isServiceConfigured()) return NextResponse.json({ error: "Chưa cấu hình Supabase" }, { status: 503 });
  const raw = await req.text();
  if (raw.length > MAX_BODY) return NextResponse.json({ error: "Dữ liệu quá lớn" }, { status: 413 });
  let json: unknown;
  try { json = JSON.parse(raw); } catch { return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 }); }
  const parsed = omniBatchSchema.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: "Dữ liệu không hợp lệ", issues: parsed.error.issues.slice(0, 5).map((i) => `${i.path.join(".")}: ${i.message}`) }, { status: 422 });
  try {
    return NextResponse.json({ ok: true, saved: await ingestEvents(parsed.data.events) });
  } catch (e) {
    console.error("[omni] ghi tin nhắn lỗi", e);
    return NextResponse.json({ error: "Không lưu được tin nhắn" }, { status: 500 });
  }
}
