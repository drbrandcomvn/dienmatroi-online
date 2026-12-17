import { NextResponse, type NextRequest } from "next/server";
import { ackOutbox, ackSchema, claimOutbox, omniAuthorized } from "@/lib/omni/sync";
import { isServiceConfigured } from "@/lib/supabase/service";

/** GET: Omni Bot lấy câu trả lời nhân viên gõ trên web (chờ gửi) + danh sách hội thoại đã tắt bot. */
export async function GET(req: NextRequest) {
  if (!omniAuthorized(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!isServiceConfigured()) return NextResponse.json({ error: "Chưa cấu hình Supabase" }, { status: 503 });
  try {
    return NextResponse.json(await claimOutbox(20));
  } catch (e) {
    console.error("[omni] lấy hàng chờ lỗi", e);
    return NextResponse.json({ error: "Lỗi máy chủ" }, { status: 500 });
  }
}

/** POST: Omni Bot báo kết quả gửi từng câu trả lời. */
export async function POST(req: NextRequest) {
  if (!omniAuthorized(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!isServiceConfigured()) return NextResponse.json({ error: "Chưa cấu hình Supabase" }, { status: 503 });
  let json: unknown;
  try { json = JSON.parse(await req.text()); } catch { return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 }); }
  const parsed = ackSchema.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 422 });
  try {
    await ackOutbox(parsed.data.results);
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("[omni] cập nhật kết quả gửi lỗi", e);
    return NextResponse.json({ error: "Lỗi máy chủ" }, { status: 500 });
  }
}
