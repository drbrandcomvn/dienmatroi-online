import type { CustomerType, SystemType, UsageTime } from "@/types/domain";

export interface TariffTier {
  upTo: number | null; // kWh cộng dồn; null = không giới hạn
  price: number; // đ/kWh chưa VAT
}

export interface Tariff {
  version: string;
  effectiveFrom: string;
  legalReference: string | null;
  sourceUrl: string | null;
  vatPercent: number;
  residentialTiers: TariffTier[];
  businessPrice: number;
  manufacturingPrice: number;
}

export interface CalcConfig {
  peakSunHours: number;
  performanceRatio: number;
  areaPerKwp: number;
  selfConsumptionDefault: number;
  defaultInstallationCost: number | null;
  tariffVersion: string;
  dataSource: string | null;
}

export interface CalcAssumptions {
  daytimeShare: Record<UsageTime, number>;
  selfConsumption: Record<UsageTime, number>;
  installationCostByType: Partial<Record<SystemType, number | null>>;
  batteryCostPerKwh: number | null;
  batteryRoundTripEfficiency: number;
  batteryDepthOfDischarge: number;
  omPercentPerYear: number;
  exportPrice: number;
}

export interface CalculatorSettings {
  tariff: Tariff;
  config: CalcConfig;
  assumptions: CalcAssumptions;
}

export type BatteryChoice = "yes" | "no" | "unsure";
export type SystemChoice = "on_grid" | "hybrid" | "unsure";

export interface CalculatorInput {
  monthlyBill?: number | null; // đ/tháng, đã gồm VAT
  monthlyConsumption?: number | null; // kWh/tháng
  provinceSlug: string;
  customerType: CustomerType;
  usageTime: UsageTime;
  roofArea?: number | null; // m²
  systemType: SystemChoice;
  battery: BatteryChoice;
  phase: 1 | 3;
}

export interface CalculatorResult {
  monthlyConsumptionKwh: number;
  consumptionSource: "input_kwh" | "bill_tiered" | "bill_flat";
  recommendedKwp: number;
  limitedByRoof: boolean;
  monthlyProductionKwh: number;
  roofAreaM2: number;
  selfConsumedKwh: number;
  exportedKwh: number;
  batteryKwh: number | null;
  monthlySaving: number; // đ, đã gồm VAT
  billBefore: number;
  billAfter: number;
  investment: number | null; // null khi chưa có suất đầu tư
  annualNetSaving: number | null;
  paybackYears: number | null;
  effectiveSystemType: "on_grid" | "hybrid";
  assumptions: {
    peakSunHours: number;
    performanceRatio: number;
    areaPerKwp: number;
    selfConsumptionRatio: number;
    daytimeShare: number;
    tariffVersion: string;
    vatPercent: number;
    unitPriceAvoided: number; // đ/kWh bình quân phần tránh được (gồm VAT)
    installationCostPerKwp: number | null;
    batteryCostPerKwh: number | null;
    omPercentPerYear: number;
    exportPrice: number;
    dataSource: string | null;
  };
  warnings: string[];
}
