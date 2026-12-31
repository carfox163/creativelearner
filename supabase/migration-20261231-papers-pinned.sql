-- =============================================================
-- 2026-12-31 · 论文板块：置顶 + AI 状态放宽
-- 配合 papers-submit / papers-admin / papers-public 的四处整改：
--   ① 管理员（owner）投稿免审直发；
--   ② 投稿请求不再内联跑 AI 初审（原实现打穿函数墙钟 → 前端报 Failed to fetch）；
--      AI 初审拆成独立请求，超时只落 ai_status='skipped'（转人工），因此需要放宽约束；
--   ③ 审稿编辑「网址」选填；
--   ④ 公开列表排序：置顶优先 → 发布时间倒序 → 旧条目保留历史编排。
-- 幂等：可重复执行。
-- =============================================================

-- 1) 置顶标记
alter table public.papers add column if not exists pinned boolean not null default false;
alter table public.papers add column if not exists pinned_at timestamptz;

-- 2) ai_status 增加 'skipped'（AI 初审未出结论，转人工）
alter table public.papers drop constraint if exists papers_ai_status_check;
alter table public.papers add constraint papers_ai_status_check
  check (ai_status is null or ai_status in ('reviewing', 'approved', 'rejected', 'skipped'));

-- 3) 公开列表排序索引（pinned desc, created_at desc, sort asc, id asc）
create index if not exists idx_papers_public_order
  on public.papers (pinned desc, created_at desc, sort asc, id asc);

-- 4) 历史数据清理：旧实现内联跑 AI 被平台掐断，ai_status 永远停在 reviewing。
--    这些条目实际早已有人工结论，统一标为 skipped 并补一句说明，避免「AI 审核中」永久挂起。
update public.papers
   set ai_status = 'skipped',
       ai_feedback = coalesce(nullif(ai_feedback, ''), 'AI 初审未完成（历史请求超时），已转人工复核')
 where ai_status = 'reviewing';
