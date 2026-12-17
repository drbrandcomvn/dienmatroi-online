import type { CustomerType, SystemType } from "@/types/domain";

/** Giá trị URL tiếng Việt (không dấu) ↔ giá trị dữ liệu cho bộ lọc combo. */
export const SYSTEM_PARAM: Record<string, SystemType> = { "hoa-luoi": "on_grid", hybrid: "hybrid", "doc-lap": "off_grid", "luu-tru": "storage" };
export const CUSTOMER_PARAM: Record<string, CustomerType> = { "ho-gia-dinh": "household", "nha-tro-dich-vu": "rental", "kinh-doanh": "business", "nha-xuong": "factory" };
