import type { Metadata } from "next";
import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { LeadSection } from "@/components/leads/lead-section";
import { TrackedLink } from "@/components/analytics/tracked-link";
import { orgValue } from "@/components/shared/org-field";
import { getSiteSettings } from "@/lib/data/settings";
import { buildMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildMetadata({
  title: "Liên hệ", description: "Thông tin liên hệ DIENMATROI.ONLINE và biểu mẫu gửi yêu cầu tư vấn điện mặt trời.", path: "/lien-he/",
});

export default async function ContactPage() {
  const { organization: o } = await getSiteSettings();
  return (
    <>
      <PageHeader title="Liên hệ" crumbs={[{ name: "Liên hệ", path: "/lien-he/" }]} />
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-10 lg:grid-cols-[320px_1fr]">
        <div className="space-y-4 text-sm">
          <p className="text-lg font-semibold">{orgValue(o.legalName) === "Đang cập nhật" ? o.name : o.legalName}</p>
          <p className="flex gap-2"><MapPin className="size-4 shrink-0 text-muted-foreground" />{orgValue(o.address)}</p>
          <p className="flex gap-2"><Phone className="size-4 shrink-0 text-muted-foreground" />
            {o.phone ? <TrackedLink href={`tel:${o.phone.replace(/\s/g, "")}`} event="click_phone" params={{ location: "contact" }} className="hover:text-primary">{o.phone}</TrackedLink> : "Đang cập nhật"}</p>
          <p className="flex gap-2"><Mail className="size-4 shrink-0 text-muted-foreground" />{o.email ? <a href={`mailto:${o.email}`} className="hover:text-primary">{o.email}</a> : "Đang cập nhật"}</p>
          {o.zaloUrl && <p className="flex gap-2"><MessageCircle className="size-4 shrink-0 text-muted-foreground" />
            <TrackedLink href={o.zaloUrl} target="_blank" rel="noopener" event="click_zalo" params={{ location: "contact" }} className="hover:text-primary">Zalo Official Account</TrackedLink></p>}
        </div>
        <LeadSection sourceType="consultation" title="Gửi yêu cầu" />
      </div>
    </>
  );
}
