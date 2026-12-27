-- =============================================================
-- 2026-12-27 账号体系升级：统一 Supabase Auth + 三级角色
--
-- 背景：
--   · 旧方案 admins 表存明文口令（name/pass），老师不是 Auth 用户，
--     登录页走 auth 必然失败；口令存 localStorage 也不安全。
--   · 线上 profiles 缺 real_name 列，而 handle_new_user() 仍在写 real_name；
--     nickname 又是 NOT NULL 且无默认值 —— 新注册（/auth/v1/admin/users）
--     必然 23502 报错，自助注册实际不可用。
--   · 旧约束 profiles_role_check 只允许 ('student','admin')，与 owner/teacher 冲突。
--
-- 本迁移：
--   1) profiles 补齐 real_name / scope_classes，nickname 给默认值；
--   2) role 收敛为 owner(一级管理员/站主人) | teacher(二级老师) | student(普通用户)；
--   3) 重写 handle_new_user()，只写真实存在的列，并支持 metadata 里的 role / scope_classes；
--   4) 清空 admins 明文口令表（账号改为 Auth 托管密码，由站主人后台重建）。
-- 幂等：可重复执行。
-- =============================================================

-- 1) 补列 / 补默认值
alter table public.profiles add column if not exists real_name text not null default '';
alter table public.profiles add column if not exists scope_classes text[] not null default '{}';
alter table public.profiles alter column nickname set default '';

-- 2) 收敛角色取值（旧约束是 ('student','admin')，必须删掉重建）
update public.profiles
   set role = 'student'
 where role is null or role not in ('owner', 'teacher', 'student');
alter table public.profiles alter column role set default 'student';
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles
  add constraint profiles_role_check check (role in ('owner', 'teacher', 'student'));

-- 3) 注册触发器：写入真实存在的列
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles
    (id, student_no, real_name, nickname, class_name, phone, email, qq, role, scope_classes)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data->>'student_no', ''), split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data->>'real_name', ''),
    coalesce(nullif(new.raw_user_meta_data->>'nickname', ''), new.raw_user_meta_data->>'real_name', ''),
    nullif(new.raw_user_meta_data->>'class_name', ''),
    coalesce(new.raw_user_meta_data->>'phone', ''),
    coalesce(new.raw_user_meta_data->>'email', ''),
    coalesce(new.raw_user_meta_data->>'qq', ''),
    case
      when new.raw_user_meta_data->>'role' in ('owner', 'teacher') then new.raw_user_meta_data->>'role'
      else 'student'
    end,
    coalesce(
      array(select jsonb_array_elements_text(coalesce(new.raw_user_meta_data->'scope_classes', '[]'::jsonb))),
      '{}'::text[]
    )
  );
  return new;
end;
$$;

-- 4) 账号唯一（登录标识不区分大小写）
create unique index if not exists profiles_student_no_key
  on public.profiles (lower(student_no));

-- 5) 清空明文口令表：账号体系改为 Auth 托管，旧行不再使用
delete from public.admins;

comment on column public.profiles.role is '角色：owner=一级管理员(站主人，最高权限)｜teacher=二级老师｜student=普通用户(学生)';
comment on column public.profiles.scope_classes is '老师管辖班级；空数组=不限班级';
comment on table public.admins is '历史遗留：旧版明文口令表，2026-12-27 起停用并清空，账号统一走 Supabase Auth + profiles.role';
