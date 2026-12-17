import type { CategorySlug, RawRow, SpecItem } from "./types";

/** Đọc số đầu tiên trong chuỗi, hiểu cả "22,5" (thập phân) và "1,000"/"1.000" (phân tách nghìn). */
export function parseNumber(input: string): number | null {
  const m = input.replace(/\s+/g, " ").match(/-?\d+(?:[.,]\d+)*/);
  if (!m) return null;
  let s = m[0];
  const hasDot = s.includes("."), hasComma = s.includes(",");
  if (hasDot && hasComma) {
    s = s.lastIndexOf(",") > s.lastIndexOf(".") ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
  } else if (hasComma) {
    s = /^-?\d{1,3}(,\d{3})+$/.test(s) ? s.replace(/,/g, "") : s.replace(",", ".");
  } else if (hasDot && /^-?\d{1,3}(\.\d{3}){2,}$/.test(s)) {
    s = s.replace(/\./g, "");
  }
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

type Kind = "number" | "text" | "kw" | "phase" | "bool";
interface Rule { key: string; re: RegExp; kind: Kind; cats?: CategorySlug[] }

/** Nhãn thông số phổ biến trên trang/datasheet hãng (Anh + Việt) → khóa chuẩn SPEC_LABELS. */
const RULES: Rule[] = [
  { key: "power_wp", re: /(max(imum)?\.?\s*power|rated power|nominal power|peak power|pmax|công suất (tối đa|định mức|đỉnh))/i, kind: "number", cats: ["tam-pin"] },
  { key: "voc_v", re: /(open[\s-]*circuit voltage|\bvoc\b|điện áp hở mạch)/i, kind: "number", cats: ["tam-pin"] },
  { key: "vmp_v", re: /((max(imum)?\.? power|mpp|optimum operating) voltage|\bvmpp?\b|điện áp (tại )?công suất (cực đại|tối đa))/i, kind: "number", cats: ["tam-pin"] },
  { key: "isc_a", re: /(short[\s-]*circuit current|\bisc\b|dòng (điện )?ngắn mạch)/i, kind: "number", cats: ["tam-pin"] },
  { key: "imp_a", re: /((max(imum)?\.? power|mpp|optimum operating) current|\bimpp?\b|dòng (điện )?(tại )?công suất (cực đại|tối đa))/i, kind: "number", cats: ["tam-pin"] },
  { key: "efficiency_pct", re: /(module efficiency|max(imum)?\.? efficiency|^efficiency|hiệu suất)/i, kind: "number", cats: ["tam-pin", "bien-tan"] },
  { key: "dimensions_mm", re: /(dimension|kích thước)/i, kind: "text", cats: ["tam-pin"] },
  { key: "cell_type", re: /(cell type|type of cell|loại cell|^cells?$|cell technology)/i, kind: "text", cats: ["tam-pin"] },
  { key: "ac_power_kw", re: /((rated|nominal) (ac )?(output )?power|ac (rated|nominal) power|công suất (ra |đầu ra )?(ac )?định mức)/i, kind: "kw", cats: ["bien-tan"] },
  { key: "max_dc_power_kw", re: /(max(imum)?\.? (dc|pv) (input )?power|recommended (max\.? )?pv power|công suất (dc|pv) tối đa)/i, kind: "kw", cats: ["bien-tan"] },
  { key: "mppt_count", re: /(number of mppts?|no\.? of mppts?|mpp trackers?|số (bộ )?mppt)/i, kind: "number", cats: ["bien-tan"] },
  { key: "strings", re: /(strings? per mppt|number of (input )?strings|max\.? (number of )?input strings|số string)/i, kind: "text", cats: ["bien-tan"] },
  { key: "mppt_voltage_range_v", re: /(mppt? (operating )?voltage range|dải điện áp mppt)/i, kind: "text", cats: ["bien-tan"] },
  { key: "max_dc_voltage_v", re: /(max(imum)?\.? (dc |pv )?input voltage|max\.? dc voltage|điện áp (dc )?(vào )?tối đa)/i, kind: "number", cats: ["bien-tan"] },
  { key: "phase", re: /(grid (type|connection)|ac connection|số pha|^phase)/i, kind: "phase", cats: ["bien-tan"] },
  { key: "capacity_kwh", re: /((usable|nominal|rated|total) (energy|capacity)|energy capacity|dung lượng)/i, kind: "number", cats: ["pin-luu-tru"] },
  { key: "voltage_v", re: /(nominal voltage|rated voltage|điện áp danh định)/i, kind: "number", cats: ["pin-luu-tru"] },
  { key: "chemistry", re: /(cell (chemistry|technology)|chemistry|battery type|loại pin|công nghệ pin)/i, kind: "text", cats: ["pin-luu-tru"] },
  { key: "dod_pct", re: /(depth of discharge|\bdod\b)/i, kind: "number", cats: ["pin-luu-tru"] },
  { key: "charge_discharge_kw", re: /((max\.? )?(continuous )?(charge|discharge|charge\/discharge) power|công suất sạc)/i, kind: "kw", cats: ["pin-luu-tru"] },
  { key: "cycles", re: /(cycle life|cycles|số chu kỳ|chu kỳ sạc)/i, kind: "number", cats: ["pin-luu-tru"] },
];

function phaseOf(v: string): 1 | 3 | null {
  if (/(three|3[\s-]*(phase|ph|p\b|\/n)|3w|3l|ba pha|3 pha)/i.test(v)) return 3;
  if (/(single|1[\s-]*(phase|ph|p\b|\/n)|một pha|1 pha|l\/n\/pe)/i.test(v)) return 1;
  return null;
}

/** Ánh xạ các dòng (nhãn, giá trị) sang khóa chuẩn. Không suy đoán: không đọc được số thì bỏ qua. */
export function mapRows(rows: RawRow[], category: CategorySlug | null, source: SpecItem["source"] = "page"): { specs: SpecItem[]; unmapped: RawRow[] } {
  const specs: SpecItem[] = [];
  const unmapped: RawRow[] = [];
  const seen = new Set<string>();
  for (const row of rows) {
    const label = row.label.trim();
    const value = row.value.trim();
    if (!label || !value || label.length > 80) continue;
    const rule = RULES.find((r) => (!category || !r.cats || r.cats.includes(category)) && r.re.test(label));
    if (!rule || seen.has(rule.key)) { if (!rule) unmapped.push({ label, value }); continue; }
    let out: string | number | null = null;
    if (rule.kind === "text") out = value.slice(0, 200);
    else if (rule.kind === "number") out = parseNumber(value);
    else if (rule.kind === "phase") out = phaseOf(`${label} ${value}`);
    else if (rule.kind === "kw") {
      const n = parseNumber(value);
      const isW = /\b(w|va)\b/i.test(value) && !/\bk(w|va)\b/i.test(value) || /\((w|va)\)/i.test(label);
      out = n === null ? null : isW && n >= 100 ? Math.round(n) / 1000 : n;
    }
    if (out === null) { unmapped.push({ label, value }); continue; }
    seen.add(rule.key);
    specs.push({ key: rule.key, value: out, source, evidence: `${label}: ${value}`.slice(0, 200) });
  }
  return { specs, unmapped };
}

/** Đoán danh mục từ tên/URL. Trả null nếu không chắc. */
export function guessCategory(...texts: (string | null | undefined)[]): CategorySlug | null {
  const t = texts.filter(Boolean).join(" ").toLowerCase();
  if (/(inverter|biến tần|bien-tan|bientan)/.test(t)) return "bien-tan";
  if (/(battery|batteries|pin lưu trữ|pin-luu-tru|energy storage|\bess\b|lifepo4|\blfp\b)/.test(t)) return "pin-luu-tru";
  if (/(solar panel|pv module|\bmodule\b|tấm pin|tam-pin|panel|topcon|mono[\s-]?perc|bifacial|\bhjt\b)/.test(t)) return "tam-pin";
  return null;
}

/** Suy cột lọc chuẩn hóa từ thông số đã có (không tự điền nếu thiếu). */
export function normalizedColumns(category: CategorySlug | null, specs: SpecItem[], name: string) {
  const get = (k: string) => specs.find((s) => s.key === k)?.value;
  const num = (v: unknown) => (typeof v === "number" ? v : typeof v === "string" ? parseNumber(v) : null);
  const n = name.toLowerCase();
  if (category === "tam-pin") {
    const cell = String(get("cell_type") ?? "").toLowerCase() + " " + n;
    const type = /topcon|n-type tunnel/.test(cell) ? "topcon" : /\bhjt\b|heterojunction/.test(cell) ? "hjt" : /\bbc\b|back[\s-]contact|\bibc\b|\babc\b/.test(cell) ? "bc" : /perc/.test(cell) ? "mono-perc" : null;
    return { capacity: num(get("power_wp")), unit: get("power_wp") !== undefined ? "Wp" : null, productType: type, phase: null as 1 | 3 | null };
  }
  if (category === "bien-tan") {
    const type = /hybrid/.test(n) ? "hybrid" : /off[\s-]?grid|độc lập/.test(n) ? "off-grid" : /micro/.test(n) ? "micro" : /on[\s-]?grid|grid[\s-]?tie|hòa lưới|string/.test(n) ? "on-grid" : null;
    const ph = get("phase");
    return { capacity: num(get("ac_power_kw")), unit: get("ac_power_kw") !== undefined ? "kW" : null, productType: type, phase: (ph === 1 || ph === 3 ? ph : null) as 1 | 3 | null };
  }
  if (category === "pin-luu-tru") {
    const chem = String(get("chemistry") ?? "").toLowerCase() + " " + n;
    return { capacity: num(get("capacity_kwh")), unit: get("capacity_kwh") !== undefined ? "kWh" : null, productType: /lfp|lifepo4|lithium iron/.test(chem) ? "lfp" : null, phase: null as 1 | 3 | null };
  }
  return { capacity: null, unit: null, productType: null, phase: null as 1 | 3 | null };
}

/** Đoán công suất (W) ghi trong tên/model, ví dụ "580W" hoặc "HMX-72HD-580", để chọn đúng cột trong datasheet. */
export function powerHint(...texts: (string | null | undefined)[]): number | null {
  const t = texts.filter(Boolean).join(" ");
  const m = t.match(/(\d{3,4})\s*(?:wp?)\b/i) ?? t.match(/-(\d{3})(?:[-\s]|$)/);
  return m ? Number(m[1]) : null;
}

/**
 * Tách văn bản datasheet PDF (mỗi dòng một thông số) thành cặp (nhãn, giá trị).
 * Dòng nhiều cột số (nhiều mức công suất): chọn cột khớp công suất trong tên, nếu không thì cột cuối.
 */
export function rowsFromText(text: string, hint: number | null): { rows: RawRow[]; multiColumn: boolean; column: number | null } {
  const lines = text.split(/\n+/).map((l) => l.replace(/\s+/g, " ").trim()).filter((l) => l.length > 3 && l.length < 240);
  const rows: RawRow[] = [];
  let col: number | null = null;
  let multiColumn = false;
  for (const line of lines) {
    const multi = line.match(/^(.*?[A-Za-zÀ-ỹ%)\]])\s*[:：]?\s+((?:-?\d[\d.,]*\s+){1,}-?\d[\d.,]*)\s*([A-Za-z%]{0,4})$/);
    if (multi) {
      const nums = multi[2].trim().split(/\s+/);
      multiColumn = true;
      if (col === null && hint && /(power|pmax|công suất)/i.test(multi[1])) {
        const i = nums.findIndex((n) => parseNumber(n) === hint);
        if (i >= 0) col = i;
      }
      const idx = col !== null && col < nums.length ? col : nums.length - 1;
      rows.push({ label: multi[1], value: `${nums[idx]}${multi[3] ? ` ${multi[3]}` : ""}` });
      continue;
    }
    const kv = line.match(/^([^:：]{2,60})[:：]\s*(.+)$/);
    if (kv) { rows.push({ label: kv[1].trim(), value: kv[2].trim() }); continue; }
    for (const r of RULES) {
      const m = line.match(r.re);
      if (!m || (m.index ?? 0) > 3) continue;
      let end = (m.index ?? 0) + m[0].length;
      end += line.slice(end).match(/^[\p{L}\d]*/u)?.[0].length ?? 0;
      const paren = line.slice(end).match(/^\s*\([^)]{0,30}\)/);
      if (paren) end += paren[0].length;
      const value = line.slice(end).trim();
      if (value) rows.push({ label: line.slice(0, end).trim(), value });
      break;
    }
  }
  return { rows, multiColumn, column: col };
}
