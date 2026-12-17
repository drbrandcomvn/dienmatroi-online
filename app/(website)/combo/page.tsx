import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/shared/page-header";
import { ComboCard } from "@/components/combos/combo-card";
import { EmptyState } from "@/components/shared/empty-state";
import { listCombos } from "@/lib/data/catalog";
import { buildMetadata } from "@/lib/seo/metadata";
import { sp } from "@/lib/utils/search-params";
import { CUSTOMER_PARAM, SYSTEM_PARAM } from "@/lib/utils/combo-params";
import { CUSTOMER_TYPE_LABELS, SYSTEM_TYPE_LABELS } from "@/lib/utils/labels";
import { cn } from "@/lib/utils";

export const instant = false;

export async function generateMetadata({ searchParams }: PageProps<"/combo">): Promise<Metadata> {
  const p = await searchParams;
  return buildMetadata({
    title: "Combo điện mặt trời theo công suất và nhu cầu",
    description: "Các combo hệ thống điện mặt trời hòa lưới, hybrid, lưu trữ: cấu hình thiết bị, công suất, diện tích mái tối thiểu và giá tham khảo.",
    path: "/combo/",
    noindex: Boolean(sp(p, "loai") || sp(p, "doi-tuong")),
  });
}

function chip(active: boolean) {
  return cn("rounded-full border px-4 py-1.5 text-sm font-medium transition", active ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:border-primary");
}

export default async function ComboHubPage({ searchParams }: PageProps<"/combo">) {
  const p = await searchParams;
  const loai = sp(p, "loai");
  const doiTuong = sp(p, "doi-tuong");
  const systemType = loai ? SYSTEM_PARAM[loai] : undefined;
  const customerType = doiTuong ? CUSTOMER_PARAM[doiTuong] : undefined;
  const combos = await listCombos({ systemType, customerType });
  const href = (l?: string, d?: string) => {
    const q = new URLSearchParams();
    if (l) q.set("loai", l);
    if (d) q.set("doi-tuong", d);
    const s = q.toString();
    return `/combo/${s ? `?${s}` : ""}`;
  };
  return (
    <>
      <PageHeader title="Combo điện mặt trời" crumbs={[{ name: "Combo", path: "/combo/" }]}
        description="Cấu hình tham khảo gồm tấm pin, biến tần, pin lưu trữ và vật tư. Giá là giá tham khảo, chi phí thực tế phụ thuộc khảo sát mái và điều kiện đấu nối." />
      <div className="mx-auto max-w-7xl space-y-8 px-4 py-10">
        <nav aria-label="Lọc combo" className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-sm font-medium">Loại hệ:</span>
            <Link href={href(undefined, doiTuong)} className={chip(!systemType)}>Tất cả</Link>
            {Object.entries(SYSTEM_PARAM).map(([k, v]) => (
              <Link key={k} href={href(k, doiTuong)} className={chip(systemType === v)} rel="nofollow">{SYSTEM_TYPE_LABELS[v]}</Link>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-sm font-medium">Đối tượng:</span>
            <Link href={href(loai && systemType ? loai : undefined)} className={chip(!customerType)}>Tất cả</Link>
            {Object.entries(CUSTOMER_PARAM).map(([k, v]) => (
              <Link key={k} href={href(systemType ? loai : undefined, k)} className={chip(customerType === v)} rel="nofollow">{CUSTOMER_TYPE_LABELS[v]}</Link>
            ))}
          </div>
        </nav>
        {combos.length === 0 ? (
          <EmptyState title="Chưa có combo phù hợp" description="Hãy thử bộ lọc khác, hoặc dùng công cụ tính để được gợi ý công suất phù hợp."
            action={<Link href="/cong-cu/tinh-dien-mat-troi/" className="font-medium text-primary underline">Mở công cụ tính</Link>} />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{combos.map((c) => <ComboCard key={c.id} combo={c} />)}</div>
        )}
      </div>
    </>
  );
}
