import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/shared/page-header";
import { ProjectCard } from "@/components/projects/project-card";
import { EmptyState } from "@/components/shared/empty-state";
import { listProjects } from "@/lib/data/directory";
import { buildMetadata } from "@/lib/seo/metadata";
import { sp } from "@/lib/utils/search-params";
import { CUSTOMER_PARAM } from "@/lib/utils/combo-params";
import { CUSTOMER_TYPE_LABELS } from "@/lib/utils/labels";
import { cn } from "@/lib/utils";

export const instant = false;

export async function generateMetadata({ searchParams }: PageProps<"/cong-trinh">): Promise<Metadata> {
  return buildMetadata({
    title: "Công trình điện mặt trời thực tế",
    description: "Các công trình điện mặt trời đã hoàn thành: công suất, loại hệ, thiết bị sử dụng và đơn vị thi công.",
    path: "/cong-trinh/",
    noindex: Boolean(sp(await searchParams, "loai")),
  });
}

export default async function ProjectsPage({ searchParams }: PageProps<"/cong-trinh">) {
  const loai = sp(await searchParams, "loai");
  const type = loai ? CUSTOMER_PARAM[loai] : undefined;
  const projects = (await listProjects()).filter((p) => !type || p.projectType === type);
  const chip = (a: boolean) => cn("rounded-full border px-4 py-1.5 text-sm font-medium", a ? "border-primary bg-primary text-primary-foreground" : "hover:border-primary");
  return (
    <>
      <PageHeader title="Công trình thực tế" crumbs={[{ name: "Công trình", path: "/cong-trinh/" }]}
        description="Thông tin công trình do nhà thầu cung cấp. Hình ảnh được ghi nguồn." />
      <div className="mx-auto max-w-7xl space-y-8 px-4 py-10">
        <nav aria-label="Lọc theo loại công trình" className="flex flex-wrap gap-2">
          <Link href="/cong-trinh/" className={chip(!type)}>Tất cả</Link>
          {Object.entries(CUSTOMER_PARAM).map(([k, v]) => <Link key={k} href={`/cong-trinh/?loai=${k}`} rel="nofollow" className={chip(type === v)}>{CUSTOMER_TYPE_LABELS[v]}</Link>)}
        </nav>
        {projects.length === 0 ? <EmptyState title="Chưa có công trình" description="Danh sách đang được cập nhật." /> : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{projects.map((p) => <ProjectCard key={p.id} project={p} />)}</div>
        )}
      </div>
    </>
  );
}
