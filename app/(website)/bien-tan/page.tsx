import type { Metadata } from "next";
import { ProductListing, productListingMetadata } from "@/components/products/product-listing";

export const instant = false;
const CATEGORY = "bien-tan";

export async function generateMetadata({ searchParams }: PageProps<"/bien-tan">): Promise<Metadata> {
  return productListingMetadata(CATEGORY, await searchParams);
}

export default async function Page({ searchParams }: PageProps<"/bien-tan">) {
  return <ProductListing categorySlug={CATEGORY} params={await searchParams} />;
}
