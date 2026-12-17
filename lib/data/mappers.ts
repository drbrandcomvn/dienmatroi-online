// Chuyển bản ghi Supabase (snake_case) sang kiểu miền (camelCase).
/* eslint-disable @typescript-eslint/no-explicit-any */
import type {
  Article, ArticleCategory, Brand, Combo, ComboItem, Contractor, Product, ProductCategory, Project, Province,
} from "@/types/domain";

type Row = Record<string, any>;
const num = (v: any): number | null => (v === null || v === undefined || v === "" ? null : Number(v));
const arr = <T = string>(v: any): T[] => (Array.isArray(v) ? (v as T[]) : []);

export const mapProvince = (r: Row): Province => ({ id: r.id, name: r.name, slug: r.slug, region: r.region });

export const mapBrand = (r: Row): Brand => ({
  id: r.id, name: r.name, slug: r.slug, logoUrl: r.logo_url ?? null, website: r.website ?? null,
  country: r.country ?? null, description: r.description ?? null,
});

export const mapProductCategory = (r: Row): ProductCategory => ({
  id: r.id, name: r.name, slug: r.slug, path: r.path, description: r.description ?? null,
  seoTitle: r.seo_title ?? null, metaDescription: r.meta_description ?? null,
});

export const mapProduct = (r: Row): Product => ({
  id: r.id, name: r.name, slug: r.slug,
  category: mapProductCategory(r.category), brand: mapBrand(r.brand),
  model: r.model, description: r.description ?? null, shortDescription: r.short_description ?? null,
  thumbnailUrl: r.thumbnail_url ?? null, gallery: arr(r.gallery),
  price: num(r.price), originalPrice: num(r.original_price), priceType: r.price_type,
  priceSource: r.price_source ?? null, priceUpdatedAt: r.price_updated_at ?? null,
  capacity: num(r.capacity), unit: r.unit ?? null, productType: r.product_type ?? null, phase: num(r.phase),
  segments: arr(r.segments), warrantyYears: num(r.warranty_years), datasheetUrl: r.datasheet_url ?? null,
  sourceUrl: r.source_url ?? null, imageCredit: r.image_credit ?? null,
  specifications: r.specifications ?? {}, pros: arr(r.pros), cons: arr(r.cons),
  seoTitle: r.seo_title ?? null, metaDescription: r.meta_description ?? null,
  status: r.status, featured: !!r.featured, updatedAt: r.updated_at,
});

export const mapComboItem = (r: Row): ComboItem => ({
  id: r.id, product: mapProduct(r.product), quantity: Number(r.quantity), role: r.role, notes: r.notes ?? null,
});

export const mapCombo = (r: Row): Combo => ({
  id: r.id, name: r.name, slug: r.slug, systemType: r.system_type, systemCapacityKwp: Number(r.system_capacity_kwp),
  phase: Number(r.phase), batteryCapacityKwh: num(r.battery_capacity_kwh), estimatedPrice: num(r.estimated_price),
  priceSource: r.price_source ?? null, description: r.description ?? null, thumbnailUrl: r.thumbnail_url ?? null,
  suitableCustomerTypes: arr(r.suitable_customer_types), minimumRoofArea: num(r.minimum_roof_area),
  warrantyDescription: r.warranty_description ?? null, seoTitle: r.seo_title ?? null,
  metaDescription: r.meta_description ?? null, status: r.status, featured: !!r.featured,
  items: arr<Row>(r.items).sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)).filter((i) => i.product).map(mapComboItem),
  updatedAt: r.updated_at,
});

export const mapContractor = (r: Row, provinces: Province[] = []): Contractor => ({
  id: r.id, companyName: r.company_name, slug: r.slug, logoUrl: r.logo_url ?? null, coverUrl: r.cover_url ?? null,
  taxCode: r.tax_code ?? null, address: r.address ?? null, province: r.province ? mapProvince(r.province) : null,
  serviceAreas: arr<string>(r.service_areas).map((id) => provinces.find((p) => p.id === id)).filter(Boolean) as Province[],
  phone: r.phone ?? null, email: r.email ?? null, website: r.website ?? null, description: r.description ?? null,
  capabilities: r.capabilities ?? null, certifications: arr(r.certifications), experienceYears: num(r.experience_years),
  customerSegments: arr(r.customer_segments), services: arr(r.services),
  brands: arr<Row>(r.contractor_brands).map((cb) => cb.brand).filter(Boolean).map(mapBrand),
  verificationStatus: r.verification_status, seoTitle: r.seo_title ?? null, metaDescription: r.meta_description ?? null,
  status: r.status, featured: !!r.featured,
  projectCount: Array.isArray(r.projects) ? (r.projects[0]?.count ?? r.projects.length) : 0,
  updatedAt: r.updated_at,
});

export const mapProject = (r: Row): Project => ({
  id: r.id, name: r.name, slug: r.slug,
  contractor: r.contractor ? { id: r.contractor.id, companyName: r.contractor.company_name, slug: r.contractor.slug } : null,
  province: r.province ? mapProvince(r.province) : null, projectType: r.project_type ?? null,
  systemType: r.system_type ?? null, capacityKwp: num(r.capacity_kwp), panelBrand: r.panel_brand ?? null,
  inverterBrand: r.inverter_brand ?? null, batteryBrand: r.battery_brand ?? null,
  projectDescription: r.project_description ?? null, completedAt: r.completed_at ?? null,
  thumbnailUrl: r.thumbnail_url ?? null, gallery: arr(r.gallery), imageCredit: r.image_credit ?? null,
  seoTitle: r.seo_title ?? null, metaDescription: r.meta_description ?? null, status: r.status,
  featured: !!r.featured, updatedAt: r.updated_at,
});

export const mapArticleCategory = (r: Row): ArticleCategory => ({
  id: r.id, name: r.name, slug: r.slug, description: r.description ?? null,
  seoTitle: r.seo_title ?? null, metaDescription: r.meta_description ?? null,
});

export const mapArticle = (r: Row): Article => ({
  id: r.id, title: r.title, slug: r.slug, excerpt: r.excerpt ?? null, content: r.content ?? "",
  featuredImage: r.featured_image ?? null, featuredImageAlt: r.featured_image_alt ?? null,
  category: mapArticleCategory(r.category), authorName: r.author_name ?? r.author?.full_name ?? null,
  seoTitle: r.seo_title ?? null, metaDescription: r.meta_description ?? null, canonicalUrl: r.canonical_url ?? null,
  focusKeyword: r.focus_keyword ?? null, schemaType: r.schema_type ?? "Article", faq: arr(r.faq), sources: arr(r.sources),
  status: r.status, publishedAt: r.published_at ?? null, updatedAt: r.updated_at,
});

export const SELECT = {
  product: "*, category:product_categories(*), brand:brands(*)",
  combo: "*, items:combo_items(*, product:products(*, category:product_categories(*), brand:brands(*)))",
  contractor: "*, province:provinces(*), contractor_brands(brand:brands(*)), projects(count)",
  project: "*, province:provinces(*), contractor:contractors(id, company_name, slug)",
  article: "*, category:article_categories(*)",
} as const;
