# Cơ sở dữ liệu

Migration trong `database/migrations/` (chạy theo thứ tự, không sửa file đã áp dụng; thay đổi mới tạo file `000N_*.sql`):

| File | Nội dung |
|---|---|
| 0000_extensions.sql | Extension pgcrypto (schema extensions) |
| 0001_init.sql | Enum, 21 bảng, sequence mã Lead, trigger `updated_at`, `handle_new_user`, `guard_profile_update`, `guard_lead_update`, `contractor_slug_guard`, hàm `hit_rate_limit` |
| 0002_rls.sql | Bật RLS mọi bảng, policy theo vai trò, hàm `lead_stats()`, bucket Storage `public-media` |
| 0003_reference_data.sql | 34 tỉnh/thành, chuyên mục, danh mục sản phẩm, biểu giá 2026-11 (QĐ 2892/QĐ-BCT), cấu hình calculator mặc định (suất đầu tư trống), giả định, cài đặt site |
| 0004_security_hardening.sql | Chuyển `auth_role`, `is_staff` sang schema `private` (không expose qua REST), thu hồi EXECUTE hàm trigger và `lead_stats` khỏi anon, cố định search_path |
| 0005_zalo_contact.sql | Đặt `organization.zaloUrl` = liên kết chat Zalo của chủ dự án |

`database/seed/` chỉ dành cho môi trường dev, **không chạy trên production**.

## Bảng chính

- Nội dung: `articles`, `article_categories`, `brands`, `product_categories`, `products`, `product_compatibilities`, `combos`, `combo_items`, `contractors`, `contractor_brands`, `projects`.
- Tham chiếu: `provinces`, `electricity_tariffs`, `calculator_configs` (dòng `province_id` null = mặc định), `calculator_assumptions`, `site_settings`, `redirects`.
- Vận hành: `profiles` (vai trò), `leads`, `lead_sync_logs`, `rate_limits`.

## Ràng buộc quan trọng

- `products_price_consistency`: loại giá khác "contact" phải có giá.
- `product_compatibilities.verified_source` bắt buộc (chỉ lưu tương thích đã kiểm chứng).
- `leads.consent` phải true, lưu `consent_at` + `consent_text` tại thời điểm gửi; `submission_id` unique chống trùng.
- Mã Lead: `DMT-YYMMDD-#####` (giờ Việt Nam).
- Slug nhà thầu không được trùng slug tỉnh (dùng chung URL `/nha-thau/[slug]/`).

## RLS tóm tắt

- anon: chỉ đọc bản ghi `published` (bài viết thêm điều kiện `published_at <= now()`), không có quyền ghi bảng nào.
- editor: ghi nội dung; super_admin: thêm cài đặt, calculator, redirect, Lead, log, người dùng.
- sales: select/update `leads` khi `assigned_to = auth.uid()`.
- Kiểm thử: `npm run test:sql` (file `tests/sql/rls-test.sql`).

## Áp migration lên Supabase

SQL Editor: chạy lần lượt 0000 → 0005. Hoặc `psql "$DATABASE_URL" -f database/migrations/0001_init.sql` … Sau đó tạo Super Admin đầu tiên: đăng ký user trong Authentication > Users, rồi:

```sql
update public.profiles set role = 'super_admin' where email = '<email>';
```
