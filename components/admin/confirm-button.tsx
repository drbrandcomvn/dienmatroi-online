"use client";
import { useState, useTransition } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Nút xóa 2 bước (không dùng hộp thoại trình duyệt). */
export function ConfirmButton({ onConfirm, label = "Xóa", size = "default" }: { onConfirm: () => Promise<unknown>; label?: string; size?: "default" | "sm" }) {
  const [armed, setArmed] = useState(false);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  if (!armed) return <Button type="button" variant="outline" size={size} onClick={() => setArmed(true)}><Trash2 /> {label}</Button>;
  return (
    <span className="inline-flex items-center gap-2">
      <Button type="button" variant="destructive" size={size} disabled={pending}
        onClick={() => start(async () => {
          const r = (await onConfirm()) as { message?: string } | undefined;
          if (r?.message) { setError(r.message); setArmed(false); }
        })}>
        {pending ? <Loader2 className="animate-spin" /> : <Trash2 />} Xác nhận xóa
      </Button>
      <Button type="button" variant="ghost" size={size} onClick={() => setArmed(false)}>Hủy</Button>
      {error && <span role="alert" className="text-sm text-destructive">{error}</span>}
    </span>
  );
}
