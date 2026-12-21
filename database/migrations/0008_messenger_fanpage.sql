-- 0008: Messenger Fanpage qua app Meta riêng (API chính thức) – 21/12/2026.
-- Tin Fanpage vào cùng hộp thư với Zalo: chat_conversations.channel = 'messenger', account_id = 'page:<Page ID>'.
-- Câu trả lời nhân viên cho các hội thoại này do web gửi qua Graph API (/api/meta/send/), KHÔNG qua Omni Bot.
-- Chỉ thêm cột/hàm, không sửa dữ liệu cũ. Chạy lại an toàn.

-- Mã tin phía nền tảng (Messenger mid) để không ghi trùng khi Meta gửi lại webhook
alter table public.chat_messages add column if not exists external_id text check (char_length(external_id) <= 300);
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'chat_messages_conv_external_key') then
    alter table public.chat_messages add constraint chat_messages_conv_external_key unique (conversation_id, external_id);
  end if;
end $$;

-- Omni Bot không lấy câu trả lời của hội thoại Fanpage (web tự gửi qua API chính thức)
create or replace function public.claim_chat_outbox(p_limit int default 20)
returns table (id bigint, channel text, account_id text, chat_id text, body text)
language plpgsql security definer set search_path = public as $$
begin
  update public.chat_messages m set status = 'failed', error = 'Quá thời gian chờ bot gửi'
  where m.status = 'sending' and m.claimed_at < now() - interval '3 minutes';
  return query
  with picked as (
    select m.id from public.chat_messages m
    join public.chat_conversations c0 on c0.id = m.conversation_id
    where m.status = 'pending' and m.direction = 'staff' and c0.account_id not like 'page:%'
    order by m.created_at
    limit greatest(1, least(p_limit, 50))
    for update of m skip locked
  ), upd as (
    update public.chat_messages m set status = 'sending', claimed_at = now()
    from picked where m.id = picked.id
    returning m.id, m.conversation_id, m.body, m.created_at
  )
  select upd.id, c.channel, c.account_id, c.chat_id, upd.body
  from upd join public.chat_conversations c on c.id = upd.conversation_id
  order by upd.created_at;
end $$;
revoke all on function public.claim_chat_outbox(int) from public, anon, authenticated;
grant execute on function public.claim_chat_outbox(int) to service_role;

-- Có câu trả lời mới cho khách Fanpage → báo web gửi ngay (pg_net, bất đồng bộ sau khi ghi xong)
create extension if not exists pg_net;

create or replace function public.chat_meta_send_notify()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.direction = 'staff' and new.status = 'pending' and exists (
    select 1 from public.chat_conversations c where c.id = new.conversation_id and c.account_id like 'page:%'
  ) then
    perform net.http_post(
      url := 'https://dienmatroi.online/api/meta/send/',
      body := jsonb_build_object('id', new.id),
      headers := '{"Content-Type": "application/json"}'::jsonb,
      timeout_milliseconds := 15000
    );
  end if;
  return new;
end $$;
revoke all on function public.chat_meta_send_notify() from public, anon, authenticated;

drop trigger if exists chat_messages_meta_send on public.chat_messages;
create trigger chat_messages_meta_send after insert on public.chat_messages
  for each row execute function public.chat_meta_send_notify();
