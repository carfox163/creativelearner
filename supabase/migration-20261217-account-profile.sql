-- =============================================================
-- CreativeLearner · 账号资料字段扩展（账号标识 / 实名 / 手机 / 邮箱 / 昵称 / QQ）
-- 用法：Supabase 控制台 → SQL Editor → 粘贴执行一次（幂等，可重复执行）
--
-- 口径：
--   · 登录账号（学号/工号/手机号/邮箱均可）沿用底层 profiles.student_no 唯一键，
--     课堂关联（cl_members / cl_checkins / cl_scores 等）继续按该键，不另迁表；
--   · 实名姓名 real_name 既有；昵称 nickname 选填，留空时前端用实名展示；
--   · 新增 phone（手机，必填）、email（邮箱，必填）、qq（QQ，选填）；
--   · 手机、邮箱做部分唯一索引：空串不参与唯一约束，老账号留空互不冲突；
--   · 存量老账号不强制补填，新字段留空即可继续使用。
-- =============================================================

-- 1. 新增资料列
alter table public.profiles add column if not exists phone text not null default '';
alter table public.profiles add column if not exists email text not null default '';
alter table public.profiles add column if not exists qq   text not null default '';

-- 2. 手机 / 邮箱部分唯一索引（空串不查重）
drop index if not exists idx_profiles_phone_unique;
create unique index if not exists idx_profiles_phone_unique
  on public.profiles (lower(phone)) where phone <> '';

drop index if not exists idx_profiles_email_unique;
create unique index if not exists idx_profiles_email_unique
  on public.profiles (lower(email)) where email <> '';

-- 3. 重建建档触发器：从 Auth 元数据取账号 / 实名 / 昵称 / 班级 / 手机 / 邮箱 / QQ
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, student_no, real_name, nickname, class_name, phone, email, qq, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'student_no', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data->>'real_name', ''),
    nullif(new.raw_user_meta_data->>'nickname', ''),
    new.raw_user_meta_data->>'class_name',
    coalesce(new.raw_user_meta_data->>'phone', ''),
    coalesce(new.raw_user_meta_data->>'email', ''),
    coalesce(new.raw_user_meta_data->>'qq', ''),
    'student'
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
