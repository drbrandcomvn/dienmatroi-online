import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink, X } from "lucide-react";
import { ResourceForm } from "@/components/admin/resource-form";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { ChildAddForm } from "@/components/admin/child-add-form";
import { requireStaff } from "@/lib/admin/auth";
import { getResource } from "@/lib/admin/resources";
import { loadOptions } from "@/lib/admin/data";
import { addChild, deleteChild, deleteResource, saveResource } from "../../../actions";

export const instant = false;

export default async function EditResource({ params, searchParams }: PageProps<"/admin/[resource]/[id]">) {
  const { resource, id } = await params;
  const r = getResource(resource);
  if (!r || !/^[0-9a-f-]{36}$/.test(id)) notFound();
  const staff = await requireStaff(r.roles);
  const { data: row } = await staff.supabase.from(r.table).select("*").eq("id", id).maybeSingle();
  if (!row) notFound();
  const [options, joinOptions] = await Promise.all([loadOptions(staff, r.fields), loadOptions(staff, r.joins ?? [])]);
  const joins = await Promise.all((r.joins ?? []).map(async (j) => {
    const { data } = await staff.supabase.from(j.table).select(j.otherFk).eq(j.fk, id);
    return { name: j.name, label: j.label, options: joinOptions[j.name] ?? [], selected: ((data ?? []) as unknown as Record<string, unknown>[]).map((d) => String(d[j.otherFk])) };
  }));
  const children = await Promise.all((r.children ?? []).map(async (c, index) => {
    const { data } = await staff.supabase.from(c.table).select("*, product:products(name)").eq(c.fk, id).order("sort_order");
    return { config: c, index, rows: (data ?? []) as Record<string, unknown>[], options: await loadOptions(staff, c.fields) };
  }));
  const canDelete = (r.deleteRoles ?? r.roles).includes(staff.role);
  const publicPath = r.publicPath?.(row);
  const sq = await searchParams;
  const saved = sq.luu;
  const imported = sq.nhap;
  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <Link href={`/admin/${r.key}/`} className="text-sm text-muted-foreground hover:underline">← {r.label}</Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Sửa {r.singular}</h1>
        <div className="flex items-center gap-3">
          {publicPath && <Link href={publicPath} target="_blank" className="flex items-center gap-1 text-sm text-primary hover:underline"><ExternalLink className="size-4" /> Xem trên website</Link>}
          {canDelete && <ConfirmButton onConfirm={deleteResource.bind(null, r.key, id)} />}
        </div>
      </div>
      {saved && <p role="status" className="rounded-md bg-accent p-3 text-sm">Đã tạo {r.singular}.</p>}
      {imported && <p role="status" className="rounded-md bg-accent p-3 text-sm">Đã lưu sản phẩm từ link hãng (chưa xuất bản).{imported === "thieu-anh" ? " Một số ảnh không tải được, anh tải lên thủ công nếu cần." : ""} Kiểm tra lại thông số với datasheet rồi mới chuyển sang &quot;Đã xuất bản&quot;.</p>}
      {r.notice && <p className="rounded-md border border-warning bg-warning/10 p-3 text-sm">{r.notice}</p>}
      <ResourceForm action={saveResource.bind(null, r.key, id)} fields={r.fields} values={row} options={options} joins={joins} isEdit />
      {children.map(({ config, index, rows, options: childOptions }) => (
        <section key={config.table} className="space-y-3 rounded-xl border bg-card p-5">
          <h2 className="font-semibold">{config.label}</h2>
          <ul className="divide-y text-sm">
            {rows.map((c) => (
              <li key={String(c.id)} className="flex items-center justify-between py-2">
                <span>{config.display(c)}</span>
                <form action={deleteChild.bind(null, r.key, index, String(c.id))}>
                  <button type="submit" aria-label="Xóa dòng" className="rounded p-1 hover:bg-muted"><X className="size-4" /></button>
                </form>
              </li>
            ))}
            {rows.length === 0 && <li className="py-2 text-muted-foreground">Chưa có</li>}
          </ul>
          <ChildAddForm action={addChild.bind(null, r.key, id, index)} fields={config.fields} options={childOptions} />
        </section>
      ))}
    </div>
  );
}
