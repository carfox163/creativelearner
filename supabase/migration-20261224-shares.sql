-- =============================================================
-- CreativeLearner · 金考帮「经验分享墙」板块（share_experiences）
-- 用法：Supabase 控制台 → SQL Editor → 粘贴执行一次
--
-- 设计约定（与留言板 messages / 论文 paper_comments 一致）：
--   · 浏览器只经 Netlify 函数 /api/shares-public 读写，
--     函数持 service_role key；浏览器不直连本表，RLS 全开、不暴露 anon 权限；
--   · 访客提交即可展示（status 默认 approved）；
--     若希望先审后公开，在 Netlify 环境变量加 SHARE_REQUIRE_REVIEW = "1"，
--     函数会把新记录写成 pending，再用 admin 侧改状态即可。
--
-- 用途：
--   1) 手册「💡 经验分享墙」章节同页展示，供其他老师直接参考；
--   2) 作为「🤖 问 AI」的上下文补充，让 AI 能引用访客的真实实战经验。
--
-- 隐私：ip_hash 只存散列（sha256 + 盐），用于 60 秒防刷限流，不存原始 IP；
--      联系方式 contact 属选填，访客可留空；署名 guest_name 留空即匿名。
-- =============================================================

create table if not exists public.share_experiences (
  id           bigint generated always as identity primary key,
  title        text not null,                          -- 经验标题（一句话概括）
  content      text not null,                          -- 经验正文（操作路径 / 踩坑记录）
  guest_name   text not null default '',               -- 署名，留空 = 匿名
  topic        text not null default '其他',            -- 所属环节
  contact      text,                                   -- 联系方式（选填）
  ip_hash      text not null default '',               -- IP 散列，仅用于限流
  status       text not null default 'approved' check (status in ('pending','approved','rejected')),
  created_at   timestamptz not null default now()
);

create index if not exists idx_share_exp_status_time
  on public.share_experiences(status, created_at desc);
create index if not exists idx_share_exp_ip_time
  on public.share_experiences(ip_hash, created_at desc);

-- ---------- RLS：全部经服务端函数访问，浏览器不直连 ----------
alter table public.share_experiences enable row level security;

grant usage on schema public to service_role;
grant all on public.share_experiences to service_role;

-- ---------- 自增标识列使用权限 ----------
grant usage on all sequences in schema public to service_role;

-- ---------- 自检 ----------
-- select status, count(*) from public.share_experiences group by status;
