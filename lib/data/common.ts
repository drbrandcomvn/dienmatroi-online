import "server-only";
import type { Paginated } from "@/types/domain";

export const PAGE_SIZE = 12;

export function paginate<T>(items: T[], page: number, pageSize = PAGE_SIZE): Paginated<T> {
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const p = Math.min(Math.max(1, page), totalPages);
  return { items: items.slice((p - 1) * pageSize, p * pageSize), total, page: p, pageSize, totalPages };
}

export function toPaginated<T>(items: T[], total: number, page: number, pageSize = PAGE_SIZE): Paginated<T> {
  return { items, total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)) };
}

export function range(page: number, pageSize = PAGE_SIZE): [number, number] {
  const from = (Math.max(1, page) - 1) * pageSize;
  return [from, from + pageSize - 1];
}

/** Ném lỗi Supabase thành Error để error boundary xử lý, kèm ngữ cảnh. */
export function check<T>(res: { data: T | null; error: { message: string } | null }, context: string): T {
  if (res.error) throw new Error(`[${context}] ${res.error.message}`);
  return res.data as T;
}

/** generateStaticParams với Cache Components phải trả ít nhất 1 phần tử. */
export const PLACEHOLDER_SLUG = "__placeholder__";
export function withPlaceholder<T extends Record<string, string>>(params: T[], fallback: T): T[] {
  return params.length > 0 ? params : [fallback];
}
