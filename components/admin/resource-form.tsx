"use client";
import { useActionState } from "react";
import { Loader2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FieldInput } from "./field-input";
import type { FormState } from "@/app/admin/actions";
import type { Field, Option } from "@/lib/admin/resources";

export interface JoinView { name: string; label: string; options: Option[]; selected: string[] }

export function ResourceForm({ action, fields, values, options, joins, isEdit }: {
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
  fields: Field[]; values: Record<string, unknown>; options: Record<string, Option[]>; joins: JoinView[]; isEdit: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const sections = [...new Set(fields.map((f) => f.section ?? "Thông tin chính"))];
  return (
    <form action={formAction} className="space-y-6">
      {state.message && (
        <p role={state.ok ? "status" : "alert"} className={`rounded-md p-3 text-sm ${state.ok ? "bg-accent text-accent-foreground" : "bg-destructive/10 text-destructive"}`}>{state.message}</p>
      )}
      {sections.map((s) => (
        <fieldset key={s} className="space-y-4 rounded-xl border bg-card p-5">
          <legend className="px-1 text-sm font-semibold">{s}</legend>
          <div className="grid gap-4 md:grid-cols-2">
            {fields.filter((f) => (f.section ?? "Thông tin chính") === s).map((f) => (
              <div key={f.name} className={["markdown", "json", "textarea", "multiselect", "relationMulti", "tags"].includes(f.type) ? "md:col-span-2" : ""}>
                <FieldInput field={f} value={values[f.name]} options={options[f.name]} error={state.errors?.[f.name]} disabled={isEdit && f.readOnlyOnEdit} />
              </div>
            ))}
          </div>
        </fieldset>
      ))}
      {joins.map((j) => (
        <fieldset key={j.name} className="rounded-xl border bg-card p-5">
          <legend className="px-1 text-sm font-semibold">{j.label}</legend>
          <div className="grid max-h-56 gap-1.5 overflow-auto sm:grid-cols-3">
            {j.options.map((o) => (
              <label key={o.value} className="flex items-center gap-2 text-sm">
                <input type="checkbox" name={`join:${j.name}`} value={o.value} defaultChecked={j.selected.includes(o.value)} className="size-4" /> {o.label}
              </label>
            ))}
          </div>
        </fieldset>
      ))}
      <div className="sticky bottom-0 flex justify-end border-t bg-background/95 py-3 backdrop-blur">
        <Button type="submit" disabled={pending}>{pending ? <Loader2 className="animate-spin" /> : <Save />} Lưu</Button>
      </div>
    </form>
  );
}
