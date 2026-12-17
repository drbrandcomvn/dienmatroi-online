import "server-only";
import { createServiceClient, isServiceConfigured } from "@/lib/supabase/service";
import { clientIp, hashKey } from "./request";

// Dự phòng trong bộ nhớ khi chưa có Supabase (dev/demo). Không đáng tin khi chạy nhiều instance.
const memory = new Map<string, { window: number; count: number }>();

/**
 * Trả về true nếu yêu cầu được phép. Khóa = scope + IP đã băm (không lưu IP thô).
 * Ở production dùng hàm Postgres hit_rate_limit (đếm theo cửa sổ thời gian).
 */
export async function allowRequest(scope: string, limit: number, windowSeconds: number): Promise<boolean> {
  const key = `${scope}:${hashKey(await clientIp())}`;
  if (isServiceConfigured()) {
    const { data, error } = await createServiceClient().rpc("hit_rate_limit", { p_key: key, p_window_seconds: windowSeconds });
    if (error) {
      console.error("[rate-limit]", error.message);
      return true; // không chặn người dùng thật khi bộ đếm lỗi; lỗi được ghi log
    }
    return Number(data) <= limit;
  }
  const w = Math.floor(Date.now() / 1000 / windowSeconds);
  const cur = memory.get(key);
  const count = cur && cur.window === w ? cur.count + 1 : 1;
  memory.set(key, { window: w, count });
  if (memory.size > 5000) memory.clear();
  return count <= limit;
}
