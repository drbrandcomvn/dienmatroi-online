"use server";
import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { assertStaff, getStaff } from "@/lib/admin/auth";
import { getResource, type Resource } from "@/lib/admin/resources";
import { businessRules, parseFields, type FieldErrors } from "@/lib/admin/form-parse";
import { renderMarkdown } from "@/lib/content/markdown";
import { createSessionClient } from "@/lib/supabase/server";
import { createServiceClient, isServiceConfigured } from "@/lib/supabase/service";
import { retryDueSyncs, syncLead } from "@/lib/leads/service";
import { slugify } from "@/lib/utils/format";
import type { AppRole, LeadStatus } from "@/types/domain";

export interface FormState { ok?: boolean; message?: string; errors?: FieldErrors }

function resourceOrThrow(key: string): Resource {
  const r = getResource(key);
  if (!r) throw new Error("Không tìm thấy loại dữ liệu");
  return r;
}

function dbMessage(err: { code?: string; message: string }): string {
  if (err.code === "23505") return "Giá trị đã tồn tại (slug, mã số thuế hoặc khóa bị trùng).";
  if (err.code === "23503") return "Dữ liệu đang được tham chiếu hoặc tham chiếu tới bản ghi không tồn tại.";
  if (err.code === "23514") return "Dữ liệu vi phạm ràng buộc kiểm tra. Kiểm tra lại các trường giá/công suất.";
  if (err.code === "42501") return "Không có quyền thực hiện thao tác này.";
  return err.message.includes("slug") ? err.message : "Không lưu được dữ liệu. Vui lòng thử lại.";
}

function revalidate(r: Resource, row: Record<string, unknown>) {
  for (const t of r.tags(row)) updateTag(t);
}

// ------------------------------------------------------------------ CRUD dùng chung
export async function saveResource(key: string, id: string | null, _prev: FormState, fd: FormData): Promise<FormState> {
  const r = resourceOrThrow(key);
  const staff = await assertStaff(r.roles);
  const { values, errors } = parseFields(r.fields, fd, Boolean(id));
  Object.assign(errors, businessRules(r.table, values));
  if (Object.keys(errors).length) return { errors, message: "Vui lòng kiểm tra các trường được đánh dấu." };

  if (r.table === "articles") {
    if (values.status === "published" && !values.published_at) values.published_at = new Date().toISOString();
    if (!id) values.author_id = staff.userId;
  }
  const sb = staff.supabase;
  const res = id
    ? await sb.from(r.table).update(values).eq("id", id).select("*").single()
    : await sb.from(r.table).insert(values).select("*").single();
  if (res.error) return { message: dbMessage(res.error) };
  const row = res.data as Record<string, unknown>;

  for (const j of r.joins ?? []) {
    const selected = fd.getAll(`join:${j.name}`).map(String).filter(Boolean);
    const del = await sb.from(j.table).delete().eq(j.fk, row.id as string);
    if (del.error) return { message: dbMessage(del.error) };
    if (selected.length) {
      const ins = await sb.from(j.table).insert(selected.map((v) => ({ [j.fk]: row.id, [j.otherFk]: v })));
      if (ins.error) return { message: dbMessage(ins.error) };
    }
  }
  revalidate(r, row);
  if (!id) redirect(`/admin/${key}/${row.id}/?luu=1`);
  return { ok: true, message: "Đã lưu." };
}

export async function deleteResource(key: string, id: string): Promise<FormState> {
  const r = resourceOrThrow(key);
  const staff = await assertStaff(r.deleteRoles ?? r.roles);
  const { data: row } = await staff.supabase.from(r.table).select("*").eq("id", id).maybeSingle();
  const res = await staff.supabase.from(r.table).delete().eq("id", id);
  if (res.error) return { message: dbMessage(res.error) };
  if (row) revalidate(r, row);
  redirect(`/admin/${key}/?xoa=1`);
}

export async function addChild(key: string, parentId: string, index: number, _prev: FormState, fd: FormData): Promise<FormState> {
  const r = resourceOrThrow(key);
  const child = r.children?.[index];
  if (!child) return { message: "Không hợp lệ" };
  const staff = await assertStaff(r.roles);
  const { values, errors } = parseFields(child.fields, fd, false);
  if (Object.keys(errors).length) return { errors, message: "Vui lòng kiểm tra dữ liệu." };
  const res = await staff.supabase.from(child.table).insert({ ...values, [child.fk]: parentId });
  if (res.error) return { message: dbMessage(res.error) };
  revalidate(r, { id: parentId });
  return { ok: true, message: "Đã thêm." };
}

export async function deleteChild(key: string, index: number, childId: string): Promise<void> {
  const r = resourceOrThrow(key);
  const child = r.children?.[index];
  if (!child) return;
  const staff = await assertStaff(r.roles);
  await staff.supabase.from(child.table).delete().eq("id", childId);
  revalidate(r, {});
}

// ------------------------------------------------------------------ Media & Markdown
const MEDIA_TYPES: Record<string, string> = {
  "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif", "image/svg+xml": "svg", "application/pdf": "pdf",
};
const MAX_UPLOAD = 10 * 1024 * 1024;

export async function uploadMedia(fd: FormData): Promise<{ url?: string; error?: string }> {
  const staff = await assertStaff(["super_admin", "editor"]);
  const file = fd.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Chưa chọn file" };
  const ext = MEDIA_TYPES[file.type];
  if (!ext) return { error: "Chỉ nhận JPG, PNG, WebP, AVIF, SVG hoặc PDF" };
  if (file.size > MAX_UPLOAD) return { error: "File tối đa 10 MB" };
  const base = slugify(file.name.replace(/\.[^.]+$/, "")).slice(0, 60) || "file";
  const now = new Date();
  const path = `${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, "0")}/${base}-${randomUUID().slice(0, 8)}.${ext}`;
  const up = await staff.supabase.storage.from("public-media").upload(path, file, { contentType: file.type, upsert: false });
  if (up.error) return { error: "Tải lên thất bại: " + up.error.message };
  return { url: staff.supabase.storage.from("public-media").getPublicUrl(path).data.publicUrl };
}

export async function previewMarkdown(md: string): Promise<string> {
  await assertStaff(["super_admin", "editor"]);
  return renderMarkdown(md.slice(0, 200_000)).html;
}

// ------------------------------------------------------------------ Đăng nhập
export async function signIn(_prev: FormState, fd: FormData): Promise<FormState> {
  const email = String(fd.get("email") ?? "").trim();
  const password = String(fd.get("password") ?? "");
  if (!email || !password) return { message: "Nhập email và mật khẩu" };
  const sb = await createSessionClient();
  const { error } = await sb.auth.signInWithPassword({ email, password });
  if (error) return { message: "Email hoặc mật khẩu không đúng" };
  if (!(await getStaff())) {
    await sb.auth.signOut();
    return { message: "Tài khoản chưa được kích hoạt hoặc đã bị khóa" };
  }
  redirect("/admin/");
}

export async function signOut() {
  const sb = await createSessionClient();
  await sb.auth.signOut();
  redirect("/admin/dang-nhap/");
}

// ------------------------------------------------------------------ Leads
const LEAD_STATUSES: LeadStatus[] = ["new", "contacted", "qualified", "survey_scheduled", "quoted", "won", "lost", "invalid"];

export async function updateLead(id: string, _prev: FormState, fd: FormData): Promise<FormState> {
  const staff = await assertStaff(["super_admin", "sales"]);
  const status = String(fd.get("status") ?? "") as LeadStatus;
  if (!LEAD_STATUSES.includes(status)) return { message: "Trạng thái không hợp lệ" };
  const patch: Record<string, unknown> = { status, notes: String(fd.get("notes") ?? "").slice(0, 5000) || null };
  // Chỉ super_admin được phân công (trigger guard_lead_update cũng chặn ở DB)
  if (staff.role === "super_admin") patch.assigned_to = String(fd.get("assigned_to") ?? "") || null;
  const res = await staff.supabase.from("leads").update(patch).eq("id", id);
  if (res.error) return { message: dbMessage(res.error) };
  return { ok: true, message: "Đã cập nhật." };
}

export async function retryLeadSync(id: string): Promise<FormState> {
  await assertStaff(["super_admin"]);
  if (!isServiceConfigured()) return { message: "Chưa cấu hình service role" };
  const status = await syncLead(id);
  return status === "success" ? { ok: true, message: "Đồng bộ thành công." } : { message: status === "skipped" ? "Chưa cấu hình MAKE_LEAD_WEBHOOK_URL." : "Đồng bộ thất bại, xem log." };
}

export async function retryAllDue(): Promise<FormState> {
  await assertStaff(["super_admin"]);
  const r = await retryDueSyncs(50);
  return { ok: true, message: `Đã thử lại ${r.processed} Lead, thành công ${r.success}.` };
}

// ------------------------------------------------------------------ Người dùng
const ROLES: AppRole[] = ["super_admin", "editor", "sales"];

export async function updateUser(id: string, _prev: FormState, fd: FormData): Promise<FormState> {
  const staff = await assertStaff(["super_admin"]);
  const role = String(fd.get("role")) as AppRole;
  const isActive = fd.get("is_active") === "on";
  if (!ROLES.includes(role)) return { message: "Vai trò không hợp lệ" };
  if (id === staff.userId && (role !== "super_admin" || !isActive)) return { message: "Không thể tự hạ quyền hoặc khóa chính mình." };
  const res = await staff.supabase.from("profiles").update({ role, is_active: isActive, full_name: String(fd.get("full_name") ?? "") || null }).eq("id", id);
  if (res.error) return { message: dbMessage(res.error) };
  return { ok: true, message: "Đã lưu." };
}

export async function inviteUser(_prev: FormState, fd: FormData): Promise<FormState> {
  await assertStaff(["super_admin"]);
  if (!isServiceConfigured()) return { message: "Chưa cấu hình SUPABASE_SERVICE_ROLE_KEY" };
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const role = String(fd.get("role")) as AppRole;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { message: "Email không hợp lệ" };
  if (!ROLES.includes(role)) return { message: "Vai trò không hợp lệ" };
  const admin = createServiceClient();
  const { data, error } = await admin.auth.admin.inviteUserByEmail(email, { redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/admin/dat-mat-khau/` });
  if (error || !data.user) return { message: "Không gửi được lời mời: " + (error?.message ?? "") };
  // Trigger handle_new_user tạo profile vai trò sales; nâng vai trò nếu cần
  await admin.from("profiles").update({ role, email }).eq("id", data.user.id);
  return { ok: true, message: `Đã gửi lời mời tới ${email}.` };
}
