import Link from "next/link";
import { ContractorCard } from "./contractor-card";
import { ContractorFilters } from "./contractor-filters";
import { EmptyState } from "@/components/shared/empty-state";
import { getBrands } from "@/lib/data/catalog";
import { getContractorServices, getProvinces, getProvincesWithContractors, listContractors } from "@/lib/data/directory";
import { parseContractorParams } from "@/lib/utils/contractor-params";

type Params = Record<string, string | string[] | undefined>;

/** Danh sách nhà thầu + bộ lọc, dùng cho /nha-thau/ và trang theo tỉnh. */
export async function ContractorDirectory({ params, province, basePath }: { params: Params; province?: string; basePath: string }) {
  const f = parseContractorParams(params, province);
  const [contractors, provinces, brands, services, hubs] = await Promise.all([
    listContractors(f), getProvinces(), getBrands(), getContractorServices(), getProvincesWithContractors(3),
  ]);
  return (
    <div className="space-y-8">
      <ContractorFilters basePath={basePath} provinces={provinces} brands={brands} services={services} lockProvince={Boolean(province)}
        values={{ province: f.province, segment: f.segment, brand: f.brand, service: f.service, verification: f.verification }} />
      <p className="text-sm text-muted-foreground" aria-live="polite">{contractors.length} nhà thầu</p>
      {contractors.length === 0 ? (
        <EmptyState title="Chưa có nhà thầu phù hợp" description="Danh bạ đang được bổ sung. Bạn có thể gửi yêu cầu để được kết nối với đơn vị phù hợp."
          action={<Link href="/yeu-cau-tu-van/" className="font-medium text-primary underline">Gửi yêu cầu tư vấn</Link>} />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{contractors.map((c) => <ContractorCard key={c.id} contractor={c} />)}</div>
      )}
      {!province && hubs.length > 0 && (
        <nav aria-label="Nhà thầu theo tỉnh/thành" className="rounded-xl border bg-surface p-5">
          <h2 className="font-semibold">Nhà thầu theo tỉnh/thành</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {hubs.map((h) => (
              <li key={h.province.id}><Link href={`/nha-thau/${h.province.slug}/`} className="inline-block rounded-full border bg-background px-3 py-1 text-sm hover:border-primary">{h.province.name} ({h.count})</Link></li>
            ))}
          </ul>
        </nav>
      )}
      <p className="text-xs text-muted-foreground">
        Thông tin nhà thầu do đơn vị cung cấp hoặc tổng hợp từ nguồn công khai. Nhãn &quot;Đã xác minh&quot; chỉ áp dụng khi đã kiểm tra giấy tờ pháp lý.
        dienmatroi.online không xếp hạng hay đánh giá chất lượng nhà thầu.
      </p>
    </div>
  );
}
