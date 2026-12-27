-- =============================================================
-- 2026-12-27 第二批全面整改（幂等，可重复执行）
--   1) 作业 / 考试整卷隔离：撤销 authenticated 对 homework 的表级 SELECT，防绕过函数泄题
--   2) 后台可配置项：app_settings（term_end_at = 本学期期末，未配置 = 不过期）
--   3) 教师自建试题库：qb_custom_papers（后台 QB 文件夹，不写公开 GitHub 仓库）
-- 执行顺序：migration-20261227-fix-rls.sql → 本文件
-- =============================================================

-- ---------- 1) homework 整卷与答案隔离 ----------
-- 学生端经 /api/homework?action=get 读取本班试卷，服务端已删除 answer / explain。
-- 表级 SELECT 一旦对 authenticated 开放，任何人可直连 PostgREST 拉走全站整卷与答案。
drop policy if exists "homework_read" on public.homework;
revoke select on public.homework from anon, authenticated;
grant select on public.homework to service_role;

-- ---------- 2) 后台可配置项 ----------
create table if not exists public.app_settings (
  key         text primary key,
  value       jsonb not null default 'null'::jsonb,
  updated_by  text,
  updated_at  timestamptz not null default now()
);
alter table public.app_settings enable row level security;
revoke all on public.app_settings from anon, authenticated;
revoke truncate on public.app_settings from anon, authenticated;
grant select, insert, update, delete on public.app_settings to service_role;
insert into public.app_settings (key, value) values ('term_end_at', 'null'::jsonb)
  on conflict (key) do nothing;

-- ---------- 3) 教师自建试题库（后台 QB 文件夹） ----------
create table if not exists public.qb_custom_papers (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  owner_id    uuid not null,
  owner_name  text not null default '',
  class_name  text not null default '',
  paper_json  jsonb not null,
  shared      boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists qb_custom_papers_owner_idx on public.qb_custom_papers (owner_id, created_at desc);
create index if not exists qb_custom_papers_shared_idx on public.qb_custom_papers (shared, created_at desc);
alter table public.qb_custom_papers enable row level security;
revoke all on public.qb_custom_papers from anon, authenticated;
revoke truncate on public.qb_custom_papers from anon, authenticated;
grant select, insert, update, delete on public.qb_custom_papers to service_role;

notify pgrst, 'reload schema';

comment on table public.app_settings is '后台可配置项（term_end_at：学期结束日期，未配置时作业不自动到期）';
comment on table public.qb_custom_papers is '教师自建试题库（后台 QB 文件夹，shared=true 可供其他教师查看复用，署名「xx教师自建试题」）';
