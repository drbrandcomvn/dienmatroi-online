# Nhập sản phẩm từ link hãng

Admin > Sản phẩm > **Nhập từ link hãng** (`/admin/nhap-san-pham/`). Chỉ Super Admin và Biên tập viên dùng được; quyền kiểm tra ở server (`assertStaff`) và RLS.

## Luồng
1. Dán link trang sản phẩm (hoặc link PDF datasheet) trên website chính thức của hãng, bấm **Quét thông tin**.
2. Server tải trang qua `lib/products/import/safe-fetch.ts` (chống SSRF: chỉ http/https cổng 80/443, chặn IP nội bộ sau DNS ở mọi lần chuyển hướng, giới hạn thời gian và dung lượng).
3. Quét thường (`html-extract.ts`, `spec-map.ts`): JSON-LD, og:image, ảnh trong nội dung, link datasheet, bảng thông số → khóa chuẩn `SPEC_LABELS`.
4. Datasheet PDF đầu tiên được tải về và đọc chữ miễn phí bằng `unpdf` (`pdf-text.ts`, `rowsFromText`). Datasheet nhiều cột (nhiều mức công suất): chọn cột khớp công suất trong tên/model, không có thì cột cuối và ghi chú để Admin kiểm tra. PDF dạng ảnh scan thì không đọc được.
5. Nếu có `ANTHROPIC_API_KEY`: tải datasheet PDF đầu tiên và gửi cùng nội dung trang cho Claude (`ai-extract.ts`, structured output). AI chỉ được ghi giá trị có trong tài liệu, kèm câu gốc làm bằng chứng. Lỗi AI → vẫn dùng kết quả quét thường.
6. Admin xem/sửa: tên, model, danh mục, thương hiệu (khớp sẵn hoặc tạo mới), cột lọc, từng thông số (bỏ tích dòng sai), ảnh.
7. **Lưu**: chỉ `status = review` (mặc định) hoặc `draft`, không bao giờ xuất bản thẳng, `price_type = contact` (không lấy giá), lưu `source_url`, `imported_at`. Ảnh chỉ được sao chép về Storage khi Admin tích xác nhận được phép dùng, kèm `image_credit`. Nếu link đã nhập trước đó thì cập nhật sản phẩm cũ (trừ khi đang xuất bản).

## Biến môi trường
- `ANTHROPIC_API_KEY` (server, không bao giờ `NEXT_PUBLIC_`). Bỏ trống = chỉ quét thường.
- `IMPORT_AI_MODEL` (tuỳ chọn, mặc định `claude-opus-5-5`).

Chi phí ước tính với Opus 5.5: khoảng 0,1-0,2 USD mỗi lần quét có datasheet (tuỳ độ dài PDF). Bật refusal fallback phía server (`fallbacks: "default"`).

## Database
Migration `0006_product_import.sql`: thêm cột `products.source_url`, `image_credit`, `imported_at` (chỉ thêm, không xóa).

## Giới hạn
- Trang hãng dựng hoàn toàn bằng JavaScript có thể không có nội dung khi tải; khi đó dán thẳng link PDF datasheet.
- Một số hãng chặn bot; báo lỗi rõ ràng để Admin nhập tay.
