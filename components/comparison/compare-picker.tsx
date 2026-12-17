"use client";
import { useEffect, useId, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { compareStore, MAX_COMPARE, type CompareItem } from "./compare-store";
import { track } from "@/lib/analytics/track";

interface Hit { id: string; slug: string; name: string; brand: string; category: string }

/** Tìm và thêm sản phẩm vào bảng so sánh (cùng danh mục, tối đa 3). */
export function ComparePicker({ current, category }: { current: CompareItem[]; category: string | null }) {
  const router = useRouter();
  const id = useId();
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [loading, setLoading] = useState(false);
  const full = current.length >= MAX_COMPARE;

  // Đồng bộ danh sách trên URL vào bộ nhớ so sánh của trình duyệt
  useEffect(() => {
    compareStore.clear();
    current.forEach((c) => compareStore.add(c));
  }, [current]);

  useEffect(() => {
    if (full) return;
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams({ q });
        if (category) params.set("danh-muc", category);
        const res = await fetch(`/api/products/?${params}`, { signal: ctrl.signal });
        const json = await res.json();
        setHits((json.items as Hit[]).filter((h) => !current.some((c) => c.id === h.id)));
      } catch { /* hủy hoặc lỗi mạng: giữ kết quả cũ */ } finally { setLoading(false); }
    }, 250);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [q, category, current, full]);

  if (full) return <p className="text-sm text-muted-foreground">Đã đủ {MAX_COMPARE} sản phẩm. Bỏ bớt một sản phẩm để thêm sản phẩm khác.</p>;

  const add = (h: Hit) => {
    track("compare_product", { action: "add", product_slug: h.slug, category: h.category });
    router.push(`/so-sanh/?sp=${[...current.map((c) => c.slug), h.slug].join(",")}`);
  };

  return (
    <div className="rounded-xl border bg-card p-4">
      <label htmlFor={id} className="text-sm font-medium">
        {category ? "Thêm sản phẩm cùng danh mục" : "Tìm sản phẩm để bắt đầu so sánh"}
      </label>
      <div className="relative mt-2">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input id={id} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tên, model hoặc thương hiệu" className="pl-9" />
      </div>
      <ul className="mt-3 max-h-72 divide-y overflow-auto" aria-busy={loading}>
        {hits.map((h) => (
          <li key={h.id}>
            <button type="button" onClick={() => add(h)} className="flex w-full items-center justify-between gap-3 px-2 py-2.5 text-left text-sm hover:bg-muted">
              <span><span className="font-medium">{h.name}</span><span className="ml-2 text-muted-foreground">{h.brand}</span></span>
              <Plus className="size-4 shrink-0 text-primary" aria-hidden />
            </button>
          </li>
        ))}
        {!loading && hits.length === 0 && <li className="px-2 py-3 text-sm text-muted-foreground">Không tìm thấy sản phẩm phù hợp.</li>}
      </ul>
    </div>
  );
}
