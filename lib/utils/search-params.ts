/** Đọc tham số URL an toàn (chuỗi đầu tiên, đã cắt độ dài). */
export function sp(params: Record<string, string | string[] | undefined>, key: string, max = 100): string | undefined {
  const v = params[key];
  const s = Array.isArray(v) ? v[0] : v;
  return s ? s.slice(0, max) : undefined;
}

export function spNumber(params: Record<string, string | string[] | undefined>, key: string): number | undefined {
  const s = sp(params, key, 20);
  if (!s) return undefined;
  const n = Number(s);
  return Number.isFinite(n) ? n : undefined;
}

export function spPage(params: Record<string, string | string[] | undefined>): number {
  const n = spNumber(params, "trang");
  return n && n >= 1 ? Math.floor(n) : 1;
}
