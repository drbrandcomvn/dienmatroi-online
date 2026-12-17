import "server-only";
import type { StaffContext } from "./auth";
import type { Field, JoinField, Option } from "./resources";

/** Nạp danh sách lựa chọn cho trường quan hệ (theo quyền RLS của người dùng). */
export async function loadOptions(staff: StaffContext, fields: (Field | JoinField)[]): Promise<Record<string, Option[]>> {
  const out: Record<string, Option[]> = {};
  await Promise.all(fields.map(async (f) => {
    if (!f.relation) return;
    const order = ("orderBy" in f.relation && f.relation.orderBy) || f.relation.label;
    const { data } = await staff.supabase.from(f.relation.table).select(`id, ${f.relation.label}`).order(order).limit(2000);
    out[f.name] = ((data ?? []) as unknown as Record<string, unknown>[]).map((r) => ({ value: String(r.id), label: String(r[f.relation!.label] ?? r.id) }));
  }));
  return out;
}

export const ADMIN_PAGE_SIZE = 25;
