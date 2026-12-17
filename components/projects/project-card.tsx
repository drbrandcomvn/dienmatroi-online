import Link from "next/link";
import { MediaImage } from "@/components/shared/media-image";
import { CUSTOMER_TYPE_LABELS } from "@/lib/utils/labels";
import { formatNumber } from "@/lib/utils/format";
import type { Project } from "@/types/domain";

export function ProjectCard({ project: p }: { project: Project }) {
  const href = `/cong-trinh/${p.slug}/`;
  return (
    <article className="overflow-hidden rounded-xl border bg-card transition hover:shadow-md">
      <MediaImage src={p.thumbnailUrl} alt={p.name} className="aspect-[16/10]" />
      <div className="p-4">
        <h3 className="font-semibold leading-snug"><Link href={href} className="hover:text-primary">{p.name}</Link></h3>
        <p className="mt-1 text-sm text-muted-foreground">
          {[p.capacityKwp ? `${formatNumber(p.capacityKwp, 2)} kWp` : null, p.projectType ? CUSTOMER_TYPE_LABELS[p.projectType] : null, p.province?.name]
            .filter(Boolean).join(" · ")}
        </p>
        {p.contractor && <p className="mt-2 text-xs text-muted-foreground">Thi công: <Link href={`/nha-thau/${p.contractor.slug}/`} className="text-primary hover:underline">{p.contractor.companyName}</Link></p>}
      </div>
    </article>
  );
}
