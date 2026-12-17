import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/shared/page-header";
import { buildMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildMetadata({
  title: "Giới thiệu DIENMATROI.ONLINE",
  description: "DIENMATROI.ONLINE là nền tảng tra cứu thiết bị, tính toán hiệu quả và kết nối dịch vụ điện mặt trời tại Việt Nam.",
  path: "/gioi-thieu/",
});

const PRINCIPLES = [
  ["Dữ liệu có nguồn", "Thông số lấy từ datasheet nhà sản xuất. Giá luôn ghi rõ là giá niêm yết, giá tham khảo hay giá liên hệ, kèm nguồn và ngày cập nhật."],
  ["Không đánh giá ảo", "Chúng tôi không tạo điểm đánh giá hay nhận xét giả. Bảng so sánh chỉ trình bày dữ liệu, không kết luận sản phẩm nào tốt hơn."],
  ["Minh bạch giả định", "Công cụ tính hiển thị đầy đủ giả định: số giờ nắng, hiệu suất hệ thống, biểu giá điện và suất đầu tư."],
  ["Tôn trọng dữ liệu cá nhân", "Chỉ thu thập thông tin cần thiết để tư vấn, có sự đồng ý của bạn, theo Chính sách bảo mật."],
];

export default function AboutPage() {
  return (
    <>
      <PageHeader title="Giới thiệu" crumbs={[{ name: "Giới thiệu", path: "/gioi-thieu/" }]}
        description="Nền tảng giúp hộ gia đình và doanh nghiệp hiểu đúng về điện mặt trời trước khi đầu tư." />
      <div className="mx-auto max-w-4xl space-y-10 px-4 py-10">
        <section className="prose-content">
          <p>DIENMATROI.ONLINE tổng hợp kiến thức, thông số thiết bị, cấu hình tham khảo và danh bạ đơn vị thi công điện mặt trời,
            kèm công cụ ước tính công suất và hiệu quả đầu tư theo biểu giá điện hiện hành.</p>
        </section>
        <section>
          <h2 className="text-2xl font-bold">Nguyên tắc nội dung</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {PRINCIPLES.map(([t, d]) => <div key={t} className="rounded-xl border p-5"><h3 className="font-semibold">{t}</h3><p className="mt-2 text-sm text-muted-foreground">{d}</p></div>)}
          </div>
        </section>
        <p className="text-sm">Bạn là nhà thầu muốn có hồ sơ trên danh bạ, hoặc phát hiện thông tin chưa chính xác? Vui lòng <Link href="/lien-he/" className="text-primary underline">liên hệ</Link>.</p>
      </div>
    </>
  );
}
