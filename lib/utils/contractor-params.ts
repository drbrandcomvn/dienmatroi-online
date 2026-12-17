import type { ContractorFilters } from "@/lib/data/directory";
import type { CustomerType, VerificationStatus } from "@/types/domain";
import { sp } from "./search-params";

type Params = Record<string, string | string[] | undefined>;
const SLUG = /^[a-z0-9-]{1,80}$/;
const SEGMENTS = ["household", "rental", "business", "factory", "ci"];
const VER: VerificationStatus[] = ["unverified", "pending", "verified"];

export function parseContractorParams(params: Params, province?: string): ContractorFilters {
  const tinh = province ?? sp(params, "tinh");
  const seg = sp(params, "phan-khuc");
  const brand = sp(params, "thuong-hieu");
  const ver = sp(params, "xac-minh") as VerificationStatus | undefined;
  return {
    province: tinh && SLUG.test(tinh) ? tinh : undefined,
    segment: seg && SEGMENTS.includes(seg) ? (seg as CustomerType | "ci") : undefined,
    brand: brand && SLUG.test(brand) ? brand : undefined,
    service: sp(params, "dich-vu", 80),
    verification: ver && VER.includes(ver) ? ver : undefined,
  };
}

export const hasContractorFilters = (params: Params) =>
  ["tinh", "phan-khuc", "thuong-hieu", "dich-vu", "xac-minh"].some((k) => Boolean(sp(params, k)));
