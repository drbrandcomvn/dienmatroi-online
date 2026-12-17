import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { isTbd, orgValue } from "@/components/shared/org-field";
import { getSiteSettings } from "@/lib/data/settings";
import { buildMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildMetadata({
  title: "Điều khoản sử dụng", description: "Điều khoản sử dụng website DIENMATROI.ONLINE.", path: "/dieu-khoan-su-dung/",
});

export default async function TermsPage() {
  const { organization: o } = await getSiteSettings();
  return (
    <>
      <PageHeader title="Điều khoản sử dụng" crumbs={[{ name: "Điều khoản sử dụng", path: "/dieu-khoan-su-dung/" }]} />
      <div className="mx-auto max-w-3xl px-4 py-10">
        {isTbd(o.legalName) && <p className="mb-6 rounded-md border border-warning bg-warning/10 p-4 text-sm">Bản dự thảo: thông tin pháp nhân đang được hoàn thiện.</p>}
        <div className="prose-content">
          <h2>1. Đơn vị vận hành</h2>
          <p>{orgValue(o.legalName)}.</p>
          <h2>2. Tính chất thông tin</h2>
          <p>Thông số, giá và cấu hình trên website mang tính tham khảo, được tổng hợp từ nhà sản xuất, nhà phân phối và nguồn công khai, có ghi nguồn và ngày cập nhật. Giá tham khảo không phải giá bán chính thức.</p>
          <h2>3. Công cụ tính</h2>
          <p>Kết quả trên chỉ mang tính chất tham khảo. Để có phương án chính xác cần khảo sát thực tế, đánh giá phụ tải, mái nhà và điều kiện đấu nối.</p>
          <h2>4. Danh bạ nhà thầu</h2>
          <p>Website không xếp hạng hay bảo đảm chất lượng thi công của nhà thầu. Bạn nên kiểm tra hồ sơ pháp lý, hợp đồng và bảo hành trước khi ký kết.</p>
          <h2>5. Sở hữu nội dung</h2>
          <p>Nội dung bài viết thuộc đơn vị vận hành, trừ khi ghi nguồn khác. Logo, tên thương hiệu thiết bị thuộc chủ sở hữu tương ứng.</p>
          <h2>6. Liên hệ</h2>
          <p>{orgValue(o.email)}.</p>
        </div>
      </div>
    </>
  );
}
