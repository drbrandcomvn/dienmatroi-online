import { requireStaff } from "@/lib/admin/auth";
import { updateUser } from "../../actions";
import { InviteForm, UserRow } from "./user-forms";

export const instant = false;

export default async function UsersPage() {
  const staff = await requireStaff(["super_admin"]);
  const { data } = await staff.supabase.from("profiles").select("id, email, full_name, role, is_active").order("created_at");
  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <h1 className="text-2xl font-bold">Người dùng & phân quyền</h1>
      <ul className="text-sm text-muted-foreground">
        <li><strong>Super Admin</strong>: toàn quyền, cài đặt, Lead, người dùng.</li>
        <li><strong>Biên tập viên</strong>: bài viết, sản phẩm, combo, nhà thầu, công trình. Không xem Lead.</li>
        <li><strong>Kinh doanh</strong>: chỉ Lead được phân công, cập nhật trạng thái và ghi chú.</li>
      </ul>
      <InviteForm />
      <div className="rounded-xl border bg-card">
        {(data ?? []).map((u) => <UserRow key={u.id} action={updateUser.bind(null, u.id)} user={u} self={u.id === staff.userId} />)}
      </div>
    </div>
  );
}
