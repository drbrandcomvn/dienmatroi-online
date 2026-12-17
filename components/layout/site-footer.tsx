import Link from "next/link";
import { cacheLife } from "next/cache";
import { Logo } from "./logo";
import { TrackedLink } from "@/components/analytics/tracked-link";
import type { OrganizationSettings } from "@/lib/data/settings";

const COLUMNS = [
  { title: "Thiết bị", links: [
    { href: "/tam-pin/", label: "Tấm pin" }, { href: "/bien-tan/", label: "Biến tần" },
    { href: "/pin-luu-tru/", label: "Pin lưu trữ" }, { href: "/vat-tu/", label: "Vật tư phụ" },
    { href: "/combo/", label: "Combo trọn gói" }, { href: "/so-sanh/", label: "So sánh thiết bị" },
  ] },
  { title: "Cẩm nang", links: [
    { href: "/cam-nang/kien-thuc/", label: "Kiến thức" }, { href: "/cam-nang/chinh-sach/", label: "Chính sách" },
    { href: "/cam-nang/huong-dan/", label: "Hướng dẫn" }, { href: "/cam-nang/so-sanh/", label: "So sánh" },
    { href: "/cam-nang/danh-gia/", label: "Đánh giá" },
  ] },
  { title: "Công cụ & kết nối", links: [
    { href: "/cong-cu/tinh-dien-mat-troi/", label: "Tính điện mặt trời" }, { href: "/nha-thau/", label: "Danh bạ nhà thầu" },
    { href: "/cong-trinh/", label: "Công trình thực tế" }, { href: "/yeu-cau-tu-van/", label: "Yêu cầu tư vấn" },
  ] },
];

export async function SiteFooter({ org }: { org: OrganizationSettings }) {
  "use cache";
  cacheLife("days");
  return (
    <footer className="mt-16 border-t bg-surface">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 md:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <Logo />
          <p className="mt-4 max-w-sm text-sm leading-6 text-muted-foreground">
            Nền tảng tra cứu, so sánh thiết bị và kết nối dịch vụ điện mặt trời tại Việt Nam.
          </p>
          <ul className="mt-4 space-y-1 text-sm">
            {org.phone && (
              <li>Hotline: <TrackedLink event="click_phone" params={{ location: "footer" }} href={`tel:${org.phone.replace(/\s/g, "")}`} className="font-medium text-primary">{org.phone}</TrackedLink></li>
            )}
            {org.zaloUrl && (
              <li><TrackedLink event="click_zalo" params={{ location: "footer" }} href={org.zaloUrl} target="_blank" rel="noopener noreferrer" className="font-medium text-primary">Chat Zalo</TrackedLink></li>
            )}
            {org.email && <li>Email: <a href={`mailto:${org.email}`} className="text-primary">{org.email}</a></li>}
          </ul>
        </div>
        {COLUMNS.map((col) => (
          <div key={col.title}>
            <h2 className="text-sm font-semibold">{col.title}</h2>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              {col.links.map((l) => (
                <li key={l.href}><Link href={l.href} className="hover:text-foreground">{l.label}</Link></li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} DIENMATROI.ONLINE. Thông tin mang tính tham khảo.</p>
          <nav className="flex flex-wrap gap-4" aria-label="Chính sách">
            <Link href="/gioi-thieu/" className="hover:text-foreground">Giới thiệu</Link>
            <Link href="/lien-he/" className="hover:text-foreground">Liên hệ</Link>
            <Link href="/chinh-sach-bao-mat/" className="hover:text-foreground">Chính sách bảo mật</Link>
            <Link href="/dieu-khoan-su-dung/" className="hover:text-foreground">Điều khoản sử dụng</Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}
