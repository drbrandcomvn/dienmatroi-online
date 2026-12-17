import Link from "next/link";
import { SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CUSTOMER_TYPE_LABELS } from "@/lib/utils/labels";
import type { Brand } from "@/types/domain";

export interface FilterValues {
  brand?: string; type?: string; segment?: string; minCapacity?: number; maxCapacity?: number;
  minPrice?: number; maxPrice?: number; sort?: string;
}

const sel = "h-10 w-full rounded-md border border-input bg-background px-3 text-sm";
const inp = "h-10 w-full rounded-md border border-input bg-background px-3 text-sm";

/** Bộ lọc dạng form GET (hoạt động cả khi tắt JavaScript). */
export function ProductFilters({ basePath, brands, types, values, unit }: {
  basePath: string; brands: Brand[]; types: string[]; values: FilterValues; unit: string;
}) {
  const fields = (
    <>
      <div className="space-y-1.5">
        <label htmlFor="f-brand" className="text-sm font-medium">Thương hiệu</label>
        <select id="f-brand" name="thuong-hieu" defaultValue={values.brand ?? ""} className={sel}>
          <option value="">Tất cả</option>
          {brands.map((b) => <option key={b.slug} value={b.slug}>{b.name}</option>)}
        </select>
      </div>
      {types.length > 0 && (
        <div className="space-y-1.5">
          <label htmlFor="f-type" className="text-sm font-medium">Loại thiết bị</label>
          <select id="f-type" name="loai" defaultValue={values.type ?? ""} className={sel}>
            <option value="">Tất cả</option>
            {types.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
      )}
      <div className="space-y-1.5">
        <label htmlFor="f-seg" className="text-sm font-medium">Phân khúc ứng dụng</label>
        <select id="f-seg" name="phan-khuc" defaultValue={values.segment ?? ""} className={sel}>
          <option value="">Tất cả</option>
          {Object.entries(CUSTOMER_TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>
      <fieldset className="space-y-1.5">
        <legend className="text-sm font-medium">Công suất ({unit})</legend>
        <div className="flex gap-2">
          <input aria-label="Công suất từ" name="cong-suat-tu" type="number" min={0} step="any" placeholder="Từ" defaultValue={values.minCapacity} className={inp} />
          <input aria-label="Công suất đến" name="cong-suat-den" type="number" min={0} step="any" placeholder="Đến" defaultValue={values.maxCapacity} className={inp} />
        </div>
      </fieldset>
      <fieldset className="space-y-1.5">
        <legend className="text-sm font-medium">Mức giá (đ)</legend>
        <div className="flex gap-2">
          <input aria-label="Giá từ" name="gia-tu" type="number" min={0} step={100000} placeholder="Từ" defaultValue={values.minPrice} className={inp} />
          <input aria-label="Giá đến" name="gia-den" type="number" min={0} step={100000} placeholder="Đến" defaultValue={values.maxPrice} className={inp} />
        </div>
        <p className="text-xs text-muted-foreground">Lọc giá chỉ áp dụng cho sản phẩm có giá niêm yết hoặc tham khảo.</p>
      </fieldset>
      <div className="space-y-1.5">
        <label htmlFor="f-sort" className="text-sm font-medium">Sắp xếp</label>
        <select id="f-sort" name="sap-xep" defaultValue={values.sort ?? "featured"} className={sel}>
          <option value="featured">Nổi bật</option>
          <option value="newest">Mới cập nhật</option>
          <option value="capacity_asc">Công suất tăng dần</option>
          <option value="capacity_desc">Công suất giảm dần</option>
          <option value="price_asc">Giá tăng dần</option>
          <option value="price_desc">Giá giảm dần</option>
        </select>
      </div>
      <div className="flex gap-2 pt-2">
        <Button type="submit" className="flex-1">Áp dụng</Button>
        <Button asChild variant="outline"><Link href={basePath}>Xóa lọc</Link></Button>
      </div>
    </>
  );
  return (
    <form method="get" action={basePath} className="space-y-4">
      <details className="rounded-xl border bg-card p-4 lg:hidden">
        <summary className="flex cursor-pointer items-center gap-2 font-semibold"><SlidersHorizontal className="size-4" /> Bộ lọc và sắp xếp</summary>
        <div className="mt-4 space-y-4">{fields}</div>
      </details>
      <div className="hidden space-y-4 rounded-xl border bg-card p-5 lg:block">{fields}</div>
    </form>
  );
}
