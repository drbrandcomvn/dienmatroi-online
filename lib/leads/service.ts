import "server-only";
import { createServiceClient } from "@/lib/supabase/service";
import { SITE_URL } from "@/lib/env";
import { LEAD_NEEDS, type LeadNeed } from "@/lib/utils/labels";
import type { LeadSubmission } from "@/lib/validation/lead";
import type { MakeLeadPayload } from "./payload";
import { nextRetryAt, sign } from "./sync-core";

const NEED_TO_CUSTOMER: Partial<Record<LeadNeed, string>> = { household: "household", rental: "rental", business: "business", factory: "factory" };
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);

async function idBySlug(table: "provinces" | "products" | "combos" | "contractors", slug: string | null | undefined) {
  if (!slug) return null;
  const q = createServiceClient().from(table).select("id").eq("slug", slug);
  const { data } = await (table === "provinces" ? q : q.eq("status", "published")).maybeSingle();
  return (data?.id as string | undefined) ?? null;
}

export type CreateLeadResult = { ok: true; leadId: string; leadCode: string; duplicate: boolean } | { ok: false; error: string; status: number };

/** Ghi Lead bằng service role sau khi đã validate. Gửi lại cùng submissionId → trả Lead cũ (idempotent). */
export async function createLead(s: LeadSubmission, consentText: string): Promise<CreateLeadResult> {
  const sb = createServiceClient();
  const existing = await sb.from("leads").select("id, lead_code").eq("submission_id", s.submissionId).maybeSingle();
  if (existing.data) return { ok: true, leadId: existing.data.id, leadCode: existing.data.lead_code, duplicate: true };

  const [provinceId, productId, comboId, contractorId] = await Promise.all([
    idBySlug("provinces", s.provinceSlug), idBySlug("products", s.interestedProductSlug),
    idBySlug("combos", s.interestedComboSlug), idBySlug("contractors", s.interestedContractorSlug),
  ]);
  if (!provinceId) return { ok: false, error: "Tỉnh/thành không hợp lệ", status: 422 };

  const calcIn = s.calculator?.input ?? {};
  const calcOut = s.calculator?.result ?? {};
  const row = {
    submission_id: s.submissionId,
    full_name: s.fullName, phone: s.phone, email: s.email || null,
    province_id: provinceId,
    customer_type: NEED_TO_CUSTOMER[s.need] ?? (typeof calcIn.customerType === "string" ? calcIn.customerType : null),
    need: s.need,
    monthly_bill: s.monthlyBill ?? num(calcIn.monthlyBill),
    monthly_consumption: num(calcOut.monthlyConsumptionKwh),
    roof_area: s.roofArea ?? num(calcIn.roofArea),
    system_type: typeof calcOut.effectiveSystemType === "string" ? calcOut.effectiveSystemType : null,
    battery_interest: typeof calcIn.battery === "string" ? calcIn.battery : null,
    estimated_capacity: num(calcOut.recommendedKwp),
    calculator_result: s.calculator ?? null,
    interested_product_id: productId, interested_combo_id: comboId, interested_contractor_id: contractorId,
    message: s.message || null,
    source_page: s.sourcePage ?? null, source_type: s.sourceType,
    utm_source: s.utmSource ?? null, utm_medium: s.utmMedium ?? null, utm_campaign: s.utmCampaign ?? null,
    utm_term: s.utmTerm ?? null, utm_content: s.utmContent ?? null, referrer: s.referrer ?? null,
    consent: true, consent_at: new Date().toISOString(), consent_text: consentText,
    sync_status: process.env.MAKE_LEAD_WEBHOOK_URL ? "pending" : "skipped",
  };
  const ins = await sb.from("leads").insert(row).select("id, lead_code").single();
  if (ins.error) {
    // Hai request trùng submissionId chạy song song: bản ghi kia đã thắng
    if (ins.error.code === "23505") {
      const again = await sb.from("leads").select("id, lead_code").eq("submission_id", s.submissionId).maybeSingle();
      if (again.data) return { ok: true, leadId: again.data.id, leadCode: again.data.lead_code, duplicate: true };
    }
    console.error("[leads.insert]", ins.error.code, ins.error.message);
    return { ok: false, error: "Chưa lưu được yêu cầu. Vui lòng thử lại.", status: 500 };
  }
  return { ok: true, leadId: ins.data.id, leadCode: ins.data.lead_code, duplicate: false };
}

/* eslint-disable @typescript-eslint/no-explicit-any */
async function buildPayload(leadId: string): Promise<MakeLeadPayload | null> {
  const { data: l } = await createServiceClient().from("leads")
    .select("*, province:provinces(name), product:products(name), combo:combos(name), contractor:contractors(company_name)")
    .eq("id", leadId).maybeSingle<any>();
  if (!l) return null;
  return {
    event: "lead.created",
    lead_code: l.lead_code, created_at: l.created_at,
    full_name: l.full_name, phone: l.phone, email: l.email,
    province: l.province?.name ?? null,
    need: l.need, need_label: LEAD_NEEDS[l.need as LeadNeed] ?? l.need,
    customer_type: l.customer_type,
    monthly_bill: l.monthly_bill === null ? null : Number(l.monthly_bill),
    roof_area: l.roof_area === null ? null : Number(l.roof_area),
    estimated_capacity_kwp: l.estimated_capacity === null ? null : Number(l.estimated_capacity),
    estimated_monthly_saving: num(l.calculator_result?.result?.monthlySaving),
    interested_product: l.product?.name ?? null, interested_combo: l.combo?.name ?? null, interested_contractor: l.contractor?.company_name ?? null,
    message: l.message, source_type: l.source_type, source_page: l.source_page,
    utm_source: l.utm_source, utm_medium: l.utm_medium, utm_campaign: l.utm_campaign,
    admin_url: `${SITE_URL}/admin/leads/${l.id}/`,
  };
}

/** Gửi một Lead tới Make.com, ghi lead_sync_logs và cập nhật leads.sync_status. Không bao giờ ném lỗi. */
export async function syncLead(leadId: string): Promise<"success" | "failed" | "skipped"> {
  const url = process.env.MAKE_LEAD_WEBHOOK_URL;
  const sb = createServiceClient();
  if (!url) {
    await sb.from("leads").update({ sync_status: "skipped" }).eq("id", leadId);
    return "skipped";
  }
  const { data: log } = await sb.from("lead_sync_logs").select("attempts").eq("lead_id", leadId).eq("destination", "make").maybeSingle();
  const attempts = (log?.attempts ?? 0) + 1;
  let status: "success" | "failed" = "failed";
  let code: number | null = null;
  let error: string | null = null;
  try {
    const payload = await buildPayload(leadId);
    if (!payload) return "failed";
    const body = JSON.stringify(payload);
    const headers: Record<string, string> = { "Content-Type": "application/json", "x-dmt-event": payload.event };
    if (process.env.MAKE_WEBHOOK_SECRET) headers["x-dmt-signature"] = sign(body, process.env.MAKE_WEBHOOK_SECRET);
    const res = await fetch(url, { method: "POST", headers, body, signal: AbortSignal.timeout(10_000) });
    code = res.status;
    if (res.ok) status = "success";
    else error = (await res.text().catch(() => "")).slice(0, 500) || `HTTP ${res.status}`;
  } catch (e) {
    error = e instanceof Error ? e.message.slice(0, 500) : "Lỗi không xác định";
  }
  const now = new Date();
  await sb.from("lead_sync_logs").upsert({
    lead_id: leadId, destination: "make", status, response_code: code, error_message: error, attempts,
    next_retry_at: status === "failed" ? nextRetryAt(attempts, now.getTime())?.toISOString() ?? null : null,
    synced_at: status === "success" ? now.toISOString() : null,
  }, { onConflict: "lead_id,destination" });
  await sb.from("leads").update({ sync_status: status }).eq("id", leadId);
  if (status === "failed") console.error("[lead-sync]", leadId, code, error);
  return status;
}

/** Thử lại các Lead đến hạn. Gọi từ cron, nút Admin và cơ hội sau mỗi Lead mới. */
export async function retryDueSyncs(limit = 10): Promise<{ processed: number; success: number }> {
  if (!process.env.MAKE_LEAD_WEBHOOK_URL) return { processed: 0, success: 0 };
  const { data } = await createServiceClient().from("lead_sync_logs").select("lead_id")
    .eq("destination", "make").eq("status", "failed").not("next_retry_at", "is", null)
    .lte("next_retry_at", new Date().toISOString()).order("next_retry_at").limit(limit);
  let success = 0;
  for (const r of data ?? []) if ((await syncLead(r.lead_id)) === "success") success++;
  return { processed: data?.length ?? 0, success };
}
