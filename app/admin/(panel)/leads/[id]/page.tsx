import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/admin/auth";
import { LEAD_NEEDS, LEAD_SOURCE_LABELS } from "@/lib/utils/labels";
import { formatDateTime, formatNumber, formatVnd } from "@/lib/utils/format";
import { updateLead } from "../../../actions";
import { LeadUpdateForm, RetrySyncButton } from "./lead-update-form";

export const instant = false;

/* eslint-disable @typescript-eslint/no-explicit-any */
export default async function LeadDetail({ params }: PageProps<"/admin/leads/[id]">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const staff = await requireStaff(["super_admin", "sales"]);
  const { data: l } = await staff.supabase.from("leads")
    .select("*, province:provinces(name), product:products(name, slug), combo:combos(name, slug), contractor:contractors(company_name, slug)")
    .eq("id", id).maybeSingle<any>();
  if (!l) notFound();
  const isAdmin = staff.role === "super_admin";
  const [logs, staffList] = await Promise.all([
    isAdmin ? staff.supabase.from("lead_sync_logs").select("*").eq("lead_id", id) : Promise.resolve({ data: [] as any[] }),
    isAdmin ? staff.supabase.from("profiles").select("id, full_name, email, role").in("role", ["super_admin", "sales"]).eq("is_active", true) : Promise.resolve({ data: [] as any[] }),
  ]);
  const calc = l.calculator_result?.result;
  const rows: [string, React.ReactNode][] = [
    ["Họ tên", l.full_name], ["Điện thoại", <a key="p" href={`tel:${l.phone}`} className="text-primary">{l.phone}</a>], ["Email", l.email ?? "–"],
    ["Tỉnh/thành", l.province?.name ?? "–"], ["Nhu cầu", LEAD_NEEDS[l.need as keyof typeof LEAD_NEEDS] ?? l.need],
    ["Tiền điện/tháng", l.monthly_bill ? formatVnd(Number(l.monthly_bill)) : "–"], ["Diện tích mái", l.roof_area ? `${formatNumber(Number(l.roof_area))} m²` : "–"],
    ["Công suất ước tính", l.estimated_capacity ? `${formatNumber(Number(l.estimated_capacity), 2)} kWp` : "–"],
    ["Sản phẩm quan tâm", l.product ? <Link key="pr" href={`/san-pham/${l.product.slug}/`} target="_blank" className="text-primary">{l.product.name}</Link> : "–"],
    ["Combo quan tâm", l.combo ? <Link key="cb" href={`/combo/${l.combo.slug}/`} target="_blank" className="text-primary">{l.combo.name}</Link> : "–"],
    ["Nhà thầu quan tâm", l.contractor ? <Link key="ct" href={`/nha-thau/${l.contractor.slug}/`} target="_blank" className="text-primary">{l.contractor.company_name}</Link> : "–"],
    ["Lời nhắn", l.message ?? "–"],
    ["Nguồn", `${LEAD_SOURCE_LABELS[l.source_type] ?? l.source_type} · ${l.source_page ?? ""}`],
    ["UTM", [l.utm_source, l.utm_medium, l.utm_campaign, l.utm_term, l.utm_content].filter(Boolean).join(" / ") || "–"],
    ["Referrer", l.referrer ?? "–"],
    ["Đồng ý xử lý dữ liệu", `${formatDateTime(l.consent_at)}: “${l.consent_text}”`],
  ];
  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <Link href="/admin/leads/" className="text-sm text-muted-foreground hover:underline">← Leads</Link>
      <h1 className="text-2xl font-bold">{l.lead_code} <span className="text-base font-normal text-muted-foreground">{formatDateTime(l.created_at)}</span></h1>
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <dl className="grid gap-x-6 gap-y-3 rounded-xl border bg-card p-5 text-sm sm:grid-cols-[180px_1fr]">
            {rows.map(([k, v]) => (<div key={k} className="contents"><dt className="text-muted-foreground">{k}</dt><dd className="break-words">{v}</dd></div>))}
          </dl>
          {calc && (
            <section className="rounded-xl border bg-card p-5 text-sm">
              <h2 className="font-semibold">Kết quả công cụ tính</h2>
              <ul className="mt-2 grid gap-1 sm:grid-cols-2">
                <li>Công suất: {formatNumber(calc.recommendedKwp, 2)} kWp</li><li>Sản lượng: {formatNumber(calc.monthlyProductionKwh)} kWh/tháng</li>
                <li>Tiết kiệm: {formatVnd(calc.monthlySaving)}/tháng</li><li>Đầu tư: {calc.investment ? formatVnd(calc.investment) : "–"}</li>
                <li>Hoàn vốn: {calc.paybackYears ? `${calc.paybackYears} năm` : "–"}</li><li>Loại hệ: {calc.effectiveSystemType}</li>
              </ul>
            </section>
          )}
          {isAdmin && (
            <section className="space-y-3 rounded-xl border bg-card p-5 text-sm">
              <div className="flex items-center justify-between"><h2 className="font-semibold">Đồng bộ Make.com: {l.sync_status}</h2><RetrySyncButton leadId={l.id} /></div>
              {(logs.data ?? []).map((g: any) => (
                <p key={g.id} className="text-muted-foreground">Lần thử: {g.attempts} · Mã: {g.response_code ?? "–"} · {g.synced_at ? `Thành công ${formatDateTime(g.synced_at)}` : g.error_message ?? ""}
                  {g.next_retry_at && ` · Thử lại lúc ${formatDateTime(g.next_retry_at)}`}</p>
              ))}
            </section>
          )}
        </div>
        <LeadUpdateForm action={updateLead.bind(null, l.id)} status={l.status} notes={l.notes} assignedTo={l.assigned_to} canAssign={isAdmin}
          staffOptions={(staffList.data ?? []).map((s: any) => ({ value: s.id, label: s.full_name || s.email }))} />
      </div>
    </div>
  );
}
