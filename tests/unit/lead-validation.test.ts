import { describe, expect, it } from "vitest";
import { leadFormSchema, normalizePhone } from "@/lib/validation/lead";

const valid = { fullName: "Nguyễn Văn A", phone: "0912 345 678", provinceSlug: "ho-chi-minh", need: "household", consent: true };

describe("leadFormSchema", () => {
  it("chuẩn hóa số điện thoại", () => {
    expect(normalizePhone("+84 912 345 678")).toBe("0912345678");
    expect(normalizePhone("84912345678")).toBe("0912345678");
    expect(leadFormSchema.parse(valid).phone).toBe("0912345678");
  });
  it("bắt buộc đồng ý xử lý dữ liệu", () => {
    expect(leadFormSchema.safeParse({ ...valid, consent: false }).success).toBe(false);
  });
  it("từ chối số điện thoại sai", () => {
    expect(leadFormSchema.safeParse({ ...valid, phone: "12345" }).success).toBe(false);
    expect(leadFormSchema.safeParse({ ...valid, phone: "0112345678" }).success).toBe(false);
  });
  it("chấp nhận trường tùy chọn rỗng và chuyển số có dấu chấm", () => {
    const r = leadFormSchema.parse({ ...valid, email: "", monthlyBill: "2.500.000", roofArea: "" });
    expect(r.monthlyBill).toBe(2_500_000);
    expect(r.roofArea).toBeUndefined();
  });
  it("từ chối nhu cầu không có trong danh sách", () => {
    expect(leadFormSchema.safeParse({ ...valid, need: "hack" }).success).toBe(false);
  });
});
