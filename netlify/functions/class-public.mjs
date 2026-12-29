// =============================================================
// 班级公告 / 讨论板 · 公开（登录）端
//   GET  ?class=<班级>  ：登录后读取本班通知 / 公告 / 讨论主题（按角色与管辖班级隔离）
//   GET  ?mine=1        ：带 Bearer 令牌，按本人 profiles.class_name 自动取本班内容
//   POST {action:"post", class_name, title, content}
//                       ：登录后在本班发起讨论（通知 / 公告只能由教师在后台发布）
//
// 教师 / 管理员发布通知与公告、删除内容，走 /api/users-admin（add-post / delete-post）。
// service_role 只在服务端环境变量，绝不下发前端。
// =============================================================

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY =
  process.env.SUPABASE_SECRET_KEY ||
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SERVICE_KEY;

function json(status, obj) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
  });
}

function sbHeaders(extra) {
  return {
    "Content-Type": "application/json",
    apikey: SUPABASE_KEY,
    Authorization: "Bearer " + SUPABASE_KEY,
    ...(extra || {})
  };
}

function clean(s, max) {
  return String(s == null ? "" : s).trim().slice(0, max);
}

async function resolveUser(req) {
  const raw = String(req.headers.get("authorization") || "");
  const m = raw.match(/^Bearer\s+(.+)$/i);
  if (!m) return null;
  const token = m[1].trim();
  try {
    const up = await fetch(SUPABASE_URL + "/auth/v1/user", {
      headers: { apikey: SUPABASE_KEY, Authorization: "Bearer " + token }
    });
    if (!up.ok) return null;
    const user = await up.json();
    if (!user || !user.id) return null;
    const pu = await fetch(
      SUPABASE_URL + "/rest/v1/profiles?id=eq." + encodeURIComponent(user.id) +
        "&select=id,student_no,real_name,nickname,class_name,class_names,role,scope_classes,banned&limit=1",
      { headers: sbHeaders() }
    );
    const rows = pu.ok ? await pu.json().catch(function () { return []; }) : [];
    const p = Array.isArray(rows) ? rows[0] : null;
    if (!p || p.banned) return null;
    return { id: user.id, profile: p };
  } catch (e) {
    return null;
  }
}

// 本人所在班级集合（一个学生可加入多个班级）
function myClassesOf(profile) {
  const arr = (Array.isArray(profile.class_names) ? profile.class_names : [])
    .map(function (s) { return clean(s, 40); }).filter(Boolean);
  if (arr.length) return arr;
  const one = clean(profile.class_name, 40);
  return one ? [one] : [];
}

// 班级访问判定：owner 全部班级；teacher 任一管辖班级；student 任一所在班级
function canAccessClass(profile, cls) {
  const role = profile.role || "student";
  const scope = (Array.isArray(profile.scope_classes) ? profile.scope_classes : [])
    .map(function (s) { return clean(s, 40); }).filter(Boolean);
  const mine = myClassesOf(profile);
  const myClass = mine[0] || (scope.length ? scope[0] : "");
  if (role === "owner") return true;
  if (role === "teacher") return scope.indexOf("*") >= 0 || scope.indexOf(cls) >= 0 || (myClass && cls === myClass);
  return mine.indexOf(cls) >= 0;
}

// 显示名口径（与前端 assets/cl-ui.js 的 CLUI.nameOf 一致）
//   管理员 → "管理员"；学生看教师 → "X老师"；其余保留姓名
function surnameOf(name) {
  const t = String(name == null ? "" : name).trim();
  if (!t) return "";
  if (/[\u4e00-\u9fa5]/.test(t)) return t.charAt(0);
  return t.charAt(0).toUpperCase();
}
function shownName(role, name, viewerRole) {
  const r = role || "student";
  if (r === "owner") return "管理员";
  if (viewerRole === "student" && r === "teacher") {
    const ch = surnameOf(name);
    return ch ? ch + "老师" : "老师";
  }
  return name || (r === "teacher" ? "老师" : "同学");
}

export default async (req) => {
  if (!SUPABASE_URL || !SUPABASE_KEY) {
    return json(500, { error: "服务端尚未配置 Supabase 环境变量" });
  }

  const url = new URL(req.url, "http://localhost");

  // ---------- 读：本班通知 / 公告 / 讨论 ----------
  if (req.method === "GET") {
    const auth = await resolveUser(req);
    if (!auth) return json(401, { error: "请先登录账号", needLogin: true });
    let cls = clean(url.searchParams.get("class"), 40);
    let clsList = cls ? [cls] : [];
    if (!cls && url.searchParams.get("mine") === "1") {
      // 一个学生可加入多个班级：mine=1 一次读回全部所在班的通知/公告/讨论
      clsList = myClassesOf(auth.profile);
      const scopeArr = Array.isArray(auth.profile.scope_classes) ? auth.profile.scope_classes.map(function (x) { return clean(x, 40); }).filter(Boolean) : [];
      if (!clsList.length && scopeArr.length) clsList = [scopeArr[0]];
      cls = clsList[0] || "";
    }
    if (!clsList.length) return json(400, { error: "请指定班级，或登录后使用 mine=1 读取本班内容" });
    for (let i = 0; i < clsList.length; i++) {
      if (!canAccessClass(auth.profile, clsList[i])) return json(403, { error: "只能查看本班或管辖班级的内容" });
    }

    const u = SUPABASE_URL + "/rest/v1/class_posts?class_name=in.(" + clsList.map(encodeURIComponent).join(",") + ")" +
      "&select=id,class_name,kind,title,content,author_name,author_role,pinned,created_at,reply_count" +
      "&order=pinned.desc,created_at.desc&limit=200";
    const up = await fetch(u, { headers: sbHeaders() });
    if (!up.ok) return json(502, { error: "读取班级内容失败" });
    const rows = await up.json().catch(function () { return []; });
    const viewerRole = (auth && auth.profile && auth.profile.role) || "student";
    const posts = (Array.isArray(rows) ? rows : []).map(function (x) {
      return Object.assign({}, x, { author_name: shownName(x.author_role, x.author_name, viewerRole) });
    });
    return json(200, { class_name: cls, class_names: clsList, posts: posts });
  }

  // ---------- 写：学生 / 教师在本班发起讨论 ----------
  if (req.method === "POST") {
    const auth = await resolveUser(req);
    if (!auth) return json(401, { error: "请先登录账号", needLogin: true });

    let body = {};
    try { body = await req.json(); } catch (e) { return json(400, { error: "请求体不是合法 JSON" }); }

    const action = String(body.action || "post");
    if (action !== "post") return json(400, { error: "未知操作" });

    // 教师账户通常没有 class_name，用管辖班级的第一个兜底（与 GET 口径一致）
    const scope = (Array.isArray(auth.profile.scope_classes) ? auth.profile.scope_classes : [])
      .map(function (s) { return clean(s, 40); }).filter(Boolean);
    let myClass = clean(auth.profile.class_name, 40);
    if (!myClass && scope.length) myClass = scope[0];
    const cls = clean(body.class_name || myClass, 40);
    if (!cls) return json(400, { error: "你的账号还没有班级，无法参与班级讨论" });
    if (!canAccessClass(auth.profile, cls)) return json(403, { error: "只能在本班讨论板发言" });

    const content = clean(body.content, 2000);
    if (!content) return json(400, { error: "请填写发言内容" });
    const title = clean(body.title, 80);
    // 教师与管理员可发「通知 / 公告」并置顶；学生一律为讨论
    const isStaff = auth.profile.role === "owner" || auth.profile.role === "teacher";
    let kind = "discussion";
    if (isStaff) {
      const k = String(body.kind || "").trim();
      if (k === "notice" || k === "announcement") kind = k;
    }
    const pinned = isStaff && (body.pinned === true || body.pinned === "1" || body.pinned === 1);

    const up = await fetch(SUPABASE_URL + "/rest/v1/class_posts", {
      method: "POST",
      headers: sbHeaders({ Prefer: "return=representation" }),
      body: JSON.stringify({
        class_name: cls,
        kind: kind,
        title: title || null,
        content: content,
        author_id: auth.id,
        author_name: auth.profile.real_name || auth.profile.nickname || auth.profile.student_no || "同学",
        author_role: auth.profile.role || "student",
        pinned: pinned
      })
    });
    if (!up.ok) {
      const d = await up.json().catch(function () { return {}; });
      return json(502, { error: "发言失败", detail: d });
    }
    return json(200, { ok: true, message: kind === "discussion" ? "已发布到本班讨论板" : ("已发布本班" + (kind === "notice" ? "通知" : "公告")) });
  }

  return json(405, { error: "仅支持 GET / POST 请求" });
};
