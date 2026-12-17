import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { isDemoMode } from "@/lib/env";
import { createPublicClient } from "@/lib/supabase/public";
import * as demo from "@/lib/demo/dataset";
import { SELECT, mapBrand, mapCombo, mapProduct, mapProductCategory } from "./mappers";
import { check, paginate, range, toPaginated, PAGE_SIZE } from "./common";
import type { Brand, Combo, CompatibleProduct, CustomerType, Paginated, Product, ProductCategory, SystemType } from "@/types/domain";

export const TAGS = { products: "products", combos: "combos", brands: "brands" } as const;

// ---------------------------------------------------------------- Danh mục & thương hiệu
export async function getProductCategories(): Promise<ProductCategory[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.products);
  if (isDemoMode()) return demo.productCategoryRows.map(mapProductCategory);
  const res = await createPublicClient().from("product_categories").select("*").order("sort_order");
  return check(res, "product_categories").map(mapProductCategory);
}

export async function getProductCategory(slug: string): Promise<ProductCategory | null> {
  return (await getProductCategories()).find((c) => c.slug === slug) ?? null;
}

export async function getBrands(): Promise<Brand[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.brands);
  if (isDemoMode()) return demo.brandRows.map(mapBrand);
  const res = await createPublicClient().from("brands").select("*").eq("is_active", true).order("name");
  return check(res, "brands").map(mapBrand);
}

// ---------------------------------------------------------------- Sản phẩm
export type ProductSort = "featured" | "newest" | "price_asc" | "price_desc" | "capacity_asc" | "capacity_desc";

export interface ProductFilters {
  category: string;
  brand?: string;
  type?: string;
  segment?: CustomerType;
  minCapacity?: number;
  maxCapacity?: number;
  minPrice?: number;
  maxPrice?: number;
  sort?: ProductSort;
  page?: number;
}

function sortProducts(items: Product[], sort: ProductSort = "featured") {
  const byNullLast = (a: number | null, b: number | null, dir: 1 | -1) =>
    a === null ? 1 : b === null ? -1 : (a - b) * dir;
  const copy = [...items];
  switch (sort) {
    case "price_asc": return copy.sort((a, b) => byNullLast(a.price, b.price, 1));
    case "price_desc": return copy.sort((a, b) => byNullLast(a.price, b.price, -1));
    case "capacity_asc": return copy.sort((a, b) => byNullLast(a.capacity, b.capacity, 1));
    case "capacity_desc": return copy.sort((a, b) => byNullLast(a.capacity, b.capacity, -1));
    case "newest": return copy.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    default: return copy.sort((a, b) => Number(b.featured) - Number(a.featured) || a.name.localeCompare(b.name, "vi"));
  }
}

export async function listProducts(f: ProductFilters): Promise<Paginated<Product>> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.products);
  const page = f.page ?? 1;
  if (isDemoMode()) {
    let items = demo.productRows.map(mapProduct).filter((p) => p.category.slug === f.category);
    if (f.brand) items = items.filter((p) => p.brand.slug === f.brand);
    if (f.type) items = items.filter((p) => p.productType === f.type);
    if (f.segment) items = items.filter((p) => p.segments.includes(f.segment!));
    if (f.minCapacity !== undefined) items = items.filter((p) => (p.capacity ?? -Infinity) >= f.minCapacity!);
    if (f.maxCapacity !== undefined) items = items.filter((p) => (p.capacity ?? Infinity) <= f.maxCapacity!);
    if (f.minPrice !== undefined) items = items.filter((p) => p.price !== null && p.price >= f.minPrice!);
    if (f.maxPrice !== undefined) items = items.filter((p) => p.price !== null && p.price <= f.maxPrice!);
    return paginate(sortProducts(items, f.sort), page);
  }
  const sb = createPublicClient();
  const cat = await getProductCategory(f.category);
  if (!cat) return toPaginated([], 0, 1);
  let q = sb.from("products").select(SELECT.product, { count: "exact" }).eq("status", "published").eq("category_id", cat.id);
  if (f.brand) {
    const brand = (await getBrands()).find((b) => b.slug === f.brand);
    if (!brand) return toPaginated([], 0, 1);
    q = q.eq("brand_id", brand.id);
  }
  if (f.type) q = q.eq("product_type", f.type);
  if (f.segment) q = q.contains("segments", [f.segment]);
  if (f.minCapacity !== undefined) q = q.gte("capacity", f.minCapacity);
  if (f.maxCapacity !== undefined) q = q.lte("capacity", f.maxCapacity);
  if (f.minPrice !== undefined) q = q.gte("price", f.minPrice);
  if (f.maxPrice !== undefined) q = q.lte("price", f.maxPrice);
  const order: Record<ProductSort, [string, boolean]> = {
    featured: ["featured", false], newest: ["updated_at", false], price_asc: ["price", true],
    price_desc: ["price", false], capacity_asc: ["capacity", true], capacity_desc: ["capacity", false],
  };
  const [col, asc] = order[f.sort ?? "featured"];
  q = q.order(col, { ascending: asc, nullsFirst: false }).order("name");
  const [from, to] = range(page);
  const res = await q.range(from, to);
  const rows = check(res, "products.list");
  return toPaginated(rows.map(mapProduct), res.count ?? rows.length, page, PAGE_SIZE);
}

/** Giá trị cho bộ lọc: thương hiệu và loại có trong danh mục. */
export async function getProductFacets(category: string): Promise<{ brands: Brand[]; types: string[] }> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.products);
  let rows: { brand: Brand; productType: string | null }[];
  if (isDemoMode()) {
    rows = demo.productRows.map(mapProduct).filter((p) => p.category.slug === category);
  } else {
    const cat = await getProductCategory(category);
    if (!cat) return { brands: [], types: [] };
    const res = await createPublicClient().from("products").select("product_type, brand:brands(*)")
      .eq("status", "published").eq("category_id", cat.id).limit(1000);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    rows = check(res, "products.facets").map((r: any) => ({ brand: mapBrand(r.brand), productType: r.product_type }));
  }
  const brands = new Map<string, Brand>();
  const types = new Set<string>();
  rows.forEach((r) => { brands.set(r.brand.slug, r.brand); if (r.productType) types.add(r.productType); });
  return { brands: [...brands.values()].sort((a, b) => a.name.localeCompare(b.name, "vi")), types: [...types].sort() };
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.products, `product:${slug}`);
  if (isDemoMode()) {
    const r = demo.productRows.find((p) => p.slug === slug);
    return r ? mapProduct(r) : null;
  }
  const res = await createPublicClient().from("products").select(SELECT.product).eq("slug", slug).eq("status", "published").maybeSingle();
  const row = check(res, "products.bySlug");
  return row ? mapProduct(row) : null;
}

export async function getProductsByIds(ids: string[]): Promise<Product[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.products);
  if (ids.length === 0) return [];
  if (isDemoMode()) return demo.productRows.filter((p) => ids.includes(p.id)).map(mapProduct);
  const res = await createPublicClient().from("products").select(SELECT.product).in("id", ids).eq("status", "published");
  return check(res, "products.byIds").map(mapProduct);
}

export async function getProductsBySlugs(slugs: string[]): Promise<Product[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.products);
  if (slugs.length === 0) return [];
  if (isDemoMode()) return demo.productRows.filter((p) => slugs.includes(p.slug)).map(mapProduct);
  const res = await createPublicClient().from("products").select(SELECT.product).in("slug", slugs).eq("status", "published");
  return check(res, "products.bySlugs").map(mapProduct);
}

export async function getFeaturedProducts(limit = 8): Promise<Product[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.products);
  if (isDemoMode()) return demo.productRows.filter((p) => p.featured).slice(0, limit).map(mapProduct);
  const res = await createPublicClient().from("products").select(SELECT.product).eq("status", "published")
    .eq("featured", true).order("updated_at", { ascending: false }).limit(limit);
  return check(res, "products.featured").map(mapProduct);
}

export async function getRelatedProducts(product: Product, limit = 4): Promise<Product[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.products);
  if (isDemoMode()) {
    return demo.productRows.map(mapProduct)
      .filter((p) => p.category.id === product.category.id && p.id !== product.id).slice(0, limit);
  }
  const res = await createPublicClient().from("products").select(SELECT.product).eq("status", "published")
    .eq("category_id", product.category.id).neq("id", product.id).limit(limit);
  return check(res, "products.related").map(mapProduct);
}

/** Chỉ trả quan hệ tương thích ĐÃ KIỂM CHỨNG được lưu trong bảng product_compatibilities. */
export async function getCompatibleProducts(productId: string): Promise<CompatibleProduct[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.products);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let links: any[];
  if (isDemoMode()) {
    links = demo.compatibilityRows.filter((c) => c.product_a_id === productId || c.product_b_id === productId);
  } else {
    const res = await createPublicClient().from("product_compatibilities").select("*")
      .or(`product_a_id.eq.${productId},product_b_id.eq.${productId}`);
    links = check(res, "compat");
  }
  const otherIds = links.map((l) => (l.product_a_id === productId ? l.product_b_id : l.product_a_id));
  const products = await getProductsByIds(otherIds);
  return links.flatMap((l) => {
    const other = products.find((p) => p.id === (l.product_a_id === productId ? l.product_b_id : l.product_a_id));
    return other ? [{ product: other, relationType: l.relation_type, verifiedSource: l.verified_source, notes: l.notes }] : [];
  });
}

export async function searchProducts(query: string, category?: string, limit = 20): Promise<Product[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(TAGS.products);
  const q = query.trim().toLowerCase();
  if (isDemoMode()) {
    return demo.productRows.map(mapProduct)
      .filter((p) => (!category || p.category.slug === category) &&
        (!q || `${p.name} ${p.model} ${p.brand.name}`.toLowerCase().includes(q)))
      .slice(0, limit);
  }
  let qb = createPublicClient().from("products").select(SELECT.product).eq("status", "published");
  if (category) {
    const cat = await getProductCategory(category);
    if (cat) qb = qb.eq("category_id", cat.id);
  }
  if (q) {
    const safe = q.replace(/[%,()]/g, " ");
    qb = qb.or(`name.ilike.%${safe}%,model.ilike.%${safe}%`);
  }
  const res = await qb.order("featured", { ascending: false }).limit(limit);
  return check(res, "products.search").map(mapProduct);
}

export async function getAllProductSlugs(): Promise<{ slug: string; updatedAt: string }[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.products);
  if (isDemoMode()) return demo.productRows.map((p) => ({ slug: p.slug, updatedAt: p.updated_at }));
  const res = await createPublicClient().from("products").select("slug, updated_at").eq("status", "published").limit(5000);
  return check(res, "products.slugs").map((r) => ({ slug: r.slug, updatedAt: r.updated_at }));
}

// ---------------------------------------------------------------- Combo
export interface ComboFilters {
  systemType?: SystemType;
  customerType?: CustomerType;
}

export async function listCombos(f: ComboFilters = {}): Promise<Combo[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.combos, TAGS.products);
  let combos: Combo[];
  if (isDemoMode()) {
    combos = demo.comboRows.map(mapCombo);
  } else {
    const res = await createPublicClient().from("combos").select(SELECT.combo).eq("status", "published")
      .order("system_capacity_kwp").limit(200);
    combos = check(res, "combos.list").map(mapCombo);
  }
  return combos.filter((c) =>
    (!f.systemType || c.systemType === f.systemType) &&
    (!f.customerType || c.suitableCustomerTypes.includes(f.customerType)));
}

export async function getComboBySlug(slug: string): Promise<Combo | null> {
  return (await listCombos()).find((c) => c.slug === slug) ?? null;
}

export async function getFeaturedCombos(limit = 6): Promise<Combo[]> {
  const all = await listCombos();
  return [...all.filter((c) => c.featured), ...all.filter((c) => !c.featured)].slice(0, limit);
}

/** Gợi ý combo cho calculator: cùng loại hệ, phù hợp số pha, công suất gần nhất (±30%), vừa mái. */
export async function suggestCombos(opts: {
  capacityKwp: number; systemType: "on_grid" | "hybrid"; phase: 1 | 3; roofArea?: number | null; customerType?: CustomerType;
}): Promise<Combo[]> {
  const all = await listCombos();
  const types: SystemType[] = opts.systemType === "hybrid" ? ["hybrid", "storage"] : ["on_grid"];
  return all
    .filter((c) => types.includes(c.systemType))
    .filter((c) => (opts.phase === 1 ? c.phase === 1 : true))
    .filter((c) => Math.abs(c.systemCapacityKwp - opts.capacityKwp) <= opts.capacityKwp * 0.3)
    .filter((c) => !opts.roofArea || !c.minimumRoofArea || c.minimumRoofArea <= opts.roofArea)
    .sort((a, b) => {
      const fit = (c: Combo) => (opts.customerType && c.suitableCustomerTypes.includes(opts.customerType) ? 0 : 1);
      return fit(a) - fit(b) || Math.abs(a.systemCapacityKwp - opts.capacityKwp) - Math.abs(b.systemCapacityKwp - opts.capacityKwp);
    })
    .slice(0, 3);
}
