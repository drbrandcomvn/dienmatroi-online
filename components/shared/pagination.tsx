import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/** Phân trang bằng liên kết thật (crawl được). `buildHref(page)` trả URL cho từng trang. */
export function Pagination({ page, totalPages, buildHref }: { page: number; totalPages: number; buildHref: (p: number) => string }) {
  if (totalPages <= 1) return null;
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1).filter((p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1);
  const item = "inline-flex size-10 items-center justify-center rounded-md border text-sm font-medium";
  return (
    <nav aria-label="Phân trang" className="mt-10 flex items-center justify-center gap-2">
      {page > 1 ? <Link href={buildHref(page - 1)} rel="prev" className={item} aria-label="Trang trước"><ChevronLeft className="size-4" /></Link> : null}
      {pages.map((p, i) => (
        <span key={p} className="flex items-center gap-2">
          {i > 0 && pages[i - 1] !== p - 1 && <span className="text-muted-foreground">…</span>}
          <Link href={buildHref(p)} aria-current={p === page ? "page" : undefined}
            className={cn(item, p === page ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted")}>{p}</Link>
        </span>
      ))}
      {page < totalPages ? <Link href={buildHref(page + 1)} rel="next" className={item} aria-label="Trang sau"><ChevronRight className="size-4" /></Link> : null}
    </nav>
  );
}
