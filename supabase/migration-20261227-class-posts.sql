-- =============================================================
-- 班级公告 / 讨论板（2026-12-27）
-- 用途：教师账户在本班发布通知 / 公告、维护讨论板；学生登录后读本班内容并发起讨论。
-- 读写都经服务端函数（service_role），前端不直连；此处只开最小 RLS：
--   · anon / authenticated 可读（班级讨论本就面向本班公开，页面按班级过滤）
--   · 写操作一律走 /api/users-admin（教师）与 /api/class-public（登录发言）
-- =============================================================

create table if not exists public.class_posts (
  id uuid primary key default gen_random_uuid(),
  class_name text not null,
  kind text not null default 'notice' check (kind in ('notice','announcement','discussion')),
  title text,
  content text not null,
  author_id uuid,
  author_name text,
  author_role text default 'teacher',
  pinned boolean not null default false,
  reply_count int not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists class_posts_class_idx on public.class_posts (class_name, created_at desc);
create index if not exists class_posts_kind_idx on public.class_posts (kind);

alter table public.class_posts enable row level security;

drop policy if exists "class_posts_read" on public.class_posts;
create policy "class_posts_read" on public.class_posts
  for select to anon, authenticated using (true);

-- 写权限不开放给前端：全部经服务端 service_role（绕过 RLS）执行
comment on table public.class_posts is '班级通知/公告/讨论板（教师与站主人后台发布，学生在登录后本班讨论）';
