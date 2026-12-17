import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

/**
 * 1) Chuyển hướng 301/302/308 từ bảng `redirects` (quản lý trong Admin).
 * 2) Làm mới phiên Supabase cho /admin và chặn truy cập khi chưa đăng nhập.
 * Phân quyền theo vai trò được kiểm tra lại ở layout Admin và trong mọi Server Action (RLS là lớp cuối).
 */

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// Bộ nhớ đệm best-effort theo instance; bảng redirects nhỏ, làm mới mỗi 5 phút.
let redirectCache: { at: number; map: Map<string, { to: string; code: number }> } | null = null;
const REDIRECT_TTL = 5 * 60_000;

async function getRedirects() {
  if (!SUPABASE_URL || !ANON_KEY || process.env.DEMO_MODE === "1") return null;
  if (redirectCache && Date.now() - redirectCache.at < REDIRECT_TTL) return redirectCache.map;
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/redirects?select=from_path,to_path,status_code&is_active=eq.true`, {
      headers: { apikey: ANON_KEY, Authorization: `Bearer ${ANON_KEY}` },
      signal: AbortSignal.timeout(1500),
    });
    if (!res.ok) return redirectCache?.map ?? null;
    const rows = (await res.json()) as { from_path: string; to_path: string; status_code: number }[];
    const map = new Map(rows.map((r) => [normalize(r.from_path), { to: r.to_path, code: r.status_code }]));
    redirectCache = { at: Date.now(), map };
    return map;
  } catch {
    return redirectCache?.map ?? null; // lỗi mạng không được làm sập website
  }
}

const normalize = (p: string) => (p.endsWith("/") ? p : `${p}/`).toLowerCase();

async function adminSession(req: NextRequest) {
  let res = NextResponse.next({ request: req });
  if (!SUPABASE_URL || !ANON_KEY) return { res, user: null };
  const supabase = createServerClient(SUPABASE_URL, ANON_KEY, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => req.cookies.set(name, value));
        res = NextResponse.next({ request: req });
        cookiesToSet.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
      },
    },
  });
  const { data } = await supabase.auth.getUser();
  return { res, user: data.user };
}

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname.startsWith("/admin")) {
    const { res, user } = await adminSession(req);
    const isLogin = pathname.startsWith("/admin/dang-nhap") || pathname.startsWith("/admin/dat-mat-khau");
    if (!user && !isLogin) {
      const url = req.nextUrl.clone();
      url.pathname = "/admin/dang-nhap/";
      url.search = "";
      return NextResponse.redirect(url);
    }
    res.headers.set("X-Robots-Tag", "noindex, nofollow");
    res.headers.set("Cache-Control", "private, no-store");
    return res;
  }

  const redirects = await getRedirects();
  const hit = redirects?.get(normalize(pathname));
  if (hit) {
    const target = new URL(hit.to, req.url);
    if (target.origin === req.nextUrl.origin) target.search = req.nextUrl.search;
    return NextResponse.redirect(target, hit.code);
  }
  return NextResponse.next();
}

export const config = {
  // Bỏ qua API, file tĩnh, ảnh tối ưu và file có phần mở rộng
  matcher: ["/((?!api/|_next/static|_next/image|favicon.ico|.*\\.[a-zA-Z0-9]+$).*)"],
};
