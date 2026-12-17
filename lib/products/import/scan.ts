import "server-only";
import { aiExtract, isAiConfigured } from "./ai-extract";
import { extractFromHtml } from "./html-extract";
import { SafeFetchError, safeFetch } from "./safe-fetch";
import { guessCategory, mapRows, normalizedColumns } from "./spec-map";
import type { CategorySlug, ImportDraft, SpecItem } from "./types";

const HTML_TYPES = /text\/html|application\/xhtml\+xml/;
const PDF_TYPES = /application\/pdf|application\/octet-stream/;

/** Quét một link trang sản phẩm của hãng → bản nháp dữ liệu để Admin duyệt. Không ghi gì vào DB. */
export async function scanProductPage(rawUrl: string): Promise<ImportDraft> {
  const page = await safeFetch(rawUrl, { maxBytes: 5 * 1024 * 1024, allowTypes: /text\/html|application\/xhtml\+xml|application\/pdf/ });
  const notes: string[] = [];
  const isPdf = /application\/pdf/.test(page.contentType);
  const html = isPdf ? null : extractFromHtml(page.body.toString("utf8"), page.url);
  if (!isPdf && !HTML_TYPES.test(page.contentType)) notes.push("Trang không phải HTML.");

  let category: CategorySlug | null = guessCategory(html?.name, page.url, html?.description);
  const rule = mapRows(html?.rows ?? [], category);
  let specs: SpecItem[] = rule.specs;
  let name = html?.name ?? null;
  let brandName = html?.brandName ?? null;
  let model = html?.model ?? null;
  let shortDescription = html?.description ?? null;
  let warrantyYears: number | null = null;
  let productType: string | null = null;
  let phase: 1 | 3 | null = null;
  let usedAi = false;
  const datasheets = isPdf ? [{ url: page.url, label: "Datasheet" }] : html!.datasheets;

  if (isAiConfigured()) {
    let pdf: Buffer | null = isPdf ? page.body : null;
    if (!pdf && datasheets[0]) {
      try {
        const sheet = await safeFetch(datasheets[0].url, { maxBytes: 15 * 1024 * 1024, accept: "application/pdf,*/*;q=0.5", allowTypes: PDF_TYPES, timeoutMs: 25_000 });
        if (sheet.body.subarray(0, 5).toString() === "%PDF-") pdf = sheet.body;
      } catch (e) {
        notes.push(`Không tải được datasheet (${e instanceof SafeFetchError ? e.message : "lỗi"}); AI chỉ đọc trang web.`);
      }
    }
    try {
      const ai = await aiExtract({ url: page.url, pageText: html?.text ?? "", rows: html?.rows ?? [], hint: { name, brand: brandName, model, category }, pdf });
      if (ai) {
        usedAi = true;
        if (ai.category !== "unknown") category = ai.category;
        name = ai.name ?? name;
        brandName = ai.brand ?? brandName;
        model = ai.model ?? model;
        shortDescription = ai.short_description_vi ?? shortDescription;
        warrantyYears = ai.warranty_years;
        productType = ai.product_type;
        phase = ai.phase === "1" ? 1 : ai.phase === "3" ? 3 : null;
        const aiSpecs: SpecItem[] = ai.specs.flatMap((s) => {
          const value = s.value_number ?? s.value_text;
          return value === null || value === "" ? [] : [{ key: s.key, value, source: s.source === "datasheet" ? "datasheet" : "ai", evidence: s.evidence }];
        });
        // AI ưu tiên (đọc được datasheet); giữ thêm khóa chỉ quy tắc tìm thấy
        const keys = new Set(aiSpecs.map((s) => s.key));
        specs = [...aiSpecs, ...specs.filter((s) => !keys.has(s.key))];
        if (ai.variant_note) notes.push(`Phiên bản: ${ai.variant_note}`);
        notes.push(...ai.notes.slice(0, 5));
      } else {
        notes.push("AI không trả kết quả; chỉ dùng dữ liệu quét thường.");
      }
    } catch (e) {
      console.error("[import] AI extract failed", e);
      notes.push("AI gặp lỗi; chỉ dùng dữ liệu quét thường.");
    }
  } else {
    notes.push("Chưa cấu hình ANTHROPIC_API_KEY: chỉ quét thường, thông số trong PDF cần nhập tay.");
  }

  const norm = normalizedColumns(category, specs, `${name ?? ""} ${productType ?? ""}`);
  if (!specs.length) notes.push("Không tìm thấy thông số trên trang. Hãy mở datasheet và nhập tay.");
  return {
    sourceUrl: page.url,
    host: new URL(page.url).hostname,
    name, brandName, model, shortDescription, category,
    images: html?.images ?? [],
    datasheets,
    specs,
    unmapped: rule.unmapped.slice(0, 60),
    capacity: norm.capacity,
    unit: norm.unit,
    productType: productType ?? norm.productType,
    phase: phase ?? norm.phase,
    warrantyYears,
    notes,
    usedAi,
  };
}
