-- Kiểm thử RLS. Chạy sau migration + seed trên DB test. Mỗi khối DO báo lỗi nếu quy tắc bị vi phạm.
\set ON_ERROR_STOP 1
-- Chuẩn bị 3 tài khoản
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'admin@test'),
  ('00000000-0000-0000-0000-00000000000e', 'editor@test'),
  ('00000000-0000-0000-0000-00000000000c', 'sales@test') on conflict do nothing;
update profiles set role = 'super_admin' where id = '00000000-0000-0000-0000-00000000000a';
update profiles set role = 'editor' where id = '00000000-0000-0000-0000-00000000000e';
insert into leads (submission_id, full_name, phone, need, source_type, consent, consent_at, consent_text, assigned_to)
values (gen_random_uuid(), 'Khách A', '0900000001', 'household', 'consultation', true, now(), 'test', '00000000-0000-0000-0000-00000000000c'),
       (gen_random_uuid(), 'Khách B', '0900000002', 'factory', 'calculator', true, now(), 'test', null);
update products set status = 'draft' where slug = 'mau-cap-dc-f-4mm';

-- 1. anon: không đọc Lead, không ghi bảng nào, chỉ thấy sản phẩm published
set role anon;
do $$ begin
  if (select count(*) from leads) <> 0 then raise exception 'anon đọc được leads'; end if;
  if exists (select 1 from products where status <> 'published') then raise exception 'anon thấy sản phẩm nháp'; end if;
  begin insert into leads (submission_id, full_name, phone, need, source_type, consent, consent_at, consent_text) values (gen_random_uuid(),'x','0900000000','x','other',true,now(),'x'); raise exception 'anon ghi được leads';
  exception when insufficient_privilege then null; end;
  begin insert into brands (name, slug) values ('x','x'); raise exception 'anon ghi được brands';
  exception when insufficient_privilege then null; end;
  if (select count(*) from rate_limits) <> 0 then raise exception 'anon đọc rate_limits'; end if;
end $$;
reset role;

-- 2. sales: chỉ thấy Lead được giao, chỉ sửa status/notes, không sửa cấu hình
set role authenticated; set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000c';
do $$ begin
  if (select count(*) from leads) <> 1 then raise exception 'sales thấy sai số lead: %', (select count(*) from leads); end if;
  update leads set status = 'contacted', notes = 'đã gọi';
  begin update leads set phone = '0911111111'; raise exception 'sales sửa được phone';
  exception when raise_exception then if sqlerrm like 'sales sửa%' then raise; end if; end;
  update calculator_configs set peak_sun_hours = 5;
  if exists (select 1 from calculator_configs where peak_sun_hours = 5) then raise exception 'sales sửa được cấu hình'; end if;
  begin update profiles set role = 'super_admin' where id = auth.uid(); raise exception 'sales tự nâng quyền';
  exception when raise_exception then if sqlerrm like 'sales tự%' then raise; end if; end;
end $$;
reset role;

-- 3. editor: quản lý sản phẩm, không đọc Lead
set role authenticated; set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000e';
do $$ begin
  if (select count(*) from leads) <> 0 then raise exception 'editor đọc được leads'; end if;
  insert into brands (name, slug) values ('Brand test', 'brand-test');
  if not exists (select 1 from products where status = 'draft') then raise exception 'editor không thấy nháp'; end if;
end $$;
reset role;

-- 4. super admin: thấy tất cả, gọi được lead_stats
set role authenticated; set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';
do $$ begin
  if (select count(*) from leads) <> 2 then raise exception 'admin không thấy đủ lead'; end if;
  if (lead_stats()->>'total')::int <> 2 then raise exception 'lead_stats sai'; end if;
end $$;
reset role;

-- 5. Slug nhà thầu không được trùng slug tỉnh
do $$ begin
  begin insert into contractors (company_name, slug) values ('x', 'ha-noi'); raise exception 'trùng slug tỉnh vẫn ghi được';
  exception when raise_exception then if sqlerrm like 'trùng slug%' then raise; end if; end;
end $$;

-- 6. Lead code đúng định dạng
do $$ begin
  if exists (select 1 from leads where lead_code !~ '^DMT-\d{6}-\d{5}$') then raise exception 'lead_code sai định dạng'; end if;
end $$;
-- 7. Hàm nhạy cảm không gọi trực tiếp được (0004)
do $$ begin
  if has_function_privilege('anon', 'public.lead_stats()', 'execute') then raise exception 'anon gọi được lead_stats'; end if;
  if has_function_privilege('authenticated', 'public.handle_new_user()', 'execute') then raise exception 'authenticated gọi được handle_new_user'; end if;
  if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname in ('is_staff', 'auth_role')) then
    raise exception 'hàm phân quyền còn ở schema public';
  end if;
end $$;
-- 8. Hộp thư nhắn tin (0007): chỉ super_admin + sales xem/trả lời; nhân viên không sửa được khóa hội thoại
insert into chat_conversations (channel, account_id, chat_id, customer_name) values ('zalo', 'bot1', 'chat-1', 'Khách Zalo');
insert into chat_messages (conversation_id, direction, body) select id, 'customer', 'Cho hỏi giá' from chat_conversations where chat_id = 'chat-1';
do $$ begin
  if not exists (select 1 from chat_conversations where chat_id = 'chat-1' and unread = 1 and needs_reply and last_from = 'customer') then raise exception 'trigger chat_after_message sai'; end if;
end $$;
set request.jwt.claim.sub = ''; set role anon;
do $$ begin
  if (select count(*) from chat_conversations) <> 0 or (select count(*) from chat_messages) <> 0 then raise exception 'anon đọc được hộp thư'; end if;
  begin insert into chat_messages (conversation_id, direction, body, status) select gen_random_uuid(), 'staff', 'x', 'pending'; raise exception 'anon ghi được chat_messages';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
set role authenticated; set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000e';
do $$ begin
  if (select count(*) from chat_conversations) <> 0 then raise exception 'editor thấy hộp thư'; end if;
end $$;
reset role;
set role authenticated; set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000c';
do $$ declare cid uuid; begin
  select id into cid from chat_conversations where chat_id = 'chat-1';
  if cid is null then raise exception 'sales không thấy hội thoại'; end if;
  insert into chat_messages (conversation_id, direction, body, status, staff_id) values (cid, 'staff', 'Dạ em gửi giá ạ', 'pending', auth.uid());
  begin insert into chat_messages (conversation_id, direction, body, status, staff_id) values (cid, 'customer', 'giả mạo', 'sent', auth.uid()); raise exception 'sales giả tin khách';
  exception when insufficient_privilege then null; end;
  begin insert into chat_messages (conversation_id, direction, body, status, staff_id) values (cid, 'staff', 'x', 'pending', '00000000-0000-0000-0000-00000000000a'); raise exception 'sales gửi tin đứng tên người khác';
  exception when insufficient_privilege then null; end;
  update chat_conversations set bot_off = true where id = cid;
  begin update chat_conversations set chat_id = 'khac' where id = cid; raise exception 'sales sửa được chat_id';
  exception when raise_exception then if sqlerrm like 'sales sửa%' then raise; end if; end;
  if not exists (select 1 from chat_conversations where id = cid and bot_off and not needs_reply and last_from = 'staff') then raise exception 'cập nhật hội thoại sau khi trả lời sai'; end if;
  begin perform public.claim_chat_outbox(5); raise exception 'authenticated gọi được claim_chat_outbox';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
set role service_role;
do $$ begin
  if (select count(*) from public.claim_chat_outbox(5)) <> 1 then raise exception 'claim_chat_outbox không lấy được tin chờ'; end if;
  if (select count(*) from public.claim_chat_outbox(5)) <> 0 then raise exception 'claim_chat_outbox lấy trùng'; end if;
  if not exists (select 1 from chat_messages where direction = 'staff' and status = 'sending') then raise exception 'tin chưa chuyển sang sending'; end if;
end $$;
reset role;
select 'RLS OK' as result;
