import type { Metadata } from "next";
import { ProductListing, productListingMetadata } from "@/components/products/product-listing";

export const instant = false;
const CATEGORY = "pin-luu-tru";

export async function generateMetadata({ searchParams }: PageProps<"/pin-luu-tru">): Promise<Metadata> {
  return productListingMetadata(CATEGORY, await searchParams);
}

export default async function Page({ searchParams }: PageProps<"/pin-luu-tru">) {
  return <ProductListing categorySlug={CATEGORY} params={await searchParams} />;
}
