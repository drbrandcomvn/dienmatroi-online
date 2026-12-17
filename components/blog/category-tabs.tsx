import Link from "next/link";
import { cn } from "@/lib/utils";
import type { ArticleCategory } from "@/types/domain";

export function CategoryTabs({ categories, active }: { categories: ArticleCategory[]; active?: string }) {
  const base = "whitespace-nowrap rounded-full border px-4 py-2 text-sm font-medium";
  return (
    <nav aria-label="Chuyên mục" className="-mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pb-1">
      <Link href="/cam-nang/" className={cn(base, !active ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted")}>Tất cả</Link>
      {categories.map((c) => (
        <Link key={c.slug} href={`/cam-nang/${c.slug}/`}
          className={cn(base, active === c.slug ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted")}>{c.name}</Link>
      ))}
    </nav>
  );
}
