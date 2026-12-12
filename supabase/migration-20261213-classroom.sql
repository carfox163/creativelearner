-- =============================================================
-- CreativeLearner · AI 助教（课堂管理）数据表
-- 用法：Supabase 控制台 → SQL Editor → 粘贴执行一次
--
-- 设计约定：
--   · 所有课堂数据经由 Netlify 函数 /api/classroom 读写（持 service_role key）；
--   · 浏览器不直连这些表，因此 RLS 全开、不暴露 anon 权限；
--   · 教师凭建班时设定的班级口令（class_key）操作，学生凭班级码（code）加入/签到。
-- =============================================================

-- 1. 班级表
create table if not exists public.cl_classrooms (
  id          uuid primary key default gen_random_uuid(),
  code        text unique not null,                -- 6 位班级码，学生扫码加入
  name        text not null,                        -- 课堂名称
  owner       text not null default '',             -- 教师姓名
  class_key   text not null,                        -- 教师口令（明文存库，仅服务端校验）
  term        text not null default '',
  created_at  timestamptz not null default now()
);

-- 2. 班级成员表
create table if not exists public.cl_members (
  id          bigint generated always as identity primary key,
  class_id    uuid not null references public.cl_classrooms(id) on delete cascade,
  student_no  text not null,                        -- 学号
  name        text not null,                        -- 姓名
  nickname    text not null default '',
  group_no    integer not null default 0,           -- 分组号（0=未分组）
  joined_at   timestamptz not null default now(),
  unique (class_id, student_no)
);
create index if not exists idx_cl_members_class on public.cl_members(class_id);

-- 3. 签到会话表
create table if not exists public.cl_checkin_sessions (
  id          uuid primary key default gen_random_uuid(),
  class_id    uuid not null references public.cl_classrooms(id) on delete cascade,
  mode        text not null default 'qr' check (mode in ('qr','gps','normal')),
  title       text not null default '',
  started_at  timestamptz not null default now(),
  ended_at    timestamptz,
  duration_sec integer not null default 0
);
create index if not exists idx_cl_sessions_class_time on public.cl_checkin_sessions(class_id, started_at desc);

-- 4. 签到记录表
create table if not exists public.cl_checkins (
  id          bigint generated always as identity primary key,
  session_id  uuid not null references public.cl_checkin_sessions(id) on delete cascade,
  student_no  text not null,
  name        text not null default '',
  method      text not null default 'qr',
  note        text not null default '',
  checked_at  timestamptz not null default now(),
  unique (session_id, student_no)
);
create index if not exists idx_cl_checkins_session on public.cl_checkins(session_id);

-- 5. 课堂评分 / 成绩表
create table if not exists public.cl_scores (
  id          bigint generated always as identity primary key,
  class_id    uuid not null references public.cl_classrooms(id) on delete cascade,
  student_no  text not null,
  item        text not null,                        -- 评分项（如：课堂表现 / 第3单元测验）
  score       numeric not null default 0,
  full_score  numeric not null default 100,
  note        text not null default '',
  created_at  timestamptz not null default now()
);
create index if not exists idx_cl_scores_class_item on public.cl_scores(class_id, item);

-- 6. 讨论版
create table if not exists public.cl_discussions (
  id          bigint generated always as identity primary key,
  class_id    uuid not null references public.cl_classrooms(id) on delete cascade,
  author      text not null,
  content     text not null,
  parent_id   bigint,                               -- 回复的楼层
  likes       integer not null default 0,
  created_at  timestamptz not null default now()
);
create index if not exists idx_cl_disc_class on public.cl_discussions(class_id, created_at desc);

-- 7. 互评表
create table if not exists public.cl_peer_reviews (
  id          bigint generated always as identity primary key,
  class_id    uuid not null references public.cl_classrooms(id) on delete cascade,
  task        text not null,                        -- 互评任务名
  reviewer    text not null,                        -- 评价者学号
  target      text not null,                        -- 被评者学号
  score       numeric not null default 0,
  comment     text not null default '',
  created_at  timestamptz not null default now(),
  unique (class_id, task, reviewer, target)
);
create index if not exists idx_cl_peer_class_task on public.cl_peer_reviews(class_id, task);

-- ---------- RLS：全部经服务端函数访问，浏览器不直连 ----------
alter table public.cl_classrooms      enable row level security;
alter table public.cl_members         enable row level security;
alter table public.cl_checkin_sessions enable row level security;
alter table public.cl_checkins        enable row level security;
alter table public.cl_scores          enable row level security;
alter table public.cl_discussions     enable row level security;
alter table public.cl_peer_reviews    enable row level security;

grant usage on schema public to service_role;
grant all on public.cl_classrooms, public.cl_members, public.cl_checkin_sessions,
            public.cl_checkins, public.cl_scores, public.cl_discussions,
            public.cl_peer_reviews to service_role;
