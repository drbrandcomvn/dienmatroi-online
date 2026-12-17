/** Dữ liệu gửi Make.com → Google Sheets. Tên trường ổn định: đổi tên cần cập nhật scenario Make. */
export interface MakeLeadPayload {
  event: "lead.created";
  lead_code: string;
  created_at: string;
  full_name: string;
  phone: string;
  email: string | null;
  province: string | null;
  need: string;
  need_label: string;
  customer_type: string | null;
  monthly_bill: number | null;
  roof_area: number | null;
  estimated_capacity_kwp: number | null;
  estimated_monthly_saving: number | null;
  interested_product: string | null;
  interested_combo: string | null;
  interested_contractor: string | null;
  message: string | null;
  source_type: string;
  source_page: string | null;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  admin_url: string;
}
