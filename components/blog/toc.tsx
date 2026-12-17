import type { TocItem } from "@/lib/content/markdown";

export function TableOfContents({ items }: { items: TocItem[] }) {
  if (items.length < 2) return null;
  return (
    <nav aria-label="Mục lục" className="rounded-xl border bg-surface p-5">
      <p className="text-sm font-semibold">Mục lục</p>
      <ol className="mt-3 space-y-2 text-sm">
        {items.map((t) => (
          <li key={t.id} className={t.level === 3 ? "pl-4" : ""}>
            <a href={`#${t.id}`} className="text-muted-foreground hover:text-primary">{t.text}</a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
