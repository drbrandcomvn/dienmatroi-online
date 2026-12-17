import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumbLd } from "@/lib/seo/jsonld";

export interface Crumb { name: string; path: string }

/** Breadcrumb hiển thị + BreadcrumbList JSON-LD. Phần tử đầu luôn là Trang chủ. */
export function Breadcrumbs({ items }: { items: Crumb[] }) {
  const all = [{ name: "Trang chủ", path: "/" }, ...items];
  return (
    <>
      <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
        <ol className="flex flex-wrap items-center gap-1">
          {all.map((c, i) => (
            <li key={c.path} className="flex items-center gap-1">
              {i > 0 && <ChevronRight className="size-3.5" aria-hidden />}
              {i === all.length - 1 ? (
                <span aria-current="page" className="line-clamp-1 text-foreground">{c.name}</span>
              ) : (
                <Link href={c.path} className="hover:text-foreground">{c.name}</Link>
              )}
            </li>
          ))}
        </ol>
      </nav>
      <JsonLd data={breadcrumbLd(all)} />
    </>
  );
}
