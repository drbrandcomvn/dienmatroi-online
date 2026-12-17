import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { MediaImage } from "@/components/shared/media-image";
import { TableOfContents } from "@/components/blog/toc";
import { Faq } from "@/components/blog/faq";
import { ArticleCard, articlePath } from "@/components/blog/article-card";
import { LeadSection } from "@/components/leads/lead-section";
import { JsonLd } from "@/components/seo/json-ld";
import { getAllArticleParams, getArticle, getRelatedArticles } from "@/lib/data/content";
import { PLACEHOLDER_SLUG, withPlaceholder } from "@/lib/data/common";
import { renderMarkdown } from "@/lib/content/markdown";
import { articleLd, faqLd } from "@/lib/seo/jsonld";
import { buildMetadata, truncate } from "@/lib/seo/metadata";
import { formatDate } from "@/lib/utils/format";

export async function generateStaticParams() {
  const params = (await getAllArticleParams()).map(({ category, slug }) => ({ category, slug }));
  return withPlaceholder(params, { category: "kien-thuc", slug: PLACEHOLDER_SLUG });
}

export async function generateMetadata({ params }: PageProps<"/cam-nang/[category]/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const a = await getArticle(slug);
  if (!a) return {};
  return buildMetadata({
    title: a.seoTitle || a.title,
    description: a.metaDescription || truncate(a.excerpt) || truncate(a.content.replace(/[#>*_\[\]()]/g, "")),
    path: articlePath(a),
    canonical: a.canonicalUrl,
    image: a.featuredImage,
    type: "article",
    publishedTime: a.publishedAt,
    modifiedTime: a.updatedAt,
  });
}

export default async function ArticlePage({ params }: PageProps<"/cam-nang/[category]/[slug]">) {
  const { category, slug } = await params;
  const a = await getArticle(slug);
  if (!a) notFound();
  // URL chuẩn duy nhất: sai chuyên mục -> 301 về đúng chuyên mục
  if (a.category.slug !== category) permanentRedirect(articlePath(a));

  const { html, toc } = renderMarkdown(a.content);
  const related = await getRelatedArticles(a);
  const path = articlePath(a);

  return (
    <article className="mx-auto max-w-7xl px-4 py-8">
      <JsonLd data={[articleLd(a, path), faqLd(a.faq)]} />
      <Breadcrumbs items={[{ name: "Cẩm nang", path: "/cam-nang/" }, { name: a.category.name, path: `/cam-nang/${a.category.slug}/` }, { name: a.title, path }]} />
      <div className="mt-6 grid gap-10 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0">
          <header>
            <Link href={`/cam-nang/${a.category.slug}/`} className="text-sm font-semibold uppercase tracking-wide text-primary">{a.category.name}</Link>
            <h1 className="mt-2 text-3xl font-bold leading-tight tracking-tight md:text-4xl">{a.title}</h1>
            {a.excerpt && <p className="mt-4 text-lg text-muted-foreground">{a.excerpt}</p>}
            <p className="mt-4 text-sm text-muted-foreground">
              {a.authorName && <>Tác giả: <span className="font-medium text-foreground">{a.authorName}</span> · </>}
              Đăng ngày <time dateTime={a.publishedAt ?? undefined}>{formatDate(a.publishedAt)}</time>
              {a.updatedAt && a.updatedAt.slice(0, 10) !== (a.publishedAt ?? "").slice(0, 10) && (
                <> · Cập nhật <time dateTime={a.updatedAt}>{formatDate(a.updatedAt)}</time></>
              )}
            </p>
          </header>
          {a.featuredImage && <MediaImage src={a.featuredImage} alt={a.featuredImageAlt || a.title} className="mt-6 aspect-[16/9] rounded-xl" priority sizes="(max-width: 1024px) 100vw, 800px" />}
          <div className="mt-6 lg:hidden"><TableOfContents items={toc} /></div>
          <div className="prose-content mt-8" dangerouslySetInnerHTML={{ __html: html }} />
          {a.sources.length > 0 && (
            <section className="mt-10 rounded-xl bg-surface p-5 text-sm">
              <h2 className="font-semibold">Nguồn tham khảo</h2>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                {a.sources.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer nofollow" className="text-secondary underline">{s.title}</a></li>)}
              </ul>
            </section>
          )}
          <Faq items={a.faq} />
          <div className="mt-12"><LeadSection sourceType="blog" /></div>
        </div>
        <aside className="hidden lg:block">
          <div className="sticky top-24 space-y-6">
            <TableOfContents items={toc} />
            <div className="rounded-xl border bg-accent p-5">
              <p className="font-semibold">Ước tính hệ thống cho nhà bạn</p>
              <p className="mt-1 text-sm text-muted-foreground">Nhập tiền điện để biết công suất, sản lượng và thời gian hoàn vốn tham khảo.</p>
              <Link href="/cong-cu/tinh-dien-mat-troi/" className="mt-3 inline-block text-sm font-semibold text-primary hover:underline">Mở công cụ tính →</Link>
            </div>
          </div>
        </aside>
      </div>
      {related.length > 0 && (
        <section className="mt-16">
          <h2 className="text-2xl font-bold">Bài viết liên quan</h2>
          <div className="mt-6 grid gap-6 md:grid-cols-3">{related.map((r) => <ArticleCard key={r.id} article={r} />)}</div>
        </section>
      )}
    </article>
  );
}
