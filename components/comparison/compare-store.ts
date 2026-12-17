"use client";
import { useSyncExternalStore } from "react";

export interface CompareItem { id: string; slug: string; name: string; category: string }
const KEY = "dmt-compare";
export const MAX_COMPARE = 3;
const listeners = new Set<() => void>();
const EMPTY: CompareItem[] = [];
let cache: CompareItem[] | null = null;

function read(): CompareItem[] {
  if (typeof window === "undefined") return EMPTY;
  if (cache) return cache;
  try { cache = JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { cache = []; }
  return cache!;
}
function write(items: CompareItem[]) {
  cache = items;
  localStorage.setItem(KEY, JSON.stringify(items));
  listeners.forEach((l) => l());
}

export const compareStore = {
  subscribe(l: () => void) { listeners.add(l); return () => listeners.delete(l); },
  get: read,
  /** Trả về thông báo lỗi nếu không thêm được. */
  add(item: CompareItem): string | null {
    const items = read();
    if (items.some((i) => i.id === item.id)) return null;
    if (items.length && items[0].category !== item.category) return "Chỉ so sánh được các sản phẩm cùng danh mục. Hãy xóa danh sách hiện tại trước.";
    if (items.length >= MAX_COMPARE) return `Chỉ so sánh tối đa ${MAX_COMPARE} sản phẩm.`;
    write([...items, item]);
    return null;
  },
  remove(id: string) { write(read().filter((i) => i.id !== id)); },
  clear() { write([]); },
};

export function useCompare() {
  return useSyncExternalStore(compareStore.subscribe, compareStore.get, () => EMPTY);
}
