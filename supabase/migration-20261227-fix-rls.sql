-- =============================================================
-- 2026-12-27 安全加固：封堵 profiles 提权与班级实时数据匿名泄露
--
-- 背景：
--   1) schema.sql 的 profiles_self_update 只写 USING (auth.uid()=id)，
--      且 profiles 全列 grant update 给 authenticated —— 学生可自改 role='owner'；
--   2) migration-20261213-classroom.sql 的 cl_realtime_read 对 anon using(true)，
--      匿名可读全部签到/答案/讨论/问答/反馈，并可读 cl_checkin_sessions.sign_salt；
--   3) award 数据写入一律经 service_role 服务端函数，前端不应有表级写权限。
-- 幂等：可重复执行。执行后需确认 Supabase Realtime 订阅仍按本班过滤。
-- =============================================================

-- ---------- 1) profiles：收回全列 UPDATE，仅允许本人改非敏感列 ----------
revoke update on public.profiles from anon, authenticated;
grant update (nickname, class_name) on public.profiles to authenticated;

drop policy if exists "profiles_self_update" on public.profiles;
create policy "profiles_self_update" on public.profiles
  for update to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

create or replace function public.guard_profile_privileged_cols()
returns trigger
language plpgsql
as $$
begin
  if current_user not in ('service_role', 'postgres', 'supabase_admin') then
    if new.role is distinct from old.role
       or new.banned is distinct from old.banned
       or new.banned_reason is distinct from old.banned_reason
       or new.scope_classes is distinct from old.scope_classes
       or new.student_no is distinct from old.student_no
       or new.real_name is distinct from old.real_name
       or new.student_code is distinct from old.student_code then
      raise exception 'privileged profile columns are server-only';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_guard_profile_privileged_cols on public.profiles;
create trigger trg_guard_profile_privileged_cols
  before update on public.profiles
  for each row execute function public.guard_profile_privileged_cols();

-- ---------- 2) 班级可读性辅助函数（本班成员 / 管辖教师 / 站主人） ----------
create or replace function public.cl_can_read_class(cid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.cl_classrooms c
    where c.id = cid
      and (
        exists (
          select 1 from public.profiles p
          where p.id = auth.uid()
            and (p.role = 'owner' or '*' = any(p.scope_classes) or c.name = any(p.scope_classes))
        )
        or exists (
          select 1 from public.cl_members m
          where m.class_id = c.id and m.user_uid = auth.uid()::text
        )
        or (coalesce(c.teacher_uid, '') <> '' and c.teacher_uid = auth.uid()::text)
      )
  );
$$;

-- ---------- 3) 班级互动表：撤销 anon，按 class_id 限本班 ----------
revoke select on public.cl_checkins, public.cl_checkin_sessions, public.cl_quiz_answers,
              public.cl_discussions, public.cl_qa, public.cl_feedback
       from anon, authenticated;
revoke select, insert, update, delete on public.cl_classrooms from anon, authenticated;

drop policy if exists "cl_realtime_read" on public.cl_checkin_sessions;
create policy "cl_realtime_read" on public.cl_checkin_sessions
  for select to authenticated using (public.cl_can_read_class(class_id));

drop policy if exists "cl_realtime_read" on public.cl_discussions;
create policy "cl_realtime_read" on public.cl_discussions
  for select to authenticated using (public.cl_can_read_class(class_id));

drop policy if exists "cl_realtime_read" on public.cl_qa;
create policy "cl_realtime_read" on public.cl_qa
  for select to authenticated using (public.cl_can_read_class(class_id));

drop policy if exists "cl_realtime_read" on public.cl_feedback;
create policy "cl_realtime_read" on public.cl_feedback
  for select to authenticated using (public.cl_can_read_class(class_id));

drop policy if exists "cl_realtime_read" on public.cl_checkins;
create policy "cl_realtime_read" on public.cl_checkins
  for select to authenticated
  using (
    exists (
      select 1 from public.cl_checkin_sessions s
      where s.id = cl_checkins.session_id and public.cl_can_read_class(s.class_id)
    )
  );

drop policy if exists "cl_realtime_read" on public.cl_quiz_answers;
create policy "cl_realtime_read" on public.cl_quiz_answers
  for select to authenticated
  using (
    exists (
      select 1 from public.cl_quizzes q
      where q.id = cl_quiz_answers.quiz_id and public.cl_can_read_class(q.class_id)
    )
  );

-- 签到会话：列级授权，剥离动态签到盐 sign_salt（仅 service_role 可读）
grant select (id, class_id, mode, title, started_at, ended_at, duration_sec, sign_window_ms)
  on public.cl_checkin_sessions to authenticated;

-- 其余互动表按列全选授权给 authenticated（配合上面的 RLS 策略）
grant select on public.cl_checkins, public.cl_discussions, public.cl_qa, public.cl_feedback
  to authenticated;
grant select (id, quiz_id, student_no, name, answer, correct, created_at)
  on public.cl_quiz_answers to authenticated;

-- ---------- 4) class_posts：撤销 anon，按班级名限本班（同样封装在 security definer 内） ----------
create or replace function public.cl_can_read_class_name(cname text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select public.cl_can_read_class(c.id) from public.cl_classrooms c where c.name = cname limit 1),
    false
  ) or exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.role = 'owner'
  );
$$;

drop policy if exists "class_posts_read" on public.class_posts;
create policy "class_posts_read" on public.class_posts
  for select to authenticated
  using (public.cl_can_read_class_name(class_posts.class_name));

-- ---------- 5) 四期新表：最小授权（写一律经 service_role） ----------
revoke insert, update, delete on public.homework, public.homework_submissions, public.messages_dm
  from anon, authenticated;
grant select on public.homework to authenticated;

notify pgrst, 'reload schema';

comment on function public.cl_can_read_class(uuid) is '本班可读判定：站主人/管辖教师/本班成员；供实时互动 RLS 策略复用';
