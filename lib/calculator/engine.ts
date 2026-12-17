// Mô hình tính điện mặt trời (thuần, không phụ thuộc framework) — xem docs/ARCHITECTURE.md mục Calculator.
import type { CalculatorInput, CalculatorResult, CalculatorSettings, TariffTier } from "./types";

const round = (n: number, d = 0) => (d >= 0 ? Math.round(n * 10 ** d) / 10 ** d : Math.round(n / 10 ** -d) * 10 ** -d);

/** Tiền điện bậc thang (chưa VAT) cho `kwh` kWh/tháng. */
export function tieredCost(kwh: number, tiers: TariffTier[]): number {
  let remaining = Math.max(0, kwh);
  let prev = 0;
  let cost = 0;
  for (const t of tiers) {
    const cap = t.upTo === null ? Infinity : t.upTo - prev;
    const used = Math.min(remaining, cap);
    cost += used * t.price;
    remaining -= used;
    prev = t.upTo ?? prev;
    if (remaining <= 0) break;
  }
  return cost;
}

/** Quy ngược hóa đơn bậc thang (chưa VAT) ra kWh. */
export function kwhFromTieredCost(cost: number, tiers: TariffTier[]): number {
  let remaining = Math.max(0, cost);
  let prev = 0;
  let kwh = 0;
  for (const t of tiers) {
    const capKwh = t.upTo === null ? Infinity : t.upTo - prev;
    const tierCost = capKwh * t.price;
    if (remaining <= tierCost) return kwh + remaining / t.price;
    kwh += capKwh;
    remaining -= tierCost;
    prev = t.upTo ?? prev;
  }
  return kwh;
}

const isTiered = (c: CalculatorInput["customerType"]) => c === "household" || c === "rental";

/** Đơn giá phẳng (chưa VAT) cho nhóm kinh doanh / sản xuất. */
function flatPrice(input: CalculatorInput, s: CalculatorSettings) {
  return input.customerType === "factory" ? s.tariff.manufacturingPrice : s.tariff.businessPrice;
}

export function billFor(kwh: number, input: CalculatorInput, s: CalculatorSettings): number {
  const vat = 1 + s.tariff.vatPercent / 100;
  const net = isTiered(input.customerType) ? tieredCost(kwh, s.tariff.residentialTiers) : kwh * flatPrice(input, s);
  return net * vat;
}

export function calculate(input: CalculatorInput, s: CalculatorSettings): CalculatorResult {
  const warnings: string[] = [];
  const { config, assumptions: a, tariff } = s;
  const vat = 1 + tariff.vatPercent / 100;

  // 1. Điện năng tiêu thụ
  let E_month: number;
  let consumptionSource: CalculatorResult["consumptionSource"];
  if (input.monthlyConsumption && input.monthlyConsumption > 0) {
    E_month = input.monthlyConsumption;
    consumptionSource = "input_kwh";
  } else if (input.monthlyBill && input.monthlyBill > 0) {
    const net = input.monthlyBill / vat;
    if (isTiered(input.customerType)) {
      E_month = kwhFromTieredCost(net, tariff.residentialTiers);
      consumptionSource = "bill_tiered";
    } else {
      E_month = net / flatPrice(input, s);
      consumptionSource = "bill_flat";
      warnings.push("Điện năng được ước từ hóa đơn theo giá giờ bình thường; nếu có biểu giá theo giờ, hãy nhập số kWh để chính xác hơn.");
    }
  } else {
    throw new Error("Cần nhập tiền điện hoặc sản lượng điện mỗi tháng");
  }

  // 2. Loại hệ & pin lưu trữ
  const wantsBattery = input.battery === "yes";
  const effectiveSystemType: "on_grid" | "hybrid" = wantsBattery || input.systemType === "hybrid" ? "hybrid" : "on_grid";
  const daytimeShare = a.daytimeShare[input.usageTime];
  const selfRatio = a.selfConsumption[input.usageTime] ?? config.selfConsumptionDefault;

  // 3. Sản lượng mục tiêu & công suất
  const H = config.peakSunHours;
  const PR = config.performanceRatio;
  const nightShare = 1 - daytimeShare;
  let E_target = E_month * daytimeShare;
  let batteryKwh: number | null = null;
  if (wantsBattery) {
    // Pin gánh phần điện ban đêm, giới hạn ở 60% nhu cầu ban đêm để tránh quá cỡ
    const nightKwhPerDay = (E_month * nightShare * 0.6) / 30;
    batteryKwh = round(nightKwhPerDay / a.batteryDepthOfDischarge, 1);
    E_target += (nightKwhPerDay * 30) / a.batteryRoundTripEfficiency;
  }
  let P = E_target / (H * PR * 30);
  let limitedByRoof = false;
  if (input.roofArea && input.roofArea > 0) {
    const pMax = input.roofArea / config.areaPerKwp;
    if (P > pMax) {
      P = pMax;
      limitedByRoof = true;
      warnings.push("Diện tích mái giới hạn công suất; hệ thống chưa đáp ứng toàn bộ nhu cầu ban ngày.");
    }
  }
  P = Math.max(1, Math.floor(P * 2) / 2 || 1); // làm tròn xuống 0,5 kWp, tối thiểu 1 kWp
  if (limitedByRoof && input.roofArea! / config.areaPerKwp < 1) {
    warnings.push("Diện tích mái nhỏ hơn mức tối thiểu cho hệ 1 kWp; cần khảo sát thực tế.");
  }
  if (input.customerType !== "household" && input.phase === 1 && P > 10) {
    warnings.push("Hệ trên 10 kWp thường cần điện 3 pha; vui lòng kiểm tra lại số pha.");
  }

  // 4. Sản lượng, diện tích
  const E_solar = P * H * PR * 30;
  const A = P * config.areaPerKwp;

  // 5. Điện tự dùng
  // Phần dư ban ngày được nạp vào pin (giới hạn dung lượng khả dụng), chịu tổn hao sạc/xả.
  const directSelf = E_solar * selfRatio;
  let shiftedByBattery = 0;
  if (wantsBattery && batteryKwh) {
    const usablePerMonth = batteryKwh * a.batteryDepthOfDischarge * 30;
    shiftedByBattery = Math.min(usablePerMonth, Math.max(0, E_solar - directSelf)) * a.batteryRoundTripEfficiency;
  }
  const E_self = Math.min(directSelf + shiftedByBattery, E_month);
  const exported = Math.max(0, E_solar - directSelf - (a.batteryRoundTripEfficiency > 0 ? shiftedByBattery / a.batteryRoundTripEfficiency : 0));

  // 6. Tiền tiết kiệm (gồm VAT)
  const billBefore = billFor(E_month, input, s);
  const billAfter = billFor(E_month - E_self, input, s);
  const monthlySaving = billBefore - billAfter + exported * a.exportPrice;
  const unitPriceAvoided = E_self > 0 ? (billBefore - billAfter) / E_self : 0;

  // 7. Đầu tư & hoàn vốn
  const costPerKwp = a.installationCostByType[effectiveSystemType] ?? config.defaultInstallationCost ?? null;
  let investment: number | null = null;
  if (costPerKwp) {
    investment = P * costPerKwp;
    if (wantsBattery) {
      if (a.batteryCostPerKwh && batteryKwh) investment += batteryKwh * a.batteryCostPerKwh;
      else {
        investment = null;
        warnings.push("Chưa có đơn giá pin lưu trữ nên chưa ước tính được chi phí và hoàn vốn.");
      }
    }
  } else {
    warnings.push("Chưa có suất đầu tư tham chiếu nên chưa ước tính chi phí và thời gian hoàn vốn.");
  }
  let annualNetSaving: number | null = null;
  let paybackYears: number | null = null;
  if (investment !== null) {
    annualNetSaving = monthlySaving * 12 - (investment * a.omPercentPerYear) / 100;
    paybackYears = annualNetSaving > 0 ? round(investment / annualNetSaving, 1) : null;
    if (wantsBattery) warnings.push("Thời gian hoàn vốn chưa tính chi phí thay pin lưu trữ khi hết tuổi thọ.");
  }

  return {
    monthlyConsumptionKwh: round(E_month),
    consumptionSource,
    recommendedKwp: P,
    limitedByRoof,
    monthlyProductionKwh: round(E_solar),
    roofAreaM2: round(A, 1),
    selfConsumedKwh: round(E_self),
    exportedKwh: round(exported),
    batteryKwh,
    monthlySaving: round(monthlySaving, -3),
    billBefore: round(billBefore, -3),
    billAfter: round(billAfter, -3),
    investment: investment === null ? null : round(investment, -5),
    annualNetSaving: annualNetSaving === null ? null : round(annualNetSaving, -3),
    paybackYears,
    effectiveSystemType,
    assumptions: {
      peakSunHours: H,
      performanceRatio: PR,
      areaPerKwp: config.areaPerKwp,
      selfConsumptionRatio: round(selfRatio, 2),
      daytimeShare,
      tariffVersion: tariff.version,
      vatPercent: tariff.vatPercent,
      unitPriceAvoided: round(unitPriceAvoided),
      installationCostPerKwp: costPerKwp,
      batteryCostPerKwh: a.batteryCostPerKwh,
      omPercentPerYear: a.omPercentPerYear,
      exportPrice: a.exportPrice,
      dataSource: config.dataSource,
    },
    warnings,
  };
}
