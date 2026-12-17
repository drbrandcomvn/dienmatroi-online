import Link from "next/link";
import { notFound } from "next/navigation";
import { Link2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/shared/pagination";
import { requireStaff } from "@/lib/admin/auth";
import { getResource } from "@/lib/admin/resources";
import { ADMIN_PAGE_SIZE } from "@/lib/admin/data";
import { sp, spPage } from "@/lib/utils/search-params";
import { formatDateTime } from "@/lib/utils/format";

export const instant = false;

const STATUS_LABEL: Record<string, string> = { draft: "Nháp", review: "Chờ duyệt", published: "Đã xuất bản", archived: "Lưu trữ" };

function cell(v: unknown): string {
  if (v === null || v === undefined || v === "") return "–";
  if (typeof v === "boolean") return v ? "Có" : "Không";
  if (typeof v === "string" && /^\d{4}-\d{2}-\d{2}T/.test(v)) return formatDateTime(v);
  if (typeof v === "string" && STATUS_LABEL[v]) return STATUS_LABEL[v];
  return typeof v === "object" ? JSON.stringify(v).slice(0, 60) : String(v);
}

export default async function ResourceList({ params, searchParams }: PageProps<"/admin/[resource]">) {
  const { resource } = await params;
  const r = getResource(resource);
  if (!r) notFound();
  const staff = await requireStaff(r.roles);
  const p = await searchParams;
  const q = sp(p, "q", 80)?.replace(/[%,()]/g, " ").trim();
  const status = sp(p, "trang-thai");
  const page = spPage(p);
  let query = staff.supabase.from(r.table).select("*", { count: "exact" });
  if (q && r.searchColumns.length) query = query.or(r.searchColumns.map((c) => `${c}.ilike.%${q}%`).join(","));
  if (status && r.hasStatus) query = query.eq("status", status);
  const from = (page - 1) * ADMIN_PAGE_SIZE;
  const { data, count, error } = await query.order(r.orderBy.column, { ascending: r.orderBy.ascending }).range(from, from + ADMIN_PAGE_SIZE - 1);
  const rows = (data ?? []) as Record<string, unknown>[];
  const labelOf = (name: string) => r.fields.find((f) => f.name === name)?.label ?? name;
  const totalPages = Math.max(1, Math.ceil((count ?? 0) / ADMIN_PAGE_SIZE));
  const qs = (pg: number) => {
    const u = new URLSearchParams();
    if (q) u.set("q", q);
    if (status) u.set("trang-thai", status);
    if (pg > 1) u.set("trang", String(pg));
    const s = u.toString();
    return `/admin/${r.key}/${s ? `?${s}` : ""}`;
  };
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{r.label} <span className="text-base font-normal text-muted-foreground">({count ?? 0})</span></h1>
        <div className="flex flex-wrap gap-2">
          {r.key === "san-pham" && <Button asChild variant="outline"><Link href="/admin/nhap-san-pham/"><Link2 /> Nhập từ link hãng</Link></Button>}
          {r.key !== "cai-dat" && <Button asChild><Link href={`/admin/${r.key}/moi/`}><Plus /> Thêm {r.singular}</Link></Button>}
        </div>
      </div>
      {sp(p, "xoa") && <p role="status" className="rounded-md bg-accent p-3 text-sm">Đã xóa.</p>}
      <form className="flex flex-wrap gap-2" method="get">
        {r.searchColumns.length > 0 && <input name="q" defaultValue={q} placeholder="Tìm kiếm…" className="h-10 w-64 rounded-md border bg-background px-3 text-sm" />}
        {r.hasStatus && (
          <select name="trang-thai" defaultValue={status ?? ""} className="h-10 rounded-md border bg-background px-3 text-sm">
            <option value="">Mọi trạng thái</option>
            {Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        )}
        {(r.searchColumns.length > 0 || r.hasStatus) && <Button type="submit" variant="outline">Lọc</Button>}
      </form>
      {error && <p role="alert" className="text-destructive">Lỗi tải dữ liệu: {error.message}</p>}
      <div className="overflow-x-auto rounded-xl border bg-card">
        <table className="w-full text-sm">
          <thead className="bg-surface text-left"><tr>{r.thumbColumn && <th scope="col" className="w-16 p-3 font-medium">Ảnh</th>}{r.listColumns.map((c) => <th key={c} scope="col" className="p-3 font-medium">{labelOf(c)}</th>)}<th className="p-3" /></tr></thead>
          <tbody>
            {rows.map((row) => (
              <tr key={String(row.id)} className="border-t hover:bg-muted/40">
                {r.thumbColumn && (
                  <td className="p-2">
                    {typeof row[r.thumbColumn] === "string" && row[r.thumbColumn]
                      // eslint-disable-next-line @next/next/no-img-element -- ảnh thu nhỏ trong Admin
                      ? <img src={String(row[r.thumbColumn])} alt="" loading="lazy" className="size-12 rounded border bg-muted object-contain" />
                      : <span className="flex size-12 items-center justify-center rounded border bg-muted text-[10px] text-muted-foreground">Chưa có</span>}
                  </td>
                )}
                {r.listColumns.map((c, i) => (
                  <td key={c} className="max-w-xs truncate p-3">{i === 0 ? <Link href={`/admin/${r.key}/${row.id}/`} className="font-medium text-primary hover:underline">{cell(row[c])}</Link> : cell(row[c])}</td>
                ))}
                <td className="p-3 text-right">{r.publicPath?.(row) && <Link href={r.publicPath(row)!} target="_blank" className="text-xs text-muted-foreground hover:underline">Xem</Link>}</td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={r.listColumns.length + (r.thumbColumn ? 2 : 1)} className="p-6 text-center text-muted-foreground">Chưa có dữ liệu</td></tr>}
          </tbody>
        </table>
      </div>
      <Pagination page={page} totalPages={totalPages} buildHref={qs} />
    </div>
  );
}
