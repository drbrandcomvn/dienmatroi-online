import { NextResponse, type NextRequest } from "next/server";
import { getStaff } from "@/lib/admin/auth";
import { csvCell, leadQuery, parseLeadFilters } from "@/lib/admin/leads";

const COLUMNS: [string, string][] = [
  ["lead_code", "Mã"], ["created_at", "Thời gian"], ["full_name", "Họ tên"], ["phone", "Điện thoại"], ["email", "Email"],
  ["province", "Tỉnh"], ["need", "Nhu cầu"], ["monthly_bill", "Tiền điện"], ["roof_area", "Mái (m2)"], ["estimated_capacity", "kWp ước tính"],
  ["status", "Trạng thái"], ["source_type", "Nguồn"], ["source_page", "Trang"], ["utm_source", "utm_source"], ["utm_medium", "utm_medium"],
  ["utm_campaign", "utm_campaign"], ["sync_status", "Đồng bộ"], ["notes", "Ghi chú"],
];

/** Xuất CSV theo bộ lọc hiện tại. RLS giới hạn sales chỉ xuất Lead được phân công. */
export async function GET(req: NextRequest) {
  const staff = await getStaff();
  if (!staff || !["super_admin", "sales"].includes(staff.role)) return NextResponse.json({ error: "Không có quyền" }, { status: 403 });
  const params = Object.fromEntries(req.nextUrl.searchParams.entries());
  const f = parseLeadFilters(params);
  const select = `*, province:provinces${f.province ? "!inner" : ""}(name, slug)`;
  const { data, error } = await leadQuery(staff, f, select).limit(10000);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const rows = (data ?? []) as unknown as Record<string, unknown>[];
  const lines = [COLUMNS.map(([, h]) => csvCell(h)).join(","),
    ...rows.map((r) => COLUMNS.map(([k]) => csvCell(k === "province" ? (r.province as { name?: string } | null)?.name : r[k])).join(","))];
  const stamp = new Date().toISOString().slice(0, 10);
  return new NextResponse("\uFEFF" + lines.join("\r\n"), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="leads-${stamp}.csv"`, "Cache-Control": "no-store" },
  });
}
