import Link from "next/link";
import { Button } from "@/components/ui/button";
import { CUSTOMER_TYPE_LABELS, VERIFICATION_LABELS } from "@/lib/utils/labels";
import type { Brand, Province } from "@/types/domain";

export interface ContractorFilterValues { province?: string; segment?: string; brand?: string; service?: string; verification?: string }
const sel = "h-10 w-full rounded-md border border-input bg-background px-3 text-sm";

/** Bộ lọc nhà thầu dạng form GET. `lockProvince` dùng cho trang theo tỉnh. */
export function ContractorFilters({ basePath, provinces, brands, services, values, lockProvince = false }: {
  basePath: string; provinces: Province[]; brands: Brand[]; services: string[]; values: ContractorFilterValues; lockProvince?: boolean;
}) {
  return (
    <form method="get" action={basePath} className="grid gap-4 rounded-xl border bg-card p-5 sm:grid-cols-2 lg:grid-cols-6 lg:items-end">
      {!lockProvince && (
        <div className="space-y-1.5 lg:col-span-1">
          <label htmlFor="c-prov" className="text-sm font-medium">Tỉnh/thành</label>
          <select id="c-prov" name="tinh" defaultValue={values.province ?? ""} className={sel}>
            <option value="">Tất cả</option>
            {provinces.map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}
          </select>
        </div>
      )}
      <div className="space-y-1.5">
        <label htmlFor="c-seg" className="text-sm font-medium">Phân khúc</label>
        <select id="c-seg" name="phan-khuc" defaultValue={values.segment ?? ""} className={sel}>
          <option value="">Tất cả</option>
          {Object.entries(CUSTOMER_TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          <option value="ci">Thương mại & công nghiệp (C&amp;I)</option>
        </select>
      </div>
      <div className="space-y-1.5">
        <label htmlFor="c-brand" className="text-sm font-medium">Thương hiệu thiết bị</label>
        <select id="c-brand" name="thuong-hieu" defaultValue={values.brand ?? ""} className={sel}>
          <option value="">Tất cả</option>
          {brands.map((b) => <option key={b.slug} value={b.slug}>{b.name}</option>)}
        </select>
      </div>
      <div className="space-y-1.5">
        <label htmlFor="c-svc" className="text-sm font-medium">Dịch vụ</label>
        <select id="c-svc" name="dich-vu" defaultValue={values.service ?? ""} className={sel}>
          <option value="">Tất cả</option>
          {services.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="space-y-1.5">
        <label htmlFor="c-ver" className="text-sm font-medium">Xác minh</label>
        <select id="c-ver" name="xac-minh" defaultValue={values.verification ?? ""} className={sel}>
          <option value="">Tất cả</option>
          {Object.entries(VERIFICATION_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>
      <div className="flex gap-2">
        <Button type="submit" className="flex-1">Lọc</Button>
        <Button asChild variant="outline"><Link href={basePath}>Xóa</Link></Button>
      </div>
    </form>
  );
}
