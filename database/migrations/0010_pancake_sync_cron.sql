-- 0010: Lịch đồng bộ Fanpage từ Pancake – 23/12/2026.
-- Mỗi phút pg_cron gọi /api/pancake/backfill/ qua pg_net:
--   1) Chưa xong lịch sử: kéo lô 30 hội thoại cũ tiếp theo (theo cursor), tới khi hết.
--   2) Xong lịch sử: hỏi tin mới (mode=poll) – thay cho webhook (gói Pancake chưa có suất webhook).
-- Khoá gọi API lấy từ Vault (tên 'pancake_webhook_key'), không ghi trong mã.
-- Cần trước: vault.create_secret('<PANCAKE_WEBHOOK_KEY>', 'pancake_webhook_key').

create extension if not exists pg_cron;
create schema if not exists private;

create table if not exists private.pancake_sync_state (
  id int primary key default 1 check (id = 1),
  cursor text,
  history_done boolean not null default false,
  last_request bigint,
  last_mode text,
  batches int not null default 0,
  conversations int not null default 0,
  messages int not null default 0,
  last_error text,
  updated_at timestamptz not null default now()
);
insert into private.pancake_sync_state (id) values (1) on conflict do nothing;
revoke all on private.pancake_sync_state from public, anon, authenticated;

create or replace function private.pancake_sync_tick()
returns void language plpgsql security definer set search_path = public, private as $$
declare
  st private.pancake_sync_state;
  resp record;
  body jsonb;
  k text;
  url text;
  req bigint;
begin
  select * into st from private.pancake_sync_state where id = 1 for update;
  -- Đọc kết quả lần gọi trước
  if st.last_request is not null then
    select status_code, content, timed_out, error_msg into resp from net._http_response where id = st.last_request;
    if not found then
      if st.updated_at > now() - interval '6 minutes' then return; end if;   -- còn đang chạy
    else
      begin body := resp.content::jsonb; exception when others then body := null; end;
      if resp.status_code = 200 and body ? 'ok' then
        update private.pancake_sync_state set
          batches = batches + 1,
          conversations = conversations + coalesce((body->>'conversations')::int, 0),
          messages = messages + coalesce((body->>'messages')::int, 0),
          cursor = case when st.last_mode = 'history' then body->>'cursor' else cursor end,
          history_done = case when st.last_mode = 'history' and (body->>'cursor') is null then true else history_done end,
          last_error = nullif(body->>'errors', '[]')
        where id = 1;
      else
        update private.pancake_sync_state set last_error = left(coalesce(resp.error_msg, resp.content::text, 'HTTP ' || resp.status_code), 500) where id = 1;
      end if;
    end if;
    select * into st from private.pancake_sync_state where id = 1;
  end if;

  select decrypted_secret into k from vault.decrypted_secrets where name = 'pancake_webhook_key' limit 1;
  if k is null then return; end if;
  url := 'https://dienmatroi.online/api/pancake/backfill/?key=' || k;
  if st.history_done then
    url := url || '&mode=poll&limit=15';
  else
    url := url || '&limit=30' || coalesce('&cursor=' || st.cursor, '');
  end if;
  req := net.http_get(url := url, timeout_milliseconds := 290000);   -- gọi 1 lần rồi mới ghi (tránh gọi trùng)
  update private.pancake_sync_state set
    last_request = req,
    last_mode = case when st.history_done then 'poll' else 'history' end,
    updated_at = now()
  where id = 1;
end $$;
revoke all on function private.pancake_sync_tick() from public, anon, authenticated;

select cron.unschedule(jobid) from cron.job where jobname = 'pancake-sync';
select cron.schedule('pancake-sync', '* * * * *', $$select private.pancake_sync_tick()$$);
