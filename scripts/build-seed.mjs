// Sinh database/seed/seed.dev.sql từ database/seed/dev-seed.json.
// Chạy: node scripts/build-seed.mjs   (CHỈ dùng cho development)
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const data = JSON.parse(readFileSync(join(root, "database/seed/dev-seed.json"), "utf8"));

const q = (v) => {
  if (v === null || v === undefined) return "null";
  if (typeof v === "number") return String(v);
  if (typeof v === "boolean") return v ? "true" : "false";
  return `'${String(v).replace(/'/g, "''")}'`;
};
const arr = (a, type = "text") => `array[${(a ?? []).map(q).join(",")}]::${type}[]`;
const json = (v) => `${q(JSON.stringify(v ?? {}))}::jsonb`;
const id = (table, slug) => `(select id from public.${table} where slug = ${q(slug)})`;

const out = [
  "-- DỮ LIỆU MẪU CHO DEVELOPMENT. KHÔNG CHẠY TRÊN PRODUCTION.",
  "-- File được sinh tự động bởi scripts/build-seed.mjs",
  "begin;",
];

const calc = data.calculatorDev;
out.push(
  `update public.calculator_assumptions set installation_cost_by_type = ${json(calc.installation_cost_by_type)}, battery_cost_per_kwh = ${q(calc.battery_cost_per_kwh)} where is_active;`,
  `update public.calculator_configs set default_installation_cost = ${q(calc.default_installation_cost)}, data_source = 'Giá trị thử nghiệm cho development' where province_id is null;`,
);

for (const b of data.brands) {
  out.push(`insert into public.brands (name, slug, country, description) values (${q(b.name)}, ${q(b.slug)}, ${q(b.country)}, ${q(b.description)}) on conflict (slug) do nothing;`);
}
for (const p of data.products) {
  out.push(`insert into public.products (name, slug, category_id, brand_id, model, short_description, description, capacity, unit, product_type, phase, segments, warranty_years, price_type, specifications, pros, cons, status, featured)
values (${q(p.name)}, ${q(p.slug)}, ${id("product_categories", p.category)}, ${id("brands", p.brand)}, ${q(p.model)}, ${q(p.short_description)}, ${q(p.description)}, ${q(p.capacity)}, ${q(p.unit)}, ${q(p.product_type)}, ${q(p.phase ?? null)}, ${arr(p.segments)}, ${q(p.warranty_years)}, ${q(p.price_type)}, ${json(p.specifications)}, ${arr(p.pros)}, ${arr(p.cons)}, 'published', ${q(!!p.featured)}) on conflict (slug) do nothing;`);
}
for (const c of data.compatibilities) {
  out.push(`insert into public.product_compatibilities (product_a_id, product_b_id, relation_type, verified_source) values (${id("products", c.a)}, ${id("products", c.b)}, ${q(c.relation_type)}, ${q(c.verified_source)}) on conflict do nothing;`);
}
for (const c of data.combos) {
  out.push(`insert into public.combos (name, slug, system_type, system_capacity_kwp, phase, battery_capacity_kwh, estimated_price, description, suitable_customer_types, minimum_roof_area, warranty_description, status, featured)
values (${q(c.name)}, ${q(c.slug)}, ${q(c.system_type)}, ${q(c.system_capacity_kwp)}, ${q(c.phase)}, ${q(c.battery_capacity_kwh)}, ${q(c.estimated_price)}, ${q(c.description)}, ${arr(c.suitable_customer_types, "public.customer_type")}, ${q(c.minimum_roof_area)}, ${q(c.warranty_description)}, 'published', ${q(!!c.featured)}) on conflict (slug) do nothing;`);
  c.items.forEach((it, i) => {
    out.push(`insert into public.combo_items (combo_id, product_id, quantity, role, notes, sort_order) values (${id("combos", c.slug)}, ${id("products", it.product)}, ${q(it.quantity)}, ${q(it.role)}, ${q(it.notes ?? null)}, ${i}) on conflict do nothing;`);
  });
}
for (const c of data.contractors) {
  const areas = `array(select id from public.provinces where slug = any(${arr(c.service_areas)}))`;
  out.push(`insert into public.contractors (company_name, slug, province_id, service_areas, address, experience_years, customer_segments, services, verification_status, description, capabilities, status, featured)
values (${q(c.company_name)}, ${q(c.slug)}, ${id("provinces", c.province)}, ${areas}, ${q(c.address)}, ${q(c.experience_years)}, ${arr(c.customer_segments, "public.customer_type")}, ${arr(c.services)}, ${q(c.verification_status)}, ${q(c.description)}, ${q(c.capabilities)}, 'published', ${q(!!c.featured)}) on conflict (slug) do nothing;`);
  for (const b of c.brands) {
    out.push(`insert into public.contractor_brands (contractor_id, brand_id) values (${id("contractors", c.slug)}, ${id("brands", b)}) on conflict do nothing;`);
  }
}
for (const p of data.projects) {
  out.push(`insert into public.projects (name, slug, contractor_id, province_id, project_type, system_type, capacity_kwp, panel_brand, inverter_brand, battery_brand, completed_at, project_description, image_credit, status, featured)
values (${q(p.name)}, ${q(p.slug)}, ${id("contractors", p.contractor)}, ${id("provinces", p.province)}, ${q(p.project_type)}, ${q(p.system_type)}, ${q(p.capacity_kwp)}, ${q(p.panel_brand)}, ${q(p.inverter_brand)}, ${q(p.battery_brand)}, ${q(p.completed_at)}, ${q(p.project_description)}, ${q(p.image_credit)}, 'published', ${q(!!p.featured)}) on conflict (slug) do nothing;`);
}
for (const a of data.articles) {
  out.push(`insert into public.articles (title, slug, excerpt, content, category_id, author_name, faq, status, published_at)
values (${q(a.title)}, ${q(a.slug)}, ${q(a.excerpt)}, ${q(a.content)}, ${id("article_categories", a.category)}, ${q(a.author_name)}, ${json(a.faq)}, 'published', ${q(a.published_at)}) on conflict (slug) do nothing;`);
}
out.push("commit;", "");
writeFileSync(join(root, "database/seed/seed.dev.sql"), out.join("\n"));
console.log("Đã ghi database/seed/seed.dev.sql");
