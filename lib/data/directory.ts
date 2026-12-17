import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { isDemoMode } from "@/lib/env";
import { createPublicClient } from "@/lib/supabase/public";
import * as demo from "@/lib/demo/dataset";
import { SELECT, mapContractor, mapProject, mapProvince } from "./mappers";
import { check } from "./common";
import type { Contractor, CustomerType, Project, Province, VerificationStatus } from "@/types/domain";

export const TAGS = { contractors: "contractors", projects: "projects", provinces: "provinces" } as const;

export async function getProvinces(): Promise<Province[]> {
  "use cache";
  cacheLife("days");
  cacheTag(TAGS.provinces);
  if (isDemoMode()) return demo.provinceRows.map(mapProvince);
  const res = await createPublicClient().from("provinces").select("*").order("sort_order");
  return check(res, "provinces").map(mapProvince);
}

export async function getProvince(slug: string) {
  return (await getProvinces()).find((p) => p.slug === slug) ?? null;
}

async function allContractors(): Promise<Contractor[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.contractors, TAGS.projects);
  const provinces = await getProvinces();
  if (isDemoMode()) return demo.contractorRows.map((r) => mapContractor(r, provinces));
  const res = await createPublicClient().from("contractors").select(SELECT.contractor).eq("status", "published")
    .order("featured", { ascending: false }).order("company_name").limit(1000);
  return check(res, "contractors").map((r) => mapContractor(r, provinces));
}

export interface ContractorFilters {
  province?: string;
  segment?: CustomerType | "ci";
  brand?: string;
  service?: string;
  verification?: VerificationStatus;
}

/** Lọc nhà thầu theo khu vực phục vụ (gồm tỉnh trụ sở). Danh bạ MVP vài trăm hồ sơ nên lọc sau khi cache. */
export async function listContractors(f: ContractorFilters = {}): Promise<Contractor[]> {
  const all = await allContractors();
  return all.filter((c) => {
    if (f.province && !(c.province?.slug === f.province || c.serviceAreas.some((p) => p.slug === f.province))) return false;
    if (f.segment === "ci" && !c.customerSegments.some((s) => s === "business" || s === "factory")) return false;
    if (f.segment && f.segment !== "ci" && !c.customerSegments.includes(f.segment)) return false;
    if (f.brand && !c.brands.some((b) => b.slug === f.brand)) return false;
    if (f.service && !c.services.includes(f.service)) return false;
    if (f.verification && c.verificationStatus !== f.verification) return false;
    return true;
  });
}

export async function getContractorServices(): Promise<string[]> {
  const all = await allContractors();
  return [...new Set(all.flatMap((c) => c.services))].sort((a, b) => a.localeCompare(b, "vi"));
}

export async function getContractorBySlug(slug: string): Promise<Contractor | null> {
  return (await allContractors()).find((c) => c.slug === slug) ?? null;
}

export async function getFeaturedContractors(limit = 6): Promise<Contractor[]> {
  return (await allContractors()).slice(0, limit);
}

export async function getAllContractorSlugs() {
  return (await allContractors()).map((c) => ({ slug: c.slug, updatedAt: c.updatedAt }));
}

/** Tỉnh có ít nhất `min` nhà thầu phục vụ — chỉ những trang này mới được xuất bản/index. */
export async function getProvincesWithContractors(min = 3): Promise<{ province: Province; count: number }[]> {
  const [provinces, contractors] = await Promise.all([getProvinces(), allContractors()]);
  return provinces
    .map((p) => ({
      province: p,
      count: contractors.filter((c) => c.province?.id === p.id || c.serviceAreas.some((a) => a.id === p.id)).length,
    }))
    .filter((x) => x.count >= min);
}

// ---------------------------------------------------------------- Công trình
export async function listProjects(): Promise<Project[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.projects);
  if (isDemoMode()) return demo.projectRows.map(mapProject);
  const res = await createPublicClient().from("projects").select(SELECT.project).eq("status", "published")
    .order("completed_at", { ascending: false, nullsFirst: false }).limit(500);
  return check(res, "projects").map(mapProject);
}

export async function getProjectBySlug(slug: string) {
  return (await listProjects()).find((p) => p.slug === slug) ?? null;
}

export async function getProjectsByContractor(contractorId: string) {
  return (await listProjects()).filter((p) => p.contractor?.id === contractorId);
}

export async function getFeaturedProjects(limit = 6) {
  const all = await listProjects();
  return [...all.filter((p) => p.featured), ...all.filter((p) => !p.featured)].slice(0, limit);
}
