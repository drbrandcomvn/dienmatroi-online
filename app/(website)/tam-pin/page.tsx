import type { Metadata } from "next";
import { ProductListing, productListingMetadata } from "@/components/products/product-listing";

export const instant = false;
const CATEGORY = "tam-pin";

export async function generateMetadata({ searchParams }: PageProps<"/tam-pin">): Promise<Metadata> {
  return productListingMetadata(CATEGORY, await searchParams);
}

export default async function Page({ searchParams }: PageProps<"/tam-pin">) {
  return <ProductListing categorySlug={CATEGORY} params={await searchParams} />;
}
