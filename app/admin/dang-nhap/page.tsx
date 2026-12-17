import { Logo } from "@/components/layout/logo";
import { isSupabaseConfigured } from "@/lib/env";
import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm space-y-6 rounded-2xl border bg-card p-8 shadow-sm">
        <Logo />
        <h1 className="text-xl font-bold">Đăng nhập quản trị</h1>
        {isSupabaseConfigured() ? <LoginForm /> : <p className="text-sm text-muted-foreground">Chưa cấu hình Supabase (NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY).</p>}
        <p className="text-xs text-muted-foreground">Tài khoản do Super Admin mời qua email. Quên mật khẩu: liên hệ Super Admin để gửi lại lời mời.</p>
      </div>
    </main>
  );
}
