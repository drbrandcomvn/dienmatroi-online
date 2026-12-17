import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { isDemoMode } from "@/lib/env";
import { createPublicClient } from "@/lib/supabase/public";

export const SETTINGS_TAG = "settings";

export interface OrganizationSettings {
  name: string;
  legalName: string;
  address: string;
  phone: string;
  email: string;
  zaloUrl: string;
  logo: string;
  sameAs: string[];
}

export interface SeoDefaults {
  titleTemplate: string;
  defaultTitle: string;
  defaultDescription: string;
  ogImage: string;
}

export interface SiteSettings {
  organization: OrganizationSettings;
  seo: SeoDefaults;
  consentText: string;
}

const DEFAULTS: SiteSettings = {
  organization: { name: "DIENMATROI.ONLINE", legalName: "TBD", address: "TBD", phone: "", email: "", zaloUrl: "", logo: "/logos/logo.svg", sameAs: [] },
  seo: {
    titleTemplate: "%s | DIENMATROI.ONLINE",
    defaultTitle: "DIENMATROI.ONLINE – Tra cứu, so sánh và kết nối dịch vụ điện mặt trời",
    defaultDescription: "Tra cứu thiết bị, tính toán hiệu quả đầu tư và kết nối đơn vị thi công điện mặt trời phù hợp tại Việt Nam.",
    ogImage: "/images/og-default.png",
  },
  consentText: "Tôi đồng ý để DIENMATROI.ONLINE xử lý dữ liệu cá nhân đã cung cấp nhằm liên hệ tư vấn, theo Chính sách bảo mật.",
};

export async function getSiteSettings(): Promise<SiteSettings> {
  "use cache";
  cacheLife("hours");
  cacheTag(SETTINGS_TAG);
  if (isDemoMode()) return DEFAULTS;
  const res = await createPublicClient().from("site_settings").select("key, value").eq("is_public", true);
  if (res.error || !res.data) return DEFAULTS;
  const map = Object.fromEntries(res.data.map((r) => [r.key, r.value]));
  return {
    organization: { ...DEFAULTS.organization, ...(map.organization ?? {}) },
    seo: { ...DEFAULTS.seo, ...(map.seo_defaults ?? {}) },
    consentText: map.lead_consent_text?.text ?? DEFAULTS.consentText,
  };
}
