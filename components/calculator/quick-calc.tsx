"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Calculator } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { track } from "@/lib/analytics/track";

/** Ô nhập tiền điện nhanh ở trang chủ, chuyển sang Calculator với giá trị đã nhập. */
export function QuickCalc() {
  const router = useRouter();
  const [bill, setBill] = useState("");
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const n = Number(bill.replace(/\D/g, ""));
    track("calculator_start", { location: "home_quick" });
    router.push(n > 0 ? `/cong-cu/tinh-dien-mat-troi/?tien-dien=${n}` : "/cong-cu/tinh-dien-mat-troi/");
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-2 rounded-xl bg-background p-2 shadow-lg sm:flex-row">
      <label htmlFor="quick-bill" className="sr-only">Tiền điện mỗi tháng</label>
      <div className="relative flex-1">
        <Input id="quick-bill" inputMode="numeric" placeholder="Tiền điện mỗi tháng, ví dụ 2.000.000"
          value={bill} onChange={(e) => setBill(e.target.value.replace(/[^\d]/g, "").replace(/\B(?=(\d{3})+(?!\d))/g, "."))}
          className="h-12 border-0 pr-10 text-base shadow-none focus-visible:ring-0" />
        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">đ</span>
      </div>
      <Button type="submit" className="h-12 bg-cta px-6 text-base text-cta-foreground hover:bg-cta/90">
        <Calculator /> Tính toán hệ thống
      </Button>
    </form>
  );
}
