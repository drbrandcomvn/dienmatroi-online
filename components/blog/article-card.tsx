import Link from "next/link";
import { MediaImage } from "@/components/shared/media-image";
import { formatDate } from "@/lib/utils/format";
import type { Article } from "@/types/domain";

export const articlePath = (a: Pick<Article, "slug" | "category">) => `/cam-nang/${a.category.slug}/${a.slug}/`;

export function ArticleCard({ article: a }: { article: Article }) {
  const href = articlePath(a);
  return (
    <article className="flex flex-col overflow-hidden rounded-xl border bg-card transition hover:shadow-md">
      <MediaImage src={a.featuredImage} alt={a.featuredImageAlt || a.title} className="aspect-[16/9]" />
      <div className="flex flex-1 flex-col p-5">
        <Link href={`/cam-nang/${a.category.slug}/`} className="text-xs font-semibold uppercase tracking-wide text-primary">{a.category.name}</Link>
        <h3 className="mt-2 text-lg font-semibold leading-snug"><Link href={href} className="hover:text-primary">{a.title}</Link></h3>
        {a.excerpt && <p className="mt-2 line-clamp-3 text-sm text-muted-foreground">{a.excerpt}</p>}
        <p className="mt-auto pt-4 text-xs text-muted-foreground">{formatDate(a.publishedAt)}</p>
      </div>
    </article>
  );
}
