import "server-only";
import type { StaffContext } from "./auth";
import { sp } from "@/lib/utils/search-params";

type Params = Record<string, string | string[] | undefined>;

export interface LeadFilters { q?: string; status?: string; source?: string; need?: string; province?: string; sync?: string; from?: string; to?: string }

export function parseLeadFilters(p: Params): LeadFilters {
  const date = (k: string) => { const v = sp(p, k, 10); return v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : undefined; };
  const word = (k: string) => { const v = sp(p, k, 40); return v && /^[a-z_0-9-]+$/.test(v) ? v : undefined; };
  return { q: sp(p, "q", 60)?.replace(/[%,()]/g, " ").trim() || undefined, status: word("trang-thai"), source: word("nguon"), need: word("nhu-cau"),
    province: word("tinh"), sync: word("dong-bo"), from: date("tu-ngay"), to: date("den-ngay") };
}

/** Truy vấn Lead theo bộ lọc. RLS: sales chỉ thấy Lead được phân công. */
export function leadQuery(staff: StaffContext, f: LeadFilters, select: string, count = false) {
  let q = staff.supabase.from("leads").select(select, count ? { count: "exact" } : undefined);
  if (f.q) q = q.or(`full_name.ilike.%${f.q}%,phone.ilike.%${f.q}%,lead_code.ilike.%${f.q}%`);
  if (f.status) q = q.eq("status", f.status);
  if (f.source) q = q.eq("source_type", f.source);
  if (f.need) q = q.eq("need", f.need);
  if (f.sync) q = q.eq("sync_status", f.sync);
  if (f.province) q = q.eq("province.slug", f.province);
  if (f.from) q = q.gte("created_at", `${f.from}T00:00:00+07:00`);
  if (f.to) q = q.lte("created_at", `${f.to}T23:59:59+07:00`);
  return q.order("created_at", { ascending: false });
}

export function filterQuery(f: LeadFilters): string {
  const u = new URLSearchParams();
  const map: [keyof LeadFilters, string][] = [["q", "q"], ["status", "trang-thai"], ["source", "nguon"], ["need", "nhu-cau"], ["province", "tinh"], ["sync", "dong-bo"], ["from", "tu-ngay"], ["to", "den-ngay"]];
  map.forEach(([k, n]) => { if (f[k]) u.set(n, f[k]!); });
  return u.toString();
}

/** Thoát giá trị CSV, chặn CSV injection khi mở bằng Excel/Sheets. */
export function csvCell(v: unknown): string {
  let s = v === null || v === undefined ? "" : typeof v === "object" ? JSON.stringify(v) : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
