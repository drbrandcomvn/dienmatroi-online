import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { isDemoMode } from "@/lib/env";
import { createPublicClient } from "@/lib/supabase/public";
import * as demo from "@/lib/demo/dataset";
import { SELECT, mapArticle, mapArticleCategory } from "./mappers";
import { check, paginate, range, toPaginated, PAGE_SIZE } from "./common";
import type { Article, ArticleCategory, Paginated } from "@/types/domain";

export const ARTICLE_TAG = "articles";

export async function getArticleCategories(): Promise<ArticleCategory[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(ARTICLE_TAG);
  if (isDemoMode()) return demo.articleCategoryRows.map(mapArticleCategory);
  const res = await createPublicClient().from("article_categories").select("*").order("sort_order");
  return check(res, "article_categories").map(mapArticleCategory);
}

export async function getArticleCategory(slug: string) {
  return (await getArticleCategories()).find((c) => c.slug === slug) ?? null;
}

export async function listArticles(opts: { category?: string; page?: number; pageSize?: number } = {}): Promise<Paginated<Article>> {
  "use cache";
  cacheLife("hours");
  cacheTag(ARTICLE_TAG);
  const page = opts.page ?? 1;
  const size = opts.pageSize ?? PAGE_SIZE;
  if (isDemoMode()) {
    const items = demo.articleRows.map(mapArticle)
      .filter((a) => !opts.category || a.category.slug === opts.category)
      .sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""));
    return paginate(items, page, size);
  }
  let q = createPublicClient().from("articles").select(SELECT.article, { count: "exact" })
    .eq("status", "published").lte("published_at", new Date().toISOString());
  if (opts.category) {
    const cat = await getArticleCategory(opts.category);
    if (!cat) return toPaginated([], 0, 1, size);
    q = q.eq("category_id", cat.id);
  }
  const [from, to] = range(page, size);
  const res = await q.order("published_at", { ascending: false }).range(from, to);
  const rows = check(res, "articles.list");
  return toPaginated(rows.map(mapArticle), res.count ?? rows.length, page, size);
}

export async function getArticle(slug: string): Promise<Article | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(ARTICLE_TAG, `article:${slug}`);
  if (isDemoMode()) {
    const r = demo.articleRows.find((a) => a.slug === slug);
    return r ? mapArticle(r) : null;
  }
  const res = await createPublicClient().from("articles").select(SELECT.article).eq("slug", slug).eq("status", "published").maybeSingle();
  const row = check(res, "articles.bySlug");
  return row ? mapArticle(row) : null;
}

export async function getRelatedArticles(article: Article, limit = 3): Promise<Article[]> {
  const { items } = await listArticles({ category: article.category.slug, pageSize: limit + 1 });
  const related = items.filter((a) => a.id !== article.id);
  if (related.length >= limit) return related.slice(0, limit);
  const latest = (await listArticles({ pageSize: limit + 2 })).items.filter((a) => a.id !== article.id && !related.some((r) => r.id === a.id));
  return [...related, ...latest].slice(0, limit);
}

export async function getAllArticleParams(): Promise<{ category: string; slug: string; updatedAt: string }[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(ARTICLE_TAG);
  if (isDemoMode()) return demo.articleRows.map((a) => ({ category: a.category.slug, slug: a.slug, updatedAt: a.updated_at }));
  const res = await createPublicClient().from("articles").select("slug, updated_at, category:article_categories(slug)")
    .eq("status", "published").lte("published_at", new Date().toISOString()).limit(5000);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return check(res, "articles.params").map((r: any) => ({ category: r.category.slug, slug: r.slug, updatedAt: r.updated_at }));
}
