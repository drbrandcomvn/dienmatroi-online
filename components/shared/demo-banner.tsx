import { isDemoMode } from "@/lib/env";

/** Cảnh báo khi website đang chạy bằng dữ liệu mẫu (development). */
export function DemoBanner() {
  if (!isDemoMode()) return null;
  return (
    <div role="status" className="bg-warning/30 px-4 py-2 text-center text-xs font-medium text-foreground sm:text-sm">
      Đang hiển thị <strong>dữ liệu mẫu hư cấu</strong> cho môi trường development. Thương hiệu, sản phẩm và nhà thầu không có thật. Trang được gắn noindex.
    </div>
  );
}
