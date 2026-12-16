-- =============================================================
-- CreativeLearner · 科研成果论文板块 · 在线投稿通道（投稿人 / AI 初审 / 人工复核）
-- 用法：Supabase 控制台 → SQL Editor → 粘贴执行一次（幂等，可重复执行）
--
-- 流程（与现有 pending/approved/rejected 闸门衔接）：
--   1. 登录用户投稿：写入一条 status='pending'、ai_status='reviewing' 的条目；
--   2. 服务端调 AI 初审：
--        通过 → ai_status='approved'，status 仍为 'pending'（待人工复核）；
--        驳回 → ai_status='rejected'，status='rejected'，ai_feedback 记理由；
--   3. 管理员在后台人工复核：通过 → status='approved' 上线；驳回 → status='rejected'。
--   既有手工条目（无投稿人）新字段留空，不受影响。
-- =============================================================

-- 1. 投稿人信息（仅后台可见，不公开展示）
alter table public.papers add column if not exists author_id    uuid references auth.users(id) on delete set null;
alter table public.papers add column if not exists author_name  text not null default '';   -- 署名昵称
alter table public.papers add column if not exists org         text not null default '';   -- 单位（后台可见）
alter table public.papers add column if not exists contact     text not null default '';   -- 邮箱 / 微信（后台可见）

-- 2. AI 初审结论与人工复核留痕
alter table public.papers add column if not exists ai_status    text not null default 'reviewing'
  check (ai_status in ('reviewing','approved','rejected'));
alter table public.papers add column if not exists ai_score     numeric(5,2);              -- AI 评分 0–100，可空
alter table public.papers add column if not exists ai_feedback  text not null default '';   -- AI 点评 / 驳回理由
alter table public.papers add column if not exists reviewer    text;                       -- 人工复核人
alter table public.papers add column if not exists reviewed_at timestamptz;                -- 人工复核时间

-- 3. 索引：按投稿人查本人投稿、按待复核状态排队
create index if not exists idx_papers_author on public.papers(author_id);
create index if not exists idx_papers_review on public.papers(status, ai_status, sort, id);

-- 既有手工条目：AI 状态置为已通过（跳过 AI 初审，视为管理员直接收录）
update public.papers
   set ai_status = 'approved'
 where ai_status = 'reviewing' and author_id is null;
