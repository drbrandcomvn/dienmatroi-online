// Kiểu dữ liệu miền dùng chung cho website, admin và lớp truy cập dữ liệu.

export type ContentStatus = "draft" | "review" | "published" | "archived";
export type PriceType = "listed" | "reference" | "contact";
export type SystemType = "on_grid" | "hybrid" | "off_grid" | "storage";
export type CustomerType = "household" | "rental" | "business" | "factory";
export type Region = "north" | "central" | "south";
export type AppRole = "super_admin" | "editor" | "sales";
export type LeadStatus =
  | "new"
  | "contacted"
  | "qualified"
  | "survey_scheduled"
  | "quoted"
  | "won"
  | "lost"
  | "invalid";
export type SyncStatus = "pending" | "success" | "failed" | "skipped";
export type VerificationStatus = "unverified" | "pending" | "verified";
export type UsageTime = "day" | "night" | "all_day" | "unknown";

export interface Province {
  id: string;
  name: string;
  slug: string;
  region: Region;
}

export interface Brand {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  website: string | null;
  country: string | null;
  description: string | null;
}

export interface ProductCategory {
  id: string;
  name: string;
  slug: string;
  path: string;
  description: string | null;
  seoTitle: string | null;
  metaDescription: string | null;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  category: ProductCategory;
  brand: Brand;
  model: string;
  description: string | null;
  shortDescription: string | null;
  thumbnailUrl: string | null;
  gallery: string[];
  price: number | null;
  originalPrice: number | null;
  priceType: PriceType;
  priceSource: string | null;
  priceUpdatedAt: string | null;
  capacity: number | null;
  unit: string | null;
  productType: string | null;
  phase: number | null;
  segments: CustomerType[];
  warrantyYears: number | null;
  datasheetUrl: string | null;
  /** Trang sản phẩm của hãng (nguồn dữ liệu) */
  sourceUrl?: string | null;
  /** Ghi nguồn ảnh */
  imageCredit?: string | null;
  specifications: Record<string, string | number | boolean | null>;
  pros: string[];
  cons: string[];
  seoTitle: string | null;
  metaDescription: string | null;
  status: ContentStatus;
  featured: boolean;
  updatedAt: string;
}

export interface CompatibleProduct {
  product: Product;
  relationType: string;
  verifiedSource: string;
  notes: string | null;
}

export interface ComboItem {
  id: string;
  product: Product;
  quantity: number;
  role: string;
  notes: string | null;
}

export interface Combo {
  id: string;
  name: string;
  slug: string;
  systemType: SystemType;
  systemCapacityKwp: number;
  phase: number;
  batteryCapacityKwh: number | null;
  estimatedPrice: number | null;
  priceSource: string | null;
  description: string | null;
  thumbnailUrl: string | null;
  suitableCustomerTypes: CustomerType[];
  minimumRoofArea: number | null;
  warrantyDescription: string | null;
  seoTitle: string | null;
  metaDescription: string | null;
  status: ContentStatus;
  featured: boolean;
  items: ComboItem[];
  updatedAt: string;
}

export interface Contractor {
  id: string;
  companyName: string;
  slug: string;
  logoUrl: string | null;
  coverUrl: string | null;
  taxCode: string | null;
  address: string | null;
  province: Province | null;
  serviceAreas: Province[];
  phone: string | null;
  email: string | null;
  website: string | null;
  description: string | null;
  capabilities: string | null;
  certifications: string[];
  experienceYears: number | null;
  customerSegments: CustomerType[];
  services: string[];
  brands: Brand[];
  verificationStatus: VerificationStatus;
  seoTitle: string | null;
  metaDescription: string | null;
  status: ContentStatus;
  featured: boolean;
  projectCount: number;
  updatedAt: string;
}

export interface Project {
  id: string;
  name: string;
  slug: string;
  contractor: Pick<Contractor, "id" | "companyName" | "slug"> | null;
  province: Province | null;
  projectType: CustomerType | null;
  systemType: SystemType | null;
  capacityKwp: number | null;
  panelBrand: string | null;
  inverterBrand: string | null;
  batteryBrand: string | null;
  projectDescription: string | null;
  completedAt: string | null;
  thumbnailUrl: string | null;
  gallery: string[];
  imageCredit: string | null;
  seoTitle: string | null;
  metaDescription: string | null;
  status: ContentStatus;
  featured: boolean;
  updatedAt: string;
}

export interface ArticleCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  seoTitle: string | null;
  metaDescription: string | null;
}

export interface FaqItem {
  q: string;
  a: string;
}

export interface Article {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  featuredImage: string | null;
  featuredImageAlt: string | null;
  category: ArticleCategory;
  authorName: string | null;
  seoTitle: string | null;
  metaDescription: string | null;
  canonicalUrl: string | null;
  focusKeyword: string | null;
  schemaType: string;
  faq: FaqItem[];
  sources: { title: string; url: string }[];
  status: ContentStatus;
  publishedAt: string | null;
  updatedAt: string;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
