import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { MediaImage } from "@/components/shared/media-image";
import { LeadSection } from "@/components/leads/lead-section";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { listCombos, getComboBySlug } from "@/lib/data/catalog";
import { PLACEHOLDER_SLUG, withPlaceholder } from "@/lib/data/common";
import { renderMarkdown } from "@/lib/content/markdown";
import { buildMetadata, truncate } from "@/lib/seo/metadata";
import { COMBO_ROLE_LABELS, CUSTOMER_TYPE_LABELS, SYSTEM_TYPE_LABELS } from "@/lib/utils/labels";
import { formatDate, formatNumber, formatVnd } from "@/lib/utils/format";

export async function generateStaticParams() {
  return withPlaceholder((await listCombos()).map((c) => ({ slug: c.slug })), { slug: PLACEHOLDER_SLUG });
}

export async function generateMetadata({ params }: PageProps<"/combo/[slug]">): Promise<Metadata> {
  const c = await getComboBySlug((await params).slug);
  if (!c) return {};
  return buildMetadata({
    title: c.seoTitle || `${c.name} – cấu hình và giá tham khảo`,
    description: c.metaDescription || truncate(c.description) || `Combo ${SYSTEM_TYPE_LABELS[c.systemType]} ${formatNumber(c.systemCapacityKwp, 2)} kWp.`,
    path: `/combo/${c.slug}/`,
    image: c.thumbnailUrl,
  });
}

export default async function ComboPage({ params }: PageProps<"/combo/[slug]">) {
  const c = await getComboBySlug((await params).slug);
  if (!c) notFound();
  const path = `/combo/${c.slug}/`;
  const body = c.description ? renderMarkdown(c.description).html : null;
  const need = c.suitableCustomerTypes[0] ?? "household";
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <Breadcrumbs items={[{ name: "Combo", path: "/combo/" }, { name: c.name, path }]} />
      <div className="mt-6 grid gap-8 lg:grid-cols-2">
        <MediaImage src={c.thumbnailUrl} alt={c.name} className="aspect-[16/10] rounded-xl border" priority sizes="(max-width: 1024px) 100vw, 50vw" />
        <div>
          <div className="flex flex-wrap gap-2">
            <Badge className="bg-primary/10 text-primary">{SYSTEM_TYPE_LABELS[c.systemType]}</Badge>
            <Badge variant="outline">{c.phase} pha</Badge>
          </div>
          <h1 className="mt-3 text-3xl font-bold leading-tight tracking-tight">{c.name}</h1>
          <dl className="mt-5 grid grid-cols-2 gap-4 text-sm">
            <div><dt className="text-muted-foreground">Công suất hệ</dt><dd className="text-lg font-semibold">{formatNumber(c.systemCapacityKwp, 2)} kWp</dd></div>
            <div><dt className="text-muted-foreground">Pin lưu trữ</dt><dd className="text-lg font-semibold">{c.batteryCapacityKwh ? `${formatNumber(c.batteryCapacityKwh, 2)} kWh` : "Không có"}</dd></div>
            <div><dt className="text-muted-foreground">Diện tích mái tối thiểu</dt><dd className="text-lg font-semibold">{c.minimumRoofArea ? `${formatNumber(c.minimumRoofArea)} m²` : "Chưa cập nhật"}</dd></div>
            <div><dt className="text-muted-foreground">Bảo hành</dt><dd className="font-medium">{c.warrantyDescription || "Chưa cập nhật"}</dd></div>
          </dl>
          <p className="mt-4 text-sm text-muted-foreground">Phù hợp: {c.suitableCustomerTypes.map((t) => CUSTOMER_TYPE_LABELS[t]).join(", ")}</p>
          <div className="mt-6 rounded-xl border bg-surface p-5">
            {c.estimatedPrice ? (
              <>
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Giá tham khảo</p>
                <p className="text-2xl font-bold text-primary">{formatVnd(c.estimatedPrice)}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {c.priceSource && <>Nguồn: {c.priceSource}. </>}Cập nhật {formatDate(c.updatedAt)}. Chi phí thực tế phụ thuộc khảo sát.
                </p>
              </>
            ) : <p className="text-2xl font-bold">Giá liên hệ</p>}
            <div className="mt-4 flex flex-wrap gap-3">
              <Button asChild size="lg"><a href="#tu-van">Nhận báo giá combo này</a></Button>
              <Button asChild size="lg" variant="outline"><Link href="/cong-cu/tinh-dien-mat-troi/">Tính công suất phù hợp</Link></Button>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-12 grid gap-10 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 space-y-10">
          <section aria-labelledby="items">
            <h2 id="items" className="text-2xl font-bold">Cấu hình thiết bị</h2>
            {c.items.length === 0 ? <p className="mt-3 text-muted-foreground">Danh sách thiết bị đang được cập nhật.</p> : (
              <div className="mt-4 overflow-x-auto rounded-xl border">
                <table className="w-full min-w-[520px] text-sm">
                  <thead className="bg-surface text-left"><tr>
                    <th scope="col" className="p-3">Hạng mục</th><th scope="col" className="p-3">Thiết bị</th>
                    <th scope="col" className="p-3 text-right">Số lượng</th><th scope="col" className="p-3">Ghi chú</th>
                  </tr></thead>
                  <tbody>
                    {c.items.map((i) => (
                      <tr key={i.id} className="border-t">
                        <td className="p-3 text-muted-foreground">{COMBO_ROLE_LABELS[i.role] ?? i.role}</td>
                        <td className="p-3"><Link href={`/san-pham/${i.product.slug}/`} className="font-medium hover:text-primary">{i.product.name}</Link></td>
                        <td className="p-3 text-right">{formatNumber(i.quantity)}</td>
                        <td className="p-3 text-muted-foreground">{i.notes ?? ""}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
          {body && <section><h2 className="text-2xl font-bold">Mô tả</h2><div className="prose-content mt-4" dangerouslySetInnerHTML={{ __html: body }} /></section>}
          <p className="rounded-md border border-warning bg-warning/10 p-4 text-sm">
            Cấu hình mang tính tham khảo. Số lượng thiết bị, khung giá đỡ và vật tư thực tế cần điều chỉnh theo khảo sát mái, phụ tải và điều kiện đấu nối.
          </p>
        </div>
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <LeadSection sourceType="combo" interestedComboSlug={c.slug} showOptional={false}
            defaultNeed={need === "factory" ? "factory" : need === "business" ? "business" : need === "rental" ? "rental" : "household"}
            title="Nhận tư vấn combo này" />
        </aside>
      </div>
    </div>
  );
}
