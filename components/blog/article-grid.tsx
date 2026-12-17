import { ArticleCard } from "./article-card";
import { EmptyState } from "@/components/shared/empty-state";
import { Pagination } from "@/components/shared/pagination";
import type { Article, Paginated } from "@/types/domain";

export function ArticleGrid({ data, basePath }: { data: Paginated<Article>; basePath: string }) {
  if (data.items.length === 0) {
    return <EmptyState title="Chưa có bài viết" description="Nội dung đang được biên tập và sẽ sớm được cập nhật." />;
  }
  return (
    <>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{data.items.map((a) => <ArticleCard key={a.id} article={a} />)}</div>
      <Pagination page={data.page} totalPages={data.totalPages} buildHref={(p) => (p === 1 ? basePath : `${basePath}?trang=${p}`)} />
    </>
  );
}
