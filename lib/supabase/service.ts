import "server-only";
import { createClient } from "@supabase/supabase-js";

/**
 * Client service role: BỎ QUA RLS. Chỉ dùng ở server cho các tác vụ đã được
 * kiểm soát (ghi Lead sau khi validate, ghi log đồng bộ, rate limit).
 * Không bao giờ import vào client component.
 */
export function createServiceClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("Thiếu SUPABASE_SERVICE_ROLE_KEY");
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function isServiceConfigured() {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}
