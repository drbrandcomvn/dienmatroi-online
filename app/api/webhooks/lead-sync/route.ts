import { NextResponse, type NextRequest } from "next/server";
import { retryDueSyncs } from "@/lib/leads/service";
import { safeEqual } from "@/lib/leads/sync-core";
import { isServiceConfigured } from "@/lib/supabase/service";

/** Cron thử lại đồng bộ Lead. Vercel Cron gửi "Authorization: Bearer $CRON_SECRET". */
async function handle(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const auth = req.headers.get("authorization") ?? "";
  if (!secret || !safeEqual(auth, `Bearer ${secret}`)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!isServiceConfigured()) return NextResponse.json({ error: "Chưa cấu hình Supabase" }, { status: 503 });
  return NextResponse.json(await retryDueSyncs(50));
}

export const GET = handle;
export const POST = handle;
