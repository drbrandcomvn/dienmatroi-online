"use client";
import { useActionState, useMemo, useState, useTransition } from "react";
import { Loader2, ScanSearch, Save, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { saveImportedProduct, scanProductUrl, type ScanState } from "@/app/admin/import-actions";
import type { ImportDraft, SpecItem } from "@/lib/products/import/types";
import { SPEC_GROUPS, SPEC_LABELS } from "@/lib/utils/labels";
import { slugify } from "@/lib/utils/format";

interface Cat { id: string; name: string; slug: string }
interface Brand { id: string; name: string }

const input = "h-10 w-full rounded-md border bg-background px-3 text-sm";
const SOURCE_LABEL: Record<SpecItem["source"], string> = { page: "Trang web", datasheet: "Datasheet", ai: "AI đọc trang" };

export function ImportClient({ categories, brands, aiOn }: { categories: Cat[]; brands: Brand[]; aiOn: boolean }) {
  const [url, setUrl] = useState("");
  const [scan, setScan] = useState<ScanState | null>(null);
  const [pending, start] = useTransition();

  return (
    <div className="space-y-6">
      <form
        className="flex flex-col gap-2 rounded-xl border bg-card p-5 sm:flex-row"
        onSubmit={(e) => {
          e.preventDefault();
          if (!url.trim()) return;
          start(async () => setScan(await scanProductUrl(url.trim())));
        }}
      >
        <label htmlFor="import-url" className="sr-only">Link sản phẩm của hãng</label>
        <input id="import-url" type="url" required value={url} onChange={(e) => setUrl(e.target.value)}
          placeholder="https://hang.com/san-pham/ten-model" className={input} />
        <Button type="submit" disabled={pending} className="shrink-0">
          {pending ? <Loader2 className="animate-spin" /> : <ScanSearch />} {pending ? "Đang quét…" : "Quét thông tin"}
        </Button>
      </form>
      <p className="-mt-4 text-xs text-muted-foreground">
        {aiOn ? "Có AI đọc datasheet: mỗi lần quét mất khoảng 30-90 giây." : "Chưa bật AI (thiếu ANTHROPIC_API_KEY): chỉ quét thường."}
      </p>
      {scan?.error && <p role="alert" className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">{scan.error}</p>}
      {scan?.draft && <Review key={scan.draft.sourceUrl + String(scan.draft.specs.length)} scan={scan} draft={scan.draft} categories={categories} brands={brands} />}
    </div>
  );
}

function Review({ scan, draft, categories, brands }: { scan: ScanState; draft: ImportDraft; categories: Cat[]; brands: Brand[] }) {
  const [state, formAction, saving] = useActionState(saveImportedProduct, {});
  const [name, setName] = useState(draft.name ?? "");
  const [slug, setSlug] = useState(slugify(draft.name ?? ""));
  const [model, setModel] = useState(draft.model ?? "");
  const [categoryId, setCategoryId] = useState(categories.find((c) => c.slug === draft.category)?.id ?? "");
  const [brandId, setBrandId] = useState(scan.brandMatch ?? "");
  const [newBrand, setNewBrand] = useState(scan.brandMatch ? "" : draft.brandName ?? "");
  const [desc, setDesc] = useState(draft.shortDescription?.slice(0, 400) ?? "");
  const [datasheet, setDatasheet] = useState(draft.datasheets[0]?.url ?? "");
  const [capacity, setCapacity] = useState(draft.capacity?.toString() ?? "");
  const [unit, setUnit] = useState(draft.unit ?? "");
  const [productType, setProductType] = useState(draft.productType ?? "");
  const [phase, setPhase] = useState(draft.phase?.toString() ?? "");
  const [warranty, setWarranty] = useState(draft.warrantyYears?.toString() ?? "");
  const [specs, setSpecs] = useState(draft.specs.map((s) => ({ ...s, value: String(s.value), on: true })));
  const [images, setImages] = useState<string[]>(draft.images.slice(0, 4));
  const [allowed, setAllowed] = useState(false);
  const [status, setStatus] = useState<"draft" | "review">("review");
  const [credit, setCredit] = useState(`Ảnh: ${draft.brandName ?? draft.host} (${draft.host})`);
  const catSlug = categories.find((c) => c.id === categoryId)?.slug ?? "";
  const keyOptions = useMemo(() => [...(SPEC_GROUPS[catSlug] ?? []), ...Object.keys(SPEC_LABELS).filter((k) => !(SPEC_GROUPS[catSlug] ?? []).includes(k))], [catSlug]);

  const num = (v: string) => (v.trim() === "" ? null : Number(v.replace(",", ".")));
  const payload = JSON.stringify({
    existingId: scan.existing?.id ?? null,
    sourceUrl: draft.sourceUrl, name: name.trim(), slug: slug.trim(), model: model.trim(), categoryId,
    brandId: brandId || null, newBrandName: brandId ? null : newBrand.trim() || null,
    shortDescription: desc.trim() || null, datasheetUrl: datasheet.trim() || null,
    capacity: num(capacity), unit: unit.trim() || null, productType: productType.trim() || null,
    phase: phase === "1" ? 1 : phase === "3" ? 3 : null, warrantyYears: num(warranty),
    specifications: Object.fromEntries(specs.filter((s) => s.on && s.value.trim()).map((s) => {
      const n = Number(s.value.replace(",", "."));
      return [s.key, s.value.trim() !== "" && Number.isFinite(n) && /^-?[\d.,]+$/.test(s.value.trim()) ? n : s.value.trim()];
    })),
    images: allowed ? images : [], imagesAllowed: allowed, imageCredit: allowed ? credit.trim() || null : null,
    status,
  });

  return (
    <form action={formAction} className="space-y-6">
      <input type="hidden" name="payload" value={payload} />
      {scan.existing && (
        <p className="rounded-md border border-warning bg-warning/10 p-3 text-sm">
          Link này đã nhập trước đó: <a className="font-medium underline" href={`/admin/san-pham/${scan.existing.id}/`}>{scan.existing.name}</a>.
          Lưu sẽ <strong>cập nhật</strong> sản phẩm đó{scan.existing.status === "published" ? " (đang xuất bản: cần chuyển về Nháp trước)" : ""}.
        </p>
      )}
      {draft.notes.length > 0 && (
        <ul className="list-disc space-y-1 rounded-md bg-muted p-3 pl-7 text-sm">{draft.notes.map((n, i) => <li key={i}>{n}</li>)}</ul>
      )}
      <p className="text-sm text-muted-foreground">
        Nguồn: <a href={draft.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline">{draft.sourceUrl}</a>
        {draft.usedAi ? " · có dùng AI" : " · quét thường"}
      </p>

      <fieldset className="grid gap-4 rounded-xl border bg-card p-5 md:grid-cols-2">
        <legend className="px-1 text-sm font-semibold">Thông tin chính</legend>
        <Field label="Tên sản phẩm *"><input className={input} value={name} onChange={(e) => { setName(e.target.value); setSlug(slugify(e.target.value)); }} required /></Field>
        <Field label="Slug"><input className={input} value={slug} onChange={(e) => setSlug(e.target.value)} /></Field>
        <Field label="Model *"><input className={input} value={model} onChange={(e) => setModel(e.target.value)} required /></Field>
        <Field label="Danh mục *">
          <select className={input} value={categoryId} onChange={(e) => setCategoryId(e.target.value)} required>
            <option value="">Chọn danh mục</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Field>
        <Field label="Thương hiệu *">
          <select className={input} value={brandId} onChange={(e) => setBrandId(e.target.value)}>
            <option value="">+ Thương hiệu mới…</option>
            {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        </Field>
        {!brandId && <Field label="Tên thương hiệu mới"><input className={input} value={newBrand} onChange={(e) => setNewBrand(e.target.value)} /></Field>}
        <div className="md:col-span-2"><Field label="Mô tả ngắn"><textarea className={`${input} h-20 py-2`} maxLength={400} value={desc} onChange={(e) => setDesc(e.target.value)} /></Field></div>
        <Field label="Datasheet">
          <input className={input} list="datasheets" value={datasheet} onChange={(e) => setDatasheet(e.target.value)} />
          <datalist id="datasheets">{draft.datasheets.map((d) => <option key={d.url} value={d.url}>{d.label}</option>)}</datalist>
        </Field>
        <Field label="Bảo hành (năm)"><input className={input} inputMode="decimal" value={warranty} onChange={(e) => setWarranty(e.target.value)} /></Field>
      </fieldset>

      <fieldset className="grid gap-4 rounded-xl border bg-card p-5 md:grid-cols-4">
        <legend className="px-1 text-sm font-semibold">Cột lọc</legend>
        <Field label="Công suất/dung lượng"><input className={input} inputMode="decimal" value={capacity} onChange={(e) => setCapacity(e.target.value)} /></Field>
        <Field label="Đơn vị"><input className={input} value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="Wp, kW, kWh" /></Field>
        <Field label="Loại"><input className={input} value={productType} onChange={(e) => setProductType(e.target.value)} placeholder="topcon, hybrid, lfp…" /></Field>
        <Field label="Số pha">
          <select className={input} value={phase} onChange={(e) => setPhase(e.target.value)}>
            <option value="">–</option><option value="1">1 pha</option><option value="3">3 pha</option>
          </select>
        </Field>
      </fieldset>

      <fieldset className="space-y-3 rounded-xl border bg-card p-5">
        <legend className="px-1 text-sm font-semibold">Thông số kỹ thuật ({specs.filter((s) => s.on).length})</legend>
        <p className="text-xs text-muted-foreground">Bỏ tích dòng sai. Di chuột vào nguồn để xem câu gốc trong tài liệu.</p>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted-foreground"><tr><th className="p-2">Dùng</th><th className="p-2">Thông số</th><th className="p-2">Giá trị</th><th className="p-2">Nguồn</th><th /></tr></thead>
            <tbody>
              {specs.map((s, i) => (
                <tr key={i} className="border-t">
                  <td className="p-2"><input type="checkbox" className="size-4" checked={s.on} onChange={(e) => setSpecs(specs.map((x, j) => j === i ? { ...x, on: e.target.checked } : x))} /></td>
                  <td className="p-2">
                    <select className={input} value={s.key} onChange={(e) => setSpecs(specs.map((x, j) => j === i ? { ...x, key: e.target.value } : x))}>
                      {keyOptions.map((k) => <option key={k} value={k}>{SPEC_LABELS[k] ?? k}</option>)}
                    </select>
                  </td>
                  <td className="p-2"><input className={input} value={s.value} onChange={(e) => setSpecs(specs.map((x, j) => j === i ? { ...x, value: e.target.value } : x))} /></td>
                  <td className="p-2 text-xs" title={s.evidence}><span className="cursor-help underline decoration-dotted">{SOURCE_LABEL[s.source]}</span></td>
                  <td className="p-2"><Button type="button" variant="ghost" size="sm" aria-label="Xóa dòng" onClick={() => setSpecs(specs.filter((_, j) => j !== i))}><Trash2 /></Button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={() => setSpecs([...specs, { key: keyOptions[0] ?? "power_wp", value: "", source: "page", evidence: "Nhập tay", on: true }])}><Plus /> Thêm thông số</Button>
        {draft.unmapped.length > 0 && (
          <details className="text-sm">
            <summary className="cursor-pointer text-muted-foreground">Dòng khác tìm thấy trên trang ({draft.unmapped.length}), chưa đưa vào thông số</summary>
            <ul className="mt-2 max-h-60 space-y-0.5 overflow-auto text-xs">{draft.unmapped.map((r, i) => <li key={i}><strong>{r.label}:</strong> {r.value}</li>)}</ul>
          </details>
        )}
      </fieldset>

      <fieldset className="space-y-3 rounded-xl border bg-card p-5">
        <legend className="px-1 text-sm font-semibold">Hình ảnh ({images.length} đã chọn, tối đa 8)</legend>
        {draft.images.length === 0 ? <p className="text-sm text-muted-foreground">Không tìm thấy ảnh trên trang.</p> : (
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
            {draft.images.map((src) => {
              const on = images.includes(src);
              return (
                <label key={src} className={`relative block cursor-pointer overflow-hidden rounded-md border-2 ${on ? "border-primary" : "border-transparent"}`}>
                  <input type="checkbox" className="absolute top-1 left-1 size-4" checked={on}
                    onChange={(e) => setImages(e.target.checked ? [...images, src].slice(0, 8) : images.filter((x) => x !== src))} />
                  {/* eslint-disable-next-line @next/next/no-img-element -- ảnh xem trước từ trang hãng */}
                  <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" className="aspect-square w-full bg-muted object-contain" />
                  {images[0] === src && <span className="absolute right-1 bottom-1 rounded bg-primary px-1 text-[10px] text-primary-foreground">Ảnh chính</span>}
                </label>
              );
            })}
          </div>
        )}
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" className="mt-0.5 size-4" checked={allowed} onChange={(e) => setAllowed(e.target.checked)} />
          <span>Tôi đã kiểm tra: hãng/nhà phân phối cho phép dùng các ảnh này. (Không tích thì sẽ <strong>không lưu ảnh</strong>.)</span>
        </label>
        {allowed && <Field label="Ghi nguồn ảnh"><input className={input} value={credit} onChange={(e) => setCredit(e.target.value)} /></Field>}
      </fieldset>

      {state.error && <p role="alert" className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">{state.error}</p>}
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm">
          <span className="font-medium">Trạng thái</span>
          <select className="h-10 rounded-md border bg-background px-3 text-sm" value={status} onChange={(e) => setStatus(e.target.value as "draft" | "review")}>
            <option value="review">Chờ duyệt</option>
            <option value="draft">Nháp</option>
          </select>
        </label>
        <Button type="submit" disabled={saving || !name.trim() || !model.trim() || !categoryId || (!brandId && !newBrand.trim())}>
          {saving ? <Loader2 className="animate-spin" /> : <Save />} {scan.existing ? "Cập nhật sản phẩm" : "Lưu sản phẩm"}
        </Button>
        <span className="text-xs text-muted-foreground">Chưa hiện trên website cho tới khi chuyển sang &quot;Đã xuất bản&quot; trong trang sửa.</span>
      </div>
    </form>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block space-y-1.5 text-sm"><span className="font-medium">{label}</span>{children}</label>;
}
