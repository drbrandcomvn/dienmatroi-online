import Link from "next/link";
import { Button } from "@/components/ui/button";
import { MAIN_NAV, CTA_HREF } from "@/lib/nav";
import { Logo } from "./logo";
import { MobileNav } from "./mobile-nav";
import { NavLinks } from "./nav-links";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4">
        <Logo />
        <NavLinks items={MAIN_NAV} />
        <div className="flex items-center gap-2">
          <Button asChild className="hidden bg-cta text-cta-foreground hover:bg-cta/90 sm:inline-flex">
            <Link href={CTA_HREF}>Nhận tư vấn</Link>
          </Button>
          <MobileNav />
        </div>
      </div>
    </header>
  );
}
