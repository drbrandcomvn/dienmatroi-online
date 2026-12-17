# Lộ trình

## MVP (đã có trong repo)

Website công khai đầy đủ trang theo brief, calculator, so sánh, combo, danh bạ nhà thầu, công trình, Lead → Make.com, Admin 3 vai trò, SEO kỹ thuật, tài liệu.

## Việc cần chủ dự án cung cấp trước khi vận hành (TBD)

- Pháp nhân, địa chỉ, SĐT, email → Admin > Cài đặt > `organization`.
- Chính sách bảo mật: thời gian lưu trữ, có chia sẻ Lead cho nhà thầu không (cần pháp chế rà soát).
- Suất đầu tư (đ/kWp) có nguồn → Admin > Cấu hình công cụ tính (khi trống, calculator ẩn chi phí và hoàn vốn).
- VAT áp dụng cho giá điện (đang giả định 8%).
- Dữ liệu thật: sản phẩm (datasheet), giá có nguồn, nhà thầu có xác minh, công trình có quyền dùng ảnh, bài viết.
- GTM ID, xác minh GSC, Make.com webhook + Google Sheet.

## Giai đoạn 2 (đề xuất, ngoài MVP)

- Zalo: hiện dùng liên kết chat Zalo cá nhân (zalo.me), không gửi tin tự động. Khi có Zalo OA mới tích hợp API chính thức để thông báo Lead.
- Phân phối Lead cho nhà thầu (cần chính sách đồng ý riêng).
- Tìm kiếm toàn văn, trang thương hiệu, trang theo công suất.
- Chuyển Hostinger, cron 15 phút, giám sát lỗi (Sentry).
