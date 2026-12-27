-- =============================================================
-- 2026-12-27 安全加固（通用部分，幂等，可重复执行）
--   1) profiles：封堵学生自改 role='owner' 提权
--   2) class_posts：撤销 anon，按站主人 / 管辖教师 / 本班成员隔离
--   3) homework：整卷含答案，不对 authenticated 开放表级 SELECT
--   4) 四期新表：最小授权（写一律经 service_role）
-- 说明：课堂 cl_* 表属于独立模块，仅在执行过 migration-20261213-classroom.sql 的环境
--       再执行 migration-20261227-fix-rls-classroom.sql。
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

-- ---------- 2) 班级可读性判定（不依赖课堂模块） ----------
create or replace function public.can_read_class_name(cname text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid()
      and (
        p.role = 'owner'
        or '*' = any(p.scope_classes)
        or cname = any(p.scope_classes)
        or p.class_name = cname
      )
  );
$$;

drop policy if exists "class_posts_read" on public.class_posts;
create policy "class_posts_read" on public.class_posts
  for select to authenticated
  using (public.can_read_class_name(class_posts.class_name));

-- ---------- 3) homework：整卷与答案隔离 ----------
drop policy if exists "homework_read" on public.homework;
revoke select on public.homework from anon, authenticated;
grant select on public.homework to service_role;

-- ---------- 4) 四期新表与核心表：最小授权 ----------
revoke insert, update, delete, truncate on public.homework, public.homework_submissions, public.messages_dm
  from anon, authenticated;
revoke truncate on public.profiles, public.class_posts from anon, authenticated;

notify pgrst, 'reload schema';

comment on function public.can_read_class_name(text) is '班级内容可读判定：站主人/管辖教师/本班成员；供班级公告与讨论 RLS 复用';
