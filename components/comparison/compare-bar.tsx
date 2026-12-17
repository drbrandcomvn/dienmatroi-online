"use client";
import Link from "next/link";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { compareStore, useCompare, MAX_COMPARE } from "./compare-store";

/** Thanh nổi cuối màn hình hiển thị các sản phẩm đã chọn để so sánh. */
export function CompareBar() {
  const items = useCompare();
  if (items.length === 0) return null;
  const href = `/so-sanh/?sp=${items.map((i) => i.slug).join(",")}`;
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <ul className="flex flex-wrap gap-2 text-sm">
          {items.map((i) => (
            <li key={i.id} className="flex items-center gap-1 rounded-full border bg-muted px-3 py-1">
              <span className="max-w-[180px] truncate">{i.name}</span>
              <button type="button" onClick={() => compareStore.remove(i.id)} aria-label={`Bỏ ${i.name}`} className="rounded-full p-0.5 hover:bg-background"><X className="size-3.5" /></button>
            </li>
          ))}
          <li className="self-center text-xs text-muted-foreground">{items.length}/{MAX_COMPARE}</li>
        </ul>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={() => compareStore.clear()}>Xóa hết</Button>
          <Button asChild disabled={items.length < 2}>
            <Link href={href} aria-disabled={items.length < 2}>{items.length < 2 ? "Chọn thêm để so sánh" : "So sánh ngay"}</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
