import { SPEC_GROUPS, SPEC_LABELS } from "@/lib/utils/labels";
import { formatNumber } from "@/lib/utils/format";

export type SpecValue = string | number | boolean | null | undefined;

/** Định dạng giá trị thông số. Thiếu dữ liệu → "Chưa cập nhật" (không bao giờ đoán). */
export function formatSpec(v: SpecValue): string {
  if (v === null || v === undefined || v === "") return "Chưa cập nhật";
  if (typeof v === "boolean") return v ? "Có" : "Không";
  if (typeof v === "number") return formatNumber(v, 2);
  return v;
}

/** Danh sách khóa thông số theo thứ tự nhóm của danh mục, sau đó các khóa còn lại. */
export function orderedSpecKeys(categorySlug: string, specs: Record<string, SpecValue>[]): string[] {
  const group = SPEC_GROUPS[categorySlug] ?? [];
  const extra = new Set<string>();
  specs.forEach((s) => Object.keys(s).forEach((k) => { if (!group.includes(k)) extra.add(k); }));
  return [...group, ...[...extra].sort()];
}

export const specLabel = (key: string) => SPEC_LABELS[key] ?? key.replace(/_/g, " ");
