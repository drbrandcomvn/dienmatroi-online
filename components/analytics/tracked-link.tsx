"use client";
import type { AnchorHTMLAttributes, ReactNode } from "react";
import { track, type AnalyticsEvent } from "@/lib/analytics/track";

/** Thẻ <a> gửi sự kiện khi bấm: click_phone, click_zalo, download_datasheet... */
export function TrackedLink({
  event, params, children, ...rest
}: AnchorHTMLAttributes<HTMLAnchorElement> & { event: AnalyticsEvent; params?: Record<string, string>; children: ReactNode }) {
  return (
    <a {...rest} onClick={(e) => { track(event, params); rest.onClick?.(e); }}>
      {children}
    </a>
  );
}
