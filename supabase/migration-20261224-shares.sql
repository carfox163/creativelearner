-- =============================================================
-- CreativeLearner · 金考帮「经验分享墙」增强版 v2
-- 对应 6 条建议：采纳闭环 / AI 冲突检测 / Markdown 导出 / 投票+质量分 / 章节引用
-- 用法：Supabase 控制台 → SQL Editor → 粘贴执行一次（可重复执行，幂等）
-- =============================================================

-- ---------- 1) 分享主表：新增采纳 / 质量分 / 章节引用 / 草稿字段 ----------
create table if not exists public.share_experiences (
  id           bigint generated always as identity primary key,
  title        text not null,
  content      text not null,
  guest_name   text not null default '',
  topic        text not null default '其他',
  contact      text,
  ip_hash      text not null default '',
  status       text not null default 'approved' check (status in ('pending','approved','rejected')),
  created_at   timestamptz not null default now()
);

alter table public.share_experiences add column if not exists chapter_ref  text not null default '';
alter table public.share_experiences add column if not exists chapter_title text not null default '';
alter table public.share_experiences add column if not exists vote_up        integer not null default 0;
alter table public.share_experiences add column if not exists quality_score  integer not null default 0;
alter table public.share_experiences add column if not exists quality_note   text not null default '';
alter table public.share_experiences add column if not exists adopted        boolean not null default false;
alter table public.share_experiences add column if not exists adopted_at     timestamptz;
alter table public.share_experiences add column if not exists conflict_flag  boolean not null default false;
alter table public.share_experiences add column if not exists conflict_note  text not null default '';
alter table public.share_experiences add column if not exists draft_action    text not null default '';
alter table public.share_experiences add column if not exists draft_title     text not null default '';
alter table public.share_experiences add column if not exists draft_html      text not null default '';
alter table public.share_experiences add column if not exists draft_target    text not null default '';

create index if not exists idx_share_exp_status_time
  on public.share_experiences(status, created_at desc);
create index if not exists idx_share_exp_ip_time
  on public.share_experiences(ip_hash, created_at desc);
create index if not exists idx_share_exp_vote
  on public.share_experiences(vote_up desc, created_at desc);

-- ---------- 2) 投票明细表：每 IP 对每条分享只能投一票 ----------
create table if not exists public.share_votes (
  id         bigint generated always as identity primary key,
  share_id   bigint not null references public.share_experiences(id) on delete cascade,
  ip_hash    text   not null,
  created_at timestamptz not null default now(),
  unique (share_id, ip_hash)
);
create index if not exists idx_share_votes_share on public.share_votes(share_id);

-- ---------- RLS ----------
alter table public.share_experiences enable row level security;
alter table public.share_votes enable row level security;

grant usage on schema public to service_role;
grant all on public.share_experiences to service_role;
grant all on public.share_votes to service_role;
grant usage on all sequences in schema public to service_role;

-- ---------- 自检 ----------
-- select count(*) from public.share_experiences;
-- select count(*) from public.share_votes;
