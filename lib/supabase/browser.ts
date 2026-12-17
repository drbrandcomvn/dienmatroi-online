"use client";
import { createBrowserClient } from "@supabase/ssr";

/** Client trình duyệt, chỉ dùng cho đăng nhập Admin. */
export function createBrowserSupabase() {
  return createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
}
