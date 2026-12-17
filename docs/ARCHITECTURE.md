# Kiến trúc

## Tổng quan

```
Trình duyệt ── Next.js (Vercel / Hostinger Node) ──┬── Supabase Postgres (RLS) / Auth / Storage
   │  GTM → GA4                                    └── Make.com webhook → Google Sheets
   └── proxy.ts: redirect + phiên Admin
```

- **Website công khai** đọc dữ liệu đã xuất bản bằng client anon không cookie (`lib/supabase/public.ts`), bọc trong `"use cache"` với `cacheLife` và `cacheTag`. Trang tĩnh/partial prerender, làm mới khi Admin lưu (Server Action gọi `updateTag`).
- **Admin** dùng client theo phiên (`lib/supabase/server.ts`). Mọi trang gọi `requireStaff(roles)`, mọi Server Action gọi `assertStaff(roles)`, và RLS ở Postgres là lớp cuối.
- **Service role** chỉ dùng cho: ghi Lead sau khi validate, ghi log đồng bộ, rate limit, mời người dùng.

## Vai trò

| Vai trò | Quyền |
|---|---|
| super_admin | Toàn quyền: cài đặt, biểu giá, cấu hình calculator, redirect, Lead, người dùng |
| editor | Bài viết, chuyên mục, sản phẩm, thương hiệu, tương thích, combo, nhà thầu, công trình, upload media. Không xem Lead |
| sales | Chỉ Lead được phân công: xem, đổi trạng thái, ghi chú (trigger `guard_lead_update` chặn sửa trường khác) |

## Luồng Lead

1. Form (RHF + Zod) sinh `submissionId` (UUID) khi người dùng bắt đầu điền, gửi `POST /api/leads/`.
2. API: chặn demo mode → rate limit (5 yêu cầu/10 phút/IP đã băm) → giới hạn 32 KB → Zod → honeypot và thời gian điền ≥ 3 giây (bot nhận 201 giả, không lưu) → ghi DB bằng service role (idempotent theo `submission_id`) → trả `leadCode`.
3. `after()`: gửi Make.com (HMAC `x-dmt-signature`), ghi `lead_sync_logs`, thử lại các Lead đến hạn.
4. Thất bại: thử lại sau 1 phút, 5 phút, 30 phút, 2 giờ, 12 giờ (tổng 6 lần). Kích hoạt bởi: Lead mới tiếp theo, cron hằng ngày, nút "Thử lại" trong Admin.

## Calculator

`lib/calculator/engine.ts` (thuần, có test). Đầu vào hóa đơn → quy đổi kWh theo biểu giá bậc thang (hộ gia đình) hoặc giá phẳng (kinh doanh/sản xuất), có VAT. Công suất = phần điện ban ngày / (giờ nắng × PR × 30), giới hạn theo mái. Tiết kiệm = hóa đơn trước − hóa đơn sau. Chi phí và hoàn vốn chỉ hiển thị khi Admin đã nhập suất đầu tư (mặc định trống = TBD). Mọi giả định trả kèm kết quả.

## Chế độ demo

`isDemoMode()` khi thiếu Supabase hoặc `DEMO_MODE=1`: dùng `lib/demo/dataset.ts`, banner, `noindex`, robots chặn toàn bộ, API Lead 503.

## Khả chuyển

`output: "standalone"`, không dùng tính năng riêng của Vercel ngoài `vercel.json` (cron). Chạy được trên Hostinger Node.js bằng `node .next/standalone/server.js`.
