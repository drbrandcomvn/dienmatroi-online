import { describe, expect, it } from "vitest";
import { businessRules, parseFields } from "@/lib/admin/form-parse";
import type { Field } from "@/lib/admin/resources";

const fields: Field[] = [
  { name: "name", label: "Tên", type: "text", required: true, max: 10 },
  { name: "slug", label: "Slug", type: "slug", required: true },
  { name: "price", label: "Giá", type: "number", min: 0 },
  { name: "phase", label: "Pha", type: "select", options: [{ value: "1", label: "1" }, { value: "3", label: "3" }] },
  { name: "tags", label: "Tags", type: "tags", storage: "array" },
  { name: "featured", label: "Nổi bật", type: "boolean" },
  { name: "specs", label: "Specs", type: "json" },
  { name: "segs", label: "Seg", type: "multiselect", options: [{ value: "household", label: "H" }] },
];

const fd = (o: Record<string, string | string[]>) => {
  const f = new FormData();
  Object.entries(o).forEach(([k, v]) => (Array.isArray(v) ? v.forEach((x) => f.append(k, x)) : f.set(k, v)));
  return f;
};

describe("parseFields", () => {
  it("chuyển kiểu đúng", () => {
    const { values, errors } = parseFields(fields, fd({ name: "A", slug: "tam-pin-a", price: "1500000", phase: "3", tags: "x\n y \n", featured: "on", specs: '{"a":1}', segs: ["household", "hack"] }), false);
    expect(errors).toEqual({});
    expect(values).toMatchObject({ name: "A", price: 1500000, phase: 3, tags: ["x", "y"], featured: true, specs: { a: 1 }, segs: ["household"] });
  });
  it("báo lỗi bắt buộc, slug, JSON, số âm, giá trị ngoài danh sách", () => {
    const { errors } = parseFields(fields, fd({ name: "", slug: "Tấm Pin", price: "-1", phase: "2", specs: "{bad" }), false);
    expect(Object.keys(errors).sort()).toEqual(["name", "phase", "price", "slug", "specs"]);
  });
  it("trống → null", () => {
    expect(parseFields(fields, fd({ name: "A", slug: "a" }), false).values.price).toBeNull();
  });
});

describe("businessRules", () => {
  it("giá phải có nguồn, giá liên hệ không cần giá", () => {
    expect(businessRules("products", { price_type: "reference", price: null })).toHaveProperty("price");
    expect(businessRules("products", { price_type: "listed", price: 1, price_source: "" })).toHaveProperty("price_source");
    expect(businessRules("products", { price_type: "contact", price: null })).toEqual({});
  });
});
