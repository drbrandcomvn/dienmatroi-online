# API

Tất cả dưới `/api/`, có dấu `/` cuối (trailingSlash).

## POST /api/leads/

Body JSON (≤ 32 KB): `fullName`, `phone` (di động/cố định VN), `provinceSlug`, `need` (household | rental | business | factory | battery | equipment | maintenance | other), `consent: true`, `submissionId` (uuid), `sourceType` (home | calculator | product | combo | contractor | blog | consultation | other); tùy chọn `email`, `monthlyBill`, `roofArea`, `message`, `sourcePage`, `referrer`, `utm*`, `interestedProductSlug`, `interestedComboSlug`, `interestedContractorSlug`, `calculator {input, result}`, `website` (honeypot, phải rỗng), `elapsedMs`.

| Mã | Ý nghĩa |
|---|---|
| 201 | `{ leadCode }` (gửi lại cùng `submissionId` trả mã cũ) |
| 422 | `{ error, issues[] }` dữ liệu sai |
| 429 | Quá 5 yêu cầu / 10 phút / IP |
| 413 / 400 | Body quá lớn / JSON lỗi |
| 503 | Chế độ demo hoặc chưa cấu hình service role |

## POST /api/calculator/

Body: `monthlyBill` hoặc `monthlyConsumption`, `provinceSlug`, `customerType`, `usageTime` (day | night | all_day | unknown), `roofArea?`, `systemType` (on_grid | hybrid | unsure), `battery` (yes | no | unsure), `phase` (1 | 3). Trả `{ result, tariff, combos[] }`. Rate limit 60/10 phút.

## GET /api/products/?q=&danh-muc=

Tìm sản phẩm đã xuất bản (tối đa 10), trả `{ items: [{id, slug, name, brand, category}] }`.

## GET|POST /api/webhooks/lead-sync/

Header `Authorization: Bearer <CRON_SECRET>`. Thử lại tối đa 50 Lead đến hạn. Trả `{ processed, success }`.

## Webhook gửi đi: Make.com

`POST MAKE_LEAD_WEBHOOK_URL`, header `x-dmt-event: lead.created`, `x-dmt-signature: hex(HMAC-SHA256(body, MAKE_WEBHOOK_SECRET))`. Payload xem `lib/leads/payload.ts` (`lead_code`, `created_at`, `full_name`, `phone`, `email`, `province`, `need`, `need_label`, `customer_type`, `monthly_bill`, `roof_area`, `estimated_capacity_kwp`, `estimated_monthly_saving`, `interested_*`, `message`, `source_type`, `source_page`, `utm_*`, `admin_url`). Make phản hồi 2xx = thành công.

## Admin

Không có REST công khai: dùng Server Actions trong `app/admin/actions.ts` (mỗi action kiểm tra vai trò). `GET /admin/leads/xuat-csv/` xuất CSV theo bộ lọc (UTF-8 BOM, chống CSV injection).
