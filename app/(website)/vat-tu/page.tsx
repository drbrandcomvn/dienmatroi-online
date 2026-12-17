import type { Metadata } from "next";
import { ProductListing, productListingMetadata } from "@/components/products/product-listing";

export const instant = false;
const CATEGORY = "vat-tu";

export async function generateMetadata({ searchParams }: PageProps<"/vat-tu">): Promise<Metadata> {
  return productListingMetadata(CATEGORY, await searchParams);
}

export default async function Page({ searchParams }: PageProps<"/vat-tu">) {
  return <ProductListing categorySlug={CATEGORY} params={await searchParams} />;
}
