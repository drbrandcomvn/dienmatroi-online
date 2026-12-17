import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BadgeCheck, Globe, Mail, MapPin, Phone } from "lucide-react";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { PageHeader, SectionHeading } from "@/components/shared/page-header";
import { MediaImage } from "@/components/shared/media-image";
import { ContractorDirectory } from "@/components/contractors/contractor-directory";
import { ProjectCard } from "@/components/projects/project-card";
import { LeadSection } from "@/components/leads/lead-section";
import { TrackedLink } from "@/components/analytics/tracked-link";
import { JsonLd } from "@/components/seo/json-ld";
import { Badge } from "@/components/ui/badge";
import { getAllContractorSlugs, getContractorBySlug, getProjectsByContractor, getProvince, getProvincesWithContractors } from "@/lib/data/directory";
import { PLACEHOLDER_SLUG, withPlaceholder } from "@/lib/data/common";
import { renderMarkdown } from "@/lib/content/markdown";
import { localBusinessLd } from "@/lib/seo/jsonld";
import { buildMetadata, truncate } from "@/lib/seo/metadata";
import { hasContractorFilters } from "@/lib/utils/contractor-params";
import { CUSTOMER_TYPE_LABELS, VERIFICATION_LABELS } from "@/lib/utils/labels";

// /nha-thau/[slug]/ phục vụ cả trang tỉnh (khi slug là tỉnh có ≥3 nhà thầu) và hồ sơ nhà thầu.
// Trigger contractor_slug_guard trong DB bảo đảm slug nhà thầu không trùng slug tỉnh.
export const instant = false;
const MIN_PER_PROVINCE = 3;

async function resolve(slug: string) {
  const province = await getProvince(slug);
  if (province) {
    const hub = (await getProvincesWithContractors(MIN_PER_PROVINCE)).find((h) => h.province.id === province.id);
    return hub ? { kind: "province" as const, province, count: hub.count } : null;
  }
  const contractor = await getContractorBySlug(slug);
  return contractor ? { kind: "contractor" as const, contractor } : null;
}

export async function generateStaticParams() {
  const [contractors, hubs] = await Promise.all([getAllContractorSlugs(), getProvincesWithContractors(MIN_PER_PROVINCE)]);
  return withPlaceholder([...contractors.map((c) => ({ slug: c.slug })), ...hubs.map((h) => ({ slug: h.province.slug }))], { slug: PLACEHOLDER_SLUG });
}

export async function generateMetadata({ params, searchParams }: PageProps<"/nha-thau/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const r = await resolve(slug);
  if (!r) return {};
  if (r.kind === "province") {
    return buildMetadata({
      title: `Nhà thầu lắp đặt điện mặt trời tại ${r.province.name}`,
      description: `${r.count} đơn vị lắp đặt điện mặt trời phục vụ khu vực ${r.province.name}: thông tin liên hệ, dịch vụ, thương hiệu thiết bị và công trình.`,
      path: `/nha-thau/${slug}/`,
      noindex: hasContractorFilters(await searchParams),
    });
  }
  const c = r.contractor;
  return buildMetadata({
    title: c.seoTitle || `${c.companyName} – nhà thầu điện mặt trời${c.province ? ` tại ${c.province.name}` : ""}`,
    description: c.metaDescription || truncate(c.description) || `Hồ sơ ${c.companyName}: dịch vụ, khu vực phục vụ và công trình.`,
    path: `/nha-thau/${c.slug}/`,
    image: c.coverUrl || c.logoUrl,
  });
}

export default async function ContractorSlugPage({ params, searchParams }: PageProps<"/nha-thau/[slug]">) {
  const { slug } = await params;
  const r = await resolve(slug);
  if (!r) notFound();

  if (r.kind === "province") {
    const base = `/nha-thau/${slug}/`;
    return (
      <>
        <PageHeader title={`Nhà thầu điện mặt trời tại ${r.province.name}`}
          crumbs={[{ name: "Nhà thầu", path: "/nha-thau/" }, { name: r.province.name, path: base }]}
          description={`Các đơn vị có trụ sở hoặc phục vụ khu vực ${r.province.name}.`} />
        <div className="mx-auto max-w-7xl px-4 py-10"><ContractorDirectory params={await searchParams} province={slug} basePath={base} /></div>
      </>
    );
  }

  const c = r.contractor;
  const path = `/nha-thau/${c.slug}/`;
  const projects = await getProjectsByContractor(c.id);
  const body = c.description ? renderMarkdown(c.description).html : null;
  const capabilities = c.capabilities ? renderMarkdown(c.capabilities).html : null;
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <JsonLd data={localBusinessLd(c, path)} />
      <Breadcrumbs items={[{ name: "Nhà thầu", path: "/nha-thau/" }, ...(c.province ? [{ name: c.province.name, path: `/nha-thau/${c.province.slug}/` }] : []), { name: c.companyName, path }]} />
      {c.coverUrl && <MediaImage src={c.coverUrl} alt={`Ảnh bìa ${c.companyName}`} className="mt-6 aspect-[4/1] rounded-xl border" priority sizes="100vw" />}
      <div className="mt-6 grid gap-10 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 space-y-10">
          <header className="flex items-start gap-5">
            <MediaImage src={c.logoUrl} alt={`Logo ${c.companyName}`} className="size-20 shrink-0 rounded-xl border" sizes="80px" />
            <div>
              <h1 className="text-3xl font-bold leading-tight tracking-tight">{c.companyName}</h1>
              <p className={`mt-2 flex items-center gap-1 text-sm font-medium ${c.verificationStatus === "verified" ? "text-primary" : "text-muted-foreground"}`}>
                {c.verificationStatus === "verified" && <BadgeCheck className="size-4" />} {VERIFICATION_LABELS[c.verificationStatus]}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">{c.customerSegments.map((s) => <Badge key={s} variant="outline">{CUSTOMER_TYPE_LABELS[s]}</Badge>)}</div>
            </div>
          </header>
          <dl className="grid gap-4 rounded-xl border p-5 text-sm sm:grid-cols-2">
            <div><dt className="text-muted-foreground">Mã số thuế</dt><dd className="font-medium">{c.taxCode || "Chưa cập nhật"}</dd></div>
            <div><dt className="text-muted-foreground">Kinh nghiệm</dt><dd className="font-medium">{c.experienceYears ? `${c.experienceYears} năm` : "Chưa cập nhật"}</dd></div>
            <div className="sm:col-span-2"><dt className="text-muted-foreground">Khu vực phục vụ</dt>
              <dd className="font-medium">{[c.province, ...c.serviceAreas.filter((a) => a.id !== c.province?.id)].filter(Boolean).map((p) => p!.name).join(", ") || "Chưa cập nhật"}</dd></div>
            {c.services.length > 0 && <div className="sm:col-span-2"><dt className="text-muted-foreground">Dịch vụ</dt><dd className="font-medium">{c.services.join(", ")}</dd></div>}
            {c.brands.length > 0 && <div className="sm:col-span-2"><dt className="text-muted-foreground">Thương hiệu thiết bị</dt><dd className="font-medium">{c.brands.map((b) => b.name).join(", ")}</dd></div>}
            {c.certifications.length > 0 && <div className="sm:col-span-2"><dt className="text-muted-foreground">Chứng nhận</dt><dd className="font-medium">{c.certifications.join(", ")}</dd></div>}
          </dl>
          {body && <section><h2 className="text-2xl font-bold">Giới thiệu</h2><div className="prose-content mt-4" dangerouslySetInnerHTML={{ __html: body }} /></section>}
          {capabilities && <section><h2 className="text-2xl font-bold">Năng lực</h2><div className="prose-content mt-4" dangerouslySetInnerHTML={{ __html: capabilities }} /></section>}
          {projects.length > 0 && (
            <section>
              <SectionHeading title="Công trình đã thực hiện" />
              <div className="grid gap-5 sm:grid-cols-2">{projects.map((p) => <ProjectCard key={p.id} project={p} />)}</div>
            </section>
          )}
        </div>
        <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
          <div className="space-y-3 rounded-xl border p-5 text-sm">
            <h2 className="font-semibold">Liên hệ</h2>
            {c.address && <p className="flex gap-2"><MapPin className="size-4 shrink-0 text-muted-foreground" />{c.address}</p>}
            {c.phone && <p className="flex gap-2"><Phone className="size-4 shrink-0 text-muted-foreground" />
              <TrackedLink href={`tel:${c.phone.replace(/\s/g, "")}`} event="click_phone" params={{ contractor_slug: c.slug }} className="font-medium hover:text-primary">{c.phone}</TrackedLink></p>}
            {c.email && <p className="flex gap-2"><Mail className="size-4 shrink-0 text-muted-foreground" /><a href={`mailto:${c.email}`} className="hover:text-primary">{c.email}</a></p>}
            {c.website && <p className="flex gap-2"><Globe className="size-4 shrink-0 text-muted-foreground" /><a href={c.website} target="_blank" rel="noopener nofollow" className="hover:text-primary">{c.website.replace(/^https?:\/\//, "")}</a></p>}
          </div>
          <LeadSection sourceType="contractor" interestedContractorSlug={c.slug} showOptional={false} defaultProvince={c.province?.slug}
            title="Gửi yêu cầu cho nhà thầu này" description="Yêu cầu được gửi tới dienmatroi.online để tiếp nhận và điều phối. Cách xử lý dữ liệu xem tại Chính sách bảo mật." />
          <p className="text-xs text-muted-foreground">Xem thêm <Link href="/nha-thau/" className="underline">nhà thầu khác</Link>.</p>
        </aside>
      </div>
    </div>
  );
}
