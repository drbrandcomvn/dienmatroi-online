import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { SolarCalculator } from "@/components/calculator/solar-calculator";
import { Skeleton } from "@/components/ui/skeleton";
import { getProvinces } from "@/lib/data/directory";
import { getSiteSettings } from "@/lib/data/settings";
import { buildMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildMetadata({
  title: "Công cụ tính điện mặt trời: công suất, tiết kiệm, hoàn vốn",
  description: "Nhập tiền điện hàng tháng để ước tính công suất hệ điện mặt trời phù hợp, sản lượng, diện tích mái, mức tiết kiệm và thời gian hoàn vốn tham khảo.",
  path: "/cong-cu/tinh-dien-mat-troi/",
});

export default async function CalculatorPage() {
  const [provinces, settings] = await Promise.all([getProvinces(), getSiteSettings()]);
  return (
    <>
      <PageHeader title="Công cụ tính điện mặt trời" crumbs={[{ name: "Công cụ tính", path: "/cong-cu/tinh-dien-mat-troi/" }]}
        description="Ước tính nhanh công suất hệ thống, sản lượng, diện tích mái và mức tiết kiệm theo biểu giá điện hiện hành. Mọi giả định được hiển thị kèm kết quả." />
      <div className="mx-auto max-w-7xl px-4 py-10">
        <Suspense fallback={<Skeleton className="h-[640px] w-full rounded-2xl" />}>
          <SolarCalculator provinces={provinces} consentText={settings.consentText} />
        </Suspense>
      </div>
    </>
  );
}
