import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { MediaImage } from "@/components/shared/media-image";
import { LeadSection } from "@/components/leads/lead-section";
import { getProjectBySlug, listProjects } from "@/lib/data/directory";
import { PLACEHOLDER_SLUG, withPlaceholder } from "@/lib/data/common";
import { renderMarkdown } from "@/lib/content/markdown";
import { buildMetadata, truncate } from "@/lib/seo/metadata";
import { CUSTOMER_TYPE_LABELS, SYSTEM_TYPE_LABELS } from "@/lib/utils/labels";
import { formatDate, formatNumber } from "@/lib/utils/format";

export async function generateStaticParams() {
  return withPlaceholder((await listProjects()).map((p) => ({ slug: p.slug })), { slug: PLACEHOLDER_SLUG });
}

export async function generateMetadata({ params }: PageProps<"/cong-trinh/[slug]">): Promise<Metadata> {
  const p = await getProjectBySlug((await params).slug);
  if (!p) return {};
  return buildMetadata({
    title: p.seoTitle || p.name,
    description: p.metaDescription || truncate(p.projectDescription) || `Công trình điện mặt trời ${p.capacityKwp ? `${formatNumber(p.capacityKwp, 2)} kWp` : ""}${p.province ? ` tại ${p.province.name}` : ""}.`,
    path: `/cong-trinh/${p.slug}/`,
    image: p.thumbnailUrl,
  });
}

export default async function ProjectPage({ params }: PageProps<"/cong-trinh/[slug]">) {
  const p = await getProjectBySlug((await params).slug);
  if (!p) notFound();
  const path = `/cong-trinh/${p.slug}/`;
  const body = p.projectDescription ? renderMarkdown(p.projectDescription).html : null;
  const rows: [string, string | null][] = [
    ["Địa điểm", p.province?.name ?? null],
    ["Loại công trình", p.projectType ? CUSTOMER_TYPE_LABELS[p.projectType] : null],
    ["Loại hệ", p.systemType ? SYSTEM_TYPE_LABELS[p.systemType] : null],
    ["Công suất", p.capacityKwp ? `${formatNumber(p.capacityKwp, 2)} kWp` : null],
    ["Tấm pin", p.panelBrand], ["Biến tần", p.inverterBrand], ["Pin lưu trữ", p.batteryBrand],
    ["Hoàn thành", p.completedAt ? formatDate(p.completedAt) : null],
  ];
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <Breadcrumbs items={[{ name: "Công trình", path: "/cong-trinh/" }, { name: p.name, path }]} />
      <div className="mt-6 grid gap-10 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 space-y-8">
          <h1 className="text-3xl font-bold leading-tight tracking-tight">{p.name}</h1>
          <figure>
            <MediaImage src={p.thumbnailUrl} alt={p.name} className="aspect-[16/9] rounded-xl border" priority sizes="(max-width: 1024px) 100vw, 66vw" />
            {p.imageCredit && <figcaption className="mt-2 text-xs text-muted-foreground">Ảnh: {p.imageCredit}</figcaption>}
          </figure>
          {p.gallery.length > 0 && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {p.gallery.map((g, i) => <MediaImage key={g} src={g} alt={`${p.name} – ảnh ${i + 2}`} className="aspect-[4/3] rounded-lg border" sizes="33vw" />)}
            </div>
          )}
          <dl className="grid gap-4 rounded-xl border p-5 text-sm sm:grid-cols-2">
            {rows.map(([k, v]) => <div key={k}><dt className="text-muted-foreground">{k}</dt><dd className="font-medium">{v ?? "Chưa cập nhật"}</dd></div>)}
            <div><dt className="text-muted-foreground">Đơn vị thi công</dt><dd className="font-medium">
              {p.contractor ? <Link href={`/nha-thau/${p.contractor.slug}/`} className="text-primary hover:underline">{p.contractor.companyName}</Link> : "Chưa cập nhật"}
            </dd></div>
          </dl>
          {body && <div className="prose-content" dangerouslySetInnerHTML={{ __html: body }} />}
        </div>
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <LeadSection sourceType="other" showOptional={false} defaultProvince={p.province?.slug}
            interestedContractorSlug={p.contractor?.slug} title="Muốn lắp hệ thống tương tự?" />
        </aside>
      </div>
    </div>
  );
}
