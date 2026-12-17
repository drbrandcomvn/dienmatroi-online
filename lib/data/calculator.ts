import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { isDemoMode } from "@/lib/env";
import { createPublicClient } from "@/lib/supabase/public";
import * as demo from "@/lib/demo/dataset";
import { check } from "./common";
import { getProvince } from "./directory";
import type { CalcAssumptions, CalcConfig, CalculatorSettings, Tariff } from "@/lib/calculator/types";

export const CALC_TAG = "calculator";
/* eslint-disable @typescript-eslint/no-explicit-any */

const mapTariff = (r: any): Tariff => ({
  version: r.version, effectiveFrom: r.effective_from, legalReference: r.legal_reference ?? null,
  sourceUrl: r.source_url ?? null, vatPercent: Number(r.vat_percent), residentialTiers: r.residential_tiers,
  businessPrice: Number(r.business_price), manufacturingPrice: Number(r.manufacturing_price),
});

const mapAssumptions = (r: any): CalcAssumptions => ({
  daytimeShare: r.daytime_share, selfConsumption: r.self_consumption,
  installationCostByType: r.installation_cost_by_type ?? {},
  batteryCostPerKwh: r.battery_cost_per_kwh === null ? null : Number(r.battery_cost_per_kwh),
  batteryRoundTripEfficiency: Number(r.battery_round_trip_efficiency),
  batteryDepthOfDischarge: Number(r.battery_depth_of_discharge),
  omPercentPerYear: Number(r.om_percent_per_year), exportPrice: Number(r.export_price),
});

function mergeConfig(def: any, prov: any | undefined): CalcConfig {
  const pick = (k: string) => (prov && prov[k] !== null && prov[k] !== undefined ? prov[k] : def[k]);
  return {
    peakSunHours: Number(pick("peak_sun_hours")),
    performanceRatio: Number(pick("performance_ratio")),
    areaPerKwp: Number(pick("area_per_kwp")),
    selfConsumptionDefault: Number(pick("self_consumption_default")),
    defaultInstallationCost: pick("default_installation_cost") === null ? null : Number(pick("default_installation_cost")),
    tariffVersion: pick("electricity_tariff_version"),
    dataSource: [prov?.data_source, def.data_source].filter(Boolean).join(" · ") || null,
  };
}

/** Cấu hình calculator cho một tỉnh (dòng tỉnh ghi đè dòng mặc định). */
export async function getCalculatorSettings(provinceSlug?: string): Promise<CalculatorSettings> {
  "use cache";
  cacheLife("hours");
  cacheTag(CALC_TAG);
  const province = provinceSlug ? await getProvince(provinceSlug) : null;
  if (isDemoMode()) {
    const def = demo.calcConfigRows.find((c) => c.province_id === null);
    const prov = province ? demo.calcConfigRows.find((c) => c.province_id === province.id) : undefined;
    return { tariff: mapTariff(demo.tariffRow), config: mergeConfig(def, prov), assumptions: mapAssumptions(demo.calcAssumptionsRow) };
  }
  const sb = createPublicClient();
  const [configs, assumptions, tariffs] = await Promise.all([
    sb.from("calculator_configs").select("*").or(province ? `province_id.is.null,province_id.eq.${province.id}` : "province_id.is.null"),
    sb.from("calculator_assumptions").select("*").eq("is_active", true).maybeSingle(),
    sb.from("electricity_tariffs").select("*"),
  ]);
  const rows = check(configs, "calculator_configs");
  const def = rows.find((r: any) => r.province_id === null);
  if (!def) throw new Error("Thiếu cấu hình calculator mặc định");
  const prov = rows.find((r: any) => r.province_id !== null);
  const config = mergeConfig(def, prov);
  const allTariffs = check(tariffs, "electricity_tariffs");
  const tariff = allTariffs.find((t: any) => t.version === config.tariffVersion) ?? allTariffs.find((t: any) => t.is_active);
  if (!tariff) throw new Error("Thiếu biểu giá điện");
  const a = check(assumptions, "calculator_assumptions");
  if (!a) throw new Error("Thiếu giả định calculator");
  return { tariff: mapTariff(tariff), config, assumptions: mapAssumptions(a) };
}
