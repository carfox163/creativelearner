-- =============================================================================
-- 金考帮 · 群消息自动跟进流水线
-- 目标：把「每天人工导出 QQ 群记录 → 手工提炼 → 重新加密发布」这条链路，
--       拆成「消息自动入池 → AI 批量消化 → 人工只审阅增量候选 → 运行时注入手册」。
--
-- 三张表：
--   qq_messages    群消息池（原始素材，按 group + msg_id 幂等去重）
--   qq_digests     AI 消化出的「增量候选」（待审阅 / 已采纳 / 已驳回）
--   qq_sync_state  增量同步水位（记录已发布到手册的 digest id，避免重复注入）
--
-- 幂等：可重复执行；缺字段 / 缺约束由末尾自检块直接 raise exception。
-- =============================================================================

-- ---------- ① 群消息池 ----------
create table if not exists public.qq_messages (
  id              bigint generated always as identity primary key,
  group_id        text not null default '492019411',
  msg_id          text not null,
  sender          text not null default '',
  sender_name     text not null default '',
  content         text not null default '',
  msg_type        text not null default 'text',   -- text | image | file | reply | face | system
  reply_to        text not null default '',
  posted_at       timestamptz not null default now(),
  source          text not null default 'manual',  -- manual（导出文本） | onebot（机器人实时推送）
  raw             text not null default '',
  created_at      timestamptz not null default now(),
  unique (group_id, msg_id)
);

create index if not exists qq_messages_posted_at_idx on public.qq_messages (posted_at desc);
create index if not exists qq_messages_source_idx   on public.qq_messages (source, posted_at desc);

-- 补列（create table if not exists 不会给已存在的表加列，这里补齐）
alter table public.qq_messages add column if not exists reply_to text not null default '';
alter table public.qq_messages add column if not exists raw text not null default '';
alter table public.qq_messages add column if not exists sender_name text not null default '';
alter table public.qq_messages add column if not exists msg_type text not null default 'text';
alter table public.qq_messages add column if not exists source text not null default 'manual';

-- ---------- ② AI 消化出的增量候选 ----------
create table if not exists public.qq_digests (
  id              bigint generated always as identity primary key,
  batch_id        text not null default '',
  title           text not null default '',
  chapter_ref     text not null default '',        -- 归属手册 section id（空 = 待归位）
  chapter_title   text not null default '',
  action          text not null default 'merge',    -- new_section（独立成节） | merge（合并进已有章节）
  content_html    text not null default '',        -- callout 风格 HTML 片段
  summary         text not null default '',        -- 人话摘要（列表里看）
  source_msg_ids  text not null default '',        -- 来源消息 id 列表（逗号分隔）
  source_quote    text not null default '',        -- 原始群聊摘录（给站长看出处）
  quality_score   integer not null default 0,      -- 0-10
  quality_note    text not null default '',
  conflict_flag   boolean not null default false,  -- 与手册现有条款是否矛盾
  conflict_note   text not null default '',
  via             text not null default 'ai',       -- ai（模型消化）| local（本地启发式降级）
  status          text not null default 'pending', -- pending | adopted | rejected | merged
  adopted_at      timestamptz,
  merged_at       timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index if not exists qq_digests_status_idx   on public.qq_digests (status, created_at desc);
create index if not exists qq_digests_chapter_idx  on public.qq_digests (chapter_ref, status);

-- 补列（create table if not exists 不会给已存在的表加列，这里补齐）
alter table public.qq_digests add column if not exists via text not null default 'ai';
alter table public.qq_digests add column if not exists chapter_title text not null default '';
alter table public.qq_digests add column if not exists source_quote text not null default '';
alter table public.qq_digests add column if not exists conflict_note text not null default '';
alter table public.qq_digests add column if not exists quality_note text not null default '';
alter table public.qq_digests add column if not exists adopted_at timestamptz;
alter table public.qq_digests add column if not exists merged_at timestamptz;
alter table public.qq_digests add column if not exists batch_id text not null default '';
alter table public.qq_digests add column if not exists source_msg_ids text not null default '';

-- ---------- ③ 增量同步水位 ----------
-- 记录「哪些已采纳候选已经并进加密手册正文」。运行时注入只发水位之后的增量，
-- 因此日常更新不需要重新加密整个手册，改动也能秒级生效。
create table if not exists public.qq_sync_state (
  id            bigint generated always as identity primary key,
  scope         text not null default 'manual',  -- manual = 金考帮手册
  last_digest_id bigint not null default 0,
  last_merged_at timestamptz,
  note          text not null default '',
  updated_at    timestamptz not null default now(),
  unique (scope)
);

insert into public.qq_sync_state (scope, last_digest_id)
values ('manual', 0)
on conflict (scope) do nothing;

-- ---------- RLS ----------
alter table public.qq_messages   enable row level security;
alter table public.qq_digests    enable row level security;
alter table public.qq_sync_state enable row level security;

grant usage on schema public to service_role;
grant all on public.qq_messages to service_role;
grant all on public.qq_digests to service_role;
grant all on public.qq_sync_state to service_role;
grant usage on all sequences in schema public to service_role;

-- =============================================================================
-- 自检：任何一项不满足直接报错，避免「以为建好了其实没建」
-- =============================================================================
do $$
declare
  v_missing text;
  v_constraint_ok boolean;
begin
  -- 主表存在
  if to_regclass('public.qq_messages') is null then
    raise exception '❌ 建表失败：public.qq_messages 不存在';
  end if;
  if to_regclass('public.qq_digests') is null then
    raise exception '❌ 建表失败：public.qq_digests 不存在';
  end if;
  if to_regclass('public.qq_sync_state') is null then
    raise exception '❌ 建表失败：public.qq_sync_state 不存在';
  end if;

  -- qq_messages 必需字段
  select string_agg(c.column_name, ', ')
    into v_missing
    from (values ('group_id'),('msg_id'),('sender'),('sender_name'),('content'),
                 ('msg_type'),('reply_to'),('posted_at'),('source'),('raw'))
         as c(column_name)
   where not exists (
     select 1 from information_schema.columns col
      where col.table_schema = 'public' and col.table_name = 'qq_messages'
        and col.column_name = c.column_name
   );
  if v_missing is not null then
    raise exception '❌ 字段缺失：public.qq_messages 缺少 %', v_missing;
  end if;

  -- qq_digests 必需字段
  select string_agg(c.column_name, ', ')
    into v_missing
    from (values ('batch_id'),('title'),('chapter_ref'),('chapter_title'),('action'),
                 ('content_html'),('summary'),('source_msg_ids'),('source_quote'),
                 ('quality_score'),('quality_note'),('conflict_flag'),('conflict_note'),
                 ('via'),('status'),('adopted_at'),('merged_at'))
         as c(column_name)
   where not exists (
     select 1 from information_schema.columns col
      where col.table_schema = 'public' and col.table_name = 'qq_digests'
        and col.column_name = c.column_name
   );
  if v_missing is not null then
    raise exception '❌ 字段缺失：public.qq_digests 缺少 %', v_missing;
  end if;

  -- 唯一约束（幂等去重的地基）
  select count(*) > 0 into v_constraint_ok
    from pg_constraint con
    join pg_class rel on rel.oid = con.conrelid
   where rel.relname = 'qq_messages'
     and con.contype = 'u'
     and con.conkey = array[
       (select attnum from pg_attribute where attrelid = rel.oid and attname = 'group_id'),
       (select attnum from pg_attribute where attrelid = rel.oid and attname = 'msg_id')
     ]::smallint[];
  if not v_constraint_ok then
    raise exception '❌ 唯一约束缺失：qq_messages(group_id, msg_id) 必须唯一，否则消息会重复入库';
  end if;

  -- 水位行已就位
  if not exists (select 1 from public.qq_sync_state where scope = 'manual') then
    raise exception '❌ 水位行缺失：qq_sync_state(scope=''manual'') 不存在';
  end if;

  raise notice '✅ 金考帮群消息流水线建表完成：qq_messages / qq_digests / qq_sync_state 就绪';
end;
$$;
