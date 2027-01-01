-- =============================================================
-- 2026-12-27 课堂模块安全加固（幂等，仅在已执行
--   migration-20261213-classroom.sql、cl_* 表已创建的环境执行）
--   1) 撤销 anon 对 6 张互动表的 SELECT，改为 authenticated + 本班判定
--   2) cl_checkin_sessions.sign_salt 列隔离，防伪造动态签到码
--   3) 前端 Realtime 订阅需携带登录用户 JWT（见 app/ai-tutor/index.html）
-- =============================================================

-- ---------- 1) 班级可读性辅助函数 ----------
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

-- ---------- 2) 互动表：撤销 anon，按 class_id 限本班 ----------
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

-- 签到会话列级授权，剥离动态签到盐 sign_salt
grant select (id, class_id, mode, title, started_at, ended_at, duration_sec, sign_window_ms)
  on public.cl_checkin_sessions to authenticated;
grant select on public.cl_checkins, public.cl_discussions, public.cl_qa, public.cl_feedback
  to authenticated;
grant select (id, quiz_id, student_no, name, answer, correct, created_at)
  on public.cl_quiz_answers to authenticated;

notify pgrst, 'reload schema';

comment on function public.cl_can_read_class(uuid) is '本班可读判定：站主人/管辖教师/本班成员；供实时互动 RLS 策略复用';
