-- 0005: liên kết Zalo do chủ dự án cung cấp (17/12/2026). Chưa có Zalo OA: chỉ dùng liên kết chat,
-- không tự động gửi tin qua tài khoản cá nhân. Có thể sửa trong Admin > Cài đặt hệ thống > organization.
update public.site_settings
set value = jsonb_set(value, '{zaloUrl}', to_jsonb('https://zalo.me/0906191514'::text), true)
where key = 'organization';
