"use client";
// Đẩy sự kiện vào dataLayer của Google Tag Manager. GA4 nhận qua GTM.
// Không bao giờ đưa dữ liệu cá nhân (tên, số điện thoại, email) vào sự kiện.

export type AnalyticsEvent =
  | "page_view"
  | "view_product"
  | "compare_product"
  | "calculator_start"
  | "calculator_complete"
  | "lead_form_start"
  | "generate_lead"
  | "click_phone"
  | "click_zalo"
  | "download_datasheet";

declare global {
  interface Window {
    dataLayer?: Record<string, unknown>[];
  }
}

export function track(event: AnalyticsEvent, params: Record<string, string | number | boolean | null | undefined> = {}) {
  if (typeof window === "undefined") return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event, ...params });
}
