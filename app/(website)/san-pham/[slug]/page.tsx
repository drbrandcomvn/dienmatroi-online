import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FileDown, ShieldCheck } from "lucide-react";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { MediaImage } from "@/components/shared/media-image";
import { SectionHeading } from "@/components/shared/page-header";
import { PriceTag } from "@/components/products/price-tag";
import { ProductCard } from "@/components/products/product-card";
import { AddToCompareButton } from "@/components/comparison/add-to-compare";
import { LeadSection } from "@/components/leads/lead-section";
import { TrackOnMount } from "@/components/analytics/track-on-mount";
import { TrackedLink } from "@/components/analytics/tracked-link";
import { JsonLd } from "@/components/seo/json-ld";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getAllProductSlugs, getCompatibleProducts, getProductBySlug, getRelatedProducts } from "@/lib/data/catalog";
import { PLACEHOLDER_SLUG, withPlaceholder } from "@/lib/data/common";
import { renderMarkdown } from "@/lib/content/markdown";
import { formatSpec, orderedSpecKeys, specLabel } from "@/lib/products/specs";
import { productLd } from "@/lib/seo/jsonld";
import { buildMetadata, truncate } from "@/lib/seo/metadata";
import { CUSTOMER_TYPE_LABELS } from "@/lib/utils/labels";
import { formatDate, formatNumber } from "@/lib/utils/format";

const RELATION_LABELS: Record<string, string> = {
  panel_inverter: "Tấm pin – biến tần", inverter_battery: "Biến tần – pin lưu trữ", accessory: "Vật tư đi kèm",
};

export async function generateStaticParams() {
  const slugs = (await getAllProductSlugs()).map(({ slug }) => ({ slug }));
  return withPlaceholder(slugs, { slug: PLACEHOLDER_SLUG });
}

export async function generateMetadata({ params }: PageProps<"/san-pham/[slug]">): Promise<Metadata> {
  const p = await getProductBySlug((await params).slug);
  if (!p) return {};
  return buildMetadata({
    title: p.seoTitle || `${p.name} – thông số kỹ thuật`,
    description: p.metaDescription || truncate(p.shortDescription || p.description) || `${p.name} (${p.brand.name}, model ${p.model}).`,
    path: `/san-pham/${p.slug}/`,
    image: p.thumbnailUrl,
  });
}

export default async function ProductPage({ params }: PageProps<"/san-pham/[slug]">) {
  const p = await getProductBySlug((await params).slug);
  if (!p) notFound();
  const path = `/san-pham/${p.slug}/`;
  const [compatibles, related] = await Promise.all([getCompatibleProducts(p.id), getRelatedProducts(p)]);
  const keys = orderedSpecKeys(p.category.slug, [p.specifications]);
  const body = p.description ? renderMarkdown(p.description).html : null;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <JsonLd data={productLd(p, path)} />
      <TrackOnMount event="view_product" params={{ product_slug: p.slug, category: p.category.slug, brand: p.brand.slug }} />
      <Breadcrumbs items={[{ name: "Thiết bị", path: "/thiet-bi/" }, { name: p.category.name, path: `/${p.category.slug}/` }, { name: p.name, path }]} />

      <div className="mt-6 grid gap-8 lg:grid-cols-2">
        <div className="space-y-3">
          <MediaImage src={p.thumbnailUrl} alt={p.name} className="aspect-square rounded-xl border" priority sizes="(max-width: 1024px) 100vw, 50vw" />
          {p.gallery.length > 0 && (
            <div className="grid grid-cols-4 gap-2">
              {p.gallery.slice(0, 4).map((g, i) => <MediaImage key={g} src={g} alt={`${p.name} – ảnh ${i + 2}`} className="aspect-square rounded-md border" sizes="120px" />)}
            </div>
          )}
          {p.imageCredit && <p className="text-xs text-muted-foreground">{p.imageCredit}</p>}
        </div>
        <div>
          <Link href={`/${p.category.slug}/`} className="text-sm font-semibold uppercase tracking-wide text-primary">{p.category.name}</Link>
          <h1 className="mt-2 text-3xl font-bold leading-tight tracking-tight">{p.name}</h1>
          <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
            <dt className="text-muted-foreground">Thương hiệu</dt><dd className="font-medium">{p.brand.name}</dd>
            <dt className="text-muted-foreground">Model</dt><dd className="font-medium">{p.model}</dd>
            {p.capacity !== null && (<><dt className="text-muted-foreground">Công suất/dung lượng</dt><dd className="font-medium">{formatNumber(p.capacity, 2)} {p.unit}</dd></>)}
            {p.phase !== null && (<><dt className="text-muted-foreground">Số pha</dt><dd className="font-medium">{p.phase} pha</dd></>)}
            <dt className="text-muted-foreground">Bảo hành</dt><dd className="font-medium">{p.warrantyYears ? `${p.warrantyYears} năm` : "Chưa cập nhật"}</dd>
          </dl>
          {p.segments.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">{p.segments.map((s) => <Badge key={s} variant="outline">{CUSTOMER_TYPE_LABELS[s]}</Badge>)}</div>
          )}
          {p.shortDescription && <p className="mt-4 leading-7 text-muted-foreground">{p.shortDescription}</p>}
          <div className="mt-6 rounded-xl border bg-surface p-5">
            <PriceTag price={p.price} priceType={p.priceType} originalPrice={p.originalPrice} source={p.priceSource} updatedAt={p.priceUpdatedAt} size="lg" />
            <div className="mt-4 flex flex-wrap gap-3">
              <Button asChild size="lg"><a href="#tu-van">Nhận tư vấn và báo giá</a></Button>
              <AddToCompareButton product={{ id: p.id, slug: p.slug, name: p.name, category: p.category.slug }} />
              {p.datasheetUrl && (
                <Button asChild variant="outline" size="lg">
                  <TrackedLink href={p.datasheetUrl} target="_blank" rel="noopener nofollow" event="download_datasheet" params={{ product_slug: p.slug }}>
                    <FileDown /> Datasheet
                  </TrackedLink>
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-12 grid gap-10 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 space-y-12">
          <section aria-labelledby="specs">
            <h2 id="specs" className="text-2xl font-bold">Thông số kỹ thuật</h2>
            <p className="mt-1 text-sm text-muted-foreground">Theo dữ liệu nhà sản xuất{p.datasheetUrl ? " (xem datasheet)" : ""}{p.sourceUrl ? <>, nguồn: <a href={p.sourceUrl} target="_blank" rel="noopener nofollow" className="underline">trang của hãng</a></> : null}. Mục &quot;Chưa cập nhật&quot; là thông tin chưa được kiểm chứng.</p>
            <table className="mt-4 w-full overflow-hidden rounded-xl border text-sm">
              <tbody>
                {keys.map((k, i) => (
                  <tr key={k} className={i % 2 ? "bg-surface" : ""}>
                    <th scope="row" className="w-1/2 px-4 py-2.5 text-left font-medium text-muted-foreground">{specLabel(k)}</th>
                    <td className="px-4 py-2.5">{formatSpec(p.specifications[k])}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          {(p.pros.length > 0 || p.cons.length > 0) && (
            <section className="grid gap-4 sm:grid-cols-2">
              {p.pros.length > 0 && (
                <div className="rounded-xl border p-5"><h2 className="font-semibold">Điểm mạnh</h2>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">{p.pros.map((x) => <li key={x}>{x}</li>)}</ul></div>
              )}
              {p.cons.length > 0 && (
                <div className="rounded-xl border p-5"><h2 className="font-semibold">Lưu ý</h2>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">{p.cons.map((x) => <li key={x}>{x}</li>)}</ul></div>
              )}
            </section>
          )}

          {body && (
            <section aria-labelledby="desc">
              <h2 id="desc" className="text-2xl font-bold">Mô tả sản phẩm</h2>
              <div className="prose-content mt-4" dangerouslySetInnerHTML={{ __html: body }} />
            </section>
          )}

          {compatibles.length > 0 && (
            <section aria-labelledby="compat">
              <h2 id="compat" className="text-2xl font-bold">Thiết bị tương thích đã kiểm chứng</h2>
              <ul className="mt-4 space-y-3">
                {compatibles.map((c) => (
                  <li key={c.product.id} className="flex items-start gap-3 rounded-xl border p-4">
                    <ShieldCheck className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
                    <div className="text-sm">
                      <Link href={`/san-pham/${c.product.slug}/`} className="font-semibold hover:text-primary">{c.product.name}</Link>
                      <span className="ml-2 text-muted-foreground">({RELATION_LABELS[c.relationType] ?? c.relationType})</span>
                      <p className="mt-1 text-muted-foreground">Nguồn kiểm chứng: {c.verifiedSource}{c.notes ? `. ${c.notes}` : ""}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <p className="text-xs text-muted-foreground">Cập nhật lần cuối: {formatDate(p.updatedAt)}</p>
        </div>
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <LeadSection sourceType="product" defaultNeed="equipment" interestedProductSlug={p.slug} showOptional={false}
            title="Nhận tư vấn về sản phẩm này" />
        </aside>
      </div>

      {related.length > 0 && (
        <section className="mt-16">
          <SectionHeading title={`${p.category.name} khác`} />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{related.map((r) => <ProductCard key={r.id} product={r} />)}</div>
        </section>
      )}
    </div>
  );
}
