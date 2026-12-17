import "server-only";
import { redirect } from "next/navigation";
import { createSessionClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import type { AppRole } from "@/types/domain";

export interface StaffContext {
  userId: string;
  email: string | null;
  fullName: string | null;
  role: AppRole;
  supabase: Awaited<ReturnType<typeof createSessionClient>>;
}

export const ROLE_LABELS: Record<AppRole, string> = { super_admin: "Super Admin", editor: "Biên tập viên", sales: "Kinh doanh" };

/** Lấy người dùng đang đăng nhập + vai trò. null nếu chưa đăng nhập hoặc tài khoản bị khóa. */
export async function getStaff(): Promise<StaffContext | null> {
  if (!isSupabaseConfigured()) return null;
  const supabase = await createSessionClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase.from("profiles").select("full_name, email, role, is_active").eq("id", user.id).maybeSingle();
  if (!profile || !profile.is_active) return null;
  return { userId: user.id, email: profile.email ?? user.email ?? null, fullName: profile.full_name, role: profile.role as AppRole, supabase };
}

/** Bắt buộc đăng nhập với một trong các vai trò. Dùng ở mọi trang và Server Action của Admin. */
export async function requireStaff(roles: AppRole[] = ["super_admin", "editor", "sales"]): Promise<StaffContext> {
  const staff = await getStaff();
  if (!staff) redirect("/admin/dang-nhap/");
  if (!roles.includes(staff.role)) redirect("/admin/?loi=khong-co-quyen");
  return staff;
}

/** Phiên bản cho Server Action: ném lỗi thay vì redirect khi không đủ quyền. */
export async function assertStaff(roles: AppRole[]): Promise<StaffContext> {
  const staff = await getStaff();
  if (!staff || !roles.includes(staff.role)) throw new Error("Không có quyền thực hiện thao tác này");
  return staff;
}
