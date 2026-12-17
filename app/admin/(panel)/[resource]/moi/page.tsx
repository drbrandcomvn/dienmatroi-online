import Link from "next/link";
import { notFound } from "next/navigation";
import { ResourceForm } from "@/components/admin/resource-form";
import { requireStaff } from "@/lib/admin/auth";
import { getResource } from "@/lib/admin/resources";
import { loadOptions } from "@/lib/admin/data";
import { saveResource } from "../../../actions";

export const instant = false;

const DEFAULTS: Record<string, unknown> = { status: "draft", is_active: true, schema_type: "Article", price_type: "contact", phase: 1, verification_status: "unverified", status_code: 301, faq: [], sources: [], specifications: {} };

export default async function NewResource({ params }: PageProps<"/admin/[resource]/moi">) {
  const { resource } = await params;
  const r = getResource(resource);
  if (!r || r.key === "cai-dat") notFound();
  const staff = await requireStaff(r.roles);
  const [options, joinOptions] = await Promise.all([loadOptions(staff, r.fields), loadOptions(staff, r.joins ?? [])]);
  const values = Object.fromEntries(r.fields.filter((f) => f.name in DEFAULTS).map((f) => [f.name, DEFAULTS[f.name]]));
  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <Link href={`/admin/${r.key}/`} className="text-sm text-muted-foreground hover:underline">← {r.label}</Link>
      <h1 className="text-2xl font-bold">Thêm {r.singular}</h1>
      {r.notice && <p className="rounded-md border border-warning bg-warning/10 p-3 text-sm">{r.notice}</p>}
      <ResourceForm action={saveResource.bind(null, r.key, null)} fields={r.fields} values={values} options={options} isEdit={false}
        joins={(r.joins ?? []).map((j) => ({ name: j.name, label: j.label, options: joinOptions[j.name] ?? [], selected: [] }))} />
    </div>
  );
}
