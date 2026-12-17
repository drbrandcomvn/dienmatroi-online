# UI/UX

- Mobile-first, font Be Vietnam Pro, màu chính xanh lá (`--primary`), CTA cam (`--cta`). Token trong `app/globals.css`.
- Thành phần shadcn/ui trong `components/ui/`. Không viết toàn bộ trang trong một file: mỗi khối có component riêng.
- Header dính, menu mobile dạng Sheet, CTA "Nhận tư vấn" luôn hiện. Footer có liên kết chính sách.
- Form Lead: 4 trường bắt buộc (họ tên, SĐT, tỉnh, nhu cầu) + ô đồng ý; trường mở rộng tùy chọn. Lỗi hiển thị dưới trường, `aria-invalid`, `aria-describedby`. Thành công hiện mã Lead.
- Công cụ tính: form bên trái, kết quả bên phải (dưới trên mobile), 7 chỉ số chính, cảnh báo, giả định thu gọn, câu miễn trừ bắt buộc, combo gợi ý, CTA mở form Lead mang kết quả.
- Bảng so sánh: tối đa 3 sản phẩm cùng danh mục, dòng khác nhau tô nền, không kết luận "tốt hơn".
- Thẻ nhà thầu không hiển thị sao/đánh giá. Nhãn "Đã xác minh" chỉ khi Admin đã kiểm tra pháp lý.
- Truy cập: skip link, landmark, nhãn form, focus ring, tương phản AA, ảnh có alt, không dùng hộp thoại trình duyệt.
- Trạng thái rỗng có hướng dẫn hành động tiếp theo; trang 404 có liên kết quay lại.
