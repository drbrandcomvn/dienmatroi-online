import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { CategoryTabs } from "@/components/blog/category-tabs";
import { ArticleGrid } from "@/components/blog/article-grid";
import { getArticleCategories, getArticleCategory, listArticles } from "@/lib/data/content";
import { buildMetadata } from "@/lib/seo/metadata";
import { spPage } from "@/lib/utils/search-params";

export const instant = false;

export async function generateStaticParams() {
  return (await getArticleCategories()).map((c) => ({ category: c.slug }));
}

export async function generateMetadata({ params, searchParams }: PageProps<"/cam-nang/[category]">): Promise<Metadata> {
  const [{ category }, page] = [await params, spPage(await searchParams)];
  const cat = await getArticleCategory(category);
  if (!cat) return {};
  const base = `/cam-nang/${cat.slug}/`;
  return buildMetadata({
    title: `${cat.seoTitle || `${cat.name} điện mặt trời`}${page > 1 ? ` – Trang ${page}` : ""}`,
    description: cat.metaDescription || cat.description || `Bài viết chuyên mục ${cat.name}.`,
    path: page > 1 ? `${base}?trang=${page}` : base,
  });
}

export default async function BlogCategoryPage({ params, searchParams }: PageProps<"/cam-nang/[category]">) {
  const { category } = await params;
  const page = spPage(await searchParams);
  const cat = await getArticleCategory(category);
  if (!cat) notFound();
  const [categories, data] = await Promise.all([getArticleCategories(), listArticles({ category: cat.slug, page })]);
  const base = `/cam-nang/${cat.slug}/`;
  return (
    <>
      <PageHeader title={cat.name} description={cat.description}
        crumbs={[{ name: "Cẩm nang", path: "/cam-nang/" }, { name: cat.name, path: base }]}>
        <CategoryTabs categories={categories} active={cat.slug} />
      </PageHeader>
      <div className="mx-auto max-w-7xl px-4 py-10"><ArticleGrid data={data} basePath={base} /></div>
    </>
  );
}
