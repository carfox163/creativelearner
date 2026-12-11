-- =============================================================
-- 增量迁移 · 2026-12-11 · 管理员分权（站主人 / 二级老师）
-- 在已有 schema.sql 基础上执行一次即可。
--
-- 角色约定：
--   · 站主人（owner）：复用 Netlify 环境变量 ADMIN_PASS 口令，不入库、不建站内账号，全权限；
--   · 二级老师（teacher）：口令存入 public.admins，绑定所管辖的多个班级 scope_classes，
--     只能查看 / 导出 / 禁用解禁 / 删除重置本班学生；
--   · admins 表不对 anon / authenticated 开放任何 RLS 策略，仅 Netlify 函数持
--     service_role key 访问，密钥绝不下发前端。
-- =============================================================

-- 1. 二级管理员（老师）口令表
create table if not exists public.admins (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,                          -- 老师称呼
  pass          text not null,                          -- 后台口令（库内保存，前端不直连）
  scope_classes text[] not null default '{}',            -- 管辖班级列表（可多班）
  active        boolean not null default true,
  created_at    timestamptz not null default now(),
  last_login_at timestamptz
);

-- 2. 学生账号禁用状态（禁用后无法登录）
alter table public.profiles add column if not exists banned boolean not null default false;
alter table public.profiles add column if not exists banned_reason text;

-- 3. RLS：admins 表只允许 service_role（函数端）访问，不建前端策略
alter table public.admins enable row level security;

-- 4. 授权：admins 仅 service_role；profiles 新列沿用既有授权
grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on public.admins to service_role;

-- 5. 便捷索引：按班级检索学生
create index if not exists idx_profiles_class on public.profiles(class_name);
