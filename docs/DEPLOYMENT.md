# Triển khai

## 1. Supabase

1. Tạo project (khu vực Singapore). Áp migration 0001 → 0003 (xem DATABASE_SCHEMA.md). **Không** chạy seed.
2. Authentication > URL Configuration: Site URL `https://dienmatroi.online`, Redirect URLs thêm `https://dienmatroi.online/admin/dat-mat-khau/` (và URL preview nếu cần).
3. Authentication > Providers: tắt "Allow new users to sign up" (chỉ Super Admin mời).
4. Tạo Super Admin đầu tiên (DATABASE_SCHEMA.md).
5. Lấy `Project URL`, `anon key`, `service_role key` (Project Settings > API).

## 2. Vercel (giai đoạn hiện tại, gói Hobby)

1. Import repo GitHub `drbrandcomvn/dienmatroi-online`, framework Next.js, Node 22.
2. Environment Variables (Production): theo `.env.example`. `SUPABASE_SERVICE_ROLE_KEY`, `MAKE_*`, `CRON_SECRET`, `RATE_LIMIT_SALT` là biến bí mật, không có tiền tố `NEXT_PUBLIC_`.
3. Deploy. Cron trong `vercel.json` chạy `/api/webhooks/lead-sync/` lúc 01:00 UTC hằng ngày (Hobby chỉ cho cron hằng ngày; Vercel tự gửi `Authorization: Bearer $CRON_SECRET`).
4. Domain: Vercel > Domains thêm `dienmatroi.online` và `www`. Tại Hostinger DNS: bản ghi `A @` và `CNAME www` theo giá trị Vercel hiển thị. Chờ SSL tự cấp.

Lưu ý: gói Hobby dành cho mục đích phi thương mại. Khi website kinh doanh, chuyển Vercel Pro hoặc Hostinger.

## 3. Hostinger Node.js (giai đoạn sau)

1. Gói hỗ trợ Node.js (Business/Cloud). Kết nối repo GitHub hoặc tải bản build.
2. Build: `npm ci && npm run build`. Start: `node .next/standalone/server.js` (sao chép `public/` và `.next/static/` vào `.next/standalone/` theo hướng dẫn Next.js standalone, hoặc dùng `npm start`).
3. Biến môi trường như Vercel. `PORT` do Hostinger cấp.
4. Cron (hPanel > Advanced > Cron Jobs), mỗi 15 phút:
   `curl -fsS -H "Authorization: Bearer <CRON_SECRET>" https://dienmatroi.online/api/webhooks/lead-sync/`
5. Chuyển DNS từ Vercel về Hostinger sau khi kiểm tra.

## 4. Make.com

1. Scenario: Webhooks > Custom webhook → (tùy chọn) kiểm tra chữ ký → Google Sheets > Add a row.
2. Kiểm tra chữ ký: so sánh header `x-dmt-signature` với HMAC-SHA256 (hex) của raw body bằng `MAKE_WEBHOOK_SECRET` (hàm `sha256` với key trong Make, hoặc bỏ qua nếu gói Make không hỗ trợ, khi đó giữ URL webhook bí mật).
3. Trả 200 ở cuối scenario (Webhook response). Lỗi/timeout → hệ thống tự thử lại.
4. Cột Sheet gợi ý: theo trường trong `lib/leads/payload.ts`.

## 5. Google

GTM: tạo container, đặt `NEXT_PUBLIC_GTM_ID`, thêm GA4 Configuration + Event tags theo SEO_SPECIFICATION.md. GSC: xác minh (biến `NEXT_PUBLIC_GSC_VERIFICATION` hoặc DNS), gửi sitemap.

## 6. Kiểm tra sau triển khai

- Trang chủ không còn banner demo, `robots.txt` có `Allow: /` và sitemap.
- Gửi 1 Lead thử → thấy trong Admin > Leads, trạng thái đồng bộ "Đã gửi", dòng mới trong Google Sheet. Sau đó đánh dấu Lead thử là "Không hợp lệ".
- Đăng nhập Admin với từng vai trò, kiểm tra menu và quyền.
