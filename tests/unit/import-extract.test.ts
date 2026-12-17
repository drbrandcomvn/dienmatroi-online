import { describe, expect, it } from "vitest";
import { extractFromHtml, modelFromName } from "@/lib/products/import/html-extract";
import { guessCategory, mapRows, normalizedColumns, parseNumber } from "@/lib/products/import/spec-map";

const HTML = `<!doctype html><html><head><title>Tấm pin X | Hãng A</title>
<meta property="og:image" content="/img/panel-front.jpg"><meta name="description" content="Mô tả ngắn">
<script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"Product","name":"Hi-MO X 580W","brand":{"@type":"Brand","name":"HangA"},"mpn":"HMX-72HD-580","image":["https://cdn.example.com/a.jpg"]}]}</script>
</head><body><main><h1>Hi-MO X</h1><img src="/img/logo.png"><img data-src="/img/back.webp" width="800">
<table><tr><th>Maximum Power (Pmax)</th><td>580 W</td></tr><tr><td>Open-circuit Voltage (Voc)</td><td>52,1 V</td></tr>
<tr><td>Short-circuit Current (Isc)</td><td>14.02 A</td></tr><tr><td>Module Efficiency</td><td>22,5 %</td></tr><tr><td>Cell Type</td><td>N-type TOPCon</td></tr>
<tr><td>Frame color</td><td>Silver</td></tr></table>
<a href="/files/HMX-datasheet.pdf">Download datasheet</a><a href="/files/manual.pdf">Installation manual</a></main></body></html>`;

describe("extractFromHtml", () => {
  const r = extractFromHtml(HTML, "https://hang-a.example/products/hmx/");
  it("đọc JSON-LD, ảnh, datasheet", () => {
    expect(r.name).toBe("Hi-MO X 580W");
    expect(r.brandName).toBe("HangA");
    expect(r.model).toBe("HMX-72HD-580");
    expect(r.images).toContain("https://cdn.example.com/a.jpg");
    expect(r.images).toContain("https://hang-a.example/img/back.webp");
    expect(r.images.some((u) => u.includes("logo"))).toBe(false);
    expect(r.datasheets[0].url).toBe("https://hang-a.example/files/HMX-datasheet.pdf");
  });
  it("map thông số tấm pin", () => {
    const cat = guessCategory(r.name, "https://hang-a.example/solar-panel/");
    expect(cat).toBe("tam-pin");
    const { specs, unmapped } = mapRows(r.rows, cat);
    const v = Object.fromEntries(specs.map((s) => [s.key, s.value]));
    expect(v).toMatchObject({ power_wp: 580, voc_v: 52.1, isc_a: 14.02, efficiency_pct: 22.5, cell_type: "N-type TOPCon" });
    expect(unmapped.map((u) => u.label)).toContain("Frame color");
    expect(normalizedColumns(cat, specs, r.name!)).toMatchObject({ capacity: 580, unit: "Wp", productType: "topcon" });
  });
});

describe("tiện ích", () => {
  it("parseNumber", () => {
    expect(parseNumber("1,500 V")).toBe(1500);
    expect(parseNumber("22,5%")).toBe(22.5);
    expect(parseNumber("10.000.000 đ")).toBe(10000000);
    expect(parseNumber("không có")).toBeNull();
  });
  it("kW từ W cho inverter", () => {
    const { specs } = mapRows([{ label: "Rated AC output power", value: "10000 W" }, { label: "Grid type", value: "3/N/PE" }], "bien-tan");
    expect(Object.fromEntries(specs.map((s) => [s.key, s.value]))).toMatchObject({ ac_power_kw: 10, phase: 3 });
  });
  it("modelFromName", () => expect(modelFromName("Deye SUN-10K-SG04LP3-EU Hybrid")).toBe("SUN-10K-SG04LP3-EU"));
});

import { powerHint, rowsFromText } from "@/lib/products/import/spec-map";

describe("datasheet PDF (quét thường)", () => {
  const text = "HMX-72HD Datasheet\nMaximum Power (Pmax/W) 570 575 580\nOpen Circuit Voltage (Voc/V) 51.6 51.8 52.1\nShort Circuit Current (Isc/A) 13.9 13.95 14.02\nModule Efficiency (%) 22.1 22.3 22.5\nCell Type N-type TOPCon\nDimensions 2278 x 1134 x 30 mm\nWeight: 32.5 kg";
  it("chọn cột theo công suất trong tên", () => {
    const hint = powerHint("Hi-MO X 575W");
    expect(hint).toBe(575);
    const { rows, multiColumn, column } = rowsFromText(text, hint);
    expect(multiColumn).toBe(true);
    expect(column).toBe(1);
    const v = Object.fromEntries(mapRows(rows, "tam-pin", "datasheet").specs.map((s) => [s.key, s.value]));
    expect(v).toMatchObject({ power_wp: 575, voc_v: 51.8, isc_a: 13.95, efficiency_pct: 22.3, cell_type: "N-type TOPCon", dimensions_mm: "2278 x 1134 x 30 mm" });
  });
  it("không có gợi ý thì lấy cột cuối", () => {
    const v = Object.fromEntries(mapRows(rowsFromText(text, null).rows, "tam-pin").specs.map((s) => [s.key, s.value]));
    expect(v.power_wp).toBe(580);
  });
});

describe("model", () => {
  it("không lấy công suất làm model", () => {
    expect(modelFromName("Tấm Pin Năng Lượng Mặt Trời 500W Jinko Solar")).toBeNull();
    expect(modelFromName("Jinko Tiger Neo JKM500N-60HL4-V 500W")).toBe("JKM500N-60HL4-V");
  });
});
