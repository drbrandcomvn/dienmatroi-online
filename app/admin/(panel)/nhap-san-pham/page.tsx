import Link from "next/link";
import { requireStaff } from "@/lib/admin/auth";
import { isAiConfigured } from "@/lib/products/import/ai-extract";
import { ImportClient } from "./import-client";

export const instant = false;
// Quét trang + đọc datasheet bằng AI có thể mất 30-90 giây
export const maxDuration = 300;

export default async function ImportProductPage() {
  const staff = await requireStaff(["super_admin", "editor"]);
  const [cats, brands] = await Promise.all([
    staff.supabase.from("product_categories").select("id, name, slug").order("sort_order"),
    staff.supabase.from("brands").select("id, name").order("name"),
  ]);
  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <Link href="/admin/san-pham/" className="text-sm text-muted-foreground hover:underline">← Sản phẩm</Link>
      <h1 className="text-2xl font-bold">Nhập sản phẩm từ link hãng</h1>
      <p className="rounded-md border border-warning bg-warning/10 p-3 text-sm">
        Dán link trang sản phẩm (hoặc link PDF datasheet) trên website chính thức của hãng. Hệ thống chỉ lấy dữ liệu có trên trang,
        lưu ở trạng thái <strong>Chờ duyệt</strong> hoặc <strong>Nháp</strong> (chưa hiện trên website) kèm link nguồn. Giá luôn để &quot;Liên hệ&quot;. Anh kiểm tra lại từng thông số trước khi xuất bản.
      </p>
      <ImportClient
        categories={(cats.data ?? []).map((c) => ({ id: String(c.id), name: String(c.name), slug: String(c.slug) }))}
        brands={(brands.data ?? []).map((b) => ({ id: String(b.id), name: String(b.name) }))}
        aiOn={isAiConfigured()}
      />
    </div>
  );
}
