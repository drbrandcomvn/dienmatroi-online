-- =====================================================================
-- Dữ liệu tham chiếu (dùng được cho production):
-- 34 tỉnh/thành, danh mục, biểu giá điện có nguồn, cấu hình calculator.
-- Các giá trị là GIẢ ĐỊNH được ghi rõ trong cột data_source / notes.
-- =====================================================================

insert into public.provinces (name, slug, region, sort_order) values
  ('Tuyên Quang', 'tuyen-quang', 'north', 1), ('Cao Bằng', 'cao-bang', 'north', 2),
  ('Lai Châu', 'lai-chau', 'north', 3), ('Lào Cai', 'lao-cai', 'north', 4),
  ('Thái Nguyên', 'thai-nguyen', 'north', 5), ('Điện Biên', 'dien-bien', 'north', 6),
  ('Lạng Sơn', 'lang-son', 'north', 7), ('Sơn La', 'son-la', 'north', 8),
  ('Phú Thọ', 'phu-tho', 'north', 9), ('TP. Hà Nội', 'ha-noi', 'north', 10),
  ('TP. Hải Phòng', 'hai-phong', 'north', 11), ('Bắc Ninh', 'bac-ninh', 'north', 12),
  ('Quảng Ninh', 'quang-ninh', 'north', 13), ('Hưng Yên', 'hung-yen', 'north', 14),
  ('Ninh Bình', 'ninh-binh', 'north', 15), ('Thanh Hóa', 'thanh-hoa', 'central', 16),
  ('Nghệ An', 'nghe-an', 'central', 17), ('Hà Tĩnh', 'ha-tinh', 'central', 18),
  ('Quảng Trị', 'quang-tri', 'central', 19), ('TP. Huế', 'hue', 'central', 20),
  ('TP. Đà Nẵng', 'da-nang', 'central', 21), ('Quảng Ngãi', 'quang-ngai', 'central', 22),
  ('Gia Lai', 'gia-lai', 'central', 23), ('Đắk Lắk', 'dak-lak', 'central', 24),
  ('Khánh Hòa', 'khanh-hoa', 'central', 25), ('Lâm Đồng', 'lam-dong', 'central', 26),
  ('Đồng Nai', 'dong-nai', 'south', 27), ('Tây Ninh', 'tay-ninh', 'south', 28),
  ('TP. Hồ Chí Minh', 'ho-chi-minh', 'south', 29), ('Đồng Tháp', 'dong-thap', 'south', 30),
  ('An Giang', 'an-giang', 'south', 31), ('Vĩnh Long', 'vinh-long', 'south', 32),
  ('TP. Cần Thơ', 'can-tho', 'south', 33), ('Cà Mau', 'ca-mau', 'south', 34);

insert into public.article_categories (name, slug, description, sort_order) values
  ('Kiến thức', 'kien-thuc', 'Kiến thức nền tảng về điện mặt trời, nguyên lý và các loại hệ thống.', 1),
  ('Chính sách', 'chinh-sach', 'Chính sách, quy định và thủ tục liên quan đến điện mặt trời mái nhà tại Việt Nam.', 2),
  ('Hướng dẫn', 'huong-dan', 'Hướng dẫn lựa chọn, lắp đặt, vận hành và bảo trì hệ thống.', 3),
  ('So sánh', 'so-sanh', 'So sánh thiết bị, công nghệ và giải pháp điện mặt trời.', 4),
  ('Đánh giá', 'danh-gia', 'Đánh giá thương hiệu và thiết bị dựa trên dữ liệu kỹ thuật.', 5);

insert into public.product_categories (name, slug, path, description, sort_order) values
  ('Tấm pin năng lượng mặt trời', 'tam-pin', '/tam-pin/', 'Tra cứu thông số tấm pin: công suất, hiệu suất, công nghệ cell và bảo hành.', 1),
  ('Biến tần (Inverter)', 'bien-tan', '/bien-tan/', 'Inverter hòa lưới, hybrid và độc lập: công suất, số pha, MPPT và hiệu suất.', 2),
  ('Pin lưu trữ', 'pin-luu-tru', '/pin-luu-tru/', 'Pin lưu trữ điện mặt trời: dung lượng, công nghệ, DoD và số chu kỳ.', 3),
  ('Vật tư phụ', 'vat-tu', '/vat-tu/', 'Khung giá đỡ, cáp DC/AC, thiết bị bảo vệ và phụ kiện lắp đặt.', 4);

-- Biểu giá bán lẻ điện áp dụng từ 01/11/2026 (Quyết định 2892/QĐ-BCT), giá chưa VAT.
-- VAT 8%: GIẢ ĐỊNH, cần xác nhận mức thuế đang áp dụng.
insert into public.electricity_tariffs
  (version, effective_from, legal_reference, source_url, vat_percent, residential_tiers, business_price, manufacturing_price, is_active)
values (
  '2026-11', '2026-11-01', 'Quyết định 2892/QĐ-BCT của Bộ Công Thương',
  'https://www.sggp.org.vn/chi-tiet-gia-ban-le-dien-ap-dung-tu-ngay-1-11-2026-post880092.html',
  8,
  '[{"upTo":100,"price":1901},{"upTo":200,"price":2289},{"upTo":400,"price":2894},{"upTo":700,"price":3456},{"upTo":null,"price":3844}]'::jsonb,
  3089,  -- kinh doanh, cấp điện áp dưới 1 kV, giờ bình thường
  1966,  -- sản xuất, cấp điện áp dưới 1 kV, giờ bình thường
  true
);

-- Cấu hình mặc định toàn quốc
insert into public.calculator_configs
  (province_id, peak_sun_hours, performance_ratio, area_per_kwp, self_consumption_default, default_installation_cost, electricity_tariff_version, data_source)
values
  (null, 4.0, 0.78, 6, 0.6, null, '2026-11',
   'GIẢ ĐỊNH ban đầu. Cần thay giờ nắng bằng số liệu Global Solar Atlas hoặc đo thực tế; suất đầu tư để trống cho đến khi có báo giá thực.');

-- Giờ nắng tương đương theo vùng: GIẢ ĐỊNH, cần thay bằng số liệu từng tỉnh
insert into public.calculator_configs (province_id, peak_sun_hours, data_source)
select id,
  case region when 'north' then 3.6 when 'central' then 4.5 else 4.6 end,
  'GIẢ ĐỊNH theo vùng, chưa phải số liệu đo của tỉnh. Cần cập nhật.'
from public.provinces;

insert into public.calculator_assumptions
  (daytime_share, self_consumption, installation_cost_by_type, battery_cost_per_kwh, om_percent_per_year, export_price)
values (
  '{"day":0.7,"all_day":0.5,"night":0.25,"unknown":0.45}'::jsonb,
  '{"day":0.85,"all_day":0.7,"night":0.4,"unknown":0.6}'::jsonb,
  '{"on_grid":null,"hybrid":null,"off_grid":null,"storage":null}'::jsonb,
  null, 1.0, 0
);

insert into public.site_settings (key, value, is_public) values
  ('organization', '{"name":"DIENMATROI.ONLINE","legalName":"TBD","address":"TBD","phone":"","email":"","zaloUrl":"","logo":"/logos/logo.svg","sameAs":[]}'::jsonb, true),
  ('seo_defaults', '{"titleTemplate":"%s | DIENMATROI.ONLINE","defaultTitle":"DIENMATROI.ONLINE – Tra cứu, so sánh và kết nối dịch vụ điện mặt trời","defaultDescription":"Tra cứu thiết bị, tính toán hiệu quả đầu tư và kết nối đơn vị thi công điện mặt trời phù hợp tại Việt Nam.","ogImage":"/images/og-default.png"}'::jsonb, true),
  ('lead_consent_text', '{"text":"Tôi đồng ý để DIENMATROI.ONLINE xử lý dữ liệu cá nhân đã cung cấp nhằm liên hệ tư vấn, theo Chính sách bảo mật."}'::jsonb, true);
