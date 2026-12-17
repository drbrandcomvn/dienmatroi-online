-- 0006: Nhập sản phẩm từ link trang hãng (17/12/2026).
-- Lưu nguồn cho từng sản phẩm nhập tự động; chỉ thêm cột, không xóa dữ liệu.
alter table public.products
  add column if not exists source_url text,
  add column if not exists image_credit text,
  add column if not exists imported_at timestamptz;

comment on column public.products.source_url is 'Trang sản phẩm chính thức của hãng mà dữ liệu được lấy từ đó';
comment on column public.products.image_credit is 'Ghi nguồn ảnh (chỉ dùng ảnh khi được phép)';
comment on column public.products.imported_at is 'Lần quét gần nhất từ source_url';

create index if not exists products_source_url_idx on public.products (source_url);
