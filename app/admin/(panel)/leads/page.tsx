import Link from "next/link";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Pagination } from "@/components/shared/pagination";
import { RetryAllButton } from "./retry-all-button";
import { requireStaff } from "@/lib/admin/auth";
import { ADMIN_PAGE_SIZE } from "@/lib/admin/data";
import { filterQuery, leadQuery, parseLeadFilters } from "@/lib/admin/leads";
import { getProvinces } from "@/lib/data/directory";
import { LEAD_NEEDS, LEAD_SOURCE_LABELS, LEAD_STATUS_LABELS } from "@/lib/utils/labels";
import { formatDateTime } from "@/lib/utils/format";
import { spPage } from "@/lib/utils/search-params";

export const instant = false;
const sel = "h-10 rounded-md border bg-background px-3 text-sm";
const SYNC_LABEL: Record<string, string> = { pending: "Chờ", success: "Đã gửi", failed: "Lỗi", skipped: "Bỏ qua" };

export default async function LeadsPage({ searchParams }: PageProps<"/admin/leads">) {
  const staff = await requireStaff(["super_admin", "sales"]);
  const p = await searchParams;
  const f = parseLeadFilters(p);
  const page = spPage(p);
  const from = (page - 1) * ADMIN_PAGE_SIZE;
  const select = `id, lead_code, full_name, phone, need, status, source_type, sync_status, created_at, province:provinces${f.province ? "!inner" : ""}(name, slug)`;
  const [{ data, count, error }, provinces] = await Promise.all([
    leadQuery(staff, f, select, true).range(from, from + ADMIN_PAGE_SIZE - 1),
    getProvinces(),
  ]);
  const rows = (data ?? []) as unknown as { id: string; lead_code: string; full_name: string; phone: string; need: string; status: string; source_type: string; sync_status: string; created_at: string; province: { name: string } | null }[];
  const qs = filterQuery(f);
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Leads <span className="text-base font-normal text-muted-foreground">({count ?? 0})</span></h1>
        <div className="flex gap-2">
          {staff.role === "super_admin" && <RetryAllButton />}
          <Button asChild variant="outline"><a href={`/admin/leads/xuat-csv/${qs ? `?${qs}` : ""}`}><Download /> Xuất CSV</a></Button>
        </div>
      </div>
      <form method="get" className="grid gap-2 rounded-xl border bg-card p-4 sm:grid-cols-3 lg:grid-cols-5">
        <input name="q" defaultValue={f.q} placeholder="Tên, SĐT, mã Lead" className={sel} />
        <select name="trang-thai" defaultValue={f.status ?? ""} className={sel}><option value="">Mọi trạng thái</option>{Object.entries(LEAD_STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <select name="nguon" defaultValue={f.source ?? ""} className={sel}><option value="">Mọi nguồn</option>{Object.entries(LEAD_SOURCE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <select name="nhu-cau" defaultValue={f.need ?? ""} className={sel}><option value="">Mọi nhu cầu</option>{Object.entries(LEAD_NEEDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <select name="tinh" defaultValue={f.province ?? ""} className={sel}><option value="">Mọi tỉnh</option>{provinces.map((pv) => <option key={pv.slug} value={pv.slug}>{pv.name}</option>)}</select>
        <select name="dong-bo" defaultValue={f.sync ?? ""} className={sel}><option value="">Mọi trạng thái đồng bộ</option>{Object.entries(SYNC_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <label className="flex items-center gap-2 text-sm">Từ <input type="date" name="tu-ngay" defaultValue={f.from} className={sel} /></label>
        <label className="flex items-center gap-2 text-sm">Đến <input type="date" name="den-ngay" defaultValue={f.to} className={sel} /></label>
        <div className="flex gap-2"><Button type="submit">Lọc</Button><Button asChild variant="ghost"><Link href="/admin/leads/">Xóa</Link></Button></div>
      </form>
      {error && <p role="alert" className="text-destructive">Lỗi: {error.message}</p>}
      <div className="overflow-x-auto rounded-xl border bg-card">
        <table className="w-full min-w-[800px] text-sm">
          <thead className="bg-surface text-left"><tr>{["Mã", "Khách hàng", "Tỉnh", "Nhu cầu", "Nguồn", "Trạng thái", "Đồng bộ", "Thời gian"].map((h) => <th key={h} scope="col" className="p-3 font-medium">{h}</th>)}</tr></thead>
          <tbody>
            {rows.map((l) => (
              <tr key={l.id} className="border-t hover:bg-muted/40">
                <td className="p-3"><Link href={`/admin/leads/${l.id}/`} className="font-medium text-primary hover:underline">{l.lead_code}</Link></td>
                <td className="p-3">{l.full_name}<br /><span className="text-xs text-muted-foreground">{l.phone}</span></td>
                <td className="p-3">{l.province?.name ?? "–"}</td>
                <td className="p-3">{LEAD_NEEDS[l.need as keyof typeof LEAD_NEEDS] ?? l.need}</td>
                <td className="p-3">{LEAD_SOURCE_LABELS[l.source_type] ?? l.source_type}</td>
                <td className="p-3"><Badge variant="outline">{LEAD_STATUS_LABELS[l.status as keyof typeof LEAD_STATUS_LABELS] ?? l.status}</Badge></td>
                <td className={`p-3 ${l.sync_status === "failed" ? "text-destructive" : ""}`}>{SYNC_LABEL[l.sync_status] ?? l.sync_status}</td>
                <td className="p-3 whitespace-nowrap">{formatDateTime(l.created_at)}</td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={8} className="p-6 text-center text-muted-foreground">Không có Lead</td></tr>}
          </tbody>
        </table>
      </div>
      <Pagination page={page} totalPages={Math.max(1, Math.ceil((count ?? 0) / ADMIN_PAGE_SIZE))}
        buildHref={(pg) => `/admin/leads/?${[qs, pg > 1 ? `trang=${pg}` : ""].filter(Boolean).join("&")}`} />
    </div>
  );
}
