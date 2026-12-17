"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createBrowserSupabase } from "@/lib/supabase/browser";

/** Trang đặt mật khẩu cho tài khoản được mời (link trong email chứa phiên tạm thời). */
export default function SetPasswordPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const sb = createBrowserSupabase();
    sb.auth.getSession().then(({ data }) => setReady(Boolean(data.session)));
    const { data: sub } = sb.auth.onAuthStateChange((_e, s) => setReady(Boolean(s)));
    return () => sub.subscription.unsubscribe();
  }, []);
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const pw = String(fd.get("password"));
    if (pw.length < 10) return setMsg("Mật khẩu tối thiểu 10 ký tự");
    if (pw !== fd.get("confirm")) return setMsg("Mật khẩu nhập lại không khớp");
    setBusy(true);
    const { error } = await createBrowserSupabase().auth.updateUser({ password: pw });
    setBusy(false);
    if (error) return setMsg(error.message);
    router.replace("/admin/");
  };
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm space-y-6 rounded-2xl border bg-card p-8 shadow-sm">
        <h1 className="text-xl font-bold">Đặt mật khẩu</h1>
        {!ready ? <p className="text-sm text-muted-foreground">Đang xác thực liên kết… Nếu chờ lâu, liên kết có thể đã hết hạn: hãy nhờ Super Admin gửi lại lời mời.</p> : (
          <form onSubmit={submit} className="space-y-4">
            <div className="space-y-1.5"><Label htmlFor="pw">Mật khẩu mới</Label><Input id="pw" name="password" type="password" autoComplete="new-password" className="h-11" /></div>
            <div className="space-y-1.5"><Label htmlFor="pw2">Nhập lại</Label><Input id="pw2" name="confirm" type="password" autoComplete="new-password" className="h-11" /></div>
            {msg && <p role="alert" className="text-sm text-destructive">{msg}</p>}
            <Button type="submit" className="h-11 w-full" disabled={busy}>Lưu mật khẩu</Button>
          </form>
        )}
      </div>
    </main>
  );
}
