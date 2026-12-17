import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { MediaImage } from "@/components/shared/media-image";
import { SYSTEM_TYPE_LABELS, CUSTOMER_TYPE_LABELS } from "@/lib/utils/labels";
import { formatNumber, formatVndShort } from "@/lib/utils/format";
import type { Combo } from "@/types/domain";

export function ComboCard({ combo }: { combo: Combo }) {
  const href = `/combo/${combo.slug}/`;
  const panels = combo.items.filter((i) => i.role === "panel").reduce((s, i) => s + i.quantity, 0);
  return (
    <article className="flex flex-col overflow-hidden rounded-xl border bg-card transition hover:shadow-md">
      <MediaImage src={combo.thumbnailUrl} alt={combo.name} className="aspect-[16/9]" />
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex flex-wrap gap-2">
          <Badge className="bg-primary/10 text-primary">{SYSTEM_TYPE_LABELS[combo.systemType]}</Badge>
          <Badge variant="outline">{combo.phase} pha</Badge>
        </div>
        <h3 className="text-lg font-semibold leading-snug"><Link href={href} className="hover:text-primary">{combo.name}</Link></h3>
        <dl className="grid grid-cols-2 gap-2 text-sm">
          <div><dt className="text-muted-foreground">Công suất</dt><dd className="font-semibold">{formatNumber(combo.systemCapacityKwp, 2)} kWp</dd></div>
          {panels > 0 && <div><dt className="text-muted-foreground">Số tấm pin</dt><dd className="font-semibold">{panels}</dd></div>}
          {combo.batteryCapacityKwh && <div><dt className="text-muted-foreground">Pin lưu trữ</dt><dd className="font-semibold">{formatNumber(combo.batteryCapacityKwh, 2)} kWh</dd></div>}
          {combo.minimumRoofArea && <div><dt className="text-muted-foreground">Mái tối thiểu</dt><dd className="font-semibold">{formatNumber(combo.minimumRoofArea)} m²</dd></div>}
        </dl>
        <p className="text-xs text-muted-foreground">Phù hợp: {combo.suitableCustomerTypes.map((t) => CUSTOMER_TYPE_LABELS[t]).join(", ")}</p>
        <div className="mt-auto flex items-center justify-between pt-2">
          <p className="font-semibold">{combo.estimatedPrice ? <>Tham khảo {formatVndShort(combo.estimatedPrice)}</> : "Giá liên hệ"}</p>
          <Link href={href} className="text-sm font-medium text-primary hover:underline">Xem chi tiết →</Link>
        </div>
      </div>
    </article>
  );
}
