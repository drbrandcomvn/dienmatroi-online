import type { Field } from "./resources";

export type FieldErrors = Record<string, string>;
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function num(raw: string): number | null {
  const n = Number(raw.replace(/\s/g, "").replace(/,/g, "."));
  return Number.isFinite(n) ? n : NaN;
}

/** Chuyển FormData → giá trị cột theo khai báo trường, kèm lỗi theo trường. Không tin dữ liệu client. */
export function parseFields(fields: Field[], fd: FormData, isEdit: boolean): { values: Record<string, unknown>; errors: FieldErrors } {
  const values: Record<string, unknown> = {};
  const errors: FieldErrors = {};
  for (const f of fields) {
    if (isEdit && f.readOnlyOnEdit) continue;
    const raw = (fd.get(f.name) ?? "").toString().trim();
    const multi = fd.getAll(f.name).map((v) => v.toString()).filter(Boolean);
    const empty = raw === "";
    const need = (cond: boolean, msg: string) => { if (!cond) errors[f.name] = msg; };

    switch (f.type) {
      case "boolean":
        values[f.name] = fd.get(f.name) === "on" || fd.get(f.name) === "true";
        continue;
      case "multiselect":
      case "relationMulti": {
        const allowed = f.options?.map((o) => o.value);
        const vals = allowed ? multi.filter((v) => allowed.includes(v)) : multi;
        values[f.name] = vals;
        if (f.required && vals.length === 0) errors[f.name] = "Chọn ít nhất một mục";
        continue;
      }
      case "tags": {
        const list = raw.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
        values[f.name] = list;
        if (f.required && list.length === 0) errors[f.name] = "Bắt buộc";
        continue;
      }
    }
    if (empty) {
      if (f.required) errors[f.name] = "Bắt buộc";
      values[f.name] = f.type === "json" ? (f.required ? undefined : null) : null;
      continue;
    }
    switch (f.type) {
      case "number":
      case "integer": {
        const n = num(raw)!;
        need(!Number.isNaN(n), "Phải là số");
        if (f.type === "integer") need(Number.isInteger(n), "Phải là số nguyên");
        if (f.min !== undefined) need(n >= f.min, `Tối thiểu ${f.min}`);
        if (f.max !== undefined) need(n <= f.max, `Tối đa ${f.max}`);
        values[f.name] = n;
        break;
      }
      case "slug":
        need(SLUG.test(raw) && raw.length <= 150, "Chỉ chữ thường không dấu, số và dấu gạch ngang");
        values[f.name] = raw;
        break;
      case "url":
      case "image":
        need(/^https?:\/\/\S+$/.test(raw) || (f.type === "image" && raw.startsWith("/")), "URL không hợp lệ");
        values[f.name] = raw;
        break;
      case "json":
        try { values[f.name] = JSON.parse(raw); } catch { errors[f.name] = "JSON không hợp lệ"; }
        break;
      case "select":
        need(!f.options || f.options.some((o) => o.value === raw), "Giá trị không hợp lệ");
        values[f.name] = /^\d+$/.test(raw) && f.options?.every((o) => /^\d+$/.test(o.value)) ? Number(raw) : raw;
        break;
      case "date":
        need(/^\d{4}-\d{2}-\d{2}$/.test(raw), "Ngày không hợp lệ");
        values[f.name] = raw;
        break;
      case "datetime": {
        const d = new Date(raw);
        need(!Number.isNaN(d.getTime()), "Thời gian không hợp lệ");
        values[f.name] = Number.isNaN(d.getTime()) ? null : d.toISOString();
        break;
      }
      default:
        if (f.max !== undefined) need(raw.length <= f.max, `Tối đa ${f.max} ký tự`);
        values[f.name] = raw;
    }
  }
  return { values, errors };
}

/** Quy tắc nghiệp vụ liên trường (bổ sung cho ràng buộc DB). */
export function businessRules(table: string, v: Record<string, unknown>): FieldErrors {
  const e: FieldErrors = {};
  if (table === "products") {
    if (v.price_type !== "contact" && (v.price === null || v.price === undefined)) e.price = "Nhập giá hoặc chọn \"Giá liên hệ\"";
    if (v.price !== null && v.price !== undefined && !v.price_source) e.price_source = "Giá phải có nguồn";
  }
  if (table === "combos" && v.estimated_price && !v.price_source) e.price_source = "Giá phải có nguồn";
  if (table === "product_compatibilities" && v.product_a_id && v.product_a_id === v.product_b_id) e.product_b_id = "Phải khác sản phẩm A";
  return e;
}
