-- 0000: extension dùng chung (đã áp dụng trên Supabase trước 0001). Chạy lại an toàn.
create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;
