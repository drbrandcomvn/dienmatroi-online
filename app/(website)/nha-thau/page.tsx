import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { ContractorDirectory } from "@/components/contractors/contractor-directory";
import { buildMetadata } from "@/lib/seo/metadata";
import { hasContractorFilters } from "@/lib/utils/contractor-params";

export const instant = false;

export async function generateMetadata({ searchParams }: PageProps<"/nha-thau">): Promise<Metadata> {
  return buildMetadata({
    title: "Danh bạ nhà thầu lắp đặt điện mặt trời",
    description: "Tìm đơn vị lắp đặt điện mặt trời theo tỉnh/thành, phân khúc, thương hiệu thiết bị và dịch vụ. Hồ sơ có thông tin pháp lý và công trình đã thực hiện.",
    path: "/nha-thau/",
    noindex: hasContractorFilters(await searchParams),
  });
}

export default async function ContractorsPage({ searchParams }: PageProps<"/nha-thau">) {
  return (
    <>
      <PageHeader title="Nhà thầu điện mặt trời" crumbs={[{ name: "Nhà thầu", path: "/nha-thau/" }]}
        description="Danh bạ đơn vị thi công, lắp đặt, bảo trì hệ thống điện mặt trời trên toàn quốc." />
      <div className="mx-auto max-w-7xl px-4 py-10"><ContractorDirectory params={await searchParams} basePath="/nha-thau/" /></div>
    </>
  );
}
