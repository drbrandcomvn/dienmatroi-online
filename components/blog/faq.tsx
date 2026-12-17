import type { FaqItem } from "@/types/domain";

/** FAQ hiển thị dạng mở/đóng. Nội dung luôn có trong HTML (crawl được). */
export function Faq({ items, title = "Câu hỏi thường gặp" }: { items: FaqItem[]; title?: string }) {
  if (!items.length) return null;
  return (
    <section aria-labelledby="faq" className="mt-12">
      <h2 id="faq" className="text-2xl font-bold">{title}</h2>
      <div className="mt-4 divide-y rounded-xl border">
        {items.map((f, i) => (
          <details key={i} className="group p-5" open={i === 0}>
            <summary className="cursor-pointer list-none font-semibold marker:hidden">
              <span className="flex items-start justify-between gap-4">{f.q}<span className="text-primary group-open:rotate-45 transition">+</span></span>
            </summary>
            <p className="mt-3 leading-7 text-muted-foreground">{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
