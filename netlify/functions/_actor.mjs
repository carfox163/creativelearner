// 统一账号体系 · 后台函数鉴权助手（2026-12-27）
// 用途：/api/*-admin 系列后台接口共用「短效令牌 + 角色」鉴权，替代旧的 x-admin-pass 明文口令。
// 流程：Authorization: Bearer <access_token> → Supabase /auth/v1/user 验票 → 读 profiles → 按角色放行。
// 说明：service_role / secret key 只存在于服务端环境变量，never 下发前端。

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY =
  process.env.SUPABASE_SECRET_KEY ||
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SERVICE_KEY;

const ROLE_LABEL = { owner: "校管理员（一级管理员）", teacher: "教师账户", student: "学生" };

export function supabaseConfigured() {
  return !!(SUPABASE_URL && SUPABASE_KEY);
}

export function json(status, obj) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" }
  });
}

export function supabaseHeaders(extra) {
  return {
    "Content-Type": "application/json",
    apikey: SUPABASE_KEY,
    Authorization: "Bearer " + SUPABASE_KEY,
    ...(extra || {})
  };
}

// opts.roles：允许进入的角色数组，默认 ["owner"]
// 返回：{ ok:true, actor:{id, account, name, role} } 或 { ok:false, status, error, needLogin }
export async function resolveActor(req, opts) {
  const roles = (opts && opts.roles) || ["owner"];
  const denyText = (opts && opts.denyText) ||
    (roles.length === 1 && roles[0] === "owner"
      ? "该后台仅限校管理员（一级管理员）使用"
      : "该后台仅限指定角色使用");

  if (!supabaseConfigured()) {
    return { ok: false, status: 500, error: "服务端尚未配置 Supabase 环境变量" };
  }

  const raw = String(req.headers.get("authorization") || "");
  const m = raw.match(/^Bearer\s+(.+)$/i);
  if (!m) return { ok: false, status: 401, error: "请先登录账号", needLogin: true };
  const token = m[1].trim();

  let user = null;
  try {
    const up = await fetch(SUPABASE_URL + "/auth/v1/user", {
      headers: { apikey: SUPABASE_KEY, Authorization: "Bearer " + token }
    });
    if (!up.ok) return { ok: false, status: 401, error: "登录已过期，请重新登录", needLogin: true };
    user = await up.json();
  } catch (e) {
    return { ok: false, status: 502, error: "鉴权服务暂不可用：" + e.message };
  }
  if (!user || !user.id) return { ok: false, status: 401, error: "登录已过期，请重新登录", needLogin: true };

  let p = null;
  try {
    const pu = await fetch(
      SUPABASE_URL + "/rest/v1/profiles?id=eq." + encodeURIComponent(user.id) +
        "&select=student_no,real_name,nickname,role,banned&limit=1",
      { headers: supabaseHeaders() }
    );
    const rows = pu.ok ? await pu.json().catch(function () { return []; }) : [];
    p = Array.isArray(rows) ? rows[0] : null;
  } catch (e) {
    return { ok: false, status: 502, error: "读取账号档案失败：" + e.message };
  }
  if (!p) return { ok: false, status: 403, error: "账号档案不存在" };
  if (p.banned) return { ok: false, status: 403, error: "该账号已被停用" };
  if (!roles.includes(p.role)) return { ok: false, status: 403, error: denyText };

  return {
    ok: true,
    actor: {
      id: user.id,
      account: p.student_no || "",
      name: p.nickname || p.real_name || p.student_no || "已登录用户",
      role: p.role,
      roleLabel: ROLE_LABEL[p.role] || p.role
    }
  };
}
