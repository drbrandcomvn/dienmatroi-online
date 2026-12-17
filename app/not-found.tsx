import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-4 py-20 text-center">
      <p className="text-sm font-semibold text-primary">404</p>
      <h1 className="mt-2 text-3xl font-bold">Không tìm thấy trang</h1>
      <p className="mt-3 text-muted-foreground">Trang bạn tìm có thể đã được đổi địa chỉ hoặc không còn tồn tại.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button asChild><Link href="/">Về trang chủ</Link></Button>
        <Button asChild variant="outline"><Link href="/cong-cu/tinh-dien-mat-troi/">Công cụ tính</Link></Button>
        <Button asChild variant="outline"><Link href="/cam-nang/">Cẩm nang</Link></Button>
      </div>
    </main>
  );
}
