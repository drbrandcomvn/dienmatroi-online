import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo/metadata";
import { getAllProductSlugs, getProductCategories, listCombos } from "@/lib/data/catalog";
import { getAllArticleParams, getArticleCategories } from "@/lib/data/content";
import { getAllContractorSlugs, getProvincesWithContractors, listProjects } from "@/lib/data/directory";

/** Chỉ đưa URL chuẩn (canonical, không tham số lọc) của nội dung đã xuất bản. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [productCats, products, combos, articleCats, articles, contractors, hubs, projects] = await Promise.all([
    getProductCategories(), getAllProductSlugs(), listCombos(), getArticleCategories(), getAllArticleParams(),
    getAllContractorSlugs(), getProvincesWithContractors(3), listProjects(),
  ]);
  const page = (path: string, lastModified?: string, priority = 0.6): MetadataRoute.Sitemap[number] =>
    ({ url: absoluteUrl(path), ...(lastModified ? { lastModified } : {}), priority });

  return [
    page("/", undefined, 1),
    page("/cong-cu/tinh-dien-mat-troi/", undefined, 0.9),
    page("/thiet-bi/", undefined, 0.8),
    page("/combo/", undefined, 0.8),
    page("/nha-thau/", undefined, 0.8),
    page("/cong-trinh/", undefined, 0.6),
    page("/cam-nang/", undefined, 0.8),
    page("/yeu-cau-tu-van/", undefined, 0.5),
    page("/gioi-thieu/", undefined, 0.3),
    page("/lien-he/", undefined, 0.3),
    page("/chinh-sach-bao-mat/", undefined, 0.2),
    page("/dieu-khoan-su-dung/", undefined, 0.2),
    ...productCats.map((c) => page(`/${c.slug}/`, undefined, 0.8)),
    ...products.map((p) => page(`/san-pham/${p.slug}/`, p.updatedAt, 0.7)),
    ...combos.map((c) => page(`/combo/${c.slug}/`, c.updatedAt, 0.7)),
    ...articleCats.map((c) => page(`/cam-nang/${c.slug}/`, undefined, 0.6)),
    ...articles.map((a) => page(`/cam-nang/${a.category}/${a.slug}/`, a.updatedAt, 0.7)),
    ...hubs.map((h) => page(`/nha-thau/${h.province.slug}/`, undefined, 0.6)),
    ...contractors.map((c) => page(`/nha-thau/${c.slug}/`, c.updatedAt, 0.6)),
    ...projects.map((p) => page(`/cong-trinh/${p.slug}/`, p.updatedAt, 0.5)),
  ];
}
