"use client";
import { useEffect } from "react";

const KEY = "dmt-attribution";
export interface Attribution {
  utmSource?: string; utmMedium?: string; utmCampaign?: string; utmTerm?: string; utmContent?: string; referrer?: string; landing?: string;
}

/** Lưu nguồn truy cập đầu tiên của phiên (UTM + referrer) để gắn vào Lead. */
export function UtmCapture() {
  useEffect(() => {
    try {
      const p = new URLSearchParams(window.location.search);
      const hasUtm = ["utm_source", "utm_medium", "utm_campaign"].some((k) => p.get(k));
      if (sessionStorage.getItem(KEY) && !hasUtm) return;
      const ref = document.referrer && !document.referrer.startsWith(window.location.origin) ? document.referrer : undefined;
      const data: Attribution = {
        utmSource: p.get("utm_source") ?? undefined, utmMedium: p.get("utm_medium") ?? undefined,
        utmCampaign: p.get("utm_campaign") ?? undefined, utmTerm: p.get("utm_term") ?? undefined,
        utmContent: p.get("utm_content") ?? undefined, referrer: ref, landing: window.location.pathname,
      };
      sessionStorage.setItem(KEY, JSON.stringify(data));
    } catch { /* sessionStorage bị chặn: bỏ qua */ }
  }, []);
  return null;
}

export function readAttribution(): Attribution {
  try { return JSON.parse(sessionStorage.getItem(KEY) || "{}"); } catch { return {}; }
}
