"use client";
import { useState, useTransition } from "react";
import { Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { retryAllDue } from "../../actions";

export function RetryAllButton() {
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <span className="flex items-center gap-2">
      {msg && <span role="status" className="text-sm text-muted-foreground">{msg}</span>}
      <Button variant="outline" disabled={pending} onClick={() => start(async () => setMsg((await retryAllDue()).message ?? null))}>
        {pending ? <Loader2 className="animate-spin" /> : <RefreshCw />} Thử lại đồng bộ lỗi
      </Button>
    </span>
  );
}
