import { NextResponse, type NextRequest } from "next/server";
import { calculatorInputSchema } from "@/lib/validation/calculator";
import { calculate } from "@/lib/calculator/engine";
import { getCalculatorSettings } from "@/lib/data/calculator";
import { getProvince } from "@/lib/data/directory";
import { suggestCombos } from "@/lib/data/catalog";
import { allowRequest } from "@/lib/security/rate-limit";

/** Tính toán ở server để công thức và giả định nhất quán, có thể cập nhật từ Admin. */
export async function POST(req: NextRequest) {
  if (!(await allowRequest("calc", 60, 600))) {
    return NextResponse.json({ error: "Bạn thao tác quá nhanh, vui lòng thử lại sau ít phút." }, { status: 429 });
  }
  let body: unknown;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 }); }
  const parsed = calculatorInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Dữ liệu chưa hợp lệ", issues: parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })) }, { status: 422 });
  }
  const input = parsed.data;
  if (!(await getProvince(input.provinceSlug))) return NextResponse.json({ error: "Tỉnh/thành không hợp lệ" }, { status: 422 });
  const settings = await getCalculatorSettings(input.provinceSlug);
  const result = calculate(input, settings);
  const combos = await suggestCombos({
    capacityKwp: result.recommendedKwp, systemType: result.effectiveSystemType, phase: input.phase,
    roofArea: input.roofArea ?? null, customerType: input.customerType,
  });
  return NextResponse.json({
    result,
    tariff: { version: settings.tariff.version, legalReference: settings.tariff.legalReference, sourceUrl: settings.tariff.sourceUrl },
    combos: combos.map((c) => ({ slug: c.slug, name: c.name, systemType: c.systemType, systemCapacityKwp: c.systemCapacityKwp, estimatedPrice: c.estimatedPrice, phase: c.phase })),
  });
}
