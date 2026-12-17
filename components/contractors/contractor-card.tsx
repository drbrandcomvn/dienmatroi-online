import Link from "next/link";
import { BadgeCheck, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MediaImage } from "@/components/shared/media-image";
import { CUSTOMER_TYPE_LABELS } from "@/lib/utils/labels";
import type { Contractor } from "@/types/domain";

/** Thẻ nhà thầu. Không hiển thị rating khi chưa có dữ liệu đánh giá thật. */
export function ContractorCard({ contractor: c }: { contractor: Contractor }) {
  const href = `/nha-thau/${c.slug}/`;
  const areas = [c.province, ...c.serviceAreas.filter((a) => a.id !== c.province?.id)].filter(Boolean).slice(0, 3);
  return (
    <article className="flex flex-col rounded-xl border bg-card p-5 transition hover:shadow-md">
      <div className="flex items-start gap-4">
        <MediaImage src={c.logoUrl} alt={`Logo ${c.companyName}`} className="size-14 shrink-0 rounded-lg border" sizes="56px" />
        <div className="min-w-0">
          <h3 className="font-semibold leading-snug"><Link href={href} className="hover:text-primary">{c.companyName}</Link></h3>
          {c.verificationStatus === "verified" && (
            <p className="mt-1 flex items-center gap-1 text-xs font-medium text-primary"><BadgeCheck className="size-4" /> Đã xác minh</p>
          )}
          <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground"><MapPin className="size-3.5" />{areas.map((a) => a!.name).join(", ")}</p>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-1.5">
        {c.customerSegments.map((s) => <Badge key={s} variant="outline">{CUSTOMER_TYPE_LABELS[s]}</Badge>)}
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-2 text-sm">
        <div><dt className="text-muted-foreground">Kinh nghiệm</dt><dd className="font-semibold">{c.experienceYears !== null ? `${c.experienceYears} năm` : "Chưa cập nhật"}</dd></div>
        <div><dt className="text-muted-foreground">Công trình công bố</dt><dd className="font-semibold">{c.projectCount}</dd></div>
      </dl>
      {c.brands.length > 0 && <p className="mt-3 line-clamp-1 text-xs text-muted-foreground">Thương hiệu: {c.brands.map((b) => b.name).join(", ")}</p>}
      <div className="mt-5 flex gap-2">
        <Button asChild variant="outline" className="flex-1"><Link href={href}>Xem hồ sơ</Link></Button>
        <Button asChild className="flex-1 bg-cta text-cta-foreground hover:bg-cta/90">
          <Link href={`/yeu-cau-tu-van/?nha-thau=${c.slug}`}>Yêu cầu tư vấn</Link>
        </Button>
      </div>
    </article>
  );
}
