-- 0007: Hộp thư nhắn tin (Zalo trước, sau này Messenger/Instagram/Telegram/WhatsApp) – 17/12/2026.
-- Tin nhắn do phần mềm Omni Bot (chạy trên máy chủ dự án, giữ phiên Zalo) đẩy lên qua /api/omni/*
-- bằng khóa OMNI_SYNC_SECRET. Nhân viên đọc và trả lời trong Admin › Nhắn tin; câu trả lời nằm ở
-- trạng thái "pending" cho tới khi Omni Bot lấy về và gửi qua Zalo.
-- Chỉ thêm bảng/hàm mới, không sửa dữ liệu cũ. Chạy lại an toàn.

create table if not exists public.chat_conversations (
  id uuid primary key default gen_random_uuid(),
  channel text not null default 'zalo' check (channel in ('zalo', 'messenger', 'instagram', 'telegram', 'whatsapp')),
  account_id text not null check (char_length(account_id) between 1 and 100),   -- mã bot/tài khoản trong Omni Bot
  account_name text check (char_length(account_name) <= 200),
  chat_id text not null check (char_length(chat_id) between 1 and 300),          -- mã hội thoại phía Zalo/Messenger…
  customer_name text check (char_length(customer_name) <= 200),
  customer_phone text check (char_length(customer_phone) <= 30),
  last_text text,
  last_from text check (last_from in ('customer', 'bot', 'staff')),
  last_at timestamptz not null default now(),
  unread integer not null default 0 check (unread >= 0),
  needs_reply boolean not null default false,
  bot_off boolean not null default false,   -- nhân viên tắt bot tự trả lời riêng cho khách này
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (channel, account_id, chat_id)
);
create index if not exists chat_conversations_last_at_idx on public.chat_conversations (last_at desc);
create index if not exists chat_conversations_needs_reply_idx on public.chat_conversations (needs_reply) where needs_reply;

create table if not exists public.chat_messages (
  id bigint generated always as identity primary key,
  conversation_id uuid not null references public.chat_conversations (id) on delete cascade,
  direction text not null check (direction in ('customer', 'bot', 'staff')),
  body text not null check (char_length(body) between 1 and 4000),
  sender_name text check (char_length(sender_name) <= 200),
  staff_id uuid references public.profiles (id) on delete set null,
  -- sent: đã gửi/đã nhận · pending: nhân viên vừa gõ, chờ Omni Bot · sending: Omni Bot đang gửi · failed: gửi lỗi
  status text not null default 'sent' check (status in ('sent', 'pending', 'sending', 'failed')),
  error text check (char_length(error) <= 500),
  claimed_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists chat_messages_conv_idx on public.chat_messages (conversation_id, created_at);
create index if not exists chat_messages_outbox_idx on public.chat_messages (status, created_at) where status in ('pending', 'sending');

drop trigger if exists chat_conversations_updated_at on public.chat_conversations;
create trigger chat_conversations_updated_at before update on public.chat_conversations
  for each row execute function public.set_updated_at();

-- Mỗi tin mới cập nhật dòng xem trước + cờ "cần trả lời" của hội thoại
create or replace function public.chat_after_message()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.chat_conversations set
    last_text = left(new.body, 300),
    last_from = new.direction,
    last_at = new.created_at,
    unread = case when new.direction = 'customer' then unread + 1 else 0 end,
    needs_reply = (new.direction = 'customer')
  where id = new.conversation_id;
  return new;
end $$;
revoke all on function public.chat_after_message() from public, anon, authenticated;

drop trigger if exists chat_messages_after_insert on public.chat_messages;
create trigger chat_messages_after_insert after insert on public.chat_messages
  for each row execute function public.chat_after_message();

-- Omni Bot lấy các câu trả lời đang chờ (khóa dòng, không lấy trùng khi gọi song song).
-- Tin "sending" quá 3 phút mà chưa báo kết quả → đánh dấu lỗi (không tự gửi lại để tránh gửi 2 lần).
create or replace function public.claim_chat_outbox(p_limit int default 20)
returns table (id bigint, channel text, account_id text, chat_id text, body text)
language plpgsql security definer set search_path = public as $$
begin
  update public.chat_messages m set status = 'failed', error = 'Quá thời gian chờ bot gửi'
  where m.status = 'sending' and m.claimed_at < now() - interval '3 minutes';
  return query
  with picked as (
    select m.id from public.chat_messages m
    where m.status = 'pending' and m.direction = 'staff'
    order by m.created_at
    limit greatest(1, least(p_limit, 50))
    for update skip locked
  ), upd as (
    update public.chat_messages m set status = 'sending', claimed_at = now()
    from picked where m.id = picked.id
    returning m.id, m.conversation_id, m.body, m.created_at
  )
  select upd.id, c.channel, c.account_id, c.chat_id, upd.body
  from upd join public.chat_conversations c on c.id = upd.conversation_id
  order by upd.created_at;
end $$;
-- Chỉ service role (server /api/omni) được gọi
revoke all on function public.claim_chat_outbox(int) from public, anon, authenticated;
grant execute on function public.claim_chat_outbox(int) to service_role;

-- ---------- RLS: chỉ Super Admin + Kinh doanh xem/trả lời; anon không có quyền gì ----------
alter table public.chat_conversations enable row level security;
alter table public.chat_messages enable row level security;

drop policy if exists chat_conv_read on public.chat_conversations;
create policy chat_conv_read on public.chat_conversations for select
  using (private.is_staff('{super_admin,sales}'));
drop policy if exists chat_conv_update on public.chat_conversations;
create policy chat_conv_update on public.chat_conversations for update
  using (private.is_staff('{super_admin,sales}')) with check (private.is_staff('{super_admin,sales}'));

drop policy if exists chat_msg_read on public.chat_messages;
create policy chat_msg_read on public.chat_messages for select
  using (private.is_staff('{super_admin,sales}'));
-- Nhân viên chỉ được thêm câu trả lời của CHÍNH MÌNH ở trạng thái chờ gửi
drop policy if exists chat_msg_staff_insert on public.chat_messages;
create policy chat_msg_staff_insert on public.chat_messages for insert
  with check (private.is_staff('{super_admin,sales}') and direction = 'staff' and status = 'pending' and staff_id = auth.uid());

-- Nhân viên chỉ được đổi 3 cột: bot_off, unread, needs_reply (tên/khóa hội thoại do Omni Bot quản lý)
create or replace function public.guard_chat_conversation_update()
returns trigger language plpgsql set search_path = public as $$
begin
  if current_user in ('anon', 'authenticated')
     and (to_jsonb(new) - 'bot_off' - 'unread' - 'needs_reply' - 'updated_at') is distinct from (to_jsonb(old) - 'bot_off' - 'unread' - 'needs_reply' - 'updated_at') then
    raise exception 'Chỉ được bật/tắt bot hoặc đánh dấu đã đọc';
  end if;
  return new;
end $$;
revoke all on function public.guard_chat_conversation_update() from public, anon, authenticated;
drop trigger if exists chat_conversations_guard on public.chat_conversations;
create trigger chat_conversations_guard before update on public.chat_conversations
  for each row execute function public.guard_chat_conversation_update();

comment on table public.chat_conversations is 'Hội thoại Zalo/Messenger… do Omni Bot đồng bộ lên (Admin › Nhắn tin)';
comment on table public.chat_messages is 'Tin nhắn của hội thoại; direction=staff + status=pending là câu trả lời chờ Omni Bot gửi';
