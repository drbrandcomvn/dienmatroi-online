import { NextResponse, type NextRequest } from "next/server";
import { safeEqual } from "@/lib/leads/sync-core";
import { pancakeChannel } from "@/lib/pancake/parse";
import { backfillPancake, isPancakeConfigured } from "@/lib/pancake/sync";
import { isServiceConfigured } from "@/lib/supabase/service";

export const maxDuration = 300;

/**
 * Đồng bộ hội thoại cũ của Fanpage từ Pancake về hộp thư, mỗi lần gọi một lô.
 * GET /api/pancake/backfill/?key=PANCAKE_WEBHOOK_KEY&page_id=…&cursor=…&limit=30&days=…&mode=poll
 * mode=poll: hỏi định kỳ – chỉ kéo hội thoại có tin mới, giữ số tin chưa đọc.
 * Trả { cursor } để gọi lô tiếp; cursor null là xong. Gọi lại nhiều lần an toàn (chống trùng theo mã tin).
 */
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const key = process.env.PANCAKE_WEBHOOK_KEY;
  if (!key || !safeEqual(p.get("key") ?? "", key)) return NextResponse.json({ error: "Sai khoá" }, { status: 401 });
  if (!isPancakeConfigured() || !isServiceConfigured()) return NextResponse.json({ error: "Chưa cấu hình" }, { status: 503 });
  const pageId = (p.get("page_id") || process.env.PANCAKE_PAGE_ID || "").trim();
  if (!pageId || !pancakeChannel(pageId)) return NextResponse.json({ error: "Thiếu page_id hợp lệ" }, { status: 400 });
  const limit = Number(p.get("limit")) || 30;
  const days = Number(p.get("days")) || undefined;
  try {
    const r = await backfillPancake(pageId, { cursor: p.get("cursor"), maxConversations: limit, sinceDays: days, poll: p.get("mode") === "poll" });
    return NextResponse.json({ ok: true, ...r });
  } catch (e) {
    console.error("[pancake] đồng bộ lịch sử lỗi", e);
    return NextResponse.json({ error: (e as Error).message?.slice(0, 300) || "Lỗi máy chủ" }, { status: 502 });
  }
}
