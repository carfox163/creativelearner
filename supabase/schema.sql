-- =============================================================
-- CreativeLearner · Supabase 数据库初始化脚本
-- 用法：Supabase 控制台 → SQL Editor → 粘贴执行一次
--
-- 分层约定：
--   · 学生侧：浏览器持 anon/public key，靠 RLS 只能读写本人记录；
--   · 管理员后台：浏览器 → Netlify 函数（持 service_role key）→ Supabase，
--     service_role key 只放 Netlify 环境变量，绝不下发到前端；
--   · 因此本脚本只配置“本人”策略，管理员访问不走浏览器直连 RLS。
-- =============================================================

-- 1. 档案表（关联 Supabase Auth 用户）
create table if not exists public.profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  student_no    text unique not null,          -- 账号标识（学号/工号/手机号/邮箱）
  real_name     text not null default '',      -- 实名（必填展示）
  nickname      text,                          -- 昵称（可选称呼，留空显示实名）
  class_name    text,                           -- 班级（可选）
  phone         text not null default '',      -- 手机（必填）
  email         text not null default '',      -- 邮箱（必填）
  qq            text not null default '',      -- QQ（选填）
  role          text not null default 'student' check (role in ('student','admin')),
  created_at    timestamptz not null default now(),
  last_login_at timestamptz
);

-- 2. 统一学习记录表（jsonb 宽表，原样承接各工具本地数组/对象）
create table if not exists public.activity_records (
  id           bigint generated always as identity primary key,
  user_id      uuid not null references public.profiles(id) on delete cascade,
  tool         text not null,                   -- 工具标识：reading/vocab/quiz/...
  action       text not null default 'record',  -- 记录类型
  score        numeric,                          -- 主指标（如正确率 / WPM），便于排序导出
  duration_sec integer,                          -- 用时（秒）
  payload      jsonb not null default '{}'::jsonb,
  created_at   timestamptz not null default now()
);
create index if not exists idx_activity_user_tool_time
  on public.activity_records(user_id, tool, created_at desc);
create index if not exists idx_activity_tool_time
  on public.activity_records(tool, created_at desc);

-- 3. 浏览 / 时长埋点表
create table if not exists public.session_stats (
  id           bigint generated always as identity primary key,
  user_id      uuid not null references public.profiles(id) on delete cascade,
  tool         text not null,
  duration_sec integer not null default 0,
  visited_at   timestamptz not null default now()
);
create index if not exists idx_session_user_time
  on public.session_stats(user_id, visited_at desc);

-- ---------- 开启 RLS：仅本人可读写自己的记录 ----------
alter table public.profiles enable row level security;
alter table public.activity_records enable row level security;
alter table public.session_stats enable row level security;

-- profiles：本人可读、仅可改昵称/班级（学号、角色等敏感列由服务端与迁移 fix-rls 守卫）
drop policy if exists "profiles_self_read" on public.profiles;
create policy "profiles_self_read" on public.profiles for select using (auth.uid() = id);
drop policy if exists "profiles_self_update" on public.profiles;
create policy "profiles_self_update" on public.profiles
  for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

-- activity_records：本人增删改查
drop policy if exists "activity_self_read" on public.activity_records;
create policy "activity_self_read" on public.activity_records for select using (auth.uid() = user_id);
drop policy if exists "activity_self_insert" on public.activity_records;
create policy "activity_self_insert" on public.activity_records for insert with check (auth.uid() = user_id);
drop policy if exists "activity_self_update" on public.activity_records;
create policy "activity_self_update" on public.activity_records for update using (auth.uid() = user_id);
drop policy if exists "activity_self_delete" on public.activity_records;
create policy "activity_self_delete" on public.activity_records for delete using (auth.uid() = user_id);

-- session_stats：本人增删查
drop policy if exists "session_self_read" on public.session_stats;
create policy "session_self_read" on public.session_stats for select using (auth.uid() = user_id);
drop policy if exists "session_self_insert" on public.session_stats;
create policy "session_self_insert" on public.session_stats for insert with check (auth.uid() = user_id);
drop policy if exists "session_self_delete" on public.session_stats;
create policy "session_self_delete" on public.session_stats for delete using (auth.uid() = user_id);

-- ---------- 注册后自动建档（从 Auth 元数据取学号 / 昵称 / 班级） ----------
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

-- ---------- 提升管理员（注册成功后手动执行，学号换成你自己的） ----------
-- update public.profiles set role = 'admin' where student_no = '你的学号';

-- 4. 留言表（访客提交待审，approved 后才对外公开）
create table if not exists public.messages (
  id           bigint generated always as identity primary key,
  guest_name   text not null,                 -- 昵称
  content      text not null,                 -- 留言内容
  contact      text,                          -- 可选联系方式
  status       text not null default 'pending' check (status in ('pending','approved','rejected')),
  approved_at  timestamptz,
  moderated_by text,
  created_at   timestamptz not null default now()
);
create index if not exists idx_messages_status_time
  on public.messages(status, created_at desc);

alter table public.messages enable row level security;

-- 访客：可提交留言；只能读到已公开（approved）的留言
drop policy if exists "messages_public_read" on public.messages;
create policy "messages_public_read" on public.messages
  for select using (status = 'approved');
drop policy if exists "messages_public_insert" on public.messages;
create policy "messages_public_insert" on public.messages
  for insert with check (status = 'pending');

-- 管理员的审核 / 删除不走浏览器直连 RLS，统一由 Netlify 函数持 service_role key 处理，
-- service_role key 只放在 Netlify 环境变量，绝不下发到前端。

-- ---------- 基础表权限授权（RLS 策略之上仍需授予 DML 权限） ----------
grant usage on schema public to anon, authenticated, service_role;

grant select on public.profiles to anon, authenticated, service_role;
grant update (nickname, class_name) on public.profiles to authenticated;
grant insert, update, delete on public.profiles to service_role;
grant select, insert, update, delete on public.activity_records    to anon, authenticated, service_role;
grant select, insert, update, delete on public.session_stats        to anon, authenticated, service_role;
grant select, insert, update, delete on public.messages             to anon, authenticated, service_role;

-- 自增标识列的使用权限（identity / sequence）
grant usage on all sequences in schema public to anon, authenticated, service_role;

-- ---------- 管理员分权（站主人 / 二级老师） ----------
-- 站主人口令复用 Netlify 环境变量 ADMIN_PASS，不入库；
-- 二级老师口令存入 public.admins，绑定管辖班级，仅 Netlify 函数持 service_role 访问。
create table if not exists public.admins (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  pass          text not null,
  scope_classes text[] not null default '{}',
  active        boolean not null default true,
  created_at    timestamptz not null default now(),
  last_login_at timestamptz
);

alter table public.profiles add column if not exists banned boolean not null default false;
alter table public.profiles add column if not exists banned_reason text;

alter table public.admins enable row level security;

grant select, insert, update, delete on public.admins to service_role;
create index if not exists idx_profiles_class on public.profiles(class_name);

-- 手机 / 邮箱部分唯一索引（空串不查重）
create unique index if not exists idx_profiles_phone_unique
  on public.profiles (lower(phone)) where phone <> '';
create unique index if not exists idx_profiles_email_unique
  on public.profiles (lower(email)) where email <> '';

