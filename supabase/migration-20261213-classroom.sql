-- =============================================================
-- CreativeLearner · AI 助教（课堂管理）数据表  · 完整版 v2
-- 用法：Supabase 控制台 → SQL Editor → 粘贴执行一次（可重复执行）
--
-- 设计约定：
--   · 所有课堂数据经由 Netlify 函数 /api/classroom 读写（持 service_role key）；
--   · 浏览器不直连这些表，因此 RLS 全开、不暴露 anon 权限；
--   · 教师凭建班时设定的班级口令（class_key）操作，学生凭班级码（code）加入/签到；
--   · 教师/学生账号（Supabase Auth）以 uid 绑定，换设备可找回班级与记录。
-- =============================================================

-- ---------------------------------------------------------------
-- 1. 班级表
-- ---------------------------------------------------------------
create table if not exists public.cl_classrooms (
  id          uuid primary key default gen_random_uuid(),
  code        text unique not null,                -- 6 位班级码，学生扫码加入
  name        text not null,                        -- 课堂名称
  owner       text not null default '',             -- 教师姓名
  class_key   text not null,                        -- 教师口令（明文存库，仅服务端校验）
  term        text not null default '',
  created_at  timestamptz not null default now()
);
-- v2 扩展：账号绑定、是否开放加入、GPS 签到中心
alter table public.cl_classrooms add column if not exists teacher_uid text not null default '';
alter table public.cl_classrooms add column if not exists join_open   boolean not null default true;
alter table public.cl_classrooms add column if not exists lat         double precision;
alter table public.cl_classrooms add column if not exists lng         double precision;
alter table public.cl_classrooms add column if not exists radius_m    integer not null default 300;
create index if not exists idx_cl_classrooms_teacher on public.cl_classrooms(teacher_uid);

-- ---------------------------------------------------------------
-- 2. 班级成员表
-- ---------------------------------------------------------------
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
alter table public.cl_members add column if not exists user_uid text not null default '';
create index if not exists idx_cl_members_class on public.cl_members(class_id);
create index if not exists idx_cl_members_uid   on public.cl_members(user_uid);

-- ---------------------------------------------------------------
-- 3. 签到会话表
-- ---------------------------------------------------------------
create table if not exists public.cl_checkin_sessions (
  id          uuid primary key default gen_random_uuid(),
  class_id    uuid not null references public.cl_classrooms(id) on delete cascade,
  mode        text not null default 'qr' check (mode in ('qr','gps','normal')),
  title       text not null default '',
  started_at  timestamptz not null default now(),
  ended_at    timestamptz,
  duration_sec integer not null default 0,
  sign_salt   text,               -- 动态签到码随机盐（发起二维码签到时生成，外部不可反推）
  sign_window_ms integer not null default 10000  -- 动态码换码周期（毫秒，10 秒）
);
create index if not exists idx_cl_sessions_class_time on public.cl_checkin_sessions(class_id, started_at desc);
alter table public.cl_checkin_sessions add column if not exists sign_salt text;
alter table public.cl_checkin_sessions add column if not exists sign_window_ms integer not null default 10000;

-- ---------------------------------------------------------------
-- 4. 签到记录表
-- ---------------------------------------------------------------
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

-- ---------------------------------------------------------------
-- 5. 课堂评分 / 成绩表
-- ---------------------------------------------------------------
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

-- ---------------------------------------------------------------
-- 6. 讨论版
-- ---------------------------------------------------------------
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

-- ---------------------------------------------------------------
-- 7. 互评表
-- ---------------------------------------------------------------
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

-- ---------------------------------------------------------------
-- 8. 课堂答题（快速出题）
-- ---------------------------------------------------------------
create table if not exists public.cl_quizzes (
  id          uuid primary key default gen_random_uuid(),
  class_id    uuid not null references public.cl_classrooms(id) on delete cascade,
  title       text not null default '',
  kind        text not null default 'choice' check (kind in ('choice','multi','tf','short')),
  stem        text not null,
  options     jsonb not null default '[]'::jsonb,   -- ["A项","B项",...]
  answer      text not null default '',             -- 正确选项字母；tf 用 T/F；short 留空
  closed      boolean not null default false,
  created_at  timestamptz not null default now()
);
create index if not exists idx_cl_quiz_class on public.cl_quizzes(class_id, created_at desc);

-- ---------------------------------------------------------------
-- 9. 答题作答
-- ---------------------------------------------------------------
create table if not exists public.cl_quiz_answers (
  id          bigint generated always as identity primary key,
  quiz_id     uuid not null references public.cl_quizzes(id) on delete cascade,
  student_no  text not null,
  name        text not null default '',
  answer      text not null default '',
  correct     boolean,
  created_at  timestamptz not null default now(),
  unique (quiz_id, student_no)
);
create index if not exists idx_cl_quizans_quiz on public.cl_quiz_answers(quiz_id);

-- ---------------------------------------------------------------
-- 10. 作业
-- ---------------------------------------------------------------
create table if not exists public.cl_homework (
  id          uuid primary key default gen_random_uuid(),
  class_id    uuid not null references public.cl_classrooms(id) on delete cascade,
  title       text not null,
  content     text not null default '',
  due_at      timestamptz,
  created_at  timestamptz not null default now()
);
create index if not exists idx_cl_hw_class on public.cl_homework(class_id, created_at desc);

-- ---------------------------------------------------------------
-- 11. 作业提交
-- ---------------------------------------------------------------
create table if not exists public.cl_homework_submits (
  id          bigint generated always as identity primary key,
  homework_id uuid not null references public.cl_homework(id) on delete cascade,
  student_no  text not null,
  name        text not null default '',
  content     text not null default '',
  score       numeric,
  comment     text not null default '',
  submitted_at timestamptz not null default now(),
  graded_at   timestamptz,
  unique (homework_id, student_no)
);
create index if not exists idx_cl_hwsub_hw on public.cl_homework_submits(homework_id);

-- ---------------------------------------------------------------
-- 12. 问答
-- ---------------------------------------------------------------
create table if not exists public.cl_qa (
  id          bigint generated always as identity primary key,
  class_id    uuid not null references public.cl_classrooms(id) on delete cascade,
  author      text not null default '',
  question    text not null,
  answer      text not null default '',
  answered_by text not null default '',
  resolved    boolean not null default false,
  created_at  timestamptz not null default now(),
  answered_at timestamptz
);
create index if not exists idx_cl_qa_class on public.cl_qa(class_id, created_at desc);

-- ---------------------------------------------------------------
-- 13. 考试
-- ---------------------------------------------------------------
create table if not exists public.cl_exams (
  id          uuid primary key default gen_random_uuid(),
  class_id    uuid not null references public.cl_classrooms(id) on delete cascade,
  title       text not null,
  duration_min integer not null default 30,
  questions   jsonb not null default '[]'::jsonb,   -- [{stem,options,answer,kind}]
  published   boolean not null default false,
  created_at  timestamptz not null default now()
);
create index if not exists idx_cl_exam_class on public.cl_exams(class_id, created_at desc);

-- ---------------------------------------------------------------
-- 14. 考试记录
-- ---------------------------------------------------------------
create table if not exists public.cl_exam_records (
  id          bigint generated always as identity primary key,
  exam_id     uuid not null references public.cl_exams(id) on delete cascade,
  student_no  text not null,
  name        text not null default '',
  answers     jsonb not null default '[]'::jsonb,
  score       numeric,
  started_at  timestamptz not null default now(),
  submitted_at timestamptz,
  unique (exam_id, student_no)
);
create index if not exists idx_cl_examrec_exam on public.cl_exam_records(exam_id);

-- ---------------------------------------------------------------
-- 15. 课堂反馈
-- ---------------------------------------------------------------
create table if not exists public.cl_feedback (
  id          bigint generated always as identity primary key,
  class_id    uuid not null references public.cl_classrooms(id) on delete cascade,
  student_no  text not null default '',
  mood        integer not null default 3 check (mood between 1 and 5),
  text        text not null default '',
  created_at  timestamptz not null default now()
);
create index if not exists idx_cl_fb_class on public.cl_feedback(class_id, created_at desc);

-- ---------- RLS：全部经服务端函数访问，浏览器不直连 ----------
alter table public.cl_classrooms         enable row level security;
alter table public.cl_members            enable row level security;
alter table public.cl_checkin_sessions   enable row level security;
alter table public.cl_checkins           enable row level security;
alter table public.cl_scores             enable row level security;
alter table public.cl_discussions        enable row level security;
alter table public.cl_peer_reviews       enable row level security;
alter table public.cl_quizzes            enable row level security;
alter table public.cl_quiz_answers       enable row level security;
alter table public.cl_homework           enable row level security;
alter table public.cl_homework_submits   enable row level security;
alter table public.cl_qa                 enable row level security;
alter table public.cl_exams              enable row level security;
alter table public.cl_exam_records       enable row level security;
alter table public.cl_feedback           enable row level security;

grant usage on schema public to service_role;
grant all on public.cl_classrooms, public.cl_members, public.cl_checkin_sessions,
            public.cl_checkins, public.cl_scores, public.cl_discussions,
            public.cl_peer_reviews, public.cl_quizzes, public.cl_quiz_answers,
            public.cl_homework, public.cl_homework_submits, public.cl_qa,
            public.cl_exams, public.cl_exam_records, public.cl_feedback
       to service_role;

-- ---------- Realtime 秒级同步：仅登录用户可读，且须执行 fix-rls 收紧到本班 ----------
-- 说明：2026-12-27 安全加固后不再对 anon 开放；本班范围与 sign_salt 列隔离
--       由 migration-20261227-fix-rls.sql 统一覆盖，禁止重跑本文件回退为全表公开。
grant usage on schema public to anon, authenticated;
revoke select on public.cl_checkins, public.cl_checkin_sessions, public.cl_quiz_answers,
              public.cl_discussions, public.cl_qa, public.cl_feedback
       from anon;
grant select on public.cl_checkins, public.cl_checkin_sessions, public.cl_quiz_answers,
              public.cl_discussions, public.cl_qa, public.cl_feedback
       to authenticated;
drop policy if exists "cl_realtime_read" on public.cl_checkins;
create policy "cl_realtime_read" on public.cl_checkins for select to authenticated using (true);
drop policy if exists "cl_realtime_read" on public.cl_checkin_sessions;
create policy "cl_realtime_read" on public.cl_checkin_sessions for select to authenticated using (true);
drop policy if exists "cl_realtime_read" on public.cl_quiz_answers;
create policy "cl_realtime_read" on public.cl_quiz_answers for select to authenticated using (true);
drop policy if exists "cl_realtime_read" on public.cl_discussions;
create policy "cl_realtime_read" on public.cl_discussions for select to authenticated using (true);
drop policy if exists "cl_realtime_read" on public.cl_qa;
create policy "cl_realtime_read" on public.cl_qa for select to authenticated using (true);
drop policy if exists "cl_realtime_read" on public.cl_feedback;
create policy "cl_realtime_read" on public.cl_feedback for select to authenticated using (true);

-- 把互动表加入 realtime publication（幂等：重复执行不影响）
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and tablename='cl_checkins') then
    alter publication supabase_realtime add table public.cl_checkins;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and tablename='cl_quiz_answers') then
    alter publication supabase_realtime add table public.cl_quiz_answers;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and tablename='cl_discussions') then
    alter publication supabase_realtime add table public.cl_discussions;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and tablename='cl_qa') then
    alter publication supabase_realtime add table public.cl_qa;
  end if;
end $$;
