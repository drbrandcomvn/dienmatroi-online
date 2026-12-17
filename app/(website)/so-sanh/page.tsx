import type { Metadata } from "next";
import Link from "next/link";
import { X } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { PriceTag } from "@/components/products/price-tag";
import { MediaImage } from "@/components/shared/media-image";
import { ComparePicker } from "@/components/comparison/compare-picker";
import { Button } from "@/components/ui/button";
import { getProductsBySlugs } from "@/lib/data/catalog";
import { formatSpec, orderedSpecKeys, specLabel } from "@/lib/products/specs";
import { buildMetadata } from "@/lib/seo/metadata";
import { sp } from "@/lib/utils/search-params";
import { formatNumber } from "@/lib/utils/format";
import { cn } from "@/lib/utils";
import type { Product } from "@/types/domain";

export const instant = false;

// Trang so sánh phụ thuộc tham số → không index, canonical về trang gốc
export const metadata: Metadata = buildMetadata({
  title: "So sánh thiết bị điện mặt trời",
  description: "So sánh thông số kỹ thuật tối đa 3 thiết bị điện mặt trời cùng loại, làm nổi bật điểm khác nhau.",
  path: "/so-sanh/",
  noindex: true,
});

function parseSlugs(raw: string | undefined): string[] {
  return [...new Set((raw ?? "").split(",").map((s) => s.trim()).filter((s) => /^[a-z0-9-]{1,120}$/.test(s)))].slice(0, 3);
}

type Row = { label: string; values: string[] };

function buildRows(products: Product[]): Row[] {
  const base: Row[] = [
    { label: "Thương hiệu", values: products.map((p) => p.brand.name) },
    { label: "Model", values: products.map((p) => p.model) },
    { label: "Công suất/dung lượng", values: products.map((p) => (p.capacity !== null ? `${formatNumber(p.capacity, 2)} ${p.unit ?? ""}`.trim() : "Chưa cập nhật")) },
    { label: "Bảo hành", values: products.map((p) => (p.warrantyYears ? `${p.warrantyYears} năm` : "Chưa cập nhật")) },
  ];
  const keys = orderedSpecKeys(products[0].category.slug, products.map((p) => p.specifications));
  return [...base, ...keys.map((k) => ({ label: specLabel(k), values: products.map((p) => formatSpec(p.specifications[k])) }))];
}

export default async function ComparePage({ searchParams }: PageProps<"/so-sanh">) {
  const slugs = parseSlugs(sp(await searchParams, "sp", 400));
  const found = await getProductsBySlugs(slugs);
  // Giữ thứ tự trên URL, chỉ giữ sản phẩm cùng danh mục với sản phẩm đầu tiên
  const ordered = slugs.map((s) => found.find((p) => p.slug === s)).filter((p): p is Product => Boolean(p));
  const products = ordered.filter((p) => p.category.id === ordered[0]?.category.id);
  const dropped = ordered.length - products.length;
  const rows = products.length ? buildRows(products) : [];
  const hrefWithout = (slug: string) => {
    const rest = products.filter((p) => p.slug !== slug).map((p) => p.slug);
    return rest.length ? `/so-sanh/?sp=${rest.join(",")}` : "/so-sanh/";
  };

  return (
    <>
      <PageHeader title="So sánh thiết bị" crumbs={[{ name: "So sánh", path: "/so-sanh/" }]}
        description="So sánh tối đa 3 sản phẩm cùng danh mục. Dòng có nền màu là thông số khác nhau. Bảng chỉ trình bày dữ liệu, không kết luận sản phẩm nào tốt hơn: lựa chọn phù hợp phụ thuộc nhu cầu và điều kiện lắp đặt." />
      <div className="mx-auto max-w-7xl space-y-8 px-4 py-10">
        {dropped > 0 && <p role="status" className="rounded-md border border-warning bg-warning/10 p-3 text-sm">Đã bỏ {dropped} sản phẩm khác danh mục: chỉ so sánh được các sản phẩm cùng loại.</p>}
        <ComparePicker category={products[0]?.category.slug ?? null}
          current={products.map((p) => ({ id: p.id, slug: p.slug, name: p.name, category: p.category.slug }))} />
        {products.length < 2 ? (
          <p className="text-muted-foreground">Chọn ít nhất 2 sản phẩm để xem bảng so sánh. Bạn cũng có thể bấm &quot;So sánh&quot; trên thẻ sản phẩm ở <Link href="/thiet-bi/" className="text-primary underline">trang thiết bị</Link>.</p>
        ) : (
          <div className="overflow-x-auto rounded-xl border">
            <table className="w-full min-w-[640px] text-sm">
              <caption className="sr-only">Bảng so sánh thông số {products.map((p) => p.name).join(", ")}</caption>
              <thead>
                <tr className="align-top">
                  <th scope="col" className="w-48 bg-surface p-4 text-left">Sản phẩm</th>
                  {products.map((p) => (
                    <th key={p.id} scope="col" className="p-4 text-left font-normal">
                      <div className="flex justify-end">
                        <Link href={hrefWithout(p.slug)} aria-label={`Bỏ ${p.name} khỏi so sánh`} className="rounded p-1 hover:bg-muted"><X className="size-4" /></Link>
                      </div>
                      <MediaImage src={p.thumbnailUrl} alt={p.name} className="aspect-[4/3] rounded-md" sizes="240px" />
                      <Link href={`/san-pham/${p.slug}/`} className="mt-3 block font-semibold hover:text-primary">{p.name}</Link>
                      <div className="mt-2"><PriceTag price={p.price} priceType={p.priceType} /></div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const differs = new Set(r.values).size > 1;
                  return (
                    <tr key={r.label} className={cn("border-t", differs && "bg-accent/60")}>
                      <th scope="row" className="bg-surface p-3 text-left font-medium text-muted-foreground">
                        {r.label}{differs && <span className="sr-only"> (khác nhau)</span>}
                      </th>
                      {r.values.map((v, i) => <td key={i} className="p-3">{v}</td>)}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {products.length >= 2 && (
          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg"><Link href={`/yeu-cau-tu-van/?san-pham=${products[0].slug}`}>Nhận tư vấn chọn thiết bị</Link></Button>
          </div>
        )}
      </div>
    </>
  );
}
