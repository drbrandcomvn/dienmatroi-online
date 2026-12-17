import { PRICE_TYPE_LABELS } from "@/lib/utils/labels";
import { formatDate, formatVnd } from "@/lib/utils/format";
import type { PriceType } from "@/types/domain";

/** Hiển thị giá kèm loại giá. Giá tham khảo không bao giờ được trình bày như giá bán chính thức. */
export function PriceTag({ price, priceType, originalPrice, source, updatedAt, size = "md" }: {
  price: number | null; priceType: PriceType; originalPrice?: number | null; source?: string | null; updatedAt?: string | null; size?: "md" | "lg";
}) {
  if (priceType === "contact" || price === null) {
    return <p className={size === "lg" ? "text-2xl font-bold" : "font-semibold"}>Giá liên hệ</p>;
  }
  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{PRICE_TYPE_LABELS[priceType]}</p>
      <p className={size === "lg" ? "text-2xl font-bold text-primary" : "font-semibold text-primary"}>
        {formatVnd(price)}
        {originalPrice && originalPrice > price && (
          <span className="ml-2 text-sm font-normal text-muted-foreground line-through">{formatVnd(originalPrice)}</span>
        )}
      </p>
      {size === "lg" && (source || updatedAt) && (
        <p className="mt-1 text-xs text-muted-foreground">
          {source && <>Nguồn: {source}. </>}{updatedAt && <>Cập nhật {formatDate(updatedAt)}.</>}
          {priceType === "reference" && " Giá tham khảo, không phải giá bán chính thức."}
        </p>
      )}
    </div>
  );
}
