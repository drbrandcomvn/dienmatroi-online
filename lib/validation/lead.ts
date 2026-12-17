import { z } from "zod";
import { LEAD_NEEDS } from "@/lib/utils/labels";

/** Chuẩn hóa số điện thoại Việt Nam về dạng 0xxxxxxxxx. */
export function normalizePhone(raw: string): string {
  const digits = raw.replace(/[^\d+]/g, "");
  if (digits.startsWith("+84")) return `0${digits.slice(3)}`;
  if (digits.startsWith("84") && digits.length >= 11) return `0${digits.slice(2)}`;
  return digits;
}

const optionalNumber = (max: number) =>
  z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? undefined : typeof v === "string" ? Number(v.replace(/[.,\s]/g, "")) : v),
    z.number({ error: "Vui lòng nhập số" }).nonnegative("Không được âm").max(max, "Giá trị quá lớn").optional(),
  );

const needKeys = Object.keys(LEAD_NEEDS) as [keyof typeof LEAD_NEEDS, ...(keyof typeof LEAD_NEEDS)[]];

/** Trường người dùng nhập — dùng chung client (React Hook Form) và server (API). */
export const leadFormSchema = z.object({
  fullName: z.string().trim().min(2, "Vui lòng nhập họ tên").max(100, "Họ tên quá dài"),
  phone: z.string().trim().transform(normalizePhone)
    .refine((v) => /^0(3|5|7|8|9)\d{8}$/.test(v) || /^02\d{9}$/.test(v), "Số điện thoại chưa đúng (ví dụ 0912345678)"),
  provinceSlug: z.string().min(1, "Vui lòng chọn tỉnh/thành"),
  need: z.enum(needKeys, { error: "Vui lòng chọn nhu cầu" }),
  consent: z.boolean().refine((v) => v === true, "Bạn cần đồng ý để chúng tôi liên hệ tư vấn"),
  email: z.union([z.literal(""), z.string().trim().email("Email chưa đúng").max(200)]).optional(),
  monthlyBill: optionalNumber(10_000_000_000),
  roofArea: optionalNumber(1_000_000),
  message: z.string().trim().max(2000, "Ghi chú tối đa 2000 ký tự").optional(),
});
export type LeadFormValues = z.input<typeof leadFormSchema>;

const SOURCE_TYPES = ["home", "calculator", "product", "combo", "contractor", "blog", "consultation", "other"] as const;
const short = (n = 300) => z.string().trim().max(n).optional().nullable();

/** Payload đầy đủ gửi tới /api/leads. */
export const leadSubmissionSchema = leadFormSchema.extend({
  submissionId: z.uuid(),
  sourceType: z.enum(SOURCE_TYPES),
  sourcePage: short(500),
  referrer: short(500),
  utmSource: short(150), utmMedium: short(150), utmCampaign: short(150), utmTerm: short(150), utmContent: short(150),
  interestedProductSlug: short(200),
  interestedComboSlug: short(200),
  interestedContractorSlug: short(200),
  calculator: z.object({
    input: z.record(z.string(), z.unknown()),
    result: z.record(z.string(), z.unknown()),
  }).optional().nullable(),
  // chống spam
  website: z.string().max(0).optional(), // honeypot: phải để trống
  elapsedMs: z.number().int().nonnegative().optional(),
});
export type LeadSubmission = z.infer<typeof leadSubmissionSchema>;
