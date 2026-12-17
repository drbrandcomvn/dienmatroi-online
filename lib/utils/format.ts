const vnd = new Intl.NumberFormat("vi-VN");

export function formatNumber(n: number | null | undefined, digits = 0): string {
  if (n === null || n === undefined || Number.isNaN(n)) return "—";
  return new Intl.NumberFormat("vi-VN", { maximumFractionDigits: digits, minimumFractionDigits: 0 }).format(n);
}

export function formatVnd(n: number | null | undefined): string {
  if (n === null || n === undefined) return "—";
  return `${vnd.format(Math.round(n))} đ`;
}

/** 125.000.000 đ -> "125 triệu", 1.250.000.000 -> "1,25 tỷ" */
export function formatVndShort(n: number | null | undefined): string {
  if (n === null || n === undefined) return "—";
  if (Math.abs(n) >= 1e9) return `${formatNumber(n / 1e9, 2)} tỷ đ`;
  if (Math.abs(n) >= 1e6) return `${formatNumber(n / 1e6, 1)} triệu đ`;
  return formatVnd(n);
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "";
  return new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Asia/Ho_Chi_Minh" }).format(new Date(iso));
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "";
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Ho_Chi_Minh",
  }).format(new Date(iso));
}

/** Chuyển tiếng Việt có dấu thành slug không dấu, chữ thường, gạch ngang. */
export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}
