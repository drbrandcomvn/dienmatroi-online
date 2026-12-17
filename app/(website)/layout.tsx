import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { DemoBanner } from "@/components/shared/demo-banner";
import { CompareBar } from "@/components/comparison/compare-bar";
import { PageViewTracker } from "@/components/analytics/page-view-tracker";
import { UtmCapture } from "@/components/analytics/utm-capture";
import { JsonLd } from "@/components/seo/json-ld";
import { organizationLd, websiteLd } from "@/lib/seo/jsonld";
import { getSiteSettings } from "@/lib/data/settings";

export default async function WebsiteLayout({ children }: LayoutProps<"/">) {
  const settings = await getSiteSettings();
  return (
    <>
      <a href="#noi-dung" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-background focus:px-4 focus:py-2">
        Bỏ qua tới nội dung
      </a>
      <DemoBanner />
      <SiteHeader />
      <main id="noi-dung" className="flex-1">{children}</main>
      <SiteFooter org={settings.organization} />
      <CompareBar />
      <PageViewTracker />
      <UtmCapture />
      <JsonLd data={[organizationLd(settings.organization), websiteLd()]} />
    </>
  );
}
