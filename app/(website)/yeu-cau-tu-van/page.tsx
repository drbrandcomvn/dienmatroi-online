import type { Metadata } from "next";
import { CheckCircle2 } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { LeadSection } from "@/components/leads/lead-section";
import { getComboBySlug, getProductBySlug } from "@/lib/data/catalog";
import { getContractorBySlug } from "@/lib/data/directory";
import { buildMetadata } from "@/lib/seo/metadata";
import { sp } from "@/lib/utils/search-params";

export const instant = false;

export const metadata: Metadata = buildMetadata({
  title: "Yêu cầu tư vấn điện mặt trời",
  description: "Gửi yêu cầu tư vấn lắp đặt điện mặt trời cho hộ gia đình, kinh doanh, nhà xưởng. Chỉ cần họ tên, số điện thoại, tỉnh/thành và nhu cầu.",
  path: "/yeu-cau-tu-van/",
});

export default async function ConsultationPage({ searchParams }: PageProps<"/yeu-cau-tu-van">) {
  const p = await searchParams;
  const [contractor, product, combo] = await Promise.all([
    (async () => { const s = sp(p, "nha-thau"); return s ? getContractorBySlug(s) : null; })(),
    (async () => { const s = sp(p, "san-pham"); return s ? getProductBySlug(s) : null; })(),
    (async () => { const s = sp(p, "combo"); return s ? getComboBySlug(s) : null; })(),
  ]);
  const about = contractor?.companyName ?? product?.name ?? combo?.name;
  const sourceType = contractor ? "contractor" : product ? "product" : combo ? "combo" : "consultation";
  return (
    <>
      <PageHeader title="Yêu cầu tư vấn" crumbs={[{ name: "Yêu cầu tư vấn", path: "/yeu-cau-tu-van/" }]}
        description="Để lại thông tin, chuyên viên sẽ liên hệ để tìm hiểu nhu cầu, mái nhà và mức tiêu thụ điện trước khi đề xuất phương án." />
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-10 lg:grid-cols-[1fr_320px]">
        <LeadSection sourceType={sourceType} interestedContractorSlug={contractor?.slug} interestedProductSlug={product?.slug}
          interestedComboSlug={combo?.slug} defaultProvince={contractor?.province?.slug}
          defaultNeed={product ? "equipment" : undefined}
          title={about ? `Tư vấn về: ${about}` : "Thông tin liên hệ"} />
        <aside className="space-y-4 text-sm">
          <h2 className="font-semibold">Quy trình</h2>
          <ol className="space-y-3">
            {["Tiếp nhận yêu cầu và gọi lại xác nhận nhu cầu", "Tư vấn sơ bộ công suất, loại hệ, thiết bị", "Khảo sát mái và hệ thống điện (nếu cần)", "Đề xuất phương án và báo giá"].map((s) => (
              <li key={s} className="flex gap-2"><CheckCircle2 className="size-4 shrink-0 text-primary" aria-hidden />{s}</li>
            ))}
          </ol>
        </aside>
      </div>
    </>
  );
}
