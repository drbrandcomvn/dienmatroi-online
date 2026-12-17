-- =====================================================================
-- Row Level Security
-- Nguyên tắc: anon chỉ ĐỌC dữ liệu đã xuất bản; không bảng nào cho anon ghi.
-- Lead được ghi bởi server (service role) qua /api/leads.
-- =====================================================================

alter table public.provinces enable row level security;
alter table public.profiles enable row level security;
alter table public.site_settings enable row level security;
alter table public.redirects enable row level security;
alter table public.article_categories enable row level security;
alter table public.articles enable row level security;
alter table public.brands enable row level security;
alter table public.product_categories enable row level security;
alter table public.products enable row level security;
alter table public.product_compatibilities enable row level security;
alter table public.combos enable row level security;
alter table public.combo_items enable row level security;
alter table public.contractors enable row level security;
alter table public.contractor_brands enable row level security;
alter table public.projects enable row level security;
alter table public.electricity_tariffs enable row level security;
alter table public.calculator_configs enable row level security;
alter table public.calculator_assumptions enable row level security;
alter table public.leads enable row level security;
alter table public.lead_sync_logs enable row level security;
alter table public.rate_limits enable row level security;

-- ---------- Danh mục tham chiếu: ai cũng đọc, super_admin ghi ----------
create policy provinces_read on public.provinces for select using (true);
create policy provinces_write on public.provinces for all
  using (public.is_staff('{super_admin}')) with check (public.is_staff('{super_admin}'));

-- ---------- Profiles ----------
create policy profiles_read_self on public.profiles for select
  using (id = auth.uid() or public.is_staff('{super_admin}'));
-- Super admin cần thấy danh sách staff; editor/sales chỉ thấy tên người khác để hiển thị
create policy profiles_read_staff on public.profiles for select
  using (public.is_staff('{editor,sales}'));
create policy profiles_update_self on public.profiles for update
  using (id = auth.uid() or public.is_staff('{super_admin}'))
  with check (id = auth.uid() or public.is_staff('{super_admin}'));
create policy profiles_admin_all on public.profiles for delete using (public.is_staff('{super_admin}'));

-- ---------- Cài đặt ----------
create policy settings_public_read on public.site_settings for select
  using (is_public or public.is_staff('{super_admin}'));
create policy settings_admin_write on public.site_settings for all
  using (public.is_staff('{super_admin}')) with check (public.is_staff('{super_admin}'));

create policy redirects_read on public.redirects for select using (is_active or public.is_staff('{super_admin,editor}'));
create policy redirects_write on public.redirects for all
  using (public.is_staff('{super_admin}')) with check (public.is_staff('{super_admin}'));

-- ---------- Nội dung: đọc bản đã xuất bản, editor+ ghi ----------
create policy article_categories_read on public.article_categories for select using (true);
create policy article_categories_write on public.article_categories for all
  using (public.is_staff('{super_admin,editor}')) with check (public.is_staff('{super_admin,editor}'));

create policy articles_public_read on public.articles for select
  using ((status = 'published' and published_at <= now()) or public.is_staff('{super_admin,editor,sales}'));
create policy articles_insert on public.articles for insert with check (public.is_staff('{super_admin,editor}'));
create policy articles_update on public.articles for update
  using (public.is_staff('{super_admin,editor}')) with check (public.is_staff('{super_admin,editor}'));
create policy articles_delete on public.articles for delete using (public.is_staff('{super_admin}'));

create policy brands_read on public.brands for select using (is_active or public.is_staff('{super_admin,editor,sales}'));
create policy brands_write on public.brands for all
  using (public.is_staff('{super_admin,editor}')) with check (public.is_staff('{super_admin,editor}'));

create policy product_categories_read on public.product_categories for select using (true);
create policy product_categories_write on public.product_categories for all
  using (public.is_staff('{super_admin,editor}')) with check (public.is_staff('{super_admin,editor}'));

create policy products_read on public.products for select
  using (status = 'published' or public.is_staff('{super_admin,editor,sales}'));
create policy products_insert on public.products for insert with check (public.is_staff('{super_admin,editor}'));
create policy products_update on public.products for update
  using (public.is_staff('{super_admin,editor}')) with check (public.is_staff('{super_admin,editor}'));
create policy products_delete on public.products for delete using (public.is_staff('{super_admin,editor}'));

create policy compat_read on public.product_compatibilities for select using (true);
create policy compat_write on public.product_compatibilities for all
  using (public.is_staff('{super_admin,editor}')) with check (public.is_staff('{super_admin,editor}'));

create policy combos_read on public.combos for select
  using (status = 'published' or public.is_staff('{super_admin,editor,sales}'));
create policy combos_write on public.combos for all
  using (public.is_staff('{super_admin,editor}')) with check (public.is_staff('{super_admin,editor}'));

create policy combo_items_read on public.combo_items for select using (true);
create policy combo_items_write on public.combo_items for all
  using (public.is_staff('{super_admin,editor}')) with check (public.is_staff('{super_admin,editor}'));

create policy contractors_read on public.contractors for select
  using (status = 'published' or public.is_staff('{super_admin,editor,sales}'));
create policy contractors_write on public.contractors for all
  using (public.is_staff('{super_admin,editor}')) with check (public.is_staff('{super_admin,editor}'));

create policy contractor_brands_read on public.contractor_brands for select using (true);
create policy contractor_brands_write on public.contractor_brands for all
  using (public.is_staff('{super_admin,editor}')) with check (public.is_staff('{super_admin,editor}'));

create policy projects_read on public.projects for select
  using (status = 'published' or public.is_staff('{super_admin,editor,sales}'));
create policy projects_write on public.projects for all
  using (public.is_staff('{super_admin,editor}')) with check (public.is_staff('{super_admin,editor}'));

-- ---------- Calculator: đọc công khai, super_admin ghi ----------
create policy tariffs_read on public.electricity_tariffs for select using (true);
create policy tariffs_write on public.electricity_tariffs for all
  using (public.is_staff('{super_admin}')) with check (public.is_staff('{super_admin}'));
create policy calc_configs_read on public.calculator_configs for select using (true);
create policy calc_configs_write on public.calculator_configs for all
  using (public.is_staff('{super_admin}')) with check (public.is_staff('{super_admin}'));
create policy calc_assumptions_read on public.calculator_assumptions for select using (true);
create policy calc_assumptions_write on public.calculator_assumptions for all
  using (public.is_staff('{super_admin}')) with check (public.is_staff('{super_admin}'));

-- ---------- Lead: không có policy cho anon ----------
create policy leads_admin_all on public.leads for all
  using (public.is_staff('{super_admin}')) with check (public.is_staff('{super_admin}'));
create policy leads_sales_read on public.leads for select
  using (public.is_staff('{sales}') and assigned_to = auth.uid());
create policy leads_sales_update on public.leads for update
  using (public.is_staff('{sales}') and assigned_to = auth.uid())
  with check (public.is_staff('{sales}') and assigned_to = auth.uid());

create policy lead_sync_admin on public.lead_sync_logs for all
  using (public.is_staff('{super_admin}')) with check (public.is_staff('{super_admin}'));

-- rate_limits: không policy => chỉ service role truy cập.

-- ---------- Thống kê Dashboard (không trả dữ liệu cá nhân) ----------
create or replace function public.lead_stats()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare result jsonb;
begin
  if not public.is_staff('{super_admin}') then
    raise exception 'Không có quyền';
  end if;
  select jsonb_build_object(
    'total', (select count(*) from leads),
    'today', (select count(*) from leads where created_at >= date_trunc('day', now() at time zone 'Asia/Ho_Chi_Minh') at time zone 'Asia/Ho_Chi_Minh'),
    'by_month', coalesce((select jsonb_agg(jsonb_build_object('month', m, 'count', c) order by m) from (
        select to_char(created_at at time zone 'Asia/Ho_Chi_Minh', 'YYYY-MM') m, count(*) c
        from leads where created_at > now() - interval '12 months' group by 1) s), '[]'::jsonb),
    'by_source', coalesce((select jsonb_object_agg(source_type, c) from (select source_type, count(*) c from leads group by 1) s), '{}'::jsonb),
    'by_province', coalesce((select jsonb_agg(jsonb_build_object('name', coalesce(p.name, 'Không rõ'), 'count', c) order by c desc) from (
        select province_id, count(*) c from leads group by 1 order by 2 desc limit 10) s left join provinces p on p.id = s.province_id), '[]'::jsonb),
    'by_need', coalesce((select jsonb_object_agg(need, c) from (select need, count(*) c from leads group by 1) s), '{}'::jsonb),
    'by_status', coalesce((select jsonb_object_agg(status, c) from (select status, count(*) c from leads group by 1) s), '{}'::jsonb),
    'sync', coalesce((select jsonb_object_agg(sync_status, c) from (select sync_status, count(*) c from leads group by 1) s), '{}'::jsonb)
  ) into result;
  return result;
end $$;

-- =====================================================================
-- STORAGE: bucket công khai cho ảnh & datasheet, chỉ editor+ ghi
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('public-media', 'public-media', true, 10485760,
        array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'application/pdf'])
on conflict (id) do update set public = excluded.public,
  file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create policy media_public_read on storage.objects for select using (bucket_id = 'public-media');
create policy media_editor_insert on storage.objects for insert
  with check (bucket_id = 'public-media' and public.is_staff('{super_admin,editor}'));
create policy media_editor_update on storage.objects for update
  using (bucket_id = 'public-media' and public.is_staff('{super_admin,editor}'));
create policy media_editor_delete on storage.objects for delete
  using (bucket_id = 'public-media' and public.is_staff('{super_admin,editor}'));
