import type { ProductFilters, ProductSort } from "@/lib/data/catalog";
import type { CustomerType } from "@/types/domain";
import { sp, spNumber, spPage } from "@/lib/utils/search-params";

type Params = Record<string, string | string[] | undefined>;

const SORTS: ProductSort[] = ["featured", "newest", "price_asc", "price_desc", "capacity_asc", "capacity_desc"];
const SEGMENTS: CustomerType[] = ["household", "rental", "business", "factory"];
const SLUG = /^[a-z0-9-]{1,80}$/;

/** Ánh xạ tham số URL tiếng Việt → bộ lọc dữ liệu. Giá trị không hợp lệ bị bỏ qua. */
export function parseProductParams(category: string, params: Params): ProductFilters {
  const brand = sp(params, "thuong-hieu");
  const segment = sp(params, "phan-khuc") as CustomerType | undefined;
  const sort = sp(params, "sap-xep") as ProductSort | undefined;
  const type = sp(params, "loai", 60);
  const nonNeg = (n: number | undefined) => (n !== undefined && n >= 0 ? n : undefined);
  return {
    category,
    brand: brand && SLUG.test(brand) ? brand : undefined,
    type: type || undefined,
    segment: segment && SEGMENTS.includes(segment) ? segment : undefined,
    minCapacity: nonNeg(spNumber(params, "cong-suat-tu")),
    maxCapacity: nonNeg(spNumber(params, "cong-suat-den")),
    minPrice: nonNeg(spNumber(params, "gia-tu")),
    maxPrice: nonNeg(spNumber(params, "gia-den")),
    sort: sort && SORTS.includes(sort) ? sort : undefined,
    page: spPage(params),
  };
}

/** Có bộ lọc/sắp xếp nào ngoài phân trang → trang không được index (tránh vô hạn URL). */
export function hasActiveFilters(f: ProductFilters): boolean {
  return Boolean(f.brand || f.type || f.segment || f.sort || f.minCapacity !== undefined || f.maxCapacity !== undefined ||
    f.minPrice !== undefined || f.maxPrice !== undefined);
}

/** Dựng query string giữ bộ lọc hiện tại, đổi trang. */
export function productQuery(f: ProductFilters, page: number): string {
  const q = new URLSearchParams();
  if (f.brand) q.set("thuong-hieu", f.brand);
  if (f.type) q.set("loai", f.type);
  if (f.segment) q.set("phan-khuc", f.segment);
  if (f.minCapacity !== undefined) q.set("cong-suat-tu", String(f.minCapacity));
  if (f.maxCapacity !== undefined) q.set("cong-suat-den", String(f.maxCapacity));
  if (f.minPrice !== undefined) q.set("gia-tu", String(f.minPrice));
  if (f.maxPrice !== undefined) q.set("gia-den", String(f.maxPrice));
  if (f.sort) q.set("sap-xep", f.sort);
  if (page > 1) q.set("trang", String(page));
  const s = q.toString();
  return s ? `?${s}` : "";
}
