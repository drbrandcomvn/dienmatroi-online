import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PageHeader, SectionHeading } from "@/components/shared/page-header";
import { ProductCard } from "@/components/products/product-card";
import { getFeaturedProducts, getProductCategories } from "@/lib/data/catalog";
import { buildMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildMetadata({
  title: "Thiết bị điện mặt trời: tấm pin, biến tần, pin lưu trữ, vật tư",
  description: "Tra cứu thông số kỹ thuật và giá tham khảo thiết bị điện mặt trời. So sánh tối đa 3 sản phẩm cùng loại.",
  path: "/thiet-bi/",
});

export default async function EquipmentPage() {
  const [categories, featured] = await Promise.all([getProductCategories(), getFeaturedProducts(8)]);
  return (
    <>
      <PageHeader title="Thiết bị điện mặt trời" crumbs={[{ name: "Thiết bị", path: "/thiet-bi/" }]}
        description="Chọn nhóm thiết bị để xem danh sách, lọc theo thông số và so sánh. Giá hiển thị luôn ghi rõ là giá niêm yết, giá tham khảo hay giá liên hệ." />
      <div className="mx-auto max-w-7xl space-y-14 px-4 py-10">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((c) => (
            <Link key={c.id} href={`/${c.slug}/`} className="group rounded-xl border bg-card p-6 transition hover:border-primary hover:shadow-md">
              <h2 className="text-lg font-semibold group-hover:text-primary">{c.name}</h2>
              {c.description && <p className="mt-2 line-clamp-3 text-sm text-muted-foreground">{c.description}</p>}
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-primary">Xem danh sách <ArrowRight className="size-4" /></span>
            </Link>
          ))}
        </div>
        {featured.length > 0 && (
          <section>
            <SectionHeading title="Sản phẩm nổi bật" />
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{featured.map((p) => <ProductCard key={p.id} product={p} />)}</div>
          </section>
        )}
      </div>
    </>
  );
}
