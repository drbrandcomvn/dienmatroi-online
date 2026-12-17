import { load, type CheerioAPI } from "cheerio";
import type { RawRow } from "./types";

/** Kết quả đọc trang HTML bằng quy tắc (không AI). Mọi giá trị đều lấy nguyên từ trang. */
export interface HtmlExtract {
  name: string | null;
  brandName: string | null;
  model: string | null;
  description: string | null;
  images: string[];
  datasheets: { url: string; label: string }[];
  rows: RawRow[];
  /** Văn bản chính của trang (đã rút gọn) để AI đọc */
  text: string;
}

const clean = (s: string | null | undefined, max = 500) => {
  const t = (s ?? "").replace(/\s+/g, " ").trim();
  return t ? t.slice(0, max) : null;
};

function abs(href: string | undefined | null, base: string): string | null {
  if (!href) return null;
  const h = href.trim();
  if (!h || h.startsWith("data:") || h.startsWith("javascript:") || h.startsWith("#")) return null;
  try {
    const u = new URL(h, base);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null;
  } catch { return null; }
}

type Json = Record<string, unknown>;

function jsonLdProducts($: CheerioAPI): Json[] {
  const out: Json[] = [];
  const visit = (node: unknown) => {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) { node.forEach(visit); return; }
    const o = node as Json;
    const type = o["@type"];
    const types = Array.isArray(type) ? type : [type];
    if (types.some((t) => typeof t === "string" && /product/i.test(t))) out.push(o);
    if (o["@graph"]) visit(o["@graph"]);
  };
  $('script[type="application/ld+json"]').each((_, el) => {
    try { visit(JSON.parse($(el).text())); } catch { /* bỏ qua JSON-LD hỏng */ }
  });
  return out;
}

const str = (v: unknown): string | null => {
  if (typeof v === "string") return v;
  if (typeof v === "number") return String(v);
  if (v && typeof v === "object" && "name" in v && typeof (v as Json).name === "string") return (v as Json).name as string;
  return null;
};

function ldImages(v: unknown): string[] {
  if (!v) return [];
  if (typeof v === "string") return [v];
  if (Array.isArray(v)) return v.flatMap(ldImages);
  if (typeof v === "object" && typeof (v as Json).url === "string") return [(v as Json).url as string];
  return [];
}

const IMG_SKIP = /(logo|icon|sprite|favicon|avatar|banner-?ads|placeholder|loading|blank|pixel|flag|social|facebook|twitter|youtube|zalo|payment|certificate-?badge)/i;

/** Tìm mã model trong tên: cụm có cả chữ và số, ví dụ LR7-72HGD, SUN-10K-SG04LP3, JAM72D40. */
export function modelFromName(name: string | null): string | null {
  if (!name) return null;
  const tokens = name.match(/[A-Z0-9][A-Z0-9\-_/.]{3,}[A-Z0-9]/gi) ?? [];
  const m = tokens
    .filter((t) => /[A-Z]/i.test(t) && /\d/.test(t) && !/^\d+([.,]\d+)?(w|wp|kw|kwp|kwh|wh|v|a|ah|mm|kg)$/i.test(t))
    .sort((a, b) => b.length - a.length)[0];
  return m ?? null;
}

export function extractFromHtml(html: string, pageUrl: string): HtmlExtract {
  const $ = load(html);
  const products = jsonLdProducts($);
  const ld = products[0] ?? {};
  const meta = (sel: string) => clean($(sel).attr("content"));

  $("script:not([type='application/ld+json']), style, noscript, svg, iframe").remove();

  const h1 = clean($("h1").first().text(), 200);
  const name = clean(str(ld.name), 200) ?? h1 ?? meta('meta[property="og:title"]') ?? clean($("title").text(), 200);
  const brandName = clean(str(ld.brand) ?? str(ld.manufacturer), 100) ?? meta('meta[property="og:site_name"]');
  const model = clean(str(ld.model) ?? str(ld.mpn), 120) ?? modelFromName(name) ?? clean(str(ld.sku), 120);
  const description = clean(str(ld.description), 600) ?? meta('meta[name="description"]') ?? meta('meta[property="og:description"]');

  // Ảnh: JSON-LD → og:image → ảnh trong vùng nội dung chính
  const imgs = new Set<string>();
  const add = (u: string | null) => { if (u && !IMG_SKIP.test(u) && !/\.svg(\?|$)/i.test(u) && imgs.size < 16) imgs.add(u); };
  ldImages(ld.image).forEach((u) => add(abs(u, pageUrl)));
  add(abs($('meta[property="og:image"]').attr("content"), pageUrl));
  const scope = $("main, article, [class*=product], [id*=product]").first();
  (scope.length ? scope : $("body")).find("img").each((_, el) => {
    const $el = $(el);
    const srcset = ($el.attr("srcset") ?? $el.attr("data-srcset") ?? "").split(",").map((s) => s.trim().split(/\s+/)[0]).filter(Boolean).pop();
    const src = $el.attr("data-src") ?? $el.attr("data-lazy-src") ?? $el.attr("data-original") ?? srcset ?? $el.attr("src");
    const w = Number($el.attr("width") ?? 0);
    if (w && w < 150) return;
    add(abs(src, pageUrl));
  });

  // Datasheet: ưu tiên link PDF có chữ datasheet/thông số
  const sheets: { url: string; label: string; score: number }[] = [];
  $("a[href]").each((_, el) => {
    const href = abs($(el).attr("href"), pageUrl);
    if (!href) return;
    const label = clean($(el).text() || $(el).attr("title") || $(el).attr("aria-label"), 120) ?? "";
    const isPdf = /\.pdf(\?|#|$)/i.test(href);
    const looksSheet = /(data\s*-?sheet|thông số|thong-so|spec(ification)?s?\b|tài liệu kỹ thuật)/i.test(`${label} ${href}`);
    if (!isPdf && !looksSheet) return;
    if (!isPdf && !/download|tai-ve|file/i.test(href)) return;
    if (/(manual|hướng dẫn|warranty|bảo hành|certificate|chứng (chỉ|nhận)|catalog(ue)?|brochure|policy)/i.test(`${label} ${href}`) && !looksSheet) return;
    sheets.push({ url: href, label: label || "Datasheet", score: (looksSheet ? 2 : 0) + (isPdf ? 1 : 0) });
  });
  const datasheets = [...new Map(sheets.sort((a, b) => b.score - a.score).map((s) => [s.url, s])).values()].slice(0, 5).map(({ url, label }) => ({ url, label }));

  // Bảng thông số: table, dl, và dòng "Nhãn: giá trị"
  const rows: RawRow[] = [];
  const push = (label: string | null, value: string | null) => {
    if (label && value && label !== value && rows.length < 300) rows.push({ label: label.replace(/[:：]\s*$/, ""), value });
  };
  $("tr").each((_, tr) => {
    const cells = $(tr).children("th, td");
    if (cells.length >= 2) push(clean(cells.eq(0).text(), 120), clean(cells.eq(1).text(), 300));
  });
  $("dl").each((_, dl) => {
    $(dl).children("dt").each((_, dt) => push(clean($(dt).text(), 120), clean($(dt).next("dd").text(), 300)));
  });
  $("li, p").each((_, el) => {
    const t = clean($(el).text(), 300);
    const m = t?.match(/^([^:：]{2,60})[:：]\s*(.{1,200})$/);
    if (m) push(m[1].trim(), m[2].trim());
  });

  const text = clean((scope.length ? scope : $("body")).text(), 60_000) ?? "";
  return { name, brandName, model, description, images: [...imgs], datasheets, rows, text };
}
