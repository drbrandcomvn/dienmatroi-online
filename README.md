# DIENMATROI.ONLINE

Nền tảng tra cứu thiết bị, tính toán hiệu quả và kết nối dịch vụ điện mặt trời tại Việt Nam.

**Stack:** Next.js 16 (App Router, Cache Components) · React 19 · TypeScript · Tailwind CSS 4 · shadcn/ui · Supabase (Postgres, Auth, Storage) · Zod 4 · React Hook Form · Make.com → Google Sheets · GTM/GA4 · GSC.

## Chạy nhanh trên máy

```bash
npm ci
cp .env.example .env.local   # để trống Supabase → chạy bằng dữ liệu mẫu (noindex)
npm run dev                  # http://localhost:3000
```

Không có Supabase, website dùng dữ liệu **mẫu, tên hư cấu** trong `database/seed/dev-seed.json` (mọi bản ghi gắn "[Mẫu]"), hiển thị banner demo, gắn `noindex` và `robots.txt` chặn toàn bộ. API Lead trả 503 ở chế độ này.

## Lệnh

| Lệnh | Việc |
|---|---|
| `npm run dev` / `build` / `start` | Phát triển, build, chạy production |
| `npm run lint` | ESLint |
| `npm run typecheck` | Sinh kiểu route + `tsc --noEmit` |
| `npm test` | Unit test (calculator, validation, markdown, đồng bộ Lead, form Admin) |
| `npm run test:sql` | Áp migration + kiểm thử RLS trên Postgres cục bộ (xem `tests/sql/run.sh`) |
| `npm run seed:build` | Sinh `database/seed/seed.dev.sql` từ JSON mẫu (chỉ dùng cho môi trường dev) |

## Cấu trúc

```
app/(website)/     Trang công khai (route tiếng Việt: /tam-pin/, /san-pham/[slug]/, /nha-thau/[slug]/ …)
app/admin/         Khu quản trị: (panel) cần đăng nhập, dang-nhap, dat-mat-khau, actions.ts (Server Actions)
app/api/           leads, calculator, products (tìm kiếm so sánh), webhooks/lead-sync (cron)
components/        ui (shadcn), layout, shared, products, combos, contractors, calculator, leads, admin, seo, analytics
lib/data/          Truy cập dữ liệu có cache ("use cache" + cacheTag); demo dataset khi chưa có Supabase
lib/calculator/    Công thức tính (thuần TypeScript, có test)
lib/leads/         Ghi Lead, gửi Make.com (HMAC), lịch thử lại
lib/admin/         Phân quyền, khai báo tài nguyên CRUD, parse form
lib/seo/           Metadata, JSON-LD
database/          migrations/ (0001 schema, 0002 RLS, 0003 dữ liệu tham chiếu), seed/ (chỉ dev)
proxy.ts           Redirect từ bảng redirects + làm mới phiên Admin
docs/              Tài liệu chi tiết
```

## Tài liệu

- [Kiến trúc](docs/ARCHITECTURE.md)
- [Cơ sở dữ liệu](docs/DATABASE_SCHEMA.md)
- [API](docs/API_SPECIFICATION.md)
- [UI/UX](docs/UI_UX_SPECIFICATION.md)
- [SEO](docs/SEO_SPECIFICATION.md)
- [Triển khai (Vercel, Hostinger), cron, Make.com](docs/DEPLOYMENT.md)
- [Rollback và sao lưu](docs/ROLLBACK.md)
- [Lộ trình](docs/DEVELOPMENT_ROADMAP.md)

## Quy tắc dữ liệu (bắt buộc)

- Không bịa dữ liệu sản phẩm, thông số, giá, chính sách hay đánh giá. Thiếu thông tin → để trống/"Chưa cập nhật"/TBD.
- Giá luôn có loại (niêm yết / tham khảo / liên hệ) và nguồn. Schema `Offer` chỉ xuất khi giá niêm yết có nguồn.
- Không dùng dữ liệu mẫu ở production. Không commit `.env*` hay khóa bí mật.
- `SUPABASE_SERVICE_ROLE_KEY` chỉ dùng ở server (`lib/supabase/service.ts`, có `import "server-only"`).
