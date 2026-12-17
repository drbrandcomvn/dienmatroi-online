"use client";
import Link from "next/link";
import { useState } from "react";
import { Menu } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { MAIN_NAV, CTA_HREF } from "@/lib/nav";

export function MobileNav() {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Mở menu">
          <Menu className="size-6" />
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-[300px]">
        <SheetHeader>
          <SheetTitle>Menu</SheetTitle>
        </SheetHeader>
        <nav className="flex flex-col gap-1 px-4" aria-label="Menu chính">
          {MAIN_NAV.map((item) => (
            <Link key={item.href} href={item.href} onClick={() => setOpen(false)}
              className="rounded-md px-3 py-3 text-base font-medium hover:bg-muted">
              {item.label}
            </Link>
          ))}
          <Button asChild className="mt-4 h-12 bg-cta text-cta-foreground hover:bg-cta/90">
            <Link href={CTA_HREF} onClick={() => setOpen(false)}>Nhận tư vấn</Link>
          </Button>
        </nav>
      </SheetContent>
    </Sheet>
  );
}
