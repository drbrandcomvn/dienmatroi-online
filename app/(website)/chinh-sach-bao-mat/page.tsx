import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { isTbd, orgValue } from "@/components/shared/org-field";
import { getSiteSettings } from "@/lib/data/settings";
import { buildMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildMetadata({
  title: "Chính sách bảo mật dữ liệu cá nhân",
  description: "Cách DIENMATROI.ONLINE thu thập, sử dụng, lưu trữ và bảo vệ dữ liệu cá nhân khi bạn gửi yêu cầu tư vấn.",
  path: "/chinh-sach-bao-mat/",
});

// Nội dung mô tả đúng cách hệ thống đang xử lý dữ liệu. Các mục "Đang cập nhật" cần chủ sở hữu và pháp chế bổ sung
// trước khi vận hành thương mại (tham chiếu Luật Bảo vệ dữ liệu cá nhân 2025 và văn bản hướng dẫn).
export default async function PrivacyPage() {
  const { organization: o } = await getSiteSettings();
  const draft = isTbd(o.legalName);
  return (
    <>
      <PageHeader title="Chính sách bảo mật" crumbs={[{ name: "Chính sách bảo mật", path: "/chinh-sach-bao-mat/" }]} />
      <div className="mx-auto max-w-3xl px-4 py-10">
        {draft && <p className="mb-6 rounded-md border border-warning bg-warning/10 p-4 text-sm">Bản dự thảo: thông tin pháp nhân và một số điều khoản đang được hoàn thiện.</p>}
        <div className="prose-content">
          <h2>1. Bên kiểm soát và xử lý dữ liệu</h2>
          <p>Đơn vị vận hành: {orgValue(o.legalName)}. Địa chỉ: {orgValue(o.address)}. Email liên hệ về dữ liệu cá nhân: {orgValue(o.email)}.</p>
          <h2>2. Dữ liệu chúng tôi thu thập</h2>
          <ul>
            <li>Khi bạn gửi yêu cầu tư vấn: họ tên, số điện thoại, tỉnh/thành, nhu cầu; và nếu bạn tự nguyện cung cấp: email, tiền điện hàng tháng, diện tích mái, ghi chú.</li>
            <li>Nếu gửi từ công cụ tính: thông số bạn nhập và kết quả ước tính.</li>
            <li>Thông tin kỹ thuật: trang gửi yêu cầu, trang giới thiệu, tham số chiến dịch (UTM). Địa chỉ IP chỉ được dùng ở dạng mã băm để chống spam, không lưu ở dạng gốc.</li>
            <li>Dữ liệu thống kê truy cập qua Google Analytics/Google Tag Manager, không chứa họ tên, số điện thoại hay email.</li>
          </ul>
          <h2>3. Mục đích xử lý</h2>
          <p>Liên hệ tư vấn theo yêu cầu của bạn, chuẩn bị phương án và báo giá, chăm sóc yêu cầu, thống kê hiệu quả nội dung. Chúng tôi không bán dữ liệu cá nhân.</p>
          <h2>4. Cơ sở xử lý</h2>
          <p>Sự đồng ý của bạn khi đánh dấu ô đồng ý trên biểu mẫu. Bạn có thể rút lại sự đồng ý bất cứ lúc nào qua email liên hệ ở mục 1.</p>
          <h2>5. Nơi lưu trữ và bên xử lý</h2>
          <ul>
            <li>Cơ sở dữ liệu Supabase (máy chủ khu vực Singapore).</li>
            <li>Công cụ tự động hóa Make.com và Google Sheets để chuyển yêu cầu tới bộ phận tư vấn.</li>
            <li>Chia sẻ với nhà thầu: {orgValue(undefined)}.</li>
          </ul>
          <h2>6. Thời gian lưu trữ</h2>
          <p>{orgValue(undefined)}.</p>
          <h2>7. Quyền của bạn</h2>
          <p>Bạn có quyền được biết, truy cập, chỉnh sửa, yêu cầu xóa, hạn chế xử lý, rút lại đồng ý và khiếu nại theo quy định pháp luật Việt Nam về bảo vệ dữ liệu cá nhân. Gửi yêu cầu qua email ở mục 1.</p>
          <h2>8. Bảo mật</h2>
          <p>Kết nối mã hóa HTTPS; phân quyền truy cập theo vai trò; dữ liệu yêu cầu tư vấn chỉ người có thẩm quyền xem được.</p>
          <h2>9. Cookie</h2>
          <p>Website dùng bộ nhớ trình duyệt để ghi nhớ danh sách so sánh và nguồn truy cập trong phiên, và cookie của Google Analytics để thống kê.</p>
        </div>
      </div>
    </>
  );
}
