import Link from "next/link";
import { BatteryCharging, Calculator, Cable, Cpu, Grid3x3, PanelTop, PlugZap, Search, Sun, Users, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SectionHeading } from "@/components/shared/page-header";
import { QuickCalc } from "@/components/calculator/quick-calc";
import { ComboCard } from "@/components/combos/combo-card";
import { ProductCard } from "@/components/products/product-card";
import { ArticleCard } from "@/components/blog/article-card";
import { ContractorCard } from "@/components/contractors/contractor-card";
import { ProjectCard } from "@/components/projects/project-card";
import { LeadSection } from "@/components/leads/lead-section";
import { buildMetadata } from "@/lib/seo/metadata";
import { getFeaturedCombos, getFeaturedProducts } from "@/lib/data/catalog";
import { listArticles } from "@/lib/data/content";
import { getFeaturedContractors, getFeaturedProjects } from "@/lib/data/directory";

export const metadata = buildMetadata({
  title: "DIENMATROI.ONLINE – Tra cứu, so sánh thiết bị và kết nối dịch vụ điện mặt trời",
  description: "Tra cứu thiết bị, tính toán hiệu quả đầu tư và kết nối đơn vị thi công điện mặt trời phù hợp tại Việt Nam.",
  path: "/",
  absoluteTitle: true,
});

const CATEGORIES = [
  { href: "/tam-pin/", label: "Tấm pin", desc: "Công suất, hiệu suất, công nghệ cell", icon: PanelTop },
  { href: "/bien-tan/", label: "Biến tần", desc: "Hòa lưới, hybrid, 1 pha và 3 pha", icon: Cpu },
  { href: "/pin-luu-tru/", label: "Pin lưu trữ", desc: "Dung lượng, DoD, số chu kỳ", icon: BatteryCharging },
  { href: "/vat-tu/", label: "Vật tư phụ", desc: "Khung, cáp, thiết bị bảo vệ", icon: Cable },
];

const SOLUTIONS = [
  { title: "Điện mặt trời hòa lưới", desc: "Ưu tiên dùng điện mặt trời vào ban ngày, phần thiếu lấy từ lưới. Phù hợp khi phụ tải tập trung ban ngày.", icon: Grid3x3, href: "/combo/?loai=on_grid" },
  { title: "Điện mặt trời hybrid", desc: "Kết hợp lưới điện và pin lưu trữ, có điện dự phòng khi mất điện và dùng điện mặt trời vào buổi tối.", icon: PlugZap, href: "/combo/?loai=hybrid" },
  { title: "Hệ thống có lưu trữ", desc: "Lưu phần điện dư ban ngày để dùng ban đêm, phù hợp nơi điện lưới không ổn định hoặc nhu cầu ban đêm cao.", icon: BatteryCharging, href: "/combo/?loai=storage" },
];

export default async function HomePage() {
  const [combos, products, articles, contractors, projects] = await Promise.all([
    getFeaturedCombos(3), getFeaturedProducts(8), listArticles({ pageSize: 3 }), getFeaturedContractors(3), getFeaturedProjects(3),
  ]);

  return (
    <>
      {/* 2–3. Hero + CTA tính toán */}
      <section className="relative overflow-hidden bg-gradient-to-br from-primary to-[oklch(0.38_0.1_160)] text-primary-foreground">
        <Sun className="pointer-events-none absolute -right-16 -top-16 size-72 text-yellow-300/20" aria-hidden />
        <div className="relative mx-auto max-w-7xl px-4 py-16 md:py-24">
          <div className="max-w-3xl">
            <h1 className="text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl md:text-5xl">
              Giải pháp điện mặt trời phù hợp bắt đầu từ lựa chọn đúng.
            </h1>
            <p className="mt-5 text-lg text-primary-foreground/90 md:text-xl">
              Tra cứu thiết bị, tính toán hiệu quả đầu tư và kết nối đơn vị thi công điện mặt trời phù hợp.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg" className="h-12 bg-yellow-400 px-6 text-base font-semibold text-gray-900 hover:bg-yellow-300">
                <Link href="/cong-cu/tinh-dien-mat-troi/"><Calculator /> Tính toán hệ thống</Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="h-12 border-white/60 bg-transparent px-6 text-base text-white hover:bg-white/10 hover:text-white">
                <Link href="/nha-thau/"><Users /> Tìm nhà thầu</Link>
              </Button>
            </div>
          </div>
          <div className="mt-10 max-w-2xl">
            <p className="mb-2 text-sm font-medium text-primary-foreground/90">Ước tính nhanh từ hóa đơn tiền điện:</p>
            <QuickCalc />
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-20 px-4 py-16">
        {/* 4. Danh mục thiết bị */}
        <section aria-labelledby="danh-muc">
          <SectionHeading title="Danh mục thiết bị" description="Tra cứu thông số kỹ thuật, datasheet và so sánh tối đa 3 thiết bị cùng loại." />
          <h2 id="danh-muc" className="sr-only">Danh mục thiết bị</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {CATEGORIES.map(({ href, label, desc, icon: Icon }) => (
              <Link key={href} href={href} className="group rounded-xl border bg-card p-6 transition hover:border-primary hover:shadow-md">
                <Icon className="size-9 text-primary" aria-hidden />
                <p className="mt-4 text-lg font-semibold group-hover:text-primary">{label}</p>
                <p className="mt-1 text-sm text-muted-foreground">{desc}</p>
              </Link>
            ))}
          </div>
        </section>

        {/* 5. Giải pháp */}
        <section>
          <SectionHeading title="Giải pháp điện mặt trời" description="Ba nhóm giải pháp phổ biến. Lựa chọn phụ thuộc thời gian sử dụng điện, nhu cầu dự phòng và ngân sách." />
          <div className="grid gap-4 md:grid-cols-3">
            {SOLUTIONS.map(({ title, desc, icon: Icon, href }) => (
              <div key={title} className="flex flex-col rounded-xl bg-surface p-6">
                <Icon className="size-8 text-secondary" aria-hidden />
                <h3 className="mt-4 text-lg font-semibold">{title}</h3>
                <p className="mt-2 flex-1 text-sm leading-6 text-muted-foreground">{desc}</p>
                <Link href={href} className="mt-4 text-sm font-medium text-primary hover:underline">Xem combo phù hợp →</Link>
              </div>
            ))}
          </div>
        </section>

        {/* 6. Công cụ tính công suất */}
        <section className="grid items-center gap-8 rounded-2xl border bg-card p-6 md:grid-cols-2 md:p-10">
          <div>
            <h2 className="text-2xl font-bold md:text-3xl">Công cụ tính công suất và hoàn vốn</h2>
            <p className="mt-3 text-muted-foreground">
              Nhập tiền điện hoặc số kWh mỗi tháng, tỉnh/thành và thời gian sử dụng điện để ước tính công suất phù hợp, sản lượng, diện tích mái, tiền tiết kiệm và combo đề xuất.
            </p>
            <ul className="mt-4 space-y-2 text-sm">
              {["Quy đổi hóa đơn theo biểu giá điện bậc thang hiện hành", "Giờ nắng theo tỉnh/thành", "Hiển thị rõ các giả định đã dùng"].map((t) => (
                <li key={t} className="flex gap-2"><Zap className="size-4 shrink-0 text-primary" aria-hidden />{t}</li>
              ))}
            </ul>
            <Button asChild className="mt-6 h-11"><Link href="/cong-cu/tinh-dien-mat-troi/">Mở công cụ tính</Link></Button>
          </div>
          <div className="grid grid-cols-2 gap-3 text-center">
            {["Công suất đề xuất (kWp)", "Sản lượng/tháng (kWh)", "Tiền tiết kiệm/tháng", "Thời gian hoàn vốn"].map((t) => (
              <div key={t} className="rounded-xl bg-surface p-5"><p className="text-sm text-muted-foreground">{t}</p></div>
            ))}
          </div>
        </section>

        {/* 7. Combo nổi bật */}
        {combos.length > 0 && (
          <section>
            <SectionHeading title="Combo nổi bật" action={<Link href="/combo/" className="text-sm font-medium text-primary hover:underline">Xem tất cả combo →</Link>} />
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">{combos.map((c) => <ComboCard key={c.id} combo={c} />)}</div>
          </section>
        )}

        {/* 8. Sản phẩm nổi bật */}
        {products.length > 0 && (
          <section>
            <SectionHeading title="Sản phẩm nổi bật" action={<Link href="/thiet-bi/" className="text-sm font-medium text-primary hover:underline">Tất cả thiết bị →</Link>} />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{products.map((p) => <ProductCard key={p.id} product={p} />)}</div>
          </section>
        )}

        {/* 9. Hướng dẫn và kiến thức */}
        {articles.items.length > 0 && (
          <section>
            <SectionHeading title="Hướng dẫn và kiến thức" action={<Link href="/cam-nang/" className="text-sm font-medium text-primary hover:underline">Vào cẩm nang →</Link>} />
            <div className="grid gap-6 md:grid-cols-3">{articles.items.map((a) => <ArticleCard key={a.id} article={a} />)}</div>
          </section>
        )}

        {/* 10. Nhà thầu tiêu biểu */}
        {contractors.length > 0 && (
          <section>
            <SectionHeading title="Nhà thầu tiêu biểu" action={<Link href="/nha-thau/" className="text-sm font-medium text-primary hover:underline"><Search className="mr-1 inline size-4" />Tìm theo tỉnh/thành →</Link>} />
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">{contractors.map((c) => <ContractorCard key={c.id} contractor={c} />)}</div>
          </section>
        )}

        {/* 11. Công trình thực tế */}
        {projects.length > 0 && (
          <section>
            <SectionHeading title="Công trình thực tế" action={<Link href="/cong-trinh/" className="text-sm font-medium text-primary hover:underline">Xem công trình →</Link>} />
            <div className="grid gap-6 md:grid-cols-3">{projects.map((p) => <ProjectCard key={p.id} project={p} />)}</div>
          </section>
        )}

        {/* 12. CTA nhận tư vấn */}
        <div className="mx-auto max-w-3xl">
          <LeadSection sourceType="home" />
        </div>
      </div>
    </>
  );
}
