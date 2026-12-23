-- 0009: Fanpage qua Pancake (pages.fm) – 23/12/2026.
-- Hội thoại Pancake: chat_conversations.account_id = 'pancake:<page_id>', chat_id = ID hội thoại Pancake.
-- Câu trả lời nhân viên cho các hội thoại này do web gửi qua Public API Pancake (/api/pancake/send/), KHÔNG qua Omni Bot.
-- Chỉ sửa hàm/trigger, không sửa dữ liệu. Chạy lại an toàn.

-- Omni Bot bỏ qua hội thoại Fanpage (app Meta riêng hoặc Pancake)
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
    where m.status = 'pending' and m.direction = 'staff'
      and c0.account_id not like 'page:%' and c0.account_id not like 'pancake:%'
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

-- Có câu trả lời mới cho khách Fanpage → báo web gửi ngay (app Meta: /api/meta/send/, Pancake: /api/pancake/send/)
create or replace function public.chat_meta_send_notify()
returns trigger language plpgsql security definer set search_path = public as $$
declare acc text;
begin
  if new.direction = 'staff' and new.status = 'pending' then
    select c.account_id into acc from public.chat_conversations c where c.id = new.conversation_id;
    if acc like 'page:%' or acc like 'pancake:%' then
      perform net.http_post(
        url := case when acc like 'pancake:%' then 'https://dienmatroi.online/api/pancake/send/' else 'https://dienmatroi.online/api/meta/send/' end,
        body := jsonb_build_object('id', new.id),
        headers := '{"Content-Type": "application/json"}'::jsonb,
        timeout_milliseconds := 15000
      );
    end if;
  end if;
  return new;
end $$;
revoke all on function public.chat_meta_send_notify() from public, anon, authenticated;
