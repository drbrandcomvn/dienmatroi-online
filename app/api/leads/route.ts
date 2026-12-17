import { after, NextResponse, type NextRequest } from "next/server";
import { leadSubmissionSchema } from "@/lib/validation/lead";
import { createLead, retryDueSyncs, syncLead } from "@/lib/leads/service";
import { allowRequest } from "@/lib/security/rate-limit";
import { isServiceConfigured } from "@/lib/supabase/service";
import { isDemoMode } from "@/lib/env";
import { getSiteSettings } from "@/lib/data/settings";

const MAX_BODY = 32 * 1024;
const MIN_ELAPSED_MS = 3000;

/**
 * Nhận Lead công khai. Lớp bảo vệ: giới hạn kích thước, rate limit theo IP băm, honeypot,
 * thời gian điền tối thiểu, Zod ở server, ghi DB bằng service role (anon không có quyền ghi).
 */
export async function POST(req: NextRequest) {
  if (isDemoMode() || !isServiceConfigured()) {
    return NextResponse.json({ error: "Website đang chạy chế độ demo nên yêu cầu không được lưu. Vui lòng liên hệ trực tiếp qua điện thoại." }, { status: 503 });
  }
  if (!(await allowRequest("lead", 5, 600))) {
    return NextResponse.json({ error: "Bạn đã gửi nhiều yêu cầu. Vui lòng thử lại sau ít phút." }, { status: 429 });
  }
  const raw = await req.text();
  if (raw.length > MAX_BODY) return NextResponse.json({ error: "Dữ liệu quá lớn" }, { status: 413 });
  let json: unknown;
  try { json = JSON.parse(raw); } catch { return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 }); }

  const parsed = leadSubmissionSchema.safeParse(json);
  if (!parsed.success) {
    // Honeypot bị điền → giả vờ thành công để bot không dò được, không lưu gì
    if (parsed.error.issues.some((i) => i.path[0] === "website")) return NextResponse.json({ leadCode: null }, { status: 201 });
    return NextResponse.json({ error: "Thông tin chưa hợp lệ", issues: parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })) }, { status: 422 });
  }
  const s = parsed.data;
  if ((s.elapsedMs ?? 0) < MIN_ELAPSED_MS) return NextResponse.json({ leadCode: null }, { status: 201 });

  const { consentText } = await getSiteSettings();
  const result = await createLead(s, consentText);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });

  if (!result.duplicate) {
    // Đồng bộ sau khi đã trả phản hồi: người dùng không phải chờ Make.com
    after(async () => {
      await syncLead(result.leadId);
      await retryDueSyncs(5);
    });
  }
  return NextResponse.json({ leadCode: result.leadCode }, { status: 201 });
}
