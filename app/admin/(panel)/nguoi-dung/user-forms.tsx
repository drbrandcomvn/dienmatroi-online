"use client";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { inviteUser, type FormState } from "../../actions";
import { ROLE_OPTIONS } from "./roles";

const sel = "h-9 rounded-md border bg-background px-2 text-sm";

export function UserRow({ action, user, self }: {
  action: (p: FormState, fd: FormData) => Promise<FormState>;
  user: { email: string | null; full_name: string | null; role: string; is_active: boolean }; self: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form action={formAction} className="grid items-center gap-2 border-t p-3 text-sm md:grid-cols-[2fr_2fr_1fr_auto_auto]">
      <span className="truncate">{user.email}{self && " (bạn)"}</span>
      <input name="full_name" defaultValue={user.full_name ?? ""} placeholder="Họ tên" className={sel} />
      <select name="role" defaultValue={user.role} className={sel}>{ROLE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
      <label className="flex items-center gap-1"><input type="checkbox" name="is_active" defaultChecked={user.is_active} /> Hoạt động</label>
      <span className="flex items-center gap-2">
        <Button size="sm" type="submit" disabled={pending}>Lưu</Button>
        {state.message && <span role="status" className={state.ok ? "text-primary" : "text-destructive"}>{state.message}</span>}
      </span>
    </form>
  );
}

export function InviteForm() {
  const [state, action, pending] = useActionState(inviteUser, {});
  return (
    <form action={action} className="flex flex-wrap items-end gap-2 rounded-xl border bg-card p-4">
      <label className="space-y-1 text-sm"><span className="block font-medium">Email</span><input name="email" type="email" required className={`${sel} w-64`} /></label>
      <label className="space-y-1 text-sm"><span className="block font-medium">Vai trò</span>
        <select name="role" defaultValue="sales" className={sel}>{ROLE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select></label>
      <Button type="submit" disabled={pending}>Gửi lời mời</Button>
      {state.message && <p role="status" className={`w-full text-sm ${state.ok ? "text-primary" : "text-destructive"}`}>{state.message}</p>}
    </form>
  );
}
