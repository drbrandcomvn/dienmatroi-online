import { describe, expect, it } from "vitest";
import { billFor, calculate, kwhFromTieredCost, tieredCost } from "@/lib/calculator/engine";
import type { CalculatorInput, CalculatorSettings } from "@/lib/calculator/types";

const tiers = [
  { upTo: 100, price: 1901 }, { upTo: 200, price: 2289 }, { upTo: 400, price: 2894 },
  { upTo: 700, price: 3456 }, { upTo: null, price: 3844 },
];

const settings: CalculatorSettings = {
  tariff: { version: "2026-11", effectiveFrom: "2026-11-01", legalReference: null, sourceUrl: null, vatPercent: 8,
    residentialTiers: tiers, businessPrice: 3089, manufacturingPrice: 1966 },
  config: { peakSunHours: 4, performanceRatio: 0.8, areaPerKwp: 6, selfConsumptionDefault: 0.6,
    defaultInstallationCost: 10_000_000, tariffVersion: "2026-11", dataSource: null },
  assumptions: {
    daytimeShare: { day: 0.7, all_day: 0.5, night: 0.25, unknown: 0.45 },
    selfConsumption: { day: 0.85, all_day: 0.7, night: 0.4, unknown: 0.6 },
    installationCostByType: { on_grid: 10_000_000, hybrid: 12_000_000 },
    batteryCostPerKwh: 6_000_000, batteryRoundTripEfficiency: 0.9, batteryDepthOfDischarge: 0.9,
    omPercentPerYear: 1, exportPrice: 0,
  },
};

const base: CalculatorInput = {
  provinceSlug: "ho-chi-minh", customerType: "household", usageTime: "day",
  systemType: "on_grid", battery: "no", phase: 1,
};

describe("biểu giá bậc thang", () => {
  it("tính đúng tiền điện qua nhiều bậc", () => {
    // 100*1901 + 100*2289 + 50*2894
    expect(tieredCost(250, tiers)).toBe(190100 + 228900 + 144700);
    expect(tieredCost(0, tiers)).toBe(0);
    expect(tieredCost(800, tiers)).toBe(190100 + 228900 + 200 * 2894 + 300 * 3456 + 100 * 3844);
  });

  it("quy ngược hóa đơn ra kWh là phép nghịch đảo", () => {
    for (const kwh of [50, 100, 150, 399, 700, 1234]) {
      expect(kwhFromTieredCost(tieredCost(kwh, tiers), tiers)).toBeCloseTo(kwh, 6);
    }
  });
});

describe("calculate()", () => {
  it("ưu tiên số kWh khi người dùng nhập", () => {
    const r = calculate({ ...base, monthlyBill: 5_000_000, monthlyConsumption: 300 }, settings);
    expect(r.monthlyConsumptionKwh).toBe(300);
    expect(r.consumptionSource).toBe("input_kwh");
  });

  it("áp đúng công thức P = E_target / (H × PR × 30) và làm tròn xuống 0,5 kWp", () => {
    const r = calculate({ ...base, monthlyConsumption: 600 }, settings);
    // E_target = 600*0.7 = 420; P = 420 / (4*0.8*30) = 4.375 -> 4.0
    expect(r.recommendedKwp).toBe(4);
    expect(r.monthlyProductionKwh).toBe(Math.round(4 * 4 * 0.8 * 30));
    expect(r.roofAreaM2).toBe(24);
  });

  it("tiết kiệm bằng chênh lệch hóa đơn trước và sau (gồm VAT)", () => {
    const input = { ...base, monthlyConsumption: 600 };
    const r = calculate(input, settings);
    const before = billFor(600, input, settings);
    const after = billFor(600 - r.selfConsumedKwh, input, settings);
    expect(Math.abs(r.monthlySaving - (before - after))).toBeLessThan(3000); // sai số do làm tròn kWh và nghìn đồng
    // phần cắt bỏ nằm ở bậc cao nên đơn giá tránh được > đơn giá bình quân
    expect(r.assumptions.unitPriceAvoided).toBeGreaterThan(before / 600);
  });

  it("giới hạn công suất theo diện tích mái", () => {
    const r = calculate({ ...base, monthlyConsumption: 2000, roofArea: 30 }, settings);
    expect(r.recommendedKwp).toBe(5);
    expect(r.limitedByRoof).toBe(true);
  });

  it("không vượt quá điện năng tiêu thụ", () => {
    const r = calculate({ ...base, monthlyConsumption: 50 }, settings);
    expect(r.selfConsumedKwh).toBeLessThanOrEqual(50);
  });

  it("hoàn vốn = đầu tư / (tiết kiệm năm − O&M)", () => {
    const r = calculate({ ...base, monthlyConsumption: 600 }, settings);
    expect(r.investment).toBe(40_000_000);
    const net = r.monthlySaving * 12 - 400_000;
    expect(r.paybackYears).toBeCloseTo(40_000_000 / net, 0);
  });

  it("ẩn chi phí và hoàn vốn khi chưa có suất đầu tư", () => {
    const s = structuredClone(settings);
    s.config.defaultInstallationCost = null;
    s.assumptions.installationCostByType = {};
    const r = calculate({ ...base, monthlyConsumption: 600 }, s);
    expect(r.investment).toBeNull();
    expect(r.paybackYears).toBeNull();
    expect(r.warnings.join(" ")).toContain("suất đầu tư");
  });

  it("có pin: chuyển sang hybrid, có dung lượng pin, cộng chi phí pin", () => {
    const r = calculate({ ...base, usageTime: "night", battery: "yes", monthlyConsumption: 500 }, settings);
    expect(r.effectiveSystemType).toBe("hybrid");
    expect(r.batteryKwh).toBeGreaterThan(0);
    expect(r.investment).toBeGreaterThan(r.recommendedKwp * 12_000_000);
    expect(r.warnings.join(" ")).toContain("thay pin");
  });

  it("nhà xưởng dùng giá sản xuất, quy đổi hóa đơn theo giá phẳng", () => {
    const bill = 1966 * 10_000 * 1.08;
    const r = calculate({ ...base, customerType: "factory", phase: 3, monthlyBill: bill }, settings);
    expect(r.monthlyConsumptionKwh).toBe(10_000);
    expect(r.consumptionSource).toBe("bill_flat");
  });

  it("báo lỗi khi thiếu cả tiền điện lẫn kWh", () => {
    expect(() => calculate(base, settings)).toThrow();
  });
});
