-- 0004: siết bảo mật theo Supabase Security Advisor
-- 1) Hàm phân quyền (auth_role, is_staff) chuyển sang schema `private` (PostgREST không expose),
--    nên không gọi được qua /rest/v1/rpc. Policy RLS tham chiếu hàm theo OID nên vẫn hoạt động.
-- 2) Hàm trigger không cho anon/authenticated gọi trực tiếp.
-- 3) Cố định search_path cho mọi hàm.
-- Không chứa lệnh drop/delete; chạy lại an toàn (idempotent) trừ bước "set schema" đã chạy.

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated, service_role;

do $$
begin
  if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = 'auth_role') then
    alter function public.auth_role() set schema private;
  end if;
  if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = 'is_staff') then
    alter function public.is_staff(public.app_role[]) set schema private;
  end if;
end $$;

-- Thân hàm tham chiếu schema mới
create or replace function private.is_staff(roles public.app_role[])
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(private.auth_role() = any(roles), false)
$$;

revoke all on function private.auth_role() from public;
revoke all on function private.is_staff(public.app_role[]) from public;
-- Policy RLS được đánh giá với quyền của người gọi nên anon/authenticated cần EXECUTE
grant execute on function private.auth_role() to anon, authenticated, service_role;
grant execute on function private.is_staff(public.app_role[]) to anon, authenticated, service_role;

create or replace function public.guard_profile_update()
returns trigger language plpgsql set search_path = public as $$
begin
  if current_user in ('anon', 'authenticated')
     and private.auth_role() is distinct from 'super_admin'
     and (new.role is distinct from old.role or new.is_active is distinct from old.is_active) then
    raise exception 'Chỉ Super Admin được đổi vai trò hoặc trạng thái tài khoản';
  end if;
  return new;
end $$;

create or replace function public.guard_lead_update()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if private.auth_role() = 'sales' then
    if (to_jsonb(new) - 'status' - 'notes' - 'updated_at') is distinct from (to_jsonb(old) - 'status' - 'notes' - 'updated_at') then
      raise exception 'Sales chỉ được cập nhật trạng thái và ghi chú';
    end if;
  end if;
  return new;
end $$;

create or replace function public.lead_stats()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare result jsonb;
begin
  if not private.is_staff('{super_admin}') then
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
revoke all on function public.lead_stats() from public, anon;
grant execute on function public.lead_stats() to authenticated;

alter function public.set_updated_at() set search_path = public;
alter function public.contractor_slug_guard() set search_path = public;

-- Hàm trigger: không cần quyền EXECUTE của người dùng khi trigger chạy
revoke all on function public.set_updated_at() from public, anon, authenticated;
revoke all on function public.contractor_slug_guard() from public, anon, authenticated;
revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.guard_profile_update() from public, anon, authenticated;
revoke all on function public.guard_lead_update() from public, anon, authenticated;
