import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";

/** IP người gửi (sau proxy Vercel/Hostinger). Chỉ dùng để băm cho rate limit, không lưu thô. */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "unknown").trim();
}

export function hashKey(...parts: string[]): string {
  const salt = process.env.RATE_LIMIT_SALT ?? "dmt-dev-salt";
  return createHash("sha256").update([salt, ...parts].join("|")).digest("hex").slice(0, 32);
}
