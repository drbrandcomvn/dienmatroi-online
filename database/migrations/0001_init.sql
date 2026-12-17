-- =====================================================================
-- dienmatroi.online — schema khởi tạo
-- Chạy trên Supabase PostgreSQL (SQL Editor hoặc `supabase db push`).
-- Mọi bảng: UUID PK, created_at/updated_at, FK, index, RLS.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------- Enum ----------
create type public.app_role as enum ('super_admin', 'editor', 'sales');
create type public.content_status as enum ('draft', 'review', 'published', 'archived');
create type public.price_type as enum ('listed', 'reference', 'contact');
create type public.system_type as enum ('on_grid', 'hybrid', 'off_grid', 'storage');
create type public.customer_type as enum ('household', 'rental', 'business', 'factory');
create type public.lead_status as enum ('new', 'contacted', 'qualified', 'survey_scheduled', 'quoted', 'won', 'lost', 'invalid');
create type public.sync_status as enum ('pending', 'success', 'failed', 'skipped');
create type public.verification_status as enum ('unverified', 'pending', 'verified');
create type public.region as enum ('north', 'central', 'south');

-- ---------- Tiện ích ----------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- =====================================================================
-- NỀN TẢNG
-- =====================================================================
create table public.provinces (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  region public.region not null,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text,
  role public.app_role not null default 'sales',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index profiles_role_idx on public.profiles(role);

-- Vai trò của người đang đăng nhập (null nếu không có hoặc đã khóa)
create or replace function public.auth_role()
returns public.app_role
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid() and is_active
$$;

create or replace function public.is_staff(roles public.app_role[])
returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.auth_role() = any(roles), false)
$$;

-- Tạo profile khi có user mới (mặc định sales, Super Admin đổi vai trò sau)
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', ''))
  on conflict (id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Không ai tự nâng quyền của chính mình
-- Không security definer để current_user là vai trò thật của request
-- (SQL Editor / service role được phép, người dùng đăng nhập phải là super_admin).
create or replace function public.guard_profile_update()
returns trigger language plpgsql set search_path = public as $$
begin
  if current_user in ('anon', 'authenticated')
     and public.auth_role() is distinct from 'super_admin'
     and (new.role is distinct from old.role or new.is_active is distinct from old.is_active) then
    raise exception 'Chỉ Super Admin được đổi vai trò hoặc trạng thái tài khoản';
  end if;
  return new;
end $$;
create trigger profiles_guard before update on public.profiles
  for each row execute function public.guard_profile_update();

create table public.site_settings (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  value jsonb not null default '{}'::jsonb,
  is_public boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.redirects (
  id uuid primary key default gen_random_uuid(),
  from_path text not null unique check (from_path like '/%'),
  to_path text not null,
  status_code int not null default 301 check (status_code in (301, 302, 308)),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- =====================================================================
-- NỘI DUNG
-- =====================================================================
create table public.article_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  seo_title text,
  meta_description text,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.articles (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  excerpt text,
  content text not null default '',
  featured_image text,
  featured_image_alt text,
  category_id uuid not null references public.article_categories(id) on delete restrict,
  author_id uuid references public.profiles(id) on delete set null,
  author_name text,
  seo_title text,
  meta_description text,
  canonical_url text,
  focus_keyword text,
  schema_type text not null default 'Article' check (schema_type in ('Article', 'BlogPosting', 'NewsArticle', 'HowTo')),
  faq jsonb not null default '[]'::jsonb,
  sources jsonb not null default '[]'::jsonb,
  status public.content_status not null default 'draft',
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index articles_status_published_idx on public.articles(status, published_at desc);
create index articles_category_idx on public.articles(category_id);

-- =====================================================================
-- THIẾT BỊ
-- =====================================================================
create table public.brands (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  logo_url text,
  website text,
  country text,
  description text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.product_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  path text not null unique,           -- URL danh sách, ví dụ /tam-pin/
  description text,
  seo_title text,
  meta_description text,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  category_id uuid not null references public.product_categories(id) on delete restrict,
  brand_id uuid not null references public.brands(id) on delete restrict,
  model text not null,
  description text,
  short_description text,
  thumbnail_url text,
  gallery jsonb not null default '[]'::jsonb,
  -- Giá: listed = niêm yết có nguồn, reference = tham khảo, contact = liên hệ
  price numeric(14, 0) check (price is null or price >= 0),
  original_price numeric(14, 0) check (original_price is null or original_price >= 0),
  price_type public.price_type not null default 'contact',
  price_source text,
  price_updated_at date,
  -- Cột chuẩn hóa để lọc
  capacity numeric(12, 3),
  unit text,                            -- Wp, kW, kWh, m, cái...
  product_type text,                    -- mono-perc, topcon, string, hybrid, lfp...
  phase smallint check (phase in (1, 3)),
  segments text[] not null default '{}',-- household, rental, business, factory
  warranty_years numeric(4, 1),
  datasheet_url text,
  specifications jsonb not null default '{}'::jsonb,
  pros text[] not null default '{}',
  cons text[] not null default '{}',
  seo_title text,
  meta_description text,
  status public.content_status not null default 'draft',
  featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint products_price_consistency check (price_type = 'contact' or price is not null)
);
create index products_category_status_idx on public.products(category_id, status);
create index products_brand_idx on public.products(brand_id);
create index products_capacity_idx on public.products(capacity);
create index products_price_idx on public.products(price);
create index products_type_idx on public.products(product_type);
create index products_segments_idx on public.products using gin(segments);

create table public.product_compatibilities (
  id uuid primary key default gen_random_uuid(),
  product_a_id uuid not null references public.products(id) on delete cascade,
  product_b_id uuid not null references public.products(id) on delete cascade,
  relation_type text not null check (relation_type in ('panel_inverter', 'inverter_battery', 'accessory')),
  verified_source text not null,         -- tài liệu kiểm chứng (datasheet, danh sách tương thích của hãng)
  verified_at date not null default current_date,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint compat_distinct check (product_a_id <> product_b_id),
  constraint compat_unique unique (product_a_id, product_b_id, relation_type)
);
create index compat_b_idx on public.product_compatibilities(product_b_id);

create table public.combos (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  system_type public.system_type not null,
  system_capacity_kwp numeric(8, 2) not null check (system_capacity_kwp > 0),
  phase smallint not null default 1 check (phase in (1, 3)),
  battery_capacity_kwh numeric(8, 2),
  estimated_price numeric(14, 0),
  price_source text,
  price_updated_at date,
  description text,
  thumbnail_url text,
  suitable_customer_types public.customer_type[] not null default '{}',
  minimum_roof_area numeric(8, 1),
  warranty_description text,
  seo_title text,
  meta_description text,
  status public.content_status not null default 'draft',
  featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index combos_type_capacity_idx on public.combos(system_type, system_capacity_kwp);
create index combos_status_idx on public.combos(status);

create table public.combo_items (
  id uuid primary key default gen_random_uuid(),
  combo_id uuid not null references public.combos(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete restrict,
  quantity numeric(10, 2) not null default 1 check (quantity > 0),
  role text not null check (role in ('panel', 'inverter', 'battery', 'mounting', 'cable', 'protection', 'monitoring', 'other')),
  notes text,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint combo_items_unique unique (combo_id, product_id, role)
);
create index combo_items_product_idx on public.combo_items(product_id);

-- =====================================================================
-- NHÀ THẦU & CÔNG TRÌNH
-- =====================================================================
create table public.contractors (
  id uuid primary key default gen_random_uuid(),
  company_name text not null,
  slug text not null unique,
  logo_url text,
  cover_url text,
  tax_code text unique,
  address text,
  province_id uuid references public.provinces(id) on delete set null,
  service_areas uuid[] not null default '{}',
  phone text,
  email text,
  website text,
  description text,
  capabilities text,
  certifications text[] not null default '{}',
  experience_years int check (experience_years is null or experience_years >= 0),
  customer_segments public.customer_type[] not null default '{}',
  services text[] not null default '{}',
  verification_status public.verification_status not null default 'unverified',
  seo_title text,
  meta_description text,
  status public.content_status not null default 'draft',
  featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index contractors_province_idx on public.contractors(province_id);
create index contractors_status_idx on public.contractors(status);
create index contractors_areas_idx on public.contractors using gin(service_areas);
create index contractors_segments_idx on public.contractors using gin(customer_segments);

-- Slug nhà thầu không được trùng slug tỉnh (dùng chung /nha-thau/[slug]/)
create or replace function public.contractor_slug_guard()
returns trigger language plpgsql as $$
begin
  if exists (select 1 from public.provinces where slug = new.slug) then
    raise exception 'Slug nhà thầu "%" trùng với slug tỉnh/thành', new.slug;
  end if;
  return new;
end $$;
create trigger contractors_slug_guard before insert or update of slug on public.contractors
  for each row execute function public.contractor_slug_guard();

create table public.contractor_brands (
  contractor_id uuid not null references public.contractors(id) on delete cascade,
  brand_id uuid not null references public.brands(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (contractor_id, brand_id)
);
create index contractor_brands_brand_idx on public.contractor_brands(brand_id);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  contractor_id uuid references public.contractors(id) on delete set null,
  name text not null,
  slug text not null unique,
  province_id uuid references public.provinces(id) on delete set null,
  project_type public.customer_type,
  system_type public.system_type,
  capacity_kwp numeric(10, 2) check (capacity_kwp is null or capacity_kwp > 0),
  panel_brand text,
  inverter_brand text,
  battery_brand text,
  project_description text,
  completed_at date,
  thumbnail_url text,
  gallery jsonb not null default '[]'::jsonb,
  image_credit text,                     -- nguồn ảnh / người cấp phép
  seo_title text,
  meta_description text,
  status public.content_status not null default 'draft',
  featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index projects_contractor_idx on public.projects(contractor_id);
create index projects_province_idx on public.projects(province_id);
create index projects_status_idx on public.projects(status);

-- =====================================================================
-- CALCULATOR
-- =====================================================================
create table public.electricity_tariffs (
  id uuid primary key default gen_random_uuid(),
  version text not null unique,          -- ví dụ 2026-11
  effective_from date not null,
  legal_reference text,                  -- văn bản nguồn
  source_url text,
  vat_percent numeric(5, 2) not null,
  residential_tiers jsonb not null,      -- [{ "upTo": 100, "price": 1901 }, ..., { "upTo": null, "price": 3844 }]
  business_price numeric(10, 0) not null,     -- kinh doanh, giờ bình thường (đ/kWh, chưa VAT)
  manufacturing_price numeric(10, 0) not null,-- sản xuất, giờ bình thường (đ/kWh, chưa VAT)
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index electricity_tariffs_one_active on public.electricity_tariffs(is_active) where is_active;

create table public.calculator_configs (
  id uuid primary key default gen_random_uuid(),
  province_id uuid unique references public.provinces(id) on delete cascade, -- null = cấu hình mặc định
  peak_sun_hours numeric(4, 2) check (peak_sun_hours is null or peak_sun_hours between 1 and 8),
  performance_ratio numeric(4, 3) check (performance_ratio is null or performance_ratio between 0.5 and 0.95),
  area_per_kwp numeric(5, 2) check (area_per_kwp is null or area_per_kwp between 3 and 15),
  self_consumption_default numeric(4, 3) check (self_consumption_default is null or self_consumption_default between 0 and 1),
  default_installation_cost numeric(12, 0),     -- đ/kWp, null = chưa có số liệu (TBD)
  electricity_tariff_version text references public.electricity_tariffs(version) on update cascade,
  data_source text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index calculator_configs_one_default on public.calculator_configs((province_id is null)) where province_id is null;

create table public.calculator_assumptions (
  id uuid primary key default gen_random_uuid(),
  is_active boolean not null default true,
  -- Tỷ lệ điện dùng ban ngày theo thời gian sử dụng
  daytime_share jsonb not null,          -- { "day": 0.7, "night": 0.25, "all_day": 0.5, "unknown": 0.45 }
  -- Tỷ lệ tự dùng sản lượng mặt trời theo thời gian sử dụng (không pin)
  self_consumption jsonb not null,       -- { "day": 0.85, "night": 0.4, "all_day": 0.7, "unknown": 0.6 }
  installation_cost_by_type jsonb not null default '{}'::jsonb, -- { "on_grid": null, "hybrid": null } đ/kWp
  battery_cost_per_kwh numeric(12, 0),   -- null = TBD
  battery_round_trip_efficiency numeric(4, 3) not null default 0.9,
  battery_depth_of_discharge numeric(4, 3) not null default 0.9,
  om_percent_per_year numeric(5, 3) not null default 1.0,
  export_price numeric(10, 0) not null default 0, -- đ/kWh điện dư bán lưới
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index calculator_assumptions_one_active on public.calculator_assumptions(is_active) where is_active;

-- =====================================================================
-- LEAD
-- =====================================================================
create sequence public.lead_code_seq;

create table public.leads (
  id uuid primary key default gen_random_uuid(),
  lead_code text not null unique default (
    'DMT-' || to_char(now() at time zone 'Asia/Ho_Chi_Minh', 'YYMMDD') || '-' || lpad(nextval('public.lead_code_seq')::text, 5, '0')
  ),
  submission_id uuid not null unique,   -- chống ghi trùng khi gửi lại
  full_name text not null,
  phone text not null,
  email text,
  province_id uuid references public.provinces(id) on delete set null,
  customer_type public.customer_type,
  need text not null,
  monthly_bill numeric(14, 0),
  monthly_consumption numeric(10, 1),
  roof_area numeric(10, 1),
  system_type text,
  battery_interest text,
  estimated_capacity numeric(8, 2),
  calculator_result jsonb,
  interested_product_id uuid references public.products(id) on delete set null,
  interested_combo_id uuid references public.combos(id) on delete set null,
  interested_contractor_id uuid references public.contractors(id) on delete set null,
  message text,
  source_page text,
  source_type text not null check (source_type in ('home', 'calculator', 'product', 'combo', 'contractor', 'blog', 'consultation', 'other')),
  utm_source text,
  utm_medium text,
  utm_campaign text,
  utm_term text,
  utm_content text,
  referrer text,
  consent boolean not null check (consent),
  consent_at timestamptz not null,
  consent_text text not null,
  status public.lead_status not null default 'new',
  assigned_to uuid references public.profiles(id) on delete set null,
  notes text,
  sync_status public.sync_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index leads_status_idx on public.leads(status);
create index leads_created_idx on public.leads(created_at desc);
create index leads_province_idx on public.leads(province_id);
create index leads_source_idx on public.leads(source_type);
create index leads_assigned_idx on public.leads(assigned_to);
create index leads_phone_idx on public.leads(phone);
create index leads_sync_idx on public.leads(sync_status);

-- Sales chỉ được sửa status và notes
create or replace function public.guard_lead_update()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if public.auth_role() = 'sales' then
    if (to_jsonb(new) - 'status' - 'notes' - 'updated_at') is distinct from (to_jsonb(old) - 'status' - 'notes' - 'updated_at') then
      raise exception 'Sales chỉ được cập nhật trạng thái và ghi chú';
    end if;
  end if;
  return new;
end $$;
create trigger leads_guard before update on public.leads
  for each row execute function public.guard_lead_update();

create table public.lead_sync_logs (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads(id) on delete cascade,
  destination text not null default 'make',
  status public.sync_status not null default 'pending',
  response_code int,
  error_message text,
  attempts int not null default 0,
  next_retry_at timestamptz,
  synced_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint lead_sync_unique unique (lead_id, destination)
);
create index lead_sync_due_idx on public.lead_sync_logs(status, next_retry_at);

create table public.rate_limits (
  key text not null,
  window_start timestamptz not null,
  count int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (key, window_start)
);

-- Tăng bộ đếm nguyên tử, trả về số lần trong cửa sổ hiện tại
create or replace function public.hit_rate_limit(p_key text, p_window_seconds int)
returns int language plpgsql security definer set search_path = public as $$
declare
  w timestamptz := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  c int;
begin
  insert into public.rate_limits(key, window_start, count) values (p_key, w, 1)
  on conflict (key, window_start) do update set count = rate_limits.count + 1, updated_at = now()
  returning count into c;
  delete from public.rate_limits where window_start < now() - interval '1 day';
  return c;
end $$;
revoke all on function public.hit_rate_limit(text, int) from public, anon, authenticated;

-- ---------- updated_at triggers ----------
do $$
declare t text;
begin
  foreach t in array array[
    'provinces','profiles','site_settings','redirects','article_categories','articles','brands',
    'product_categories','products','product_compatibilities','combos','combo_items','contractors',
    'contractor_brands','projects','electricity_tariffs','calculator_configs','calculator_assumptions',
    'leads','lead_sync_logs','rate_limits'
  ] loop
    execute format('create trigger %I_updated_at before update on public.%I for each row execute function public.set_updated_at()', t, t);
  end loop;
end $$;
