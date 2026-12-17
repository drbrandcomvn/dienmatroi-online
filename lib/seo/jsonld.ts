import { SITE_NAME, SITE_URL } from "@/lib/env";
import { absoluteUrl } from "./metadata";
import type { Article, Contractor, Product } from "@/types/domain";
import type { OrganizationSettings } from "@/lib/data/settings";

type Json = Record<string, unknown>;

export function organizationLd(org: OrganizationSettings): Json {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${SITE_URL}/#organization`,
    name: org.name || SITE_NAME,
    url: SITE_URL,
    logo: absoluteUrl(org.logo || "/logos/logo.svg"),
    ...(org.email ? { email: org.email } : {}),
    ...(org.phone ? { telephone: org.phone } : {}),
    ...(org.sameAs?.length ? { sameAs: org.sameAs } : {}),
  };
}

export function websiteLd(): Json {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    name: SITE_NAME,
    url: SITE_URL,
    inLanguage: "vi-VN",
    publisher: { "@id": `${SITE_URL}/#organization` },
  };
}

export function breadcrumbLd(items: { name: string; path: string }[]): Json {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: absoluteUrl(it.path) })),
  };
}

export function articleLd(a: Article, path: string): Json {
  return {
    "@context": "https://schema.org",
    "@type": a.schemaType || "Article",
    headline: a.title,
    description: a.metaDescription || a.excerpt || undefined,
    image: a.featuredImage ? [absoluteUrl(a.featuredImage)] : undefined,
    datePublished: a.publishedAt ?? undefined,
    dateModified: a.updatedAt,
    author: { "@type": a.authorName ? "Person" : "Organization", name: a.authorName || SITE_NAME },
    publisher: { "@id": `${SITE_URL}/#organization` },
    mainEntityOfPage: absoluteUrl(path),
    inLanguage: "vi-VN",
  };
}

/** FAQPage chỉ khi bài viết thực sự có phần hỏi đáp hiển thị trên trang. */
export function faqLd(faq: { q: string; a: string }[]): Json | null {
  if (!faq.length) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
}

/** Product; Offer CHỈ khi giá niêm yết có nguồn. Không có rating/review. */
export function productLd(p: Product, path: string): Json {
  const hasValidOffer = p.priceType === "listed" && p.price !== null && Boolean(p.priceSource);
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    sku: p.model,
    mpn: p.model,
    brand: { "@type": "Brand", name: p.brand.name },
    category: p.category.name,
    description: p.shortDescription || p.description || undefined,
    image: p.thumbnailUrl ? [absoluteUrl(p.thumbnailUrl)] : undefined,
    url: absoluteUrl(path),
    ...(hasValidOffer
      ? { offers: { "@type": "Offer", price: p.price, priceCurrency: "VND", url: absoluteUrl(path), availability: "https://schema.org/InStock" } }
      : {}),
  };
}

/** LocalBusiness chỉ khi hồ sơ có tên, địa chỉ và số điện thoại. */
export function localBusinessLd(c: Contractor, path: string): Json | null {
  if (!c.address || !c.phone) return null;
  return {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: c.companyName,
    url: absoluteUrl(path),
    image: c.logoUrl ? absoluteUrl(c.logoUrl) : undefined,
    telephone: c.phone,
    email: c.email ?? undefined,
    address: { "@type": "PostalAddress", streetAddress: c.address, addressRegion: c.province?.name, addressCountry: "VN" },
    areaServed: c.serviceAreas.map((p) => p.name),
    ...(c.website ? { sameAs: [c.website] } : {}),
  };
}
