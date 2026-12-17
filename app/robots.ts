import type { MetadataRoute } from "next";
import { SITE_URL, isDemoMode } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  // Demo/dữ liệu mẫu: chặn toàn bộ để không index dữ liệu giả
  if (isDemoMode()) return { rules: [{ userAgent: "*", disallow: "/" }] };
  return {
    rules: [{
      userAgent: "*",
      allow: "/",
      // Chặn khu quản trị, API và các URL lọc/sắp xếp/so sánh để tránh crawl vô hạn
      disallow: ["/admin/", "/api/", "/so-sanh/", "/*?*sap-xep=", "/*?*gia-tu=", "/*?*gia-den=", "/*?*cong-suat-tu=", "/*?*cong-suat-den="],
    }],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
