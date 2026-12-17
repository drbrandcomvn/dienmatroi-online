import "server-only";
import { aiExtract, isAiConfigured } from "./ai-extract";
import { extractFromHtml, modelFromName } from "./html-extract";
import { SafeFetchError, safeFetch } from "./safe-fetch";
import { pdfText } from "./pdf-text";
import { guessCategory, mapRows, normalizedColumns, powerHint, rowsFromText } from "./spec-map";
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
  const unmapped = [...rule.unmapped];
  let name = html?.name ?? null;
  let brandName = html?.brandName ?? null;
  let model = html?.model ?? null;
  let shortDescription = html?.description ?? null;
  let warrantyYears: number | null = null;
  let productType: string | null = null;
  let phase: 1 | 3 | null = null;
  let usedAi = false;
  const datasheets = isPdf ? [{ url: page.url, label: "Datasheet" }] : html!.datasheets;

  // Datasheet PDF: tải 1 lần, đọc chữ miễn phí; nếu có AI thì gửi kèm cho AI
  let pdf: Buffer | null = isPdf ? page.body : null;
  if (!pdf && datasheets[0]) {
    try {
      const sheet = await safeFetch(datasheets[0].url, { maxBytes: 15 * 1024 * 1024, accept: "application/pdf,*/*;q=0.5", allowTypes: PDF_TYPES, timeoutMs: 25_000 });
      if (sheet.body.subarray(0, 5).toString() === "%PDF-") pdf = sheet.body;
      else notes.push("Link datasheet không phải file PDF.");
    } catch (e) {
      notes.push(`Không tải được datasheet (${e instanceof SafeFetchError ? e.message : "lỗi"}).`);
    }
  }
  if (pdf) {
    try {
      const text = await pdfText(pdf);
      if (text.replace(/\s/g, "").length < 50) {
        notes.push("Datasheet là ảnh scan, không đọc được chữ: cần nhập tay thông số.");
      } else {
        if (!category) category = guessCategory(text.slice(0, 2000));
        if (isPdf && !name) name = text.split("\n").map((l) => l.trim()).find((l) => l.length > 3 && l.length < 120) ?? null;
        if (!model) model = modelFromName(text.split("\n").slice(0, 20).join(" ")) ?? modelFromName(name);
        const parsed = rowsFromText(text, powerHint(name, model));
        const fromPdf = mapRows(parsed.rows, category, "datasheet");
        const have = new Set(specs.map((x) => x.key));
        specs = [...specs, ...fromPdf.specs.filter((x) => !have.has(x.key))];
        unmapped.push(...fromPdf.unmapped);
        if (parsed.multiColumn && fromPdf.specs.length) {
          notes.push(parsed.column !== null
            ? `Datasheet có nhiều cột (nhiều mức công suất): đã lấy cột thứ ${parsed.column + 1} khớp với công suất trong tên. Kiểm tra lại.`
            : "Datasheet có nhiều cột (nhiều mức công suất/model): đã lấy cột cuối cùng. Kiểm tra và sửa cho đúng model.");
        }
      }
    } catch (e) {
      console.error("[import] pdf text failed", e);
      notes.push("Không đọc được nội dung datasheet PDF.");
    }
  }

  if (isAiConfigured()) {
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
    notes.push("Đang dùng quét thường (miễn phí). Kiểm tra kỹ thông số với datasheet trước khi xuất bản.");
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
    unmapped: unmapped.slice(0, 80),
    capacity: norm.capacity,
    unit: norm.unit,
    productType: productType ?? norm.productType,
    phase: phase ?? norm.phase,
    warrantyYears,
    notes,
    usedAi,
  };
}
