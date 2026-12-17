// Bộ dữ liệu cho chế độ DEMO (khi chưa cấu hình Supabase).
// Nguồn: database/seed/dev-seed.json (hư cấu) + dữ liệu tham chiếu giống migration 0003.
// Dựng thành các "row" giống Supabase để dùng chung mappers.
/* eslint-disable @typescript-eslint/no-explicit-any */
import seed from "@/database/seed/dev-seed.json";

type Row = Record<string, any>;
const NOW = "2026-12-15T00:00:00.000Z";
const rid = (prefix: string, slug: string) => `${prefix}-${slug}`;

const PROVINCES: [string, string, "north" | "central" | "south"][] = [
  ["Tuyên Quang", "tuyen-quang", "north"], ["Cao Bằng", "cao-bang", "north"], ["Lai Châu", "lai-chau", "north"],
  ["Lào Cai", "lao-cai", "north"], ["Thái Nguyên", "thai-nguyen", "north"], ["Điện Biên", "dien-bien", "north"],
  ["Lạng Sơn", "lang-son", "north"], ["Sơn La", "son-la", "north"], ["Phú Thọ", "phu-tho", "north"],
  ["TP. Hà Nội", "ha-noi", "north"], ["TP. Hải Phòng", "hai-phong", "north"], ["Bắc Ninh", "bac-ninh", "north"],
  ["Quảng Ninh", "quang-ninh", "north"], ["Hưng Yên", "hung-yen", "north"], ["Ninh Bình", "ninh-binh", "north"],
  ["Thanh Hóa", "thanh-hoa", "central"], ["Nghệ An", "nghe-an", "central"], ["Hà Tĩnh", "ha-tinh", "central"],
  ["Quảng Trị", "quang-tri", "central"], ["TP. Huế", "hue", "central"], ["TP. Đà Nẵng", "da-nang", "central"],
  ["Quảng Ngãi", "quang-ngai", "central"], ["Gia Lai", "gia-lai", "central"], ["Đắk Lắk", "dak-lak", "central"],
  ["Khánh Hòa", "khanh-hoa", "central"], ["Lâm Đồng", "lam-dong", "central"], ["Đồng Nai", "dong-nai", "south"],
  ["Tây Ninh", "tay-ninh", "south"], ["TP. Hồ Chí Minh", "ho-chi-minh", "south"], ["Đồng Tháp", "dong-thap", "south"],
  ["An Giang", "an-giang", "south"], ["Vĩnh Long", "vinh-long", "south"], ["TP. Cần Thơ", "can-tho", "south"],
  ["Cà Mau", "ca-mau", "south"],
];

export const provinceRows: Row[] = PROVINCES.map(([name, slug, region], i) => ({
  id: rid("prov", slug), name, slug, region, sort_order: i + 1,
}));

export const articleCategoryRows: Row[] = [
  ["Kiến thức", "kien-thuc", "Kiến thức nền tảng về điện mặt trời, nguyên lý và các loại hệ thống."],
  ["Chính sách", "chinh-sach", "Chính sách, quy định và thủ tục liên quan đến điện mặt trời mái nhà tại Việt Nam."],
  ["Hướng dẫn", "huong-dan", "Hướng dẫn lựa chọn, lắp đặt, vận hành và bảo trì hệ thống."],
  ["So sánh", "so-sanh", "So sánh thiết bị, công nghệ và giải pháp điện mặt trời."],
  ["Đánh giá", "danh-gia", "Đánh giá thương hiệu và thiết bị dựa trên dữ liệu kỹ thuật."],
].map(([name, slug, description], i) => ({ id: rid("acat", slug), name, slug, description, sort_order: i + 1 }));

export const productCategoryRows: Row[] = [
  ["Tấm pin năng lượng mặt trời", "tam-pin", "Tra cứu thông số tấm pin: công suất, hiệu suất, công nghệ cell và bảo hành."],
  ["Biến tần (Inverter)", "bien-tan", "Inverter hòa lưới, hybrid và độc lập: công suất, số pha, MPPT và hiệu suất."],
  ["Pin lưu trữ", "pin-luu-tru", "Pin lưu trữ điện mặt trời: dung lượng, công nghệ, DoD và số chu kỳ."],
  ["Vật tư phụ", "vat-tu", "Khung giá đỡ, cáp DC/AC, thiết bị bảo vệ và phụ kiện lắp đặt."],
].map(([name, slug, description], i) => ({ id: rid("pcat", slug), name, slug, path: `/${slug}/`, description, sort_order: i + 1 }));

const s = seed as any;

export const brandRows: Row[] = s.brands.map((b: Row) => ({ id: rid("brand", b.slug), ...b, is_active: true }));
const brandBySlug = (slug: string) => brandRows.find((b) => b.slug === slug)!;
const pcatBySlug = (slug: string) => productCategoryRows.find((c) => c.slug === slug)!;
const provBySlug = (slug: string) => provinceRows.find((p) => p.slug === slug)!;

export const productRows: Row[] = s.products.map((p: Row) => ({
  id: rid("prod", p.slug), ...p, phase: p.phase ?? null,
  category_id: pcatBySlug(p.category).id, brand_id: brandBySlug(p.brand).id,
  category: pcatBySlug(p.category), brand: brandBySlug(p.brand),
  status: "published", featured: !!p.featured, gallery: [], updated_at: NOW,
}));
const productBySlug = (slug: string) => productRows.find((p) => p.slug === slug)!;

export const compatibilityRows: Row[] = s.compatibilities.map((c: Row, i: number) => ({
  id: `compat-${i}`, product_a_id: productBySlug(c.a).id, product_b_id: productBySlug(c.b).id,
  relation_type: c.relation_type, verified_source: c.verified_source, notes: null,
}));

export const comboRows: Row[] = s.combos.map((c: Row) => ({
  id: rid("combo", c.slug), ...c, status: "published", updated_at: NOW,
  items: c.items.map((it: Row, i: number) => ({
    id: `ci-${c.slug}-${i}`, product: productBySlug(it.product), product_id: productBySlug(it.product).id,
    quantity: it.quantity, role: it.role, notes: it.notes ?? null, sort_order: i,
  })),
}));

export const projectRowsRaw: Row[] = s.projects.map((p: Row) => ({
  id: rid("proj", p.slug), ...p, status: "published", gallery: [], updated_at: NOW,
  province: provBySlug(p.province), province_id: provBySlug(p.province).id,
}));

export const contractorRows: Row[] = s.contractors.map((c: Row) => ({
  id: rid("ctr", c.slug), ...c, status: "published", updated_at: NOW, certifications: [],
  province: provBySlug(c.province), province_id: provBySlug(c.province).id,
  service_areas: c.service_areas.map((slug: string) => provBySlug(slug).id),
  contractor_brands: c.brands.map((b: string) => ({ brand: brandBySlug(b) })),
  projects: [{ count: s.projects.filter((p: Row) => p.contractor === c.slug).length }],
}));

export const projectRows: Row[] = projectRowsRaw.map((p) => {
  const c = contractorRows.find((x) => x.slug === p.contractor);
  return { ...p, contractor_id: c?.id ?? null, contractor: c ? { id: c.id, company_name: c.company_name, slug: c.slug } : null };
});

export const articleRows: Row[] = s.articles.map((a: Row) => ({
  id: rid("art", a.slug), ...a, category: articleCategoryRows.find((c) => c.slug === a.category),
  status: "published", updated_at: a.published_at, sources: [], schema_type: "Article",
}));

export const tariffRow: Row = {
  version: "2026-11", effective_from: "2026-11-01", legal_reference: "Quyết định 2892/QĐ-BCT của Bộ Công Thương",
  source_url: "https://www.sggp.org.vn/chi-tiet-gia-ban-le-dien-ap-dung-tu-ngay-1-11-2026-post880092.html",
  vat_percent: 8,
  residential_tiers: [
    { upTo: 100, price: 1901 }, { upTo: 200, price: 2289 }, { upTo: 400, price: 2894 }, { upTo: 700, price: 3456 }, { upTo: null, price: 3844 },
  ],
  business_price: 3089, manufacturing_price: 1966,
};

export const calcConfigRows: Row[] = [
  { province_id: null, peak_sun_hours: 4.0, performance_ratio: 0.78, area_per_kwp: 6, self_consumption_default: 0.6,
    default_installation_cost: s.calculatorDev.default_installation_cost, electricity_tariff_version: "2026-11",
    data_source: "Giá trị thử nghiệm cho development" },
  ...provinceRows.map((p) => ({
    province_id: p.id, peak_sun_hours: p.region === "north" ? 3.6 : p.region === "central" ? 4.5 : 4.6,
    data_source: "GIẢ ĐỊNH theo vùng, chưa phải số liệu đo của tỉnh. Cần cập nhật.",
  })),
];

export const calcAssumptionsRow: Row = {
  daytime_share: { day: 0.7, all_day: 0.5, night: 0.25, unknown: 0.45 },
  self_consumption: { day: 0.85, all_day: 0.7, night: 0.4, unknown: 0.6 },
  installation_cost_by_type: s.calculatorDev.installation_cost_by_type,
  battery_cost_per_kwh: s.calculatorDev.battery_cost_per_kwh,
  battery_round_trip_efficiency: 0.9, battery_depth_of_discharge: 0.9, om_percent_per_year: 1.0, export_price: 0,
};
