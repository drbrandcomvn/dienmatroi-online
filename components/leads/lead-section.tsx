import { getProvinces } from "@/lib/data/directory";
import { getSiteSettings } from "@/lib/data/settings";
import { LeadForm, type LeadFormProps } from "./lead-form";

type Props = Omit<LeadFormProps, "provinces" | "consentText"> & { title?: string; description?: string; id?: string };

/** Khối CTA thu Lead dùng ở mọi trang có ý định chuyển đổi. */
export async function LeadSection({ title = "Nhận tư vấn phương án điện mặt trời phù hợp", description, id = "tu-van", ...formProps }: Props) {
  const [provinces, settings] = await Promise.all([getProvinces(), getSiteSettings()]);
  return (
    <section id={id} className="scroll-mt-24 rounded-2xl border bg-card p-5 shadow-sm md:p-8" aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className="text-xl font-bold md:text-2xl">{title}</h2>
      <p className="mt-2 text-sm text-muted-foreground">
        {description ?? "Để lại thông tin, chuyên viên sẽ liên hệ để hiểu nhu cầu và đề xuất phương án. Chỉ cần 4 thông tin bắt buộc."}
      </p>
      <LeadForm {...formProps} provinces={provinces} consentText={settings.consentText} className="mt-6" />
    </section>
  );
}
