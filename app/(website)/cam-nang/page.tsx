import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { CategoryTabs } from "@/components/blog/category-tabs";
import { ArticleGrid } from "@/components/blog/article-grid";
import { getArticleCategories, listArticles } from "@/lib/data/content";
import { buildMetadata } from "@/lib/seo/metadata";
import { spPage } from "@/lib/utils/search-params";

export const instant = false;

export async function generateMetadata({ searchParams }: PageProps<"/cam-nang">): Promise<Metadata> {
  const page = spPage(await searchParams);
  return buildMetadata({
    title: page > 1 ? `Cẩm nang điện mặt trời – Trang ${page}` : "Cẩm nang điện mặt trời: kiến thức, chính sách, hướng dẫn",
    description: "Kiến thức, chính sách, hướng dẫn lắp đặt, so sánh và đánh giá thiết bị điện mặt trời tại Việt Nam, có nguồn tham khảo.",
    path: page > 1 ? `/cam-nang/?trang=${page}` : "/cam-nang/",
  });
}

export default async function BlogIndexPage({ searchParams }: PageProps<"/cam-nang">) {
  const page = spPage(await searchParams);
  const [categories, data] = await Promise.all([getArticleCategories(), listArticles({ page })]);
  return (
    <>
      <PageHeader title="Cẩm nang điện mặt trời" crumbs={[{ name: "Cẩm nang", path: "/cam-nang/" }]}
        description="Kiến thức nền tảng, chính sách, hướng dẫn và so sánh thiết bị giúp bạn lựa chọn giải pháp phù hợp.">
        <CategoryTabs categories={categories} />
      </PageHeader>
      <div className="mx-auto max-w-7xl px-4 py-10"><ArticleGrid data={data} basePath="/cam-nang/" /></div>
    </>
  );
}
