import type { CustomerType, LeadStatus, PriceType, SystemType, UsageTime, VerificationStatus } from "@/types/domain";

export const CUSTOMER_TYPE_LABELS: Record<CustomerType, string> = {
  household: "Hộ gia đình",
  rental: "Nhà trọ, khách sạn, dịch vụ",
  business: "Kinh doanh, văn phòng",
  factory: "Nhà xưởng, sản xuất",
};

export const SYSTEM_TYPE_LABELS: Record<SystemType, string> = {
  on_grid: "Hòa lưới (On-grid)",
  hybrid: "Hybrid",
  off_grid: "Độc lập (Off-grid)",
  storage: "Có lưu trữ",
};

export const PRICE_TYPE_LABELS: Record<PriceType, string> = {
  listed: "Giá niêm yết",
  reference: "Giá tham khảo",
  contact: "Giá liên hệ",
};

export const USAGE_TIME_LABELS: Record<UsageTime, string> = {
  day: "Chủ yếu ban ngày",
  night: "Chủ yếu ban đêm",
  all_day: "Cả ngày",
  unknown: "Không xác định",
};

export const LEAD_STATUS_LABELS: Record<LeadStatus, string> = {
  new: "Mới",
  contacted: "Đã liên hệ",
  qualified: "Đủ điều kiện",
  survey_scheduled: "Đã hẹn khảo sát",
  quoted: "Đã báo giá",
  won: "Thành công",
  lost: "Thất bại",
  invalid: "Không hợp lệ",
};

export const VERIFICATION_LABELS: Record<VerificationStatus, string> = {
  unverified: "Chưa xác minh",
  pending: "Đang xác minh",
  verified: "Đã xác minh",
};

export const LEAD_NEEDS = {
  household: "Lắp cho hộ gia đình",
  rental: "Lắp cho nhà trọ, khách sạn",
  business: "Lắp cho cửa hàng, văn phòng",
  factory: "Lắp cho nhà xưởng (C&I)",
  battery: "Bổ sung pin lưu trữ / điện dự phòng",
  equipment: "Tư vấn chọn thiết bị",
  maintenance: "Bảo trì, sửa chữa hệ thống",
  other: "Nhu cầu khác",
} as const;
export type LeadNeed = keyof typeof LEAD_NEEDS;

export const LEAD_SOURCE_LABELS: Record<string, string> = {
  home: "Trang chủ",
  calculator: "Calculator",
  product: "Chi tiết sản phẩm",
  combo: "Chi tiết combo",
  contractor: "Hồ sơ nhà thầu",
  blog: "Blog",
  consultation: "Trang tư vấn",
  other: "Khác",
};

export const COMBO_ROLE_LABELS: Record<string, string> = {
  panel: "Tấm pin",
  inverter: "Biến tần",
  battery: "Pin lưu trữ",
  mounting: "Khung giá đỡ",
  cable: "Cáp",
  protection: "Thiết bị bảo vệ",
  monitoring: "Giám sát",
  other: "Khác",
};

/** Nhãn hiển thị cho khóa thông số kỹ thuật (JSONB specifications). */
export const SPEC_LABELS: Record<string, string> = {
  power_wp: "Công suất (Wp)",
  voc_v: "Voc (V)",
  vmp_v: "Vmp (V)",
  isc_a: "Isc (A)",
  imp_a: "Imp (A)",
  efficiency_pct: "Hiệu suất (%)",
  dimensions_mm: "Kích thước (mm)",
  cell_type: "Loại cell",
  technology: "Công nghệ sản xuất",
  ac_power_kw: "Công suất AC (kW)",
  max_dc_power_kw: "Công suất DC tối đa (kW)",
  phase: "Số pha",
  mppt_count: "Số MPPT",
  strings: "Số string",
  mppt_voltage_range_v: "Dải điện áp MPPT (V)",
  max_dc_voltage_v: "Điện áp DC tối đa (V)",
  inverter_type: "Loại inverter",
  capacity_kwh: "Dung lượng (kWh)",
  voltage_v: "Điện áp (V)",
  chemistry: "Công nghệ pin",
  dod_pct: "DoD (%)",
  charge_discharge_kw: "Công suất sạc/xả (kW)",
  cycles: "Số chu kỳ",
  lifetime_years: "Tuổi thọ (năm)",
  expandable: "Khả năng mở rộng",
  accessory_type: "Loại vật tư",
  dimensions: "Kích thước",
  electrical: "Thông số điện",
  material: "Vật liệu",
};

/** Nhóm thông số theo danh mục (thứ tự hiển thị). */
export const SPEC_GROUPS: Record<string, string[]> = {
  "tam-pin": ["power_wp", "voc_v", "vmp_v", "isc_a", "imp_a", "efficiency_pct", "dimensions_mm", "cell_type", "technology"],
  "bien-tan": ["ac_power_kw", "max_dc_power_kw", "phase", "mppt_count", "strings", "mppt_voltage_range_v", "max_dc_voltage_v", "inverter_type", "efficiency_pct"],
  "pin-luu-tru": ["capacity_kwh", "voltage_v", "chemistry", "dod_pct", "charge_discharge_kw", "cycles", "lifetime_years", "expandable"],
  "vat-tu": ["accessory_type", "dimensions", "electrical", "material"],
};
