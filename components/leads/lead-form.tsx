"use client";
import Link from "next/link";
import { useId, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { leadFormSchema, type LeadFormValues } from "@/lib/validation/lead";
import { LEAD_NEEDS, type LeadNeed } from "@/lib/utils/labels";
import { track } from "@/lib/analytics/track";
import { readAttribution } from "@/components/analytics/utm-capture";
import { cn } from "@/lib/utils";
import type { Province } from "@/types/domain";

type SourceType = "home" | "calculator" | "product" | "combo" | "contractor" | "blog" | "consultation" | "other";

export interface LeadFormProps {
  provinces: Province[];
  sourceType: SourceType;
  consentText: string;
  defaultNeed?: LeadNeed;
  defaultProvince?: string;
  defaultMonthlyBill?: number;
  defaultRoofArea?: number;
  interestedProductSlug?: string;
  interestedComboSlug?: string;
  interestedContractorSlug?: string;
  calculator?: { input: Record<string, unknown>; result: Record<string, unknown> } | null;
  showOptional?: boolean;
  submitLabel?: string;
  className?: string;
}

const selectClass = "h-11 w-full rounded-md border border-input bg-background px-3 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive md:text-sm";

export function LeadForm(props: LeadFormProps) {
  const { provinces, sourceType, consentText, showOptional = true } = props;
  // id cho phần tử DOM (ổn định giữa server/client)
  const uid = useId().replace(/:/g, "");
  // UUID chống ghi trùng: sinh một lần khi người dùng bắt đầu điền, giữ nguyên khi gửi lại
  const dedupeId = useRef<string | null>(null);
  const startedAt = useRef<number>(0);
  const started = useRef(false);
  const [status, setStatus] = useState<{ kind: "idle" } | { kind: "error"; message: string } | { kind: "success"; code: string }>({ kind: "idle" });

  const form = useForm<LeadFormValues, unknown, z.output<typeof leadFormSchema>>({
    resolver: zodResolver(leadFormSchema),
    defaultValues: {
      fullName: "", phone: "", provinceSlug: props.defaultProvince ?? "", need: props.defaultNeed ?? ("" as LeadNeed),
      consent: false, email: "", message: "",
      monthlyBill: props.defaultMonthlyBill ?? undefined, roofArea: props.defaultRoofArea ?? undefined,
    },
  });
  const { register, handleSubmit, formState: { errors, isSubmitting } } = form;

  const onFirstInteraction = () => {
    if (started.current) return;
    started.current = true;
    startedAt.current = Date.now();
    dedupeId.current = crypto.randomUUID();
    track("lead_form_start", { source_type: sourceType });
  };

  const submitValues = async (values: z.output<typeof leadFormSchema>) => {
    setStatus({ kind: "idle" });
    const attr = readAttribution();
    const honeypot = (document.getElementById(`hp-${uid}`) as HTMLInputElement | null)?.value ?? "";
    try {
      const res = await fetch("/api/leads/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...values, submissionId: (dedupeId.current ??= crypto.randomUUID()), sourceType,
          sourcePage: window.location.pathname, referrer: attr.referrer ?? null,
          utmSource: attr.utmSource ?? null, utmMedium: attr.utmMedium ?? null, utmCampaign: attr.utmCampaign ?? null,
          utmTerm: attr.utmTerm ?? null, utmContent: attr.utmContent ?? null,
          interestedProductSlug: props.interestedProductSlug ?? null, interestedComboSlug: props.interestedComboSlug ?? null,
          interestedContractorSlug: props.interestedContractorSlug ?? null, calculator: props.calculator ?? null,
          website: honeypot, elapsedMs: startedAt.current ? Date.now() - startedAt.current : 0,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStatus({ kind: "error", message: data.error ?? "Chưa gửi được yêu cầu. Vui lòng thử lại sau ít phút." });
        return;
      }
      track("generate_lead", { source_type: sourceType, need: values.need, province: values.provinceSlug });
      setStatus({ kind: "success", code: data.leadCode });
    } catch {
      setStatus({ kind: "error", message: "Không kết nối được máy chủ. Vui lòng kiểm tra mạng và thử lại." });
    }
  };
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => handleSubmit(submitValues)(e);

  if (status.kind === "success") {
    return (
      <div role="status" className={cn("rounded-xl border border-primary/30 bg-accent p-6 text-center", props.className)}>
        <CheckCircle2 className="mx-auto size-12 text-primary" aria-hidden />
        <p className="mt-3 text-lg font-semibold">Đã nhận yêu cầu tư vấn</p>
        {status.code && <p className="mt-1 text-sm">Mã yêu cầu của bạn: <strong>{status.code}</strong></p>}
        <p className="mt-2 text-sm text-muted-foreground">Chúng tôi sẽ liên hệ qua số điện thoại bạn đã cung cấp trong giờ làm việc.</p>
      </div>
    );
  }

  const field = (name: keyof LeadFormValues) => ({ "aria-invalid": errors[name] ? true : undefined, "aria-describedby": errors[name] ? `${uid}-${name}-err` : undefined });
  const err = (name: keyof LeadFormValues) =>
    errors[name] ? <p id={`${uid}-${name}-err`} className="text-sm text-destructive">{String(errors[name]?.message)}</p> : null;

  return (
    <form onSubmit={onSubmit} onFocus={onFirstInteraction} noValidate className={cn("space-y-4", props.className)}>
      {/* Honeypot: người dùng thật không thấy trường này */}
      <div aria-hidden className="absolute left-[-9999px] h-0 w-0 overflow-hidden">
        <label htmlFor={`hp-${uid}`}>Website</label>
        <input id={`hp-${uid}`} name="website" tabIndex={-1} autoComplete="off" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor={`${uid}-name`}>Họ tên <span className="text-destructive">*</span></Label>
          <Input id={`${uid}-name`} autoComplete="name" className="h-11" {...register("fullName")} {...field("fullName")} />
          {err("fullName")}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${uid}-phone`}>Số điện thoại <span className="text-destructive">*</span></Label>
          <Input id={`${uid}-phone`} type="tel" inputMode="tel" autoComplete="tel" className="h-11" {...register("phone")} {...field("phone")} />
          {err("phone")}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${uid}-prov`}>Tỉnh/thành <span className="text-destructive">*</span></Label>
          <select id={`${uid}-prov`} className={selectClass} {...register("provinceSlug")} {...field("provinceSlug")}>
            <option value="">Chọn tỉnh/thành</option>
            {provinces.map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}
          </select>
          {err("provinceSlug")}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${uid}-need`}>Nhu cầu <span className="text-destructive">*</span></Label>
          <select id={`${uid}-need`} className={selectClass} {...register("need")} {...field("need")}>
            <option value="">Chọn nhu cầu</option>
            {Object.entries(LEAD_NEEDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          {err("need")}
        </div>
      </div>

      {showOptional && (
        <details className="group rounded-lg border bg-surface px-4 py-3">
          <summary className="cursor-pointer text-sm font-medium">Thêm thông tin (không bắt buộc)</summary>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor={`${uid}-email`}>Email</Label>
              <Input id={`${uid}-email`} type="email" autoComplete="email" className="h-11" {...register("email")} {...field("email")} />
              {err("email")}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`${uid}-bill`}>Tiền điện mỗi tháng (đ)</Label>
              <Input id={`${uid}-bill`} inputMode="numeric" className="h-11" {...register("monthlyBill")} {...field("monthlyBill")} />
              {err("monthlyBill")}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`${uid}-roof`}>Diện tích mái (m²)</Label>
              <Input id={`${uid}-roof`} inputMode="decimal" className="h-11" {...register("roofArea")} {...field("roofArea")} />
              {err("roofArea")}
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor={`${uid}-msg`}>Ghi chú</Label>
              <Textarea id={`${uid}-msg`} rows={3} {...register("message")} {...field("message")} />
              {err("message")}
            </div>
          </div>
        </details>
      )}

      <div className="space-y-1.5">
        <label className="flex items-start gap-3 text-sm leading-6">
          <input type="checkbox" className="mt-1 size-4 accent-[var(--primary)]" {...register("consent")} {...field("consent")} />
          <span>{consentText} <Link href="/chinh-sach-bao-mat/" className="text-secondary underline" target="_blank">Xem chính sách</Link>. <span className="text-destructive">*</span></span>
        </label>
        {err("consent")}
      </div>

      {status.kind === "error" && <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{status.message}</p>}

      <Button type="submit" disabled={isSubmitting} className="h-12 w-full bg-cta text-base text-cta-foreground hover:bg-cta/90">
        {isSubmitting ? <><Loader2 className="animate-spin" /> Đang gửi…</> : props.submitLabel ?? "Gửi yêu cầu tư vấn"}
      </Button>
    </form>
  );
}
