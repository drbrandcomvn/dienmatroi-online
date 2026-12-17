import type { Metadata } from "next";
import { SITE_NAME, SITE_URL, isDemoMode } from "@/lib/env";

export const absoluteUrl = (path = "/") => (path.startsWith("http") ? path : `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`);

interface BuildMetadataInput {
  title: string;
  description: string;
  path: string; // đường dẫn canonical, ví dụ /san-pham/abc/
  image?: string | null;
  type?: "website" | "article";
  noindex?: boolean;
  canonical?: string | null; // ghi đè canonical (ví dụ bài viết có canonical riêng)
  publishedTime?: string | null;
  modifiedTime?: string | null;
  absoluteTitle?: boolean;
}

/** Metadata chuẩn: title, description, canonical, Open Graph, Twitter, robots. */
export function buildMetadata(i: BuildMetadataInput): Metadata {
  const url = absoluteUrl(i.canonical || i.path);
  const image = i.image ? absoluteUrl(i.image) : absoluteUrl("/images/og-default.png");
  // Dữ liệu mẫu không bao giờ được index
  const noindex = i.noindex || isDemoMode();
  return {
    title: i.absoluteTitle ? { absolute: i.title } : i.title,
    description: i.description,
    alternates: { canonical: url },
    openGraph: {
      type: i.type ?? "website",
      url,
      title: i.title,
      description: i.description,
      siteName: SITE_NAME,
      locale: "vi_VN",
      images: [{ url: image, width: 1200, height: 630, alt: i.title }],
      ...(i.type === "article" ? { publishedTime: i.publishedTime ?? undefined, modifiedTime: i.modifiedTime ?? undefined } : {}),
    },
    twitter: { card: "summary_large_image", title: i.title, description: i.description, images: [image] },
    robots: noindex ? { index: false, follow: true } : { index: true, follow: true },
  };
}

/** Rút gọn mô tả về ~155 ký tự, không cắt giữa từ. */
export function truncate(text: string | null | undefined, max = 155): string {
  const t = (text ?? "").replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  return `${t.slice(0, t.lastIndexOf(" ", max - 1))}…`;
}
