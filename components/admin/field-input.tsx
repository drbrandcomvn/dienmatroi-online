"use client";
import { useRef, useState, useTransition } from "react";
import { Eye, Loader2, Pencil, Upload } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { previewMarkdown, uploadMedia } from "@/app/admin/actions";
import type { Field, Option } from "@/lib/admin/resources";

export const inputCls = "h-10 w-full rounded-md border border-input bg-background px-3 text-sm aria-invalid:border-destructive";

function toText(field: Field, v: unknown): string {
  if (v === null || v === undefined) return "";
  if (field.type === "json") return JSON.stringify(v, null, 2);
  if (field.type === "tags") return Array.isArray(v) ? v.join("\n") : "";
  if (field.type === "datetime") {
    const d = new Date(String(v));
    return Number.isNaN(d.getTime()) ? "" : new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  }
  return String(v);
}

export function FieldInput({ field, value, options, error, disabled }: {
  field: Field; value: unknown; options?: Option[]; error?: string; disabled?: boolean;
}) {
  const id = `f-${field.name}`;
  const opts = options ?? field.options ?? [];
  const common = { id, name: field.name, "aria-invalid": error ? true : undefined, disabled };
  let control: React.ReactNode;
  switch (field.type) {
    case "boolean":
      control = (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name={field.name} id={id} defaultChecked={Boolean(value)} disabled={disabled} className="size-4" /> {field.label}
        </label>
      );
      break;
    case "select":
    case "relation":
      control = (
        <select {...common} defaultValue={value === null || value === undefined ? "" : String(value)} className={inputCls}>
          <option value="">{field.required ? "Chọn…" : "(Không chọn)"}</option>
          {opts.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      );
      break;
    case "multiselect":
    case "relationMulti": {
      const selected = new Set(Array.isArray(value) ? value.map(String) : []);
      control = (
        <div className="grid max-h-56 gap-1.5 overflow-auto rounded-md border p-3 sm:grid-cols-2">
          {opts.map((o) => (
            <label key={o.value} className="flex items-center gap-2 text-sm">
              <input type="checkbox" name={field.name} value={o.value} defaultChecked={selected.has(o.value)} disabled={disabled} className="size-4" /> {o.label}
            </label>
          ))}
        </div>
      );
      break;
    }
    case "textarea":
    case "tags":
      control = <Textarea {...common} rows={field.type === "tags" ? 4 : 3} defaultValue={toText(field, value)} />;
      break;
    case "json":
      control = <Textarea {...common} rows={6} className="font-mono text-xs" defaultValue={toText(field, value)} />;
      break;
    case "markdown":
      control = <MarkdownField field={field} value={toText(field, value)} error={error} />;
      break;
    case "image":
      control = <ImageField field={field} value={toText(field, value)} error={error} />;
      break;
    default:
      control = (
        <Input {...common} className="h-10"
          type={field.type === "number" || field.type === "integer" ? "number" : field.type === "date" ? "date" : field.type === "datetime" ? "datetime-local" : field.type === "url" ? "url" : "text"}
          step={field.type === "number" ? "any" : undefined} defaultValue={toText(field, value)} />
      );
  }
  return (
    <div className="space-y-1.5">
      {field.type !== "boolean" && (
        <label htmlFor={id} className="text-sm font-medium">{field.label}{field.required && <span className="text-destructive"> *</span>}</label>
      )}
      {control}
      {field.help && <p className="text-xs text-muted-foreground">{field.help}</p>}
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}

function MarkdownField({ field, value, error }: { field: Field; value: string; error?: string }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [html, setHtml] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const toggle = () => {
    if (html !== null) { setHtml(null); return; }
    start(async () => setHtml(await previewMarkdown(ref.current?.value ?? "")));
  };
  return (
    <div className="space-y-2">
      <div className="flex justify-end">
        <Button type="button" variant="outline" size="sm" onClick={toggle} disabled={pending}>
          {pending ? <Loader2 className="animate-spin" /> : html !== null ? <Pencil /> : <Eye />} {html !== null ? "Soạn thảo" : "Xem trước"}
        </Button>
      </div>
      <Textarea ref={ref} id={`f-${field.name}`} name={field.name} rows={16} defaultValue={value} aria-invalid={error ? true : undefined}
        className={`font-mono text-sm ${html !== null ? "hidden" : ""}`} />
      {html !== null && <div className="prose-content min-h-40 rounded-md border p-4" dangerouslySetInnerHTML={{ __html: html }} />}
    </div>
  );
}

function ImageField({ field, value, error }: { field: Field; value: string; error?: string }) {
  const [url, setUrl] = useState(value);
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);
  const onFile = () => {
    const file = fileRef.current?.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.set("file", file);
    start(async () => {
      const r = await uploadMedia(fd);
      if (r.url) { setUrl(r.url); setMsg("Đã tải lên. Nhớ bấm Lưu."); } else setMsg(r.error ?? "Lỗi tải lên");
    });
  };
  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <Input id={`f-${field.name}`} name={field.name} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://…" aria-invalid={error ? true : undefined} className="h-10" />
        <Button type="button" variant="outline" onClick={() => fileRef.current?.click()} disabled={pending}>
          {pending ? <Loader2 className="animate-spin" /> : <Upload />} Tải lên
        </Button>
        <input ref={fileRef} type="file" accept="image/*,application/pdf" className="hidden" onChange={onFile} />
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {url && /\.(png|jpe?g|webp|avif|svg)(\?|$)/i.test(url) && <img src={url} alt="" className="h-24 rounded border object-contain" />}
      {msg && <p className="text-xs text-muted-foreground" role="status">{msg}</p>}
    </div>
  );
}
