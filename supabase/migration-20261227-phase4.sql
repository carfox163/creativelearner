-- =============================================================
-- 账号体系四期：学号 / 作业考试 / 提交成绩 / 站内私信（2026-12-27）
-- =============================================================

-- 1) 学号：与登录账号（student_no）分离的独立字段
alter table public.profiles add column if not exists student_code text;
create index if not exists profiles_student_code_idx on public.profiles (student_code);

-- 2) 作业 / 考试
create table if not exists public.homework (
  id uuid primary key default gen_random_uuid(),
  class_name text not null,
  title text not null,
  kind text not null default 'homework' check (kind in ('homework','exam')),
  instructions text,
  source text not null default 'custom' check (source in ('qb','custom')),
  paper_ref text,            -- QB 卷标识（source=qb 时）或自建试题文件路径
  paper_json jsonb not null, -- 发布时的整卷快照，保证后续题库变动不影响已发布卷
  question_count int not null default 0,
  total_score numeric not null default 0,
  open_at timestamptz,
  due_at timestamptz,
  allow_late boolean not null default true,
  late_due_at timestamptz,   -- 补交截止（空 = 随学期末）
  auto_grade boolean not null default true,
  status text not null default 'published' check (status in ('draft','published','closed')),
  author_id uuid,
  author_name text,
  created_at timestamptz not null default now()
);
create index if not exists homework_class_idx on public.homework (class_name, created_at desc);

-- 3) 学生作答与成绩
create table if not exists public.homework_submissions (
  id uuid primary key default gen_random_uuid(),
  homework_id uuid not null references public.homework(id) on delete cascade,
  student_id uuid not null,
  student_no text,
  student_name text,
  answers jsonb not null default '{}'::jsonb,
  auto_score numeric,
  manual_score numeric,
  score numeric,
  graded boolean not null default false,
  late boolean not null default false,
  duration_sec int,
  submitted_at timestamptz not null default now(),
  graded_at timestamptz,
  graded_by text,
  unique (homework_id, student_id)
);
create index if not exists hw_sub_hw_idx on public.homework_submissions (homework_id);
create index if not exists hw_sub_student_idx on public.homework_submissions (student_id);

-- 4) 站内私信（学生 → 老师 / 管理员；老师 ↔ 管理员）
create table if not exists public.messages_dm (
  id uuid primary key default gen_random_uuid(),
  from_id uuid not null,
  from_name text,
  from_role text,
  from_account text,
  to_id uuid not null,
  to_name text,
  to_role text,
  class_name text,
  content text not null,
  reply_to uuid,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists dm_to_idx on public.messages_dm (to_id, created_at desc);
create index if not exists dm_from_idx on public.messages_dm (from_id, created_at desc);

-- 5) RLS：读写一律走服务端函数（service_role），前端不直连
alter table public.homework enable row level security;
alter table public.homework_submissions enable row level security;
alter table public.messages_dm enable row level security;

drop policy if exists "homework_read" on public.homework;
create policy "homework_read" on public.homework for select to authenticated using (true);
drop policy if exists "hw_sub_read_own" on public.homework_submissions;
create policy "hw_sub_read_own" on public.homework_submissions for select to authenticated using (auth.uid() = student_id);

-- 6) 显式授权（Management API 建表后 postgres 之外的角色默认拿不到权限，
--    否则 PostgREST 会报 42501 permission denied）
grant select, insert, update, delete on public.homework to anon, authenticated, service_role;
grant select, insert, update, delete on public.homework_submissions to anon, authenticated, service_role;
grant select, insert, update, delete on public.messages_dm to anon, authenticated, service_role;
grant select, update on public.profiles to anon, authenticated, service_role;

notify pgrst, 'reload schema';

comment on column public.profiles.student_code is '学号（与登录账号 student_no 分离；入班后必填）';
