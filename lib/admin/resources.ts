import type { AppRole } from "@/types/domain";

/** Mô tả khai báo cho CRUD dùng chung trong Admin. RLS ở Postgres vẫn là lớp kiểm soát cuối cùng. */
export type FieldType =
  | "text" | "slug" | "url" | "textarea" | "markdown" | "number" | "integer" | "boolean" | "date" | "datetime"
  | "select" | "multiselect" | "tags" | "json" | "relation" | "relationMulti" | "image";

export interface Option { value: string; label: string }

export interface Field {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  help?: string;
  options?: Option[];
  /** relation / relationMulti: bảng và cột hiển thị */
  relation?: { table: string; label: string; orderBy?: string };
  min?: number;
  max?: number;
  /** Lưu mảng (text[]) hay jsonb cho multiselect/tags */
  storage?: "array" | "json";
  /** Bỏ trống → NULL (mặc định với trường không bắt buộc) */
  section?: string;
  readOnlyOnEdit?: boolean;
}

/** Bảng nối nhiều-nhiều chỉnh sửa cùng bản ghi (ví dụ contractor_brands). */
export interface JoinField {
  name: string;
  label: string;
  table: string;
  fk: string;
  otherFk: string;
  relation: { table: string; label: string };
}

export interface ChildConfig {
  table: string;
  fk: string;
  label: string;
  fields: Field[];
  display: (row: Record<string, unknown>) => string;
}

export interface Resource {
  key: string;
  table: string;
  label: string;
  singular: string;
  roles: AppRole[];
  deleteRoles?: AppRole[];
  fields: Field[];
  listColumns: string[];
  searchColumns: string[];
  orderBy: { column: string; ascending: boolean };
  hasStatus?: boolean;
  /** Cột ảnh hiển thị thu nhỏ đầu mỗi dòng trong danh sách */
  thumbColumn?: string;
  publicPath?: (row: Record<string, unknown>) => string | null;
  tags: (row: Record<string, unknown>) => string[];
  joins?: JoinField[];
  children?: ChildConfig[];
  /** Cảnh báo hiển thị đầu form (ví dụ quy tắc dữ liệu) */
  notice?: string;
}

const STATUS: Option[] = [
  { value: "draft", label: "Nháp" }, { value: "review", label: "Chờ duyệt" },
  { value: "published", label: "Đã xuất bản" }, { value: "archived", label: "Lưu trữ" },
];
const CUSTOMER: Option[] = [
  { value: "household", label: "Hộ gia đình" }, { value: "rental", label: "Nhà trọ, dịch vụ" },
  { value: "business", label: "Kinh doanh" }, { value: "factory", label: "Nhà xưởng" },
];
const SYSTEM: Option[] = [
  { value: "on_grid", label: "Hòa lưới" }, { value: "hybrid", label: "Hybrid" },
  { value: "off_grid", label: "Độc lập" }, { value: "storage", label: "Có lưu trữ" },
];
const PHASE: Option[] = [{ value: "1", label: "1 pha" }, { value: "3", label: "3 pha" }];
const EDITORS: AppRole[] = ["super_admin", "editor"];
const ADMINS: AppRole[] = ["super_admin"];

const seo: Field[] = [
  { name: "seo_title", label: "SEO title", type: "text", max: 70, section: "SEO" },
  { name: "meta_description", label: "Meta description", type: "textarea", max: 170, section: "SEO" },
];
const publishing: Field[] = [
  { name: "status", label: "Trạng thái", type: "select", options: STATUS, required: true, section: "Xuất bản" },
  { name: "featured", label: "Nổi bật", type: "boolean", section: "Xuất bản" },
];

export const RESOURCES: Resource[] = [
  {
    key: "bai-viet", table: "articles", label: "Bài viết", singular: "bài viết", roles: EDITORS, deleteRoles: ADMINS,
    hasStatus: true, listColumns: ["title", "status", "published_at"], searchColumns: ["title", "slug"],
    orderBy: { column: "updated_at", ascending: false },
    publicPath: () => null,
    tags: (r) => ["articles", `article:${r.slug}`],
    fields: [
      { name: "title", label: "Tiêu đề", type: "text", required: true, max: 200 },
      { name: "slug", label: "Slug", type: "slug", required: true },
      { name: "category_id", label: "Chuyên mục", type: "relation", required: true, relation: { table: "article_categories", label: "name", orderBy: "sort_order" } },
      { name: "excerpt", label: "Tóm tắt", type: "textarea", max: 400 },
      { name: "content", label: "Nội dung (Markdown)", type: "markdown", required: true },
      { name: "featured_image", label: "Ảnh đại diện", type: "image" },
      { name: "featured_image_alt", label: "Alt ảnh", type: "text", max: 200 },
      { name: "author_name", label: "Tác giả hiển thị", type: "text", max: 100 },
      { name: "faq", label: "FAQ (JSON: [{\"q\":\"…\",\"a\":\"…\"}])", type: "json", help: "Chỉ thêm khi bài có phần hỏi đáp thật." },
      { name: "sources", label: "Nguồn tham khảo (JSON: [{\"title\":\"…\",\"url\":\"…\"}])", type: "json" },
      ...seo,
      { name: "focus_keyword", label: "Từ khóa chính", type: "text", max: 100, section: "SEO" },
      { name: "canonical_url", label: "Canonical (nếu khác)", type: "url", section: "SEO" },
      { name: "schema_type", label: "Schema", type: "select", section: "SEO", required: true,
        options: ["Article", "BlogPosting", "NewsArticle", "HowTo"].map((v) => ({ value: v, label: v })) },
      { name: "status", label: "Trạng thái", type: "select", options: STATUS, required: true, section: "Xuất bản" },
      { name: "published_at", label: "Ngày xuất bản", type: "datetime", section: "Xuất bản", help: "Để trống: tự điền khi xuất bản." },
    ],
  },
  {
    key: "chuyen-muc", table: "article_categories", label: "Chuyên mục", singular: "chuyên mục", roles: EDITORS,
    listColumns: ["name", "slug", "sort_order"], searchColumns: ["name"], orderBy: { column: "sort_order", ascending: true },
    tags: () => ["articles"],
    fields: [
      { name: "name", label: "Tên", type: "text", required: true }, { name: "slug", label: "Slug", type: "slug", required: true },
      { name: "description", label: "Mô tả", type: "textarea" }, { name: "sort_order", label: "Thứ tự", type: "integer" }, ...seo,
    ],
  },
  {
    key: "san-pham", table: "products", label: "Sản phẩm", singular: "sản phẩm", roles: EDITORS, hasStatus: true, thumbColumn: "thumbnail_url",
    listColumns: ["name", "model", "price_type", "status"], searchColumns: ["name", "model", "slug"],
    orderBy: { column: "updated_at", ascending: false },
    notice: "Chỉ nhập thông số từ datasheet chính thức. Giá phải có nguồn; không có giá thì chọn \"Giá liên hệ\".",
    publicPath: (r) => (r.status === "published" ? `/san-pham/${r.slug}/` : null),
    tags: (r) => ["products", `product:${r.slug}`],
    fields: [
      { name: "name", label: "Tên sản phẩm", type: "text", required: true, max: 200 },
      { name: "slug", label: "Slug", type: "slug", required: true },
      { name: "category_id", label: "Danh mục", type: "relation", required: true, relation: { table: "product_categories", label: "name", orderBy: "sort_order" } },
      { name: "brand_id", label: "Thương hiệu", type: "relation", required: true, relation: { table: "brands", label: "name" } },
      { name: "model", label: "Model", type: "text", required: true, max: 120 },
      { name: "short_description", label: "Mô tả ngắn", type: "textarea", max: 400 },
      { name: "description", label: "Mô tả (Markdown)", type: "markdown" },
      { name: "thumbnail_url", label: "Ảnh chính", type: "image" },
      { name: "gallery", label: "Thư viện ảnh (mỗi dòng một URL)", type: "tags", storage: "json" },
      { name: "capacity", label: "Công suất/dung lượng", type: "number", min: 0, section: "Thông số" },
      { name: "unit", label: "Đơn vị (W, kW, kWh…)", type: "text", max: 20, section: "Thông số" },
      { name: "product_type", label: "Loại (mono-perc, topcon, hybrid, lfp…)", type: "text", max: 60, section: "Thông số" },
      { name: "phase", label: "Số pha", type: "select", options: PHASE, section: "Thông số" },
      { name: "segments", label: "Phân khúc", type: "multiselect", options: CUSTOMER, storage: "array", section: "Thông số" },
      { name: "warranty_years", label: "Bảo hành (năm)", type: "number", min: 0, max: 50, section: "Thông số" },
      { name: "datasheet_url", label: "Datasheet", type: "url", section: "Thông số" },
      { name: "source_url", label: "Nguồn (trang sản phẩm của hãng)", type: "url", section: "Thông số", help: "Tự điền khi nhập từ link hãng." },
      { name: "image_credit", label: "Ghi nguồn ảnh", type: "text", max: 300, section: "Thông số", help: "Chỉ dùng ảnh khi được phép." },
      { name: "specifications", label: "Thông số kỹ thuật (JSON)", type: "json", section: "Thông số", help: "Ví dụ {\"power_wp\": 580, \"efficiency_pct\": 22.5}. Khóa chuẩn xem SPEC_LABELS." },
      { name: "pros", label: "Điểm mạnh (mỗi dòng một ý)", type: "tags", storage: "array", section: "Thông số" },
      { name: "cons", label: "Lưu ý (mỗi dòng một ý)", type: "tags", storage: "array", section: "Thông số" },
      { name: "price_type", label: "Loại giá", type: "select", required: true, section: "Giá",
        options: [{ value: "contact", label: "Giá liên hệ" }, { value: "reference", label: "Giá tham khảo" }, { value: "listed", label: "Giá niêm yết" }] },
      { name: "price", label: "Giá (đ)", type: "number", min: 0, section: "Giá" },
      { name: "original_price", label: "Giá gốc (đ)", type: "number", min: 0, section: "Giá" },
      { name: "price_source", label: "Nguồn giá", type: "text", max: 300, section: "Giá", help: "Bắt buộc khi có giá." },
      ...seo, ...publishing,
    ],
  },
  {
    key: "thuong-hieu", table: "brands", label: "Thương hiệu", singular: "thương hiệu", roles: EDITORS,
    listColumns: ["name", "country", "is_active"], searchColumns: ["name"], orderBy: { column: "name", ascending: true },
    tags: () => ["brands", "products"],
    fields: [
      { name: "name", label: "Tên", type: "text", required: true }, { name: "slug", label: "Slug", type: "slug", required: true },
      { name: "logo_url", label: "Logo", type: "image" }, { name: "website", label: "Website", type: "url" },
      { name: "country", label: "Quốc gia", type: "text" }, { name: "description", label: "Mô tả", type: "textarea" },
      { name: "is_active", label: "Đang hiển thị", type: "boolean" },
    ],
  },
  {
    key: "danh-muc-san-pham", table: "product_categories", label: "Danh mục sản phẩm", singular: "danh mục", roles: EDITORS,
    listColumns: ["name", "path", "sort_order"], searchColumns: ["name"], orderBy: { column: "sort_order", ascending: true },
    notice: "Đường dẫn danh mục gắn với trang cố định của website (/tam-pin/, /bien-tan/…). Không đổi slug khi chưa thêm redirect.",
    tags: () => ["products"],
    fields: [
      { name: "name", label: "Tên", type: "text", required: true }, { name: "slug", label: "Slug", type: "slug", required: true, readOnlyOnEdit: true },
      { name: "path", label: "Đường dẫn", type: "text", required: true, readOnlyOnEdit: true },
      { name: "description", label: "Mô tả", type: "textarea" }, { name: "sort_order", label: "Thứ tự", type: "integer" }, ...seo,
    ],
  },
  {
    key: "tuong-thich", table: "product_compatibilities", label: "Tương thích", singular: "quan hệ tương thích", roles: EDITORS,
    listColumns: ["relation_type", "verified_source", "verified_at"], searchColumns: ["verified_source"], orderBy: { column: "verified_at", ascending: false },
    notice: "Chỉ khai báo tương thích khi có tài liệu kiểm chứng của hãng.",
    tags: () => ["products"],
    fields: [
      { name: "product_a_id", label: "Sản phẩm A", type: "relation", required: true, relation: { table: "products", label: "name" } },
      { name: "product_b_id", label: "Sản phẩm B", type: "relation", required: true, relation: { table: "products", label: "name" } },
      { name: "relation_type", label: "Loại quan hệ", type: "select", required: true,
        options: [{ value: "panel_inverter", label: "Tấm pin – biến tần" }, { value: "inverter_battery", label: "Biến tần – pin lưu trữ" }, { value: "accessory", label: "Vật tư đi kèm" }] },
      { name: "verified_source", label: "Nguồn kiểm chứng", type: "text", required: true, max: 500 },
      { name: "verified_at", label: "Ngày kiểm chứng", type: "date", required: true },
      { name: "notes", label: "Ghi chú", type: "textarea" },
    ],
  },
  {
    key: "combo", table: "combos", label: "Combo", singular: "combo", roles: EDITORS, hasStatus: true,
    listColumns: ["name", "system_type", "system_capacity_kwp", "status"], searchColumns: ["name", "slug"],
    orderBy: { column: "updated_at", ascending: false },
    publicPath: (r) => (r.status === "published" ? `/combo/${r.slug}/` : null),
    tags: () => ["combos"],
    fields: [
      { name: "name", label: "Tên combo", type: "text", required: true }, { name: "slug", label: "Slug", type: "slug", required: true },
      { name: "system_type", label: "Loại hệ", type: "select", options: SYSTEM, required: true },
      { name: "system_capacity_kwp", label: "Công suất (kWp)", type: "number", required: true, min: 0.1 },
      { name: "phase", label: "Số pha", type: "select", options: PHASE, required: true },
      { name: "battery_capacity_kwh", label: "Pin lưu trữ (kWh)", type: "number", min: 0 },
      { name: "minimum_roof_area", label: "Mái tối thiểu (m²)", type: "number", min: 0 },
      { name: "suitable_customer_types", label: "Phù hợp", type: "multiselect", options: CUSTOMER, storage: "array" },
      { name: "estimated_price", label: "Giá tham khảo (đ)", type: "number", min: 0, section: "Giá" },
      { name: "price_source", label: "Nguồn giá", type: "text", section: "Giá" },
      { name: "warranty_description", label: "Bảo hành", type: "text" },
      { name: "thumbnail_url", label: "Ảnh", type: "image" },
      { name: "description", label: "Mô tả (Markdown)", type: "markdown" },
      ...seo, ...publishing,
    ],
    children: [{
      table: "combo_items", fk: "combo_id", label: "Thiết bị trong combo",
      display: (r) => `${(r.product as { name?: string } | null)?.name ?? r.product_id} × ${r.quantity} (${r.role})`,
      fields: [
        { name: "product_id", label: "Sản phẩm", type: "relation", required: true, relation: { table: "products", label: "name" } },
        { name: "role", label: "Hạng mục", type: "select", required: true, options: ["panel", "inverter", "battery", "mounting", "cable", "protection", "monitoring", "other"].map((v) => ({ value: v, label: v })) },
        { name: "quantity", label: "Số lượng", type: "number", required: true, min: 0.01 },
        { name: "notes", label: "Ghi chú", type: "text" },
      ],
    }],
  },
  {
    key: "nha-thau", table: "contractors", label: "Nhà thầu", singular: "nhà thầu", roles: EDITORS, hasStatus: true,
    listColumns: ["company_name", "verification_status", "status"], searchColumns: ["company_name", "slug", "tax_code"],
    orderBy: { column: "updated_at", ascending: false },
    notice: "Không tạo đánh giá/xếp hạng. Chỉ đánh dấu \"Đã xác minh\" sau khi kiểm tra giấy phép kinh doanh/MST. Slug không được trùng slug tỉnh.",
    publicPath: (r) => (r.status === "published" ? `/nha-thau/${r.slug}/` : null),
    tags: () => ["contractors", "projects"],
    fields: [
      { name: "company_name", label: "Tên doanh nghiệp", type: "text", required: true }, { name: "slug", label: "Slug", type: "slug", required: true },
      { name: "tax_code", label: "Mã số thuế", type: "text", max: 20 },
      { name: "logo_url", label: "Logo", type: "image" }, { name: "cover_url", label: "Ảnh bìa", type: "image" },
      { name: "address", label: "Địa chỉ", type: "text" },
      { name: "province_id", label: "Tỉnh trụ sở", type: "relation", relation: { table: "provinces", label: "name", orderBy: "sort_order" } },
      { name: "service_areas", label: "Khu vực phục vụ", type: "relationMulti", relation: { table: "provinces", label: "name", orderBy: "sort_order" } },
      { name: "phone", label: "Điện thoại", type: "text", max: 30 }, { name: "email", label: "Email", type: "text", max: 200 },
      { name: "website", label: "Website", type: "url" },
      { name: "experience_years", label: "Số năm kinh nghiệm", type: "integer", min: 0, max: 100 },
      { name: "customer_segments", label: "Phân khúc", type: "multiselect", options: CUSTOMER, storage: "array" },
      { name: "services", label: "Dịch vụ (mỗi dòng một dịch vụ)", type: "tags", storage: "array" },
      { name: "certifications", label: "Chứng nhận (mỗi dòng một mục)", type: "tags", storage: "array" },
      { name: "description", label: "Giới thiệu (Markdown)", type: "markdown" },
      { name: "capabilities", label: "Năng lực (Markdown)", type: "markdown" },
      { name: "verification_status", label: "Xác minh", type: "select", required: true,
        options: [{ value: "unverified", label: "Chưa xác minh" }, { value: "pending", label: "Đang xác minh" }, { value: "verified", label: "Đã xác minh" }] },
      ...seo, ...publishing,
    ],
    joins: [{ name: "brands", label: "Thương hiệu thiết bị", table: "contractor_brands", fk: "contractor_id", otherFk: "brand_id", relation: { table: "brands", label: "name" } }],
  },
  {
    key: "cong-trinh", table: "projects", label: "Công trình", singular: "công trình", roles: EDITORS, hasStatus: true,
    listColumns: ["name", "capacity_kwp", "status"], searchColumns: ["name", "slug"], orderBy: { column: "updated_at", ascending: false },
    notice: "Chỉ dùng ảnh có quyền sử dụng và ghi nguồn ảnh.",
    publicPath: (r) => (r.status === "published" ? `/cong-trinh/${r.slug}/` : null),
    tags: () => ["projects"],
    fields: [
      { name: "name", label: "Tên công trình", type: "text", required: true }, { name: "slug", label: "Slug", type: "slug", required: true },
      { name: "contractor_id", label: "Nhà thầu", type: "relation", relation: { table: "contractors", label: "company_name" } },
      { name: "province_id", label: "Tỉnh/thành", type: "relation", relation: { table: "provinces", label: "name", orderBy: "sort_order" } },
      { name: "project_type", label: "Loại công trình", type: "select", options: CUSTOMER },
      { name: "system_type", label: "Loại hệ", type: "select", options: SYSTEM },
      { name: "capacity_kwp", label: "Công suất (kWp)", type: "number", min: 0 },
      { name: "panel_brand", label: "Tấm pin", type: "text" }, { name: "inverter_brand", label: "Biến tần", type: "text" },
      { name: "battery_brand", label: "Pin lưu trữ", type: "text" }, { name: "completed_at", label: "Ngày hoàn thành", type: "date" },
      { name: "thumbnail_url", label: "Ảnh chính", type: "image" },
      { name: "gallery", label: "Thư viện ảnh (mỗi dòng một URL)", type: "tags", storage: "json" },
      { name: "image_credit", label: "Nguồn ảnh", type: "text" },
      { name: "project_description", label: "Mô tả (Markdown)", type: "markdown" },
      ...seo, ...publishing,
    ],
  },
  {
    key: "bieu-gia-dien", table: "electricity_tariffs", label: "Biểu giá điện", singular: "biểu giá", roles: ADMINS,
    listColumns: ["version", "effective_from", "is_active"], searchColumns: ["version"], orderBy: { column: "effective_from", ascending: false },
    notice: "Giá chưa VAT, theo văn bản của Bộ Công Thương/EVN. Ghi rõ văn bản và nguồn.",
    tags: () => ["calculator"],
    fields: [
      { name: "version", label: "Phiên bản (ví dụ 2026-11)", type: "text", required: true },
      { name: "effective_from", label: "Hiệu lực từ", type: "date", required: true },
      { name: "legal_reference", label: "Văn bản", type: "text" }, { name: "source_url", label: "Nguồn", type: "url" },
      { name: "vat_percent", label: "VAT (%)", type: "number", required: true, min: 0, max: 20 },
      { name: "residential_tiers", label: "Bậc sinh hoạt (JSON)", type: "json", required: true, help: "[{\"upTo\":100,\"price\":1901},…,{\"upTo\":null,\"price\":3844}]" },
      { name: "business_price", label: "Kinh doanh giờ bình thường (đ/kWh)", type: "number", required: true, min: 0 },
      { name: "manufacturing_price", label: "Sản xuất giờ bình thường (đ/kWh)", type: "number", required: true, min: 0 },
      { name: "is_active", label: "Đang áp dụng", type: "boolean" },
    ],
  },
  {
    key: "cau-hinh-tinh-toan", table: "calculator_configs", label: "Cấu hình công cụ tính", singular: "cấu hình", roles: ADMINS,
    listColumns: ["province_id", "peak_sun_hours", "default_installation_cost"], searchColumns: [], orderBy: { column: "created_at", ascending: true },
    notice: "Dòng không chọn tỉnh là cấu hình mặc định. Trường trống ở dòng tỉnh sẽ dùng giá trị mặc định. Suất đầu tư trống = ẩn chi phí và hoàn vốn.",
    tags: () => ["calculator"],
    fields: [
      { name: "province_id", label: "Tỉnh (trống = mặc định)", type: "relation", relation: { table: "provinces", label: "name", orderBy: "sort_order" } },
      { name: "peak_sun_hours", label: "Giờ nắng quy đổi", type: "number", min: 1, max: 8 },
      { name: "performance_ratio", label: "Hiệu suất hệ thống PR", type: "number", min: 0.5, max: 0.95 },
      { name: "area_per_kwp", label: "m²/kWp", type: "number", min: 3, max: 15 },
      { name: "self_consumption_default", label: "Tỷ lệ tự dùng mặc định", type: "number", min: 0, max: 1 },
      { name: "default_installation_cost", label: "Suất đầu tư (đ/kWp)", type: "number", min: 0 },
      { name: "electricity_tariff_version", label: "Phiên bản biểu giá", type: "text" },
      { name: "data_source", label: "Nguồn số liệu", type: "text" },
    ],
  },
  {
    key: "gia-dinh-tinh-toan", table: "calculator_assumptions", label: "Giả định tính toán", singular: "bộ giả định", roles: ADMINS,
    listColumns: ["is_active", "battery_cost_per_kwh", "export_price"], searchColumns: [], orderBy: { column: "created_at", ascending: false },
    tags: () => ["calculator"],
    fields: [
      { name: "is_active", label: "Đang dùng", type: "boolean" },
      { name: "daytime_share", label: "Tỷ lệ dùng điện ban ngày (JSON)", type: "json", required: true },
      { name: "self_consumption", label: "Tỷ lệ tự dùng (JSON)", type: "json", required: true },
      { name: "installation_cost_by_type", label: "Suất đầu tư theo loại hệ (JSON, đ/kWp)", type: "json", required: true },
      { name: "battery_cost_per_kwh", label: "Chi phí pin (đ/kWh)", type: "number", min: 0 },
      { name: "battery_round_trip_efficiency", label: "Hiệu suất pin", type: "number", required: true, min: 0.5, max: 1 },
      { name: "battery_depth_of_discharge", label: "DoD pin", type: "number", required: true, min: 0.5, max: 1 },
      { name: "om_percent_per_year", label: "Vận hành bảo trì (%/năm)", type: "number", required: true, min: 0, max: 10 },
      { name: "export_price", label: "Giá bán điện dư (đ/kWh)", type: "number", required: true, min: 0 },
    ],
  },
  {
    key: "chuyen-huong", table: "redirects", label: "Chuyển hướng", singular: "chuyển hướng", roles: ADMINS,
    listColumns: ["from_path", "to_path", "status_code", "is_active"], searchColumns: ["from_path", "to_path"], orderBy: { column: "created_at", ascending: false },
    notice: "Có hiệu lực trong tối đa 5 phút.",
    tags: () => [],
    fields: [
      { name: "from_path", label: "Từ đường dẫn (/cu/)", type: "text", required: true },
      { name: "to_path", label: "Đến (/moi/ hoặc URL đầy đủ)", type: "text", required: true },
      { name: "status_code", label: "Mã", type: "select", required: true, options: [{ value: "301", label: "301 vĩnh viễn" }, { value: "302", label: "302 tạm thời" }, { value: "308", label: "308" }] },
      { name: "is_active", label: "Bật", type: "boolean" },
    ],
  },
  {
    key: "cai-dat", table: "site_settings", label: "Cài đặt hệ thống", singular: "cài đặt", roles: ADMINS, deleteRoles: [],
    listColumns: ["key", "is_public"], searchColumns: ["key"], orderBy: { column: "key", ascending: true },
    notice: "organization: thông tin pháp nhân, liên hệ. seo_defaults: tiêu đề/mô tả mặc định. lead_consent_text: câu đồng ý trên form.",
    tags: () => ["settings"],
    fields: [
      { name: "key", label: "Khóa", type: "text", required: true, readOnlyOnEdit: true },
      { name: "value", label: "Giá trị (JSON)", type: "json", required: true },
      { name: "is_public", label: "Công khai (website đọc được)", type: "boolean" },
    ],
  },
];

export function getResource(key: string): Resource | undefined {
  return RESOURCES.find((r) => r.key === key);
}
