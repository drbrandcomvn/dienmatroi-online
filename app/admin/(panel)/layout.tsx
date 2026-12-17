import Link from "next/link";
import { ExternalLink, LogOut } from "lucide-react";
import { requireStaff, ROLE_LABELS } from "@/lib/admin/auth";
import { RESOURCES } from "@/lib/admin/resources";
import { signOut } from "../actions";
import { Button } from "@/components/ui/button";

export const instant = false;
const adminOnly = (roles: string[]) => roles.length === 1 && roles[0] === "super_admin";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const staff = await requireStaff();
  const groups: { title: string; links: { href: string; label: string }[] }[] = [
    { title: "Tổng quan", links: [{ href: "/admin/", label: "Dashboard" }] },
    ...(staff.role !== "editor" ? [{ title: "Kinh doanh", links: [{ href: "/admin/leads/", label: "Leads" }, { href: "/admin/nhan-tin/", label: "Nhắn tin Zalo" }] }] : []),
    {
      title: "Nội dung",
      links: RESOURCES.filter((r) => r.roles.includes(staff.role) && !adminOnly(r.roles))
        .flatMap((r) => [{ href: `/admin/${r.key}/`, label: r.label },
          ...(r.key === "san-pham" ? [{ href: "/admin/nhap-san-pham/", label: "↳ Nhập từ link hãng" }] : [])]),
    },
    ...(staff.role === "super_admin" ? [{
      title: "Hệ thống",
      links: [...RESOURCES.filter((r) => adminOnly(r.roles)).map((r) => ({ href: `/admin/${r.key}/`, label: r.label })),
        { href: "/admin/nguoi-dung/", label: "Người dùng & phân quyền" }],
    }] : []),
  ];
  return (
    <div className="lg:grid lg:min-h-screen lg:grid-cols-[240px_1fr]">
      <aside className="border-b bg-background lg:border-r lg:border-b-0">
        <div className="flex items-center justify-between p-4 lg:block">
          <Link href="/admin/" className="font-bold">DMT Admin</Link>
          <p className="text-xs text-muted-foreground lg:mt-1">{staff.fullName || staff.email} · {ROLE_LABELS[staff.role]}</p>
        </div>
        <nav aria-label="Quản trị" className="flex gap-4 overflow-x-auto px-4 pb-4 text-sm lg:block lg:space-y-5">
          {groups.map((g) => (
            <div key={g.title} className="shrink-0">
              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{g.title}</p>
              <ul className="flex gap-3 lg:block lg:space-y-0.5">
                {g.links.map((l) => <li key={l.href}><Link href={l.href} className="block whitespace-nowrap rounded px-2 py-1 hover:bg-muted">{l.label}</Link></li>)}
              </ul>
            </div>
          ))}
          <div className="shrink-0 space-y-1 border-t pt-3">
            <Link href="/" target="_blank" className="flex items-center gap-1 px-2 py-1 text-muted-foreground hover:text-foreground"><ExternalLink className="size-3.5" /> Xem website</Link>
            <form action={signOut}><Button type="submit" variant="ghost" size="sm" className="w-full justify-start"><LogOut /> Đăng xuất</Button></form>
          </div>
        </nav>
      </aside>
      <main className="min-w-0 p-4 md:p-8">{children}</main>
    </div>
  );
}
