"use client";
import Link from "next/link";
import { useId, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertTriangle, Calculator, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LeadForm } from "@/components/leads/lead-form";
import { calculatorInputSchema, type CalculatorFormOutput, type CalculatorFormValues } from "@/lib/validation/calculator";
import { CUSTOMER_TYPE_LABELS, SYSTEM_TYPE_LABELS, USAGE_TIME_LABELS } from "@/lib/utils/labels";
import { formatNumber, formatVnd } from "@/lib/utils/format";
import { track } from "@/lib/analytics/track";
import type { CalculatorResult } from "@/lib/calculator/types";
import type { CustomerType, Province, SystemType } from "@/types/domain";
import type { LeadNeed } from "@/lib/utils/labels";

export const CALC_DISCLAIMER = "Kết quả trên chỉ mang tính chất tham khảo. Để có phương án chính xác cần khảo sát thực tế, đánh giá phụ tải, mái nhà và điều kiện đấu nối.";

interface ApiResponse {
  result: CalculatorResult;
  tariff: { version: string; legalReference: string | null; sourceUrl: string | null };
  combos: { slug: string; name: string; systemType: SystemType; systemCapacityKwp: number; estimatedPrice: number | null; phase: number }[];
}

const sel = "h-11 w-full rounded-md border border-input bg-background px-3 text-base md:text-sm aria-invalid:border-destructive";
const NEED_BY_CUSTOMER: Record<CustomerType, LeadNeed> = { household: "household", rental: "rental", business: "business", factory: "factory" };
const fmtInput = (v: string) => v.replace(/[^\d]/g, "").replace(/\B(?=(\d{3})+(?!\d))/g, ".");

export function SolarCalculator({ provinces, consentText }: { provinces: Province[]; consentText: string }) {
  const params = useSearchParams();
  const uid = useId().replace(/:/g, "");
  const started = useRef(false);
  const [mode, setMode] = useState<"bill" | "kwh">("bill");
  const [data, setData] = useState<ApiResponse | null>(null);
  const [input, setInput] = useState<CalculatorFormOutput | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showLead, setShowLead] = useState(false);
  const initialBill = Number(params.get("tien-dien") ?? "") || undefined;

  const { register, handleSubmit, setValue, formState: { errors, isSubmitting } } = useForm<CalculatorFormValues, unknown, CalculatorFormOutput>({
    resolver: zodResolver(calculatorInputSchema),
    defaultValues: {
      monthlyBill: initialBill ? fmtInput(String(initialBill)) : "", monthlyConsumption: "",
      provinceSlug: "", customerType: "household", usageTime: "unknown", roofArea: "",
      systemType: "unsure", battery: "unsure", phase: 1,
    },
  });

  const onStart = () => {
    if (started.current) return;
    started.current = true;
    track("calculator_start", { location: "calculator_page" });
  };

  const onSubmit = async (values: CalculatorFormOutput) => {
    onStart();
    setError(null);
    const payload = mode === "bill" ? { ...values, monthlyConsumption: undefined } : { ...values, monthlyBill: undefined };
    try {
      const res = await fetch("/api/calculator/", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const json = await res.json();
      if (!res.ok) { setError(json.error ?? "Không tính được, vui lòng thử lại."); return; }
      setData(json);
      setInput(payload);
      setShowLead(false);
      track("calculator_complete", { recommended_kwp: json.result.recommendedKwp, system_type: json.result.effectiveSystemType, customer_type: values.customerType });
      requestAnimationFrame(() => document.getElementById(`${uid}-result`)?.scrollIntoView({ behavior: "smooth", block: "start" }));
    } catch {
      setError("Không kết nối được máy chủ. Vui lòng thử lại.");
    }
  };

  const r = data?.result;
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,420px)_1fr]">
      <form onSubmit={(e) => handleSubmit(onSubmit)(e)} onFocus={onStart} noValidate className="space-y-5 rounded-2xl border bg-card p-5 shadow-sm md:p-6">
        <fieldset>
          <legend className="text-sm font-medium">Bạn biết thông tin nào?</legend>
          <div className="mt-2 grid grid-cols-2 gap-2" role="radiogroup">
            {(["bill", "kwh"] as const).map((m) => (
              <button key={m} type="button" role="radio" aria-checked={mode === m} onClick={() => setMode(m)}
                className={`rounded-md border px-3 py-2 text-sm font-medium ${mode === m ? "border-primary bg-primary/10 text-primary" : ""}`}>
                {m === "bill" ? "Tiền điện/tháng" : "Số kWh/tháng"}
              </button>
            ))}
          </div>
        </fieldset>
        {mode === "bill" ? (
          <div className="space-y-1.5">
            <Label htmlFor={`${uid}-bill`}>Tiền điện trung bình mỗi tháng (đ, gồm VAT) *</Label>
            <Input id={`${uid}-bill`} inputMode="numeric" placeholder="Ví dụ 2.000.000" aria-invalid={!!errors.monthlyBill}
              {...register("monthlyBill", { onChange: (e) => setValue("monthlyBill", fmtInput(e.target.value)) })} className="h-11" />
            {errors.monthlyBill && <p className="text-sm text-destructive">{errors.monthlyBill.message}</p>}
          </div>
        ) : (
          <div className="space-y-1.5">
            <Label htmlFor={`${uid}-kwh`}>Điện tiêu thụ trung bình mỗi tháng (kWh) *</Label>
            <Input id={`${uid}-kwh`} inputMode="numeric" placeholder="Ví dụ 600" aria-invalid={!!errors.monthlyBill}
              {...register("monthlyConsumption")} className="h-11" />
            {errors.monthlyBill && <p className="text-sm text-destructive">{errors.monthlyBill.message}</p>}
          </div>
        )}
        <div className="space-y-1.5">
          <Label htmlFor={`${uid}-prov`}>Tỉnh/thành lắp đặt *</Label>
          <select id={`${uid}-prov`} className={sel} aria-invalid={!!errors.provinceSlug} {...register("provinceSlug")}>
            <option value="">Chọn tỉnh/thành</option>
            {provinces.map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}
          </select>
          {errors.provinceSlug && <p className="text-sm text-destructive">{errors.provinceSlug.message}</p>}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor={`${uid}-cust`}>Loại khách hàng</Label>
            <select id={`${uid}-cust`} className={sel} {...register("customerType")}>
              {Object.entries(CUSTOMER_TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`${uid}-time`}>Thời gian dùng điện</Label>
            <select id={`${uid}-time`} className={sel} {...register("usageTime")}>
              {Object.entries(USAGE_TIME_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`${uid}-sys`}>Loại hệ thống</Label>
            <select id={`${uid}-sys`} className={sel} {...register("systemType")}>
              <option value="unsure">Chưa biết</option><option value="on_grid">Hòa lưới (On-grid)</option><option value="hybrid">Hybrid</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`${uid}-bat`}>Pin lưu trữ</Label>
            <select id={`${uid}-bat`} className={sel} {...register("battery")}>
              <option value="unsure">Chưa biết</option><option value="yes">Có</option><option value="no">Không</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`${uid}-phase`}>Điện 1 pha hay 3 pha</Label>
            <select id={`${uid}-phase`} className={sel} {...register("phase", { setValueAs: (v) => Number(v) })}>
              <option value={1}>1 pha</option><option value={3}>3 pha</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`${uid}-roof`}>Diện tích mái (m², nếu biết)</Label>
            <Input id={`${uid}-roof`} inputMode="decimal" placeholder="Ví dụ 60" {...register("roofArea")} className="h-11" />
            {errors.roofArea && <p className="text-sm text-destructive">{errors.roofArea.message}</p>}
          </div>
        </div>
        {error && <p role="alert" className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
        <Button type="submit" disabled={isSubmitting} className="h-12 w-full bg-cta text-base text-cta-foreground hover:bg-cta/90">
          {isSubmitting ? <Loader2 className="animate-spin" /> : <Calculator />} Tính toán
        </Button>
      </form>

      <section id={`${uid}-result`} aria-live="polite" className="scroll-mt-24">
        {!r ? (
          <div className="flex h-full min-h-64 flex-col items-center justify-center rounded-2xl border border-dashed bg-surface p-8 text-center">
            <Calculator className="size-10 text-muted-foreground" aria-hidden />
            <p className="mt-4 font-semibold">Kết quả sẽ hiển thị ở đây</p>
            <p className="mt-2 max-w-sm text-sm text-muted-foreground">Nhập tiền điện hoặc số kWh và chọn tỉnh/thành để ước tính công suất, sản lượng và mức tiết kiệm.</p>
          </div>
        ) : (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold">Kết quả ước tính</h2>
            <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              <Stat label="Công suất đề xuất" value={`${formatNumber(r.recommendedKwp, 2)} kWp`} highlight note={SYSTEM_TYPE_LABELS[r.effectiveSystemType]} />
              <Stat label="Sản lượng điện dự kiến" value={`${formatNumber(r.monthlyProductionKwh)} kWh/tháng`} />
              <Stat label="Diện tích mái cần" value={`${formatNumber(r.roofAreaM2)} m²`} note={r.limitedByRoof ? "Đã giới hạn theo diện tích mái" : undefined} />
              <Stat label="Tiết kiệm dự kiến" value={`${formatVnd(r.monthlySaving)}/tháng`} highlight
                note={`Hóa đơn ${formatVnd(r.billBefore)} → ${formatVnd(r.billAfter)}`} />
              <Stat label="Chi phí đầu tư tham khảo" value={r.investment !== null ? formatVnd(r.investment) : "Chưa có dữ liệu"}
                note={r.investment === null ? "Cần khảo sát để báo giá" : undefined} />
              <Stat label="Thời gian hoàn vốn" value={r.paybackYears !== null ? `~${formatNumber(r.paybackYears, 1)} năm` : "Chưa xác định"} />
              {r.batteryKwh !== null && <Stat label="Pin lưu trữ gợi ý" value={`${formatNumber(r.batteryKwh, 1)} kWh`} />}
              <Stat label="Điện tiêu thụ ước tính" value={`${formatNumber(r.monthlyConsumptionKwh)} kWh/tháng`}
                note={r.consumptionSource === "input_kwh" ? "Theo số bạn nhập" : "Quy đổi từ tiền điện"} />
            </dl>
            {r.warnings.length > 0 && (
              <ul className="space-y-2">
                {r.warnings.map((w) => (
                  <li key={w} className="flex gap-2 rounded-md border border-warning bg-warning/10 p-3 text-sm"><AlertTriangle className="size-4 shrink-0" aria-hidden />{w}</li>
                ))}
              </ul>
            )}
            <p className="rounded-md bg-muted p-4 text-sm font-medium">{CALC_DISCLAIMER}</p>

            <details className="rounded-xl border p-4 text-sm">
              <summary className="cursor-pointer font-semibold">Giả định tính toán</summary>
              <ul className="mt-3 grid gap-1.5 text-muted-foreground sm:grid-cols-2">
                <li>Số giờ nắng quy đổi: {formatNumber(r.assumptions.peakSunHours, 1)} giờ/ngày</li>
                <li>Hiệu suất hệ thống (PR): {formatNumber(r.assumptions.performanceRatio * 100)}%</li>
                <li>Diện tích mái: {formatNumber(r.assumptions.areaPerKwp, 1)} m²/kWp</li>
                <li>Tỷ lệ tự dùng điện mặt trời: {formatNumber(r.assumptions.selfConsumptionRatio * 100)}%</li>
                <li>Tỷ lệ dùng điện ban ngày: {formatNumber(r.assumptions.daytimeShare * 100)}%</li>
                <li>Biểu giá: {r.assumptions.tariffVersion}{data.tariff.legalReference ? ` (${data.tariff.legalReference})` : ""}</li>
                <li>VAT: {formatNumber(r.assumptions.vatPercent)}%</li>
                <li>Giá điện bình quân tránh được: {formatVnd(r.assumptions.unitPriceAvoided)}/kWh</li>
                <li>Suất đầu tư: {r.assumptions.installationCostPerKwp !== null ? `${formatVnd(r.assumptions.installationCostPerKwp)}/kWp` : "chưa có dữ liệu"}</li>
                <li>Chi phí vận hành: {formatNumber(r.assumptions.omPercentPerYear, 1)}%/năm</li>
                <li>Giá bán điện dư: {r.assumptions.exportPrice > 0 ? `${formatVnd(r.assumptions.exportPrice)}/kWh` : "không tính"}</li>
                {r.assumptions.dataSource && <li className="sm:col-span-2">Nguồn dữ liệu: {r.assumptions.dataSource}</li>}
              </ul>
            </details>

            {data.combos.length > 0 && (
              <div>
                <h3 className="font-semibold">Combo gần với công suất đề xuất</h3>
                <ul className="mt-2 grid gap-2 sm:grid-cols-3">
                  {data.combos.map((c) => (
                    <li key={c.slug}><Link href={`/combo/${c.slug}/`} className="block rounded-lg border p-3 text-sm hover:border-primary">
                      <span className="font-medium">{c.name}</span>
                      <span className="mt-1 block text-muted-foreground">{formatNumber(c.systemCapacityKwp, 2)} kWp · {c.phase} pha</span>
                    </Link></li>
                  ))}
                </ul>
              </div>
            )}

            <div className="rounded-2xl border bg-card p-5 md:p-6">
              {!showLead ? (
                <Button onClick={() => setShowLead(true)} className="h-12 w-full bg-cta text-base text-cta-foreground hover:bg-cta/90">
                  Nhận tư vấn phương án điện mặt trời phù hợp
                </Button>
              ) : (
                <>
                  <h3 className="text-lg font-bold">Nhận tư vấn phương án điện mặt trời phù hợp</h3>
                  <p className="mt-1 text-sm text-muted-foreground">Kết quả tính toán sẽ được gửi kèm để chuyên viên tư vấn nhanh hơn.</p>
                  <LeadForm className="mt-5" provinces={provinces} consentText={consentText} sourceType="calculator"
                    defaultProvince={input?.provinceSlug} defaultNeed={input ? NEED_BY_CUSTOMER[input.customerType] : undefined}
                    defaultMonthlyBill={input?.monthlyBill} defaultRoofArea={input?.roofArea}
                    calculator={input ? { input: { ...input }, result: { ...r } } : null} />
                </>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

function Stat({ label, value, note, highlight }: { label: string; value: string; note?: string; highlight?: boolean }) {
  return (
    <div className={`rounded-xl border p-4 ${highlight ? "border-primary/40 bg-primary/5" : "bg-card"}`}>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className={`mt-1 text-xl font-bold ${highlight ? "text-primary" : ""}`}>{value}</dd>
      {note && <dd className="mt-1 text-xs text-muted-foreground">{note}</dd>}
    </div>
  );
}
