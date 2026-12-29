// =============================================================
// 站内私信 · 服务端接口（2026-12-27 四期）
//   GET  ?action=inbox        ：我收到的私信（含已读标记）＋我发出的最近 50 条
//   GET  ?action=targets      ：可发信对象（学生→本班教师＋管理员；教师→本班学生＋管理员）
//   GET  ?action=unread       ：未读条数
//   POST action=send          ：发私信 {to_id, content, reply_to?}
//   POST action=read          ：标记已读 {id}
// 用途之一：学生忘记密码时私信老师/管理员，由对方在后台重置（默认密码=学号）。
// service_role 仅存在于服务端环境变量。
// =============================================================

// 显示名口径（与前端 assets/cl-ui.js 的 CLUI.nameOf 保持一致）
//   · 管理员 → 一律"管理员"
//   · 学生看教师 → "X老师"（取真名首字）
//   · 教师/管理员 → 完整姓名
function surnameOf(name) {
  const t = String(name == null ? "" : name).trim();
  if (!t) return "";
  if (/[\u4e00-\u9fa5]/.test(t)) return t.charAt(0);
  return t.charAt(0).toUpperCase();
}
function shownName(row, viewerRole) {
  const role = (row && row.role) || "student";
  const real = (row && (row.real_name || row.nickname || row.student_no)) || "";
  if (role === "owner") return "管理员";
  if (viewerRole === "student" && role === "teacher") {
    const ch = surnameOf(real);
    return ch ? ch + "老师" : "老师";
  }
  return real || "用户";
}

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
function clean(s, max) { return String(s == null ? "" : s).trim().slice(0, max); }
// 一个账号的班级集合：多班（class_names）优先，主班（class_name）回落，去重去空
function classesOf(p) {
  const out = [];
  const push = function (v) { const t = String(v == null ? "" : v).trim(); if (t && out.indexOf(t) < 0) out.push(t); };
  if (p && Array.isArray(p.class_names)) p.class_names.forEach(push);
  else if (p && typeof p.class_names === "string" && p.class_names) p.class_names.split(/[,，、;；\n]/).forEach(push);
  if (p && p.class_name) push(p.class_name);
  return out;
}
function clsTextOf(p) {
  const cs = classesOf(p);
  if (!cs.length) return "未分班";
  if (cs.length === 1) return cs[0];
  return cs[0] + " 等 " + cs.length + " 班";
}
function intersects(a, b) {
  if (!a.length || !b.length) return false;
  for (let i = 0; i < a.length; i++) if (b.indexOf(a[i]) >= 0) return true;
  return false;
}
function normScope(v) {
  if (Array.isArray(v)) return v.map(function (x) { return String(x || "").trim(); }).filter(Boolean).slice(0, 30);
  if (typeof v === "string") return v.split(/[,，、;；\n]/).map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 30);
  return [];
}

async function resolveUser(req) {
  if (!SUPABASE_URL || !SUPABASE_KEY) return { ok: false, status: 500, error: "服务端尚未配置 Supabase 环境变量" };
  const m = String(req.headers.get("authorization") || "").match(/^Bearer\s+(.+)$/i);
  if (!m) return { ok: false, status: 401, error: "请先登录账号", needLogin: true };
  const token = m[1].trim();
  let user = null;
  try {
    const up = await fetch(SUPABASE_URL + "/auth/v1/user", { headers: { apikey: SUPABASE_KEY, Authorization: "Bearer " + token } });
    if (!up.ok) return { ok: false, status: 401, error: "登录已过期，请重新登录", needLogin: true };
    user = await up.json();
  } catch (e) { return { ok: false, status: 502, error: "鉴权服务暂不可用：" + e.message }; }
  if (!user || !user.id) return { ok: false, status: 401, error: "登录已过期，请重新登录", needLogin: true };

  const pu = await fetch(SUPABASE_URL + "/rest/v1/profiles?id=eq." + encodeURIComponent(user.id) +
    "&select=id,student_no,student_code,real_name,nickname,role,class_name,class_names,scope_classes,banned&limit=1", { headers: sbHeaders() });
  const rows = pu.ok ? await pu.json().catch(function () { return []; }) : [];
  const p = Array.isArray(rows) ? rows[0] : null;
  if (!p) return { ok: false, status: 403, error: "账号档案不存在" };
  if (p.banned) return { ok: false, status: 403, error: "该账号已被停用" };
  return {
    ok: true,
    actor: {
      id: p.id,
      account: p.student_no || "",
      name: p.real_name || p.nickname || p.student_no || "用户",
      realName: p.real_name || "",
      role: p.role || "student",
      class_name: p.class_name || "",
      classes: classesOf(p),
      scope: normScope(p.scope_classes)
    }
  };
}

export default async (req) => {
  const url = new URL(req.url);
  const action = url.searchParams.get("action") || "inbox";
  const au = await resolveUser(req);
  if (!au.ok) return json(au.status, { error: au.error, needLogin: !!au.needLogin });
  const actor = au.actor;
  const isStaff = actor.role === "owner" || actor.role === "teacher";

  if (req.method === "GET" && action === "inbox") {
    const inboxUp = await fetch(SUPABASE_URL + "/rest/v1/messages_dm?to_id=eq." + encodeURIComponent(actor.id) +
      "&select=id,from_id,from_name,from_role,from_account,content,reply_to,read_at,created_at&order=created_at.desc&limit=100",
      { headers: sbHeaders() });
    const inbox = inboxUp.ok ? await inboxUp.json().catch(function () { return []; }) : [];
    const sentUp = await fetch(SUPABASE_URL + "/rest/v1/messages_dm?from_id=eq." + encodeURIComponent(actor.id) +
      "&select=id,to_id,to_name,to_role,content,read_at,created_at&order=created_at.desc&limit=50",
      { headers: sbHeaders() });
    const sent = sentUp.ok ? await sentUp.json().catch(function () { return []; }) : [];
    const inboxRows = (Array.isArray(inbox) ? inbox : []).map(function (x) {
      // 收件箱按“当前阅读者角色”重算显示名：管理员恒为“管理员”，学生看到的教师只显示“X老师”
      const role = x.from_role || "student";
      const nm = shownName({ role: role, real_name: x.from_name }, actor.role);
      return Object.assign({}, x, { from_name: nm });
    });
    const sentRows = (Array.isArray(sent) ? sent : []).map(function (x) {
      const role = x.to_role || "student";
      const nm = shownName({ role: role, real_name: x.to_name }, actor.role);
      return Object.assign({}, x, { to_name: nm });
    });
    const unread = inboxRows.filter(function (x) { return !x.read_at; }).length;
    return json(200, { inbox: inboxRows, sent: sentRows, unread: unread, me: actor });
  }

  if (req.method === "GET" && action === "unread") {
    const up = await fetch(SUPABASE_URL + "/rest/v1/messages_dm?to_id=eq." + encodeURIComponent(actor.id) +
      "&read_at=is.null&select=id", { headers: sbHeaders() });
    const rows = up.ok ? await up.json().catch(function () { return []; }) : [];
    return json(200, { unread: Array.isArray(rows) ? rows.length : 0 });
  }

  if (req.method === "GET" && action === "targets") {
    const out = [];
    if (actor.role === "student") {
      // 本班教师 + 管理员
      const tu = await fetch(SUPABASE_URL + "/rest/v1/profiles?role=in.(teacher,owner)" +
        "&select=id,student_no,real_name,nickname,role,scope_classes,class_name,class_names&limit=200", { headers: sbHeaders() });
      const staff = tu.ok ? await tu.json().catch(function () { return []; }) : [];
      let ownerDone = false;
      (Array.isArray(staff) ? staff : []).forEach(function (p) {
        if (p.id === actor.id) return;   // 不给本人出现在收件人里
        if (p.role === "owner") { if (ownerDone) return; ownerDone = true; out.push({ id: p.id, name: "管理员", role: "owner" }); return; }
        const sc = normScope(p.scope_classes);
        // 教师管辖范围与我的任一所在班有交集即可
        if (sc.indexOf("*") >= 0 || intersects(sc, actor.classes)) {
          out.push({ id: p.id, name: shownName(p, "student"), role: "teacher" });
        }
      });
    } else {
      // 教师管辖范围（含附加班）：主班命中或 class_names 有交集都算本班学生
      const allScope = actor.role !== "teacher" || !actor.scope.length || actor.scope.indexOf("*") >= 0;
      const su = await fetch(SUPABASE_URL + "/rest/v1/profiles?role=eq.student" +
        "&select=id,student_no,student_code,real_name,nickname,class_name,class_names&limit=1000",
        { headers: sbHeaders() });
      const st = su.ok ? await su.json().catch(function () { return []; }) : [];
      (Array.isArray(st) ? st : []).forEach(function (p) {
        if (p.id === actor.id) return;
        if (!allScope && !intersects(actor.scope, classesOf(p))) return;
        out.push({ id: p.id, name: (p.real_name || p.nickname || p.student_no) + "（" + clsTextOf(p) + "）", role: "student" });
      });
      const ou = await fetch(SUPABASE_URL + "/rest/v1/profiles?role=eq.owner&select=id,student_no,real_name,nickname&limit=20", { headers: sbHeaders() });
      const owners = ou.ok ? await ou.json().catch(function () { return []; }) : [];
      const own = (Array.isArray(owners) ? owners : []).filter(function (p) { return p.id !== actor.id; })[0];
      if (own) out.push({ id: own.id, name: "管理员", role: "owner" });
    }
    return json(200, { targets: out, me: actor });
  }

  if (req.method !== "POST") return json(405, { error: "仅支持 GET / POST" });
  let body = {};
  try { body = await req.json(); } catch (e) { return json(400, { error: "请求体不是合法 JSON" }); }
  const action2 = String(body.action || "");

  if (action2 === "send") {
    const toId = clean(body.to_id, 40);
    const content = clean(body.content, 2000);
    if (!toId) return json(400, { error: "请选择收件人" });
    if (!content) return json(400, { error: "私信内容不能为空" });
    if (toId === actor.id) return json(400, { error: "不能给自己发私信" });

    const tu = await fetch(SUPABASE_URL + "/rest/v1/profiles?id=eq." + encodeURIComponent(toId) +
      "&select=id,student_no,real_name,nickname,role,class_name,scope_classes,banned&limit=1", { headers: sbHeaders() });
    const rows = tu.ok ? await tu.json().catch(function () { return []; }) : [];
    const target = Array.isArray(rows) ? rows[0] : null;
    if (!target) return json(404, { error: "收件人不存在" });
    if (target.banned) return json(403, { error: "收件人账号已停用" });

    // 与 GET ?action=targets 一致的收发关系校验，防止通过接口绕过班级隔离
    const tScope = normScope(target.scope_classes);
    const tClasses = classesOf(target);
    let allowed = false;
    if (actor.role === "owner") allowed = true;
    else if (actor.role === "teacher") {
      allowed = target.role === "owner" || (
        target.role === "student" && actor.scope.length &&
        (actor.scope.indexOf("*") >= 0 || intersects(actor.scope, tClasses))
      );
    } else {
      allowed = target.role === "owner" || (
        target.role === "teacher" && (
          tScope.indexOf("*") >= 0 || intersects(tScope, actor.classes) || intersects(tClasses, actor.classes)
        )
      );
    }
    if (!allowed) return json(403, { error: "只能给本班/所在班的老师、学生或管理员发送私信" });

    const row = {
      from_id: actor.id,
      from_name: actor.realName || actor.name,
      from_role: actor.role,
      from_account: actor.account,
      to_id: toId,
      to_name: target.real_name || target.nickname || target.student_no,
      to_role: target.role,
      class_name: (function () {
        const common = actor.classes.filter(function (c) { return tClasses.indexOf(c) >= 0; });
        return common[0] || actor.class_name || target.class_name || "";
      })(),
      content: content,
      reply_to: body.reply_to ? clean(body.reply_to, 40) : null
    };
    const up = await fetch(SUPABASE_URL + "/rest/v1/messages_dm", {
      method: "POST", headers: sbHeaders({ Prefer: "return=representation" }), body: JSON.stringify(row)
    });
    if (!up.ok) { const d = await up.json().catch(function () { return {}; }); return json(up.status, { error: "发送失败", detail: d }); }
    return json(200, { ok: true, message: "已发送给 " + (target.real_name || target.nickname || target.student_no) });
  }

  if (action2 === "read") {
    const id = clean(body.id, 40);
    if (!id) return json(400, { error: "缺少私信 id" });
    const up = await fetch(SUPABASE_URL + "/rest/v1/messages_dm?id=eq." + encodeURIComponent(id) + "&to_id=eq." + encodeURIComponent(actor.id), {
      method: "PATCH", headers: sbHeaders({ Prefer: "return=minimal" }), body: JSON.stringify({ read_at: new Date().toISOString() })
    });
    if (!up.ok) return json(up.status, { error: "标记已读失败" });
    return json(200, { ok: true });
  }

  return json(400, { error: "未知操作：" + action2 });
};
