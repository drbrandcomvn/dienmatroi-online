"use client";
import { useActionState, useState, useTransition } from "react";
import { Loader2, RefreshCw, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { LEAD_STATUS_LABELS } from "@/lib/utils/labels";
import { retryLeadSync, type FormState } from "../../../actions";

const sel = "h-10 w-full rounded-md border bg-background px-3 text-sm";

export function LeadUpdateForm({ action, status, notes, assignedTo, staffOptions, canAssign }: {
  action: (p: FormState, fd: FormData) => Promise<FormState>; status: string; notes: string | null; assignedTo: string | null;
  staffOptions: { value: string; label: string }[]; canAssign: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form action={formAction} className="space-y-4 rounded-xl border bg-card p-5">
      <h2 className="font-semibold">Xử lý</h2>
      <div className="space-y-1.5"><label htmlFor="l-status" className="text-sm font-medium">Trạng thái</label>
        <select id="l-status" name="status" defaultValue={status} className={sel}>{Object.entries(LEAD_STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
      {canAssign && (
        <div className="space-y-1.5"><label htmlFor="l-assign" className="text-sm font-medium">Phân công</label>
          <select id="l-assign" name="assigned_to" defaultValue={assignedTo ?? ""} className={sel}><option value="">(Chưa phân công)</option>
            {staffOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select></div>
      )}
      <div className="space-y-1.5"><label htmlFor="l-notes" className="text-sm font-medium">Ghi chú nội bộ</label>
        <Textarea id="l-notes" name="notes" rows={5} defaultValue={notes ?? ""} /></div>
      {state.message && <p role={state.ok ? "status" : "alert"} className={`text-sm ${state.ok ? "text-primary" : "text-destructive"}`}>{state.message}</p>}
      <Button type="submit" disabled={pending}>{pending ? <Loader2 className="animate-spin" /> : <Save />} Lưu</Button>
    </form>
  );
}

export function RetrySyncButton({ leadId }: { leadId: string }) {
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="flex items-center gap-2">
      <Button variant="outline" size="sm" disabled={pending} onClick={() => start(async () => setMsg((await retryLeadSync(leadId)).message ?? null))}>
        {pending ? <Loader2 className="animate-spin" /> : <RefreshCw />} Gửi lại Make.com
      </Button>
      {msg && <span role="status" className="text-sm text-muted-foreground">{msg}</span>}
    </div>
  );
}
