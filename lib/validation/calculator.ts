import { z } from "zod";

const num = (max: number) => z.preprocess(
  (v) => (v === "" || v === null || v === undefined ? undefined : typeof v === "string" ? Number(v.replace(/[.,\s]/g, "")) : v),
  z.number({ error: "Vui lòng nhập số" }).positive("Phải lớn hơn 0").max(max, "Giá trị quá lớn").optional(),
);

/** Đầu vào công cụ tính (dùng chung form client và API). */
export const calculatorInputSchema = z.object({
  monthlyBill: num(5_000_000_000),
  monthlyConsumption: num(2_000_000),
  provinceSlug: z.string().regex(/^[a-z0-9-]{2,60}$/, "Vui lòng chọn tỉnh/thành"),
  customerType: z.enum(["household", "rental", "business", "factory"]),
  usageTime: z.enum(["day", "night", "all_day", "unknown"]),
  roofArea: num(1_000_000),
  systemType: z.enum(["on_grid", "hybrid", "unsure"]),
  battery: z.enum(["yes", "no", "unsure"]),
  phase: z.union([z.literal(1), z.literal(3)]),
}).refine((v) => v.monthlyBill !== undefined || v.monthlyConsumption !== undefined, {
  message: "Nhập tiền điện hoặc số kWh mỗi tháng", path: ["monthlyBill"],
});

export type CalculatorFormValues = z.input<typeof calculatorInputSchema>;
export type CalculatorFormOutput = z.output<typeof calculatorInputSchema>;
