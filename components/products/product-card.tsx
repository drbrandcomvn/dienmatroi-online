import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { MediaImage } from "@/components/shared/media-image";
import { PriceTag } from "./price-tag";
import { AddToCompareButton } from "@/components/comparison/add-to-compare";
import { formatNumber } from "@/lib/utils/format";
import type { Product } from "@/types/domain";

export function ProductCard({ product }: { product: Product }) {
  const href = `/san-pham/${product.slug}/`;
  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border bg-card transition hover:shadow-md">
      <Link href={href} className="block" tabIndex={-1} aria-hidden>
        <MediaImage src={product.thumbnailUrl} alt={product.name} className="aspect-[4/3]" sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw" />
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-medium text-muted-foreground">{product.brand.name}</span>
          {product.capacity !== null && <Badge variant="secondary" className="bg-accent text-accent-foreground">{formatNumber(product.capacity, 2)} {product.unit}</Badge>}
        </div>
        <h3 className="line-clamp-2 font-semibold leading-snug">
          <Link href={href} className="hover:text-primary">{product.name}</Link>
        </h3>
        <p className="text-xs text-muted-foreground">Model: {product.model}</p>
        <div className="mt-auto flex items-end justify-between gap-2 pt-2">
          <PriceTag price={product.price} priceType={product.priceType} originalPrice={product.originalPrice} />
          <AddToCompareButton product={{ id: product.id, slug: product.slug, name: product.name, category: product.category.slug }} compact />
        </div>
      </div>
    </article>
  );
}
