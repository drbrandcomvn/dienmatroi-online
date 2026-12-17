import { createHmac, timingSafeEqual } from "node:crypto";

/** Lịch thử lại sau mỗi lần thất bại: 1 lần gửi đầu + 5 lần thử lại (1 phút, 5 phút, 30 phút, 2 giờ, 12 giờ). */
export const RETRY_DELAYS_MS = [60_000, 5 * 60_000, 30 * 60_000, 2 * 3600_000, 12 * 3600_000];
export const MAX_ATTEMPTS = RETRY_DELAYS_MS.length + 1;

/** Thời điểm thử lại sau khi đã thất bại `attempts` lần; null = hết lượt, cần thao tác thủ công trong Admin. */
export function nextRetryAt(attempts: number, now = Date.now()): Date | null {
  const delay = RETRY_DELAYS_MS[attempts - 1];
  return attempts >= 1 && delay !== undefined ? new Date(now + delay) : null;
}

/** Chữ ký HMAC-SHA256 (hex) của body gửi Make.com, đặt trong header x-dmt-signature. */
export function sign(body: string, secret: string): string {
  return createHmac("sha256", secret).update(body).digest("hex");
}

export function verifySignature(body: string, signature: string, secret: string): boolean {
  const expected = Buffer.from(sign(body, secret), "hex");
  const got = Buffer.from(signature, "hex");
  return expected.length === got.length && timingSafeEqual(expected, got);
}

/** So sánh bí mật dạng chuỗi trong thời gian hằng số (Bearer CRON_SECRET). */
export function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}
