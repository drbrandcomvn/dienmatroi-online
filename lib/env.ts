// Đọc biến môi trường ở một chỗ. Không import file này vào client component
// ngoại trừ các giá trị NEXT_PUBLIC_*.

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://dienmatroi.online").replace(/\/$/, "");
export const SITE_NAME = "DIENMATROI.ONLINE";

export function isSupabaseConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

/** Dữ liệu mẫu được dùng khi chưa có Supabase hoặc khi DEMO_MODE=1. */
export function isDemoMode(): boolean {
  return process.env.DEMO_MODE === "1" || !isSupabaseConfigured();
}
