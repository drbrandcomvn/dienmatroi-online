"use client";
import { useActionState, useRef } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FieldInput } from "./field-input";
import type { FormState } from "@/app/admin/actions";
import type { Field, Option } from "@/lib/admin/resources";

export function ChildAddForm({ action, fields, options }: {
  action: (prev: FormState, fd: FormData) => Promise<FormState>; fields: Field[]; options: Record<string, Option[]>;
}) {
  const ref = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useActionState(async (p: FormState, fd: FormData) => {
    const r = await action(p, fd);
    if (r.ok) ref.current?.reset();
    return r;
  }, {});
  return (
    <form ref={ref} action={formAction} className="grid gap-3 rounded-lg border bg-surface p-4 md:grid-cols-[2fr_1fr_1fr_2fr_auto] md:items-end">
      {fields.map((f) => <FieldInput key={f.name} field={f} value={null} options={options[f.name]} error={state.errors?.[f.name]} />)}
      <Button type="submit" disabled={pending}><Plus /> Thêm</Button>
      {state.message && !state.ok && <p role="alert" className="text-sm text-destructive md:col-span-5">{state.message}</p>}
    </form>
  );
}
