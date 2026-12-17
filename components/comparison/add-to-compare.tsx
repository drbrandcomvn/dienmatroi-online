"use client";
import { useState } from "react";
import { Check, GitCompareArrows } from "lucide-react";
import { Button } from "@/components/ui/button";
import { compareStore, useCompare, type CompareItem } from "./compare-store";
import { track } from "@/lib/analytics/track";

export function AddToCompareButton({ product, compact = false }: { product: CompareItem; compact?: boolean }) {
  const items = useCompare();
  const [error, setError] = useState<string | null>(null);
  const added = items.some((i) => i.id === product.id);
  const onClick = () => {
    if (added) { compareStore.remove(product.id); setError(null); return; }
    const err = compareStore.add(product);
    setError(err);
    if (!err) track("compare_product", { action: "add", product_slug: product.slug, category: product.category });
  };
  return (
    <div className="relative">
      <Button type="button" variant={added ? "default" : "outline"} size={compact ? "sm" : "default"} onClick={onClick}
        aria-pressed={added} title={added ? "Bỏ khỏi so sánh" : "Thêm vào so sánh"}>
        {added ? <Check /> : <GitCompareArrows />}
        {compact ? (added ? "Đã chọn" : "So sánh") : added ? "Đã thêm vào so sánh" : "Thêm vào so sánh"}
      </Button>
      {error && <p role="alert" className="absolute right-0 z-10 mt-1 w-60 rounded-md border bg-popover p-2 text-xs shadow">{error}</p>}
    </div>
  );
}
