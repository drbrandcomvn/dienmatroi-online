import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { Pagination } from "@/components/shared/pagination";
import { EmptyState } from "@/components/shared/empty-state";
import { ProductCard } from "./product-card";
import { ProductFilters } from "./product-filters";
import { LeadSection } from "@/components/leads/lead-section";
import { getProductCategory, getProductFacets, listProducts } from "@/lib/data/catalog";
import { hasActiveFilters, parseProductParams, productQuery } from "@/lib/products/listing-params";
import { buildMetadata } from "@/lib/seo/metadata";
import { Button } from "@/components/ui/button";
import Link from "next/link";

type Params = Record<string, string | string[] | undefined>;

const DEFAULT_UNIT: Record<string, string> = { "tam-pin": "W", "bien-tan": "kW", "pin-luu-tru": "kWh", "vat-tu": "" };

export async function productListingMetadata(categorySlug: string, params: Params): Promise<Metadata> {
  const cat = await getProductCategory(categorySlug);
  if (!cat) return {};
  const f = parseProductParams(categorySlug, params);
  const base = `/${cat.slug}/`;
  const page = f.page ?? 1;
  return buildMetadata({
    title: `${cat.seoTitle || `${cat.name} – so sánh thông số và giá tham khảo`}${page > 1 ? ` – Trang ${page}` : ""}`,
    description: cat.metaDescription || cat.description || `Danh sách ${cat.name.toLowerCase()} kèm thông số kỹ thuật và giá tham khảo.`,
    // Trang có bộ lọc: canonical về trang gốc và noindex để tránh crawl vô hạn
    path: !hasActiveFilters(f) && page > 1 ? `${base}?trang=${page}` : base,
    noindex: hasActiveFilters(f),
  });
}

export async function ProductListing({ categorySlug, params }: { categorySlug: string; params: Params }) {
  const cat = await getProductCategory(categorySlug);
  if (!cat) notFound();
  const f = parseProductParams(cat.slug, params);
  const [data, facets] = await Promise.all([listProducts(f), getProductFacets(cat.slug)]);
  const base = `/${cat.slug}/`;
  const filtered = hasActiveFilters(f);
  return (
    <>
      <PageHeader title={cat.name} description={cat.description}
        crumbs={[{ name: "Thiết bị", path: "/thiet-bi/" }, { name: cat.name, path: base }]} />
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 lg:grid-cols-[280px_1fr]">
        <aside aria-label="Bộ lọc sản phẩm">
          <ProductFilters basePath={base} brands={facets.brands} types={facets.types} unit={DEFAULT_UNIT[cat.slug] ?? ""}
            values={{ brand: f.brand, type: f.type, segment: f.segment, minCapacity: f.minCapacity, maxCapacity: f.maxCapacity,
              minPrice: f.minPrice, maxPrice: f.maxPrice, sort: f.sort }} />
        </aside>
        <section aria-label="Danh sách sản phẩm">
          <p className="mb-4 text-sm text-muted-foreground" aria-live="polite">{data.total} sản phẩm{filtered ? " phù hợp bộ lọc" : ""}</p>
          {data.items.length === 0 ? (
            <EmptyState title="Chưa có sản phẩm phù hợp"
              description={filtered ? "Thử nới rộng bộ lọc hoặc xóa lọc." : "Danh mục đang được cập nhật dữ liệu đã kiểm chứng."}
              action={filtered ? <Button asChild variant="outline"><Link href={base}>Xóa lọc</Link></Button> : undefined} />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {data.items.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          )}
          <Pagination page={data.page} totalPages={data.totalPages} buildHref={(p) => `${base}${productQuery(f, p)}`} />
        </section>
      </div>
      <div className="mx-auto max-w-3xl px-4 pb-14">
        <LeadSection sourceType="product" defaultNeed="equipment" title={`Cần tư vấn chọn ${cat.name.toLowerCase()}?`} />
      </div>
    </>
  );
}
