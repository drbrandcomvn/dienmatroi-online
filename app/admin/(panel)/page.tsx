import Link from "next/link";
import { requireStaff } from "@/lib/admin/auth";
import { LEAD_NEEDS, LEAD_SOURCE_LABELS, LEAD_STATUS_LABELS } from "@/lib/utils/labels";
import { formatNumber } from "@/lib/utils/format";

export const instant = false;

interface Stats {
  total: number; today: number; by_month: { month: string; count: number }[];
  by_source: Record<string, number>; by_province: { name: string; count: number }[];
  by_need: Record<string, number>; by_status: Record<string, number>; sync: Record<string, number>;
}

function Bars({ title, rows }: { title: string; rows: [string, number][] }) {
  const max = Math.max(1, ...rows.map(([, v]) => v));
  return (
    <section className="rounded-xl border bg-card p-5">
      <h2 className="font-semibold">{title}</h2>
      {rows.length === 0 ? <p className="mt-3 text-sm text-muted-foreground">Chưa có dữ liệu</p> : (
        <ul className="mt-3 space-y-2 text-sm">
          {rows.map(([k, v]) => (
            <li key={k} className="grid grid-cols-[minmax(0,1fr)_2fr_auto] items-center gap-3">
              <span className="truncate">{k}</span>
              <span className="h-2 rounded bg-muted"><span className="block h-2 rounded bg-primary" style={{ width: `${(v / max) * 100}%` }} /></span>
              <span className="tabular-nums">{formatNumber(v)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default async function Dashboard({ searchParams }: PageProps<"/admin">) {
  const staff = await requireStaff();
  const denied = (await searchParams).loi === "khong-co-quyen";
  const header = (
    <>
      <h1 className="text-2xl font-bold">Dashboard</h1>
      {denied && <p role="alert" className="mt-3 rounded-md bg-destructive/10 p-3 text-sm text-destructive">Bạn không có quyền truy cập trang vừa mở.</p>}
    </>
  );
  if (staff.role !== "super_admin") {
    const { count } = staff.role === "sales"
      ? await staff.supabase.from("leads").select("id", { count: "exact", head: true }).eq("status", "new")
      : { count: null };
    return (
      <div className="space-y-6">
        {header}
        {staff.role === "sales"
          ? <p>Bạn có <strong>{count ?? 0}</strong> Lead mới được phân công. <Link href="/admin/leads/" className="text-primary underline">Xem Leads</Link></p>
          : <p>Chọn mục nội dung ở menu bên trái để biên tập.</p>}
      </div>
    );
  }
  const { data, error } = await staff.supabase.rpc("lead_stats");
  const s = data as Stats | null;
  if (error || !s) return <div>{header}<p className="mt-4 text-destructive">Không tải được thống kê.</p></div>;
  const entries = (o: Record<string, number>, labels: Record<string, string> = {}) =>
    Object.entries(o).map(([k, v]) => [labels[k] ?? k, v] as [string, number]).sort((a, b) => b[1] - a[1]);
  return (
    <div className="space-y-6">
      {header}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[["Tổng Lead", s.total], ["Hôm nay", s.today], ["Đồng bộ lỗi", s.sync.failed ?? 0], ["Chờ đồng bộ", s.sync.pending ?? 0]].map(([k, v]) => (
          <div key={k} className="rounded-xl border bg-card p-5"><p className="text-sm text-muted-foreground">{k}</p><p className="mt-1 text-3xl font-bold tabular-nums">{formatNumber(Number(v))}</p></div>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Bars title="Lead theo tháng" rows={s.by_month.map((m) => [m.month, m.count])} />
        <Bars title="Theo nguồn" rows={entries(s.by_source, LEAD_SOURCE_LABELS)} />
        <Bars title="Theo tỉnh/thành (top 10)" rows={s.by_province.map((p) => [p.name, p.count])} />
        <Bars title="Theo nhu cầu" rows={entries(s.by_need, LEAD_NEEDS as Record<string, string>)} />
        <Bars title="Theo trạng thái" rows={entries(s.by_status, LEAD_STATUS_LABELS)} />
      </div>
    </div>
  );
}
