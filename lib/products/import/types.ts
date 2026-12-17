/** Kiểu dữ liệu dùng chung giữa server action và giao diện nhập sản phẩm. */
export type CategorySlug = "tam-pin" | "bien-tan" | "pin-luu-tru" | "vat-tu";

export interface SpecItem {
  key: string;
  value: string | number;
  /** "page" = bảng thông số trên trang, "datasheet" = PDF, "ai" = AI đọc trang */
  source: "page" | "datasheet" | "ai";
  /** Câu/ô gốc làm bằng chứng để Admin đối chiếu */
  evidence?: string;
}

export interface RawRow { label: string; value: string }

export interface ImportDraft {
  sourceUrl: string;
  host: string;
  name: string | null;
  brandName: string | null;
  model: string | null;
  shortDescription: string | null;
  category: CategorySlug | null;
  images: string[];
  datasheets: { url: string; label: string }[];
  specs: SpecItem[];
  /** Dòng thông số tìm thấy nhưng chưa map được vào khóa chuẩn */
  unmapped: RawRow[];
  capacity: number | null;
  unit: string | null;
  productType: string | null;
  phase: 1 | 3 | null;
  warrantyYears: number | null;
  notes: string[];
  usedAi: boolean;
}
