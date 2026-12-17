import "server-only";
import { createClient } from "@supabase/supabase-js";

/**
 * Client đọc dữ liệu công khai: dùng anon key, KHÔNG gắn cookie, nên an toàn
 * khi đặt trong hàm "use cache". RLS chỉ trả về bản ghi đã xuất bản.
 */
export function createPublicClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
