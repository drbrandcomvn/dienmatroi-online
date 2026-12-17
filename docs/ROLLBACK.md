# Rollback và sao lưu

## Ứng dụng

- **Vercel:** Deployments > chọn bản ổn định trước đó > "Promote to Production" (tức thì, không cần build lại).
- **Hostinger:** checkout tag/commit trước đó, `npm ci && npm run build`, khởi động lại ứng dụng.
- Git: mỗi tính năng một commit; hoàn tác bằng `git revert <commit>` rồi deploy, không rewrite lịch sử nhánh `main`.

## Cơ sở dữ liệu

- Migration chỉ thêm mới (additive). Mỗi migration phá vỡ tương thích phải kèm file rollback `000N_down.sql` được kiểm thử trên bản sao trước.
- Trước khi áp migration production: sao lưu (`pg_dump`, hoặc Supabase Backups), chạy thử trên project staging/bản sao, chạy `npm run test:sql` với migration mới.
- Supabase gói Free: tự sao lưu hằng ngày nhưng không có Point-in-Time Recovery; nên `pg_dump` thủ công hằng tuần và trước mỗi thay đổi schema:
  `pg_dump "$DATABASE_URL" --no-owner --format=custom -f backup-$(date +%F).dump`
- Khôi phục: `pg_restore --clean --no-owner -d "$DATABASE_URL" backup.dump` (vào project mới nếu sự cố nghiêm trọng, sau đó đổi biến môi trường).

## Lead và Make.com

Lead luôn được lưu trong Supabase trước khi gửi Make.com, nên sự cố Make/Google Sheets không làm mất Lead. Sau khi khắc phục, dùng Admin > Leads > "Thử lại đồng bộ lỗi" hoặc gọi webhook cron.

## Storage

Bucket `public-media`: tải định kỳ bằng Supabase CLI (`supabase storage cp -r`) hoặc script dùng service role.
