// =============================================================
// 用户管理后台 · serverless function（2026-12-27 账号体系升级版）
// 浏览器 → 本站 /api/users-admin → Supabase（service_role key 只存环境变量）
//
// 鉴权：统一 Supabase Auth
//   · 前端持 access_token（短效 JWT，约 1 小时，supabase-js 自动刷新）
//   · 服务端用 /auth/v1/user 校验令牌，再读 profiles.role / scope_classes
//   · 角色：owner（一级管理员/管理员，最高权限）｜teacher（教师账户）｜student（普通用户）
//   · student 无后台权限；teacher 仅能查看/管理本人 scope_classes 内的学生
//   · 明文口令表 admins 已停用；仅保留一次性初始化入口（x-bootstrap-pass = ADMIN_PASS，
//     且只在「库里还没有任何 owner」时可用，建好首个管理员后自动失效）
//
// 接口：
//   GET  ?action=me                        → 当前身份 + 是否需要初始化
//   GET  ?action=list&q=&class=            → 学生列表（含练习条数）
//   GET  ?action=records&id=<uuid>         → 某生练习明细
//   GET  ?action=export&type=list|records   → 导出 CSV
//   GET  ?action=accounts                  → 老师/管理员账号列表（仅 owner）
//   POST ?action=bootstrap                 → 初始化首个管理员（一次性）
//   POST {action:"create-account"}         → 建 owner / teacher（仅 owner）
//   POST {action:"update-account"}         → 改角色/管辖班级/姓名（仅 owner）
//   POST {action:"import-accounts",rows}   → 批量导入老师/学生（仅 owner）
//   POST {action:"ban"|"unban"|"delete"|"reset-password"}
// =============================================================

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY =
  process.env.SUPABASE_SECRET_KEY ||
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SERVICE_KEY;
const ADMIN_PASS = process.env.ADMIN_PASS || "";


// ---------- 班级（classes 主数据）与审计日志 ----------
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function newClassCode() {
  let out = "";
  for (let i = 0; i < 8; i++) out += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  return out;
}
const RE_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function resolveClassByName(name) {
  const n = clean(name, 30);
  if (!n) return null;
  const r = await fetch(
    SUPABASE_URL + "/rest/v1/classes?name=eq." + encodeURIComponent(n) + "&select=id,name&limit=1",
    { headers: sbHeaders() }
  );
  const rows = r.ok ? await r.json().catch(function () { return []; }) : [];
  return Array.isArray(rows) && rows[0] ? rows[0] : null;
}

// 班级主数据里没有的班级名 → 自动建档（保证「建班即有名册口径」）
async function ensureClass(name) {
  const n = clean(name, 30);
  if (!n) return null;
  const hit = await resolveClassByName(n);
  if (hit) return hit;
  const body = { name: n, term: "", code: newClassCode() };
  const up = await fetch(SUPABASE_URL + "/rest/v1/classes", {
    method: "POST",
    headers: sbHeaders({ Prefer: "return=representation" }),
    body: JSON.stringify(body)
  });
  const rows = up.ok ? await up.json().catch(function () { return []; }) : [];
  if (Array.isArray(rows) && rows[0]) return rows[0];
  return await resolveClassByName(n);
}

async function auditLog(req, actor, action, target, detail) {
  try {
    let ip = "";
    try {
      ip = req.headers.get("x-nf-client-connection-ip") || req.headers.get("cf-connecting-ip") ||
        String(req.headers.get("x-forwarded-for") || "").split(",")[0].trim();
    } catch (e) { ip = ""; }
    await fetch(SUPABASE_URL + "/rest/v1/admin_audit_logs", {
      method: "POST",
      headers: sbHeaders({ Prefer: "return=minimal" }),
      body: JSON.stringify({
        actor_id: (actor && actor.id) || null,
        actor_account: (actor && actor.account) || null,
        actor_role: (actor && actor.role) || null,
        action: String(action || "").slice(0, 60),
        target_type: (target && target.type) || null,
        target_id: target && target.id && RE_UUID.test(String(target.id)) ? target.id : null,
        target_account: (target && target.account) || null,
        detail: detail || null,
        ip: ip || null
      })
    });
  } catch (e) {}
}

const ROLES = ["owner", "teacher", "student"];
const ROLE_LABEL = { owner: "管理员", teacher: "教师账户", student: "学生" };
// 2027-01-01 第四十二轮：受保护的主管理员账号（任何管理员都不可删除 / 停用 / 降级）
const PROTECTED_ACCOUNTS = ["creativelearner"];
function isProtectedAccount(p) {
  return !!(p && PROTECTED_ACCOUNTS.indexOf(String(p.student_no || "").trim().toLowerCase()) >= 0);
}
const STU_COLS = "id,student_no,student_code,real_name,nickname,phone,email,qq,class_name,class_names,role,banned,banned_reason,created_at,last_login_at";
const RE_ACCOUNT = /^[A-Za-z0-9._-]{3,30}$/;
const MAX_IMPORT = 5000;

function json(status, obj, extraHeaders) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: Object.assign({ "Content-Type": "application/json; charset=utf-8" }, extraHeaders || {})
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

// 账号 → 无碰撞内部伪邮箱前缀（与 users-signup / assets/cl-auth.js 完全一致）
function hexAccount(account) {
  const bytes = new TextEncoder().encode(String(account == null ? "" : account).trim().toLowerCase());
  let out = "";
  for (let i = 0; i < bytes.length; i++) out += bytes[i].toString(16).padStart(2, "0");
  return out;
}

// 账号 → 旧 slug 伪邮箱前缀（早期后台建号口径，登录端仍会回退兼容）
function slugAccount(account) {
  return String(account == null ? "" : account).trim().toLowerCase().replace(/[^a-z0-9._-]/g, "_");
}

// 同一账号可能并存「hex 伪邮箱」与「旧 slug 伪邮箱」两个 auth 用户：
// 只改一个，登录时命中另一个就会报「密码错误」，所以重置密码必须全改。
async function listAllAuthUsers(maxPages) {
  const out = [];
  const pages = maxPages || 5;
  for (let page = 1; page <= pages; page++) {
    const r = await fetch(SUPABASE_URL + "/auth/v1/admin/users?page=" + page + "&per_page=1000", { headers: sbHeaders() });
    if (!r.ok) break;
    const d = await r.json().catch(function () { return {}; });
    const list = Array.isArray(d.users) ? d.users : [];
    for (let i = 0; i < list.length; i++) out.push(list[i]);
    if (list.length < 1000) break;
  }
  return out;
}

function emailsOfAccount(account) {
  const acc = String(account == null ? "" : account).trim();
  if (!acc) return [];
  return Array.from(new Set([hexAccount(acc) + "@student.local", slugAccount(acc) + "@student.local"]));
}

// 把某账号所有同源 auth 用户（hex / slug）的密码统一改成同一个值
async function setPasswordEverywhere(account, mainId, pwd, preloaded) {
  const want = new Set(emailsOfAccount(account).map(function (e) { return e.toLowerCase(); }));
  const all = preloaded || (want.size ? await listAllAuthUsers() : []);
  let targets = all.filter(function (u) { return u && want.has(String(u.email || "").toLowerCase()); });
  if (!targets.length && mainId) targets = [{ id: mainId, email: "" }]; // 兜底：至少改主档案那一个
  const res = [];
  for (let i = 0; i < targets.length; i++) {
    const up = await fetch(SUPABASE_URL + "/auth/v1/admin/users/" + encodeURIComponent(targets[i].id), {
      method: "PUT", headers: sbHeaders(), body: JSON.stringify({ password: pwd })
    });
    res.push({ id: targets[i].id, email: targets[i].email || "", ok: up.ok });
  }
  return res;
}

function clean(v, max) {
  const s = String(v == null ? "" : v).trim();
  return max ? s.slice(0, max) : s;
}

function normScope(v) {
  let arr = v;
  if (typeof arr === "string") arr = arr.split(/[,，、\s]+/);
  if (!Array.isArray(arr)) return [];
  return Array.from(new Set(arr.map(function (s) { return String(s).trim(); }).filter(Boolean)));
}

// 老师是否可操作某班级（owner 全部放行；scope 为空 = 暂无管辖，与 SQL 注释及后台提示一致）
function classAllowed(actor, cls) {
  if (actor.role === "owner") return true;
  if (!actor.scope.length) return false;           // 未指派班级 = 暂无管辖
  if (actor.scope.indexOf("*") >= 0) return true;  // "*" = 全部班级（仅管理员显式授予）
  const c = String(cls || "").trim();
  return actor.scope.some(function (s) { return String(s).trim() === c; });
}

// 当前身份可见的班级名集合：学生归属反推 ∪ 本人管辖 scope ∪ classes 表正式建档班。
// 避免“教师名下暂无学生、或尚未被学生归属反推到”的班级在下拉里缺失。
async function visibleClassNames(actor, profiles) {
  const set = new Set();
  (Array.isArray(profiles) ? profiles : []).forEach(function (p) {
    const main = (p.class_name || "").trim();
    const arr = (Array.isArray(p.class_names) ? p.class_names : [])
      .map(function (x) { return String(x || "").trim(); }).filter(Boolean);
    if (main && arr.indexOf(main) < 0) arr.unshift(main);
    arr.forEach(function (c) { if (c) set.add(c); });
  });
  // 本人管辖范围（含暂无学生、尚未被学生归属反推到的班）
  (Array.isArray(actor.scope) ? actor.scope : []).forEach(function (s) {
    const c = String(s || "").trim();
    if (c && c !== "*") set.add(c);
  });
  // classes 表正式建档班（禁用班不计入）
  try {
    const cr = await fetch(SUPABASE_URL + "/rest/v1/classes?select=name,disabled&limit=500", { headers: sbHeaders() });
    if (cr.ok) {
      const rows = (await cr.json().catch(function () { return []; })) || [];
      rows.forEach(function (c) {
        if (c.disabled) return;
        const nm = String(c.name || "").trim();
        if (nm && classAllowed(actor, nm)) set.add(nm);
      });
    }
  } catch (e) { /* 班级表读取失败时回退到前两部分 */ }
  return Array.from(set).sort();
}

// ---------- 身份解析：Bearer 令牌 → profiles ----------
async function resolveActor(req, allowStudent) {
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

  const pu = await fetch(
    SUPABASE_URL + "/rest/v1/profiles?id=eq." + encodeURIComponent(user.id) +
      "&select=id,student_no,real_name,nickname,class_name,class_names,student_code,phone,email,qq,role,scope_classes,banned,banned_reason&limit=1",
    { headers: sbHeaders() }
  );
  if (!pu.ok) return { ok: false, status: 502, error: "读取账号档案失败" };
  const rows = await pu.json().catch(function () { return []; });
  const p = Array.isArray(rows) ? rows[0] : null;
  if (!p) return { ok: false, status: 403, error: "账号档案不存在，请重新注册或联系管理员" };
  if (p.banned) return { ok: false, status: 403, error: "该账号已被停用：" + (p.banned_reason || "请联系管理员") };

  const role = ROLES.indexOf(p.role) >= 0 ? p.role : "student";
  if (role === "student" && !allowStudent) return { ok: false, status: 403, error: "该账号为学生账号，没有后台权限" };

  return {
    ok: true,
    actor: {
      id: p.id,
      role: role,
      account: p.student_no || "",
      name: p.real_name || p.nickname || p.student_no || "未命名",
      scope: Array.isArray(p.scope_classes) ? p.scope_classes : [],
      class_name: p.class_name || "",
      // 一个学生可加入多个班级：class_names 为准（老账号回落主班）
      classes: (function () {
        const a = Array.isArray(p.class_names) ? p.class_names.filter(function (x) { return x && String(x).trim(); }) : [];
        if (a.length) return a;
        return p.class_name ? [p.class_name] : [];
      })(),
      student_code: p.student_code || "",
      phone: p.phone || "",
      email: p.email || "",
      qq: p.qq || ""
    }
  };
}

// 老师是否可管理该学生（owner 全部放行）
function inScope(actor, profile) {
  if (actor.role === "owner") return true;
  if (!actor.scope.length) return false;           // 未指派班级 = 暂无管辖
  if (actor.scope.indexOf("*") >= 0) return true;  // "*" = 全部班级
  const cls = String(typeof profile === "string" ? profile : ((profile && profile.class_name) || "")).trim();
  return actor.scope.some(function (s) { return String(s).trim() === cls; });
}

function csvCell(v) {
  const s = v == null ? "" : String(v);
  if (/[",\n\r]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
  return s;
}

function buildCsv(rows, columns) {
  const head = columns.map(function (c) { return csvCell(c.label); }).join(",");
  const body = rows.map(function (r) {
    return columns.map(function (c) { return csvCell(r[c.key]); }).join(",");
  }).join("\r\n");
  return "﻿" + head + "\r\n" + body;
}

// PostgREST 默认 max-rows=1000，超过 1000 用户时单请求会静默截断；按页拉全量
async function fetchPaged(baseUrl, pageSize, maxPages) {
  const size = pageSize || 1000;
  const pages = maxPages || 30;
  const all = [];
  for (let p = 0; p < pages; p++) {
    const sep = baseUrl.indexOf("?") >= 0 ? "&" : "?";
    const upstream = await fetch(baseUrl + sep + "limit=" + size + "&offset=" + (p * size),
      { headers: sbHeaders() });
    if (!upstream.ok) throw new Error("读取列表失败");
    const rows = await upstream.json().catch(function () { return []; });
    if (!Array.isArray(rows) || !rows.length) break;
    all.push.apply(all, rows);
    if (rows.length < size) break;
  }
  return all;
}

async function fetchAllProfiles(actor) {
  // 一个学生可加入多个班级：class_names 为准，主班 class_name 兼顾；数量小，拉到内存里按交集过滤更稳
  const all = await fetchPaged(SUPABASE_URL + "/rest/v1/profiles?select=*&order=created_at.desc", 1000, 30);
  if (actor.role !== "teacher") return all;
  if (!actor.scope.length) return [];                   // 未指派班级 = 暂无管辖
  if (actor.scope.indexOf("*") >= 0) return all;
  const scope = actor.scope;
  return (Array.isArray(all) ? all : []).filter(function (p) {
    if (p.class_name && scope.indexOf(p.class_name) >= 0) return true;
    const cns = Array.isArray(p.class_names) ? p.class_names : [];
    return cns.some(function (c) { return scope.indexOf(c) >= 0; });
  });
}

// 2027-01-01 第四十二轮：数据量防爆——按班、按 ids 取数，不再全站拉 profiles/activity_records
async function fetchClassPairs() {
  // 只要班级两列（每个学生一行），用于班级清单/人数，数据量远小于 select=*
  const rows = await fetchPaged(SUPABASE_URL + "/rest/v1/profiles?select=id,class_name,class_names&role=eq.student&order=created_at.desc", 1000, 30)
    .catch(function () { return []; });
  return Array.isArray(rows) ? rows : [];
}
function classListsOf(p) {
  const main = String((p && p.class_name) || "").trim();
  const arr = (Array.isArray(p && p.class_names) ? p.class_names : []).map(function (x) { return String(x || "").trim(); }).filter(Boolean);
  if (main && arr.indexOf(main) < 0) arr.unshift(main);
  return arr;
}
// 轻量班级清单（classes 表 ∪ 本人管辖 scope ∪ 学生班级字段，不读整行档案）
async function visibleClassNamesLight(actor) {
  const set = new Set();
  const pairs = await fetchClassPairs();
  pairs.forEach(function (p) {
    if (actor.role === "teacher" && actor.scope.indexOf("*") < 0) {
      const mine = (actor.scope || []).map(function (x) { return String(x || "").trim(); });
      classListsOf(p).forEach(function (c) { if (c && mine.indexOf(c) >= 0) set.add(c); });
    } else {
      classListsOf(p).forEach(function (c) { if (c) set.add(c); });
    }
  });
  (Array.isArray(actor.scope) ? actor.scope : []).forEach(function (s) {
    const c = String(s || "").trim();
    if (c && c !== "*") set.add(c);
  });
  try {
    const cr = await fetch(SUPABASE_URL + "/rest/v1/classes?select=name,disabled&limit=500", { headers: sbHeaders() });
    if (cr.ok) {
      const rows = (await cr.json().catch(function () { return []; })) || [];
      rows.forEach(function (c) {
        if (c.disabled) return;
        const nm = String(c.name || "").trim();
        if (nm && classAllowed(actor, nm)) set.add(nm);
      });
    }
  } catch (e) {}
  return Array.from(set).sort();
}
async function countStudentsExact() {
  try {
    const r = await fetch(SUPABASE_URL + "/rest/v1/profiles?role=eq.student&select=id",
      { headers: sbHeaders({ Prefer: "count=exact", Range: "0-0" }) });
    const m = (r.headers.get("content-range") || "").match(/\/(\d+)/);
    if (m) return Number(m[1]);
    const rows = r.ok ? await r.json().catch(function () { return []; }) : [];
    return Array.isArray(rows) ? rows.length : 0;
  } catch (e) { return 0; }
}
async function getProfileById(id) {
  if (!id) return null;
  const r = await fetch(SUPABASE_URL + "/rest/v1/profiles?id=eq." + encodeURIComponent(id) + "&select=*&limit=1", { headers: sbHeaders() });
  const rows = r.ok ? await r.json().catch(function () { return []; }) : [];
  return Array.isArray(rows) && rows[0] ? rows[0] : null;
}
// 服务端按班取学生：主班 class_name=班级 或 附加班 class_names 数组包含该班；合并去重。
// 不回退全站扫描为默认路径；只有 PostgREST 不支持 cs 语法（400）时才用轻量两列回退。
async function fetchClassStudents(actor, cls) {
  const c = String(cls || "").trim();
  if (!c) return [];
  const base = SUPABASE_URL + "/rest/v1/profiles?role=eq.student&select=" + STU_COLS + "&order=created_at.desc";
  const out = [];
  const seen = {};
  const add = function (rows) {
    (Array.isArray(rows) ? rows : []).forEach(function (p) {
      if (p && p.id && !seen[p.id]) { seen[p.id] = 1; out.push(p); }
    });
  };
  try { add(await fetchPaged(base + "&class_name=eq." + encodeURIComponent(c), 1000, 20)); } catch (e) {}
  let csOk = true;
  try {
    const csVal = encodeURIComponent('{"' + c.replace(/"/g, '\\"') + '"}');
    add(await fetchPaged(base + "&class_names=cs." + csVal, 1000, 20));
  } catch (e) { csOk = false; }
  if (!csOk) {
    try {
      const lite = await fetchPaged(SUPABASE_URL + "/rest/v1/profiles?role=eq.student&select=" + STU_COLS + "&order=created_at.desc", 1000, 20);
      add((lite || []).filter(function (p) { return classListsOf(p).indexOf(c) >= 0; }));
    } catch (e) {}
  }
  return out;
}

// 自主学习均分只认客观题训练（aalts/aarts 的正确率）
const PRACTICE_TOOLS = ["aalts", "aarts"];

// 练习记录汇总：传 userIds 时只查这些学生的记录（按班查成绩/名册用，不再全站拉）；
// 不传时保持全站口径（仅导出等显式全量场景使用），并有上限保护。
async function fetchRecordMap(userIds) {
  const cols = "user_id,tool,score,duration_sec,created_at";
  let rows = [];
  if (Array.isArray(userIds)) {
    const ids = userIds.filter(Boolean);
    if (!ids.length) return new Map();
    for (let i = 0; i < ids.length && rows.length < 60000; i += 60) {
      const chunk = ids.slice(i, i + 60);
      try {
        const r = await fetchPaged(SUPABASE_URL + "/rest/v1/activity_records?select=" + cols +
          "&user_id=in.(" + chunk.map(encodeURIComponent).join(",") + ")&order=created_at.desc", 1000, 8);
        rows = rows.concat(Array.isArray(r) ? r : []);
      } catch (e) {}
    }
  } else {
    const url = SUPABASE_URL + "/rest/v1/activity_records?select=" + cols + "&order=created_at.desc";
    rows = await fetchPaged(url, 1000, 20).catch(function () { return []; });
  }
  const map = new Map();
  (Array.isArray(rows) ? rows : []).forEach(function (r) {
    if (!r.user_id) return;
    if (!map.has(r.user_id)) map.set(r.user_id, { count: 0, tools: {}, avg: null, scores: [], toolSum: {}, toolCount: {} });
    const agg = map.get(r.user_id);
    agg.count += 1;
    agg.tools[r.tool] = (agg.tools[r.tool] || 0) + 1;
    // 自主学习均分只取客观题训练（aalts/aarts 的正确率）；
    // 写作/翻译自评的 score 是 AI 写作质量分，与正确率不同量纲，单独在明细里看，不混入均分
    if (PRACTICE_TOOLS.indexOf(String(r.tool || "")) >= 0 && r.score != null && r.score !== "") {
      const n = Number(r.score);
      agg.scores.push(n);
      const tk = String(r.tool);
      agg.toolSum[tk] = (agg.toolSum[tk] || 0) + n;
      agg.toolCount[tk] = (agg.toolCount[tk] || 0) + 1;
    }
  });
  map.forEach(function (agg) {
    if (agg.scores.length) agg.avg = Math.round(agg.scores.reduce(function (a, b) { return a + b; }, 0) / agg.scores.length * 10) / 10;
    agg.toolAvg = {};
    Object.keys(agg.toolCount || {}).forEach(function (k) {
      if (agg.toolCount[k]) agg.toolAvg[k] = Math.round(agg.toolSum[k] / agg.toolCount[k] * 10) / 10;
    });
  });
  return map;
}

async function countOwners() {
  const up = await fetch(
    SUPABASE_URL + "/rest/v1/profiles?role=eq.owner&select=id",
    { headers: sbHeaders() }
  );
  if (!up.ok) return -1;
  const rows = await up.json().catch(function () { return []; });
  // 注意：不能加 limit=1，否则永远数出 1 个管理员，导致「保留一个管理员」误判
  return Array.isArray(rows) ? rows.length : 0;
}

// 建 Auth 用户 + 回写 profiles 角色/范围
async function createAccount(fields) {
  const account = clean(fields.account, 30);
  const realName = clean(fields.real_name, 30);
  const role = ROLES.indexOf(fields.role) >= 0 ? fields.role : "student";
  const password = String(fields.password == null ? "" : fields.password);
  const className = clean(fields.class_name, 30);
  const studentCode = clean(fields.student_code, 30);
  const scope = normScope(fields.scope_classes);

  if (!RE_ACCOUNT.test(account)) return { ok: false, status: 400, error: "账号需为 3–30 位字母、数字或 . _ -" };
  if (!realName) return { ok: false, status: 400, error: "请填写姓名" };
  if (password.length < 6) return { ok: false, status: 400, error: "初始密码至少 6 位" };

  const accountKey = account.toLowerCase();
  if (studentCode) {
    const dupCode = await fetch(
      SUPABASE_URL + "/rest/v1/profiles?student_code=eq." + encodeURIComponent(studentCode) + "&select=id,student_no&limit=1",
      { headers: sbHeaders() }
    );
    const dupRows = dupCode.ok ? await dupCode.json().catch(function () { return []; }) : [];
    if (Array.isArray(dupRows) && dupRows.length) {
      return { ok: false, status: 409, error: "学号 " + studentCode + " 已被账号 " + (dupRows[0].student_no || "") + " 使用（学号全站唯一）" };
    }
  }
  // 查重：student_no 统一存小写账号，用 eq 精确匹配（不能用 ilike：下划线在模式匹配中是单字符通配符）
  const dup = await fetch(
    SUPABASE_URL + "/rest/v1/profiles?student_no=eq." + encodeURIComponent(accountKey) + "&select=id&limit=1",
    { headers: sbHeaders() }
  );
  if (dup.ok) {
    const rows = await dup.json().catch(function () { return []; });
    if (Array.isArray(rows) && rows.length) return { ok: false, status: 409, error: "该账号已存在" };
  }

  const authEmail = hexAccount(account) + "@student.local";
  const meta = {
    student_no: accountKey,
    real_name: realName,
    nickname: realName,
    class_name: className || null,
    student_code: studentCode || null,
    role: role,
    scope_classes: scope
  };
  const up = await fetch(SUPABASE_URL + "/auth/v1/admin/users", {
    method: "POST",
    headers: sbHeaders(),
    body: JSON.stringify({ email: authEmail, password: password, email_confirm: true, user_metadata: meta })
  });
  const data = await up.json().catch(function () { return {}; });
  if (!up.ok) {
    const msg = data && data.error && data.error.message ? data.error.message : (data.msg || "创建账号失败");
    if (/already|exists|duplicate/i.test(msg)) return { ok: false, status: 409, error: "该账号已存在" };
    return { ok: false, status: up.status, error: msg };
  }
  const uid = data.id;

  // 触发器已按 metadata 建档；这里显式回写一次，保证角色与范围准确
  let classId = null;
  if (className) {
    const cls = await ensureClass(className);
    classId = cls ? cls.id : null;
  }
  // 管辖范围里的每个班也一并建档，避免 scope 有班、班级主数据缺失导致下拉不可见
  for (const sc of scope) { await ensureClass(sc); }
  const patch = await fetch(SUPABASE_URL + "/rest/v1/profiles?id=eq." + encodeURIComponent(uid), {
    method: "PATCH",
    headers: sbHeaders({ Prefer: "return=minimal" }),
    body: JSON.stringify({
      role: role,
      scope_classes: scope,
      real_name: realName,
      class_name: className || null,
      class_id: classId,
      student_no: accountKey,
      student_code: studentCode || null
    })
  });
  if (!patch.ok) {
    const d = await patch.json().catch(function () { return {}; });
    return { ok: false, status: 502, error: "账号已创建但档案回写失败", account: account, detail: d };
  }
  return { ok: true, account: account, id: uid, role: role, role_label: ROLE_LABEL[role] };
}

// ---------- 百分制换算（作业/考试：实际得分 ÷ 试卷总分 × 100）----------
async function attachPercent(subs) {
  const list = Array.isArray(subs) ? subs : [];
  const ids = Array.from(new Set(list.map(function (r) { return r.homework_id; }).filter(Boolean)));
  const map = {};
  if (ids.length) {
    for (let i = 0; i < ids.length; i += 80) {
      const c = ids.slice(i, i + 80);
      const u = SUPABASE_URL + "/rest/v1/homework?id=in.(" + c.map(encodeURIComponent).join(",") + ")&select=id,title,kind,total_score";
      const up = await fetch(u, { headers: sbHeaders() });
      const rows = up.ok ? await up.json().catch(function () { return []; }) : [];
      (Array.isArray(rows) ? rows : []).forEach(function (h) { map[h.id] = h; });
    }
  }
  return list.map(function (r) {
    const h = map[r.homework_id] || {};
    const total = Number(h.total_score || 0);
    const sc = Number(r.score);
    const percent = (isFinite(sc) && total > 0) ? Math.round((sc / total) * 1000) / 10 : null;
    return Object.assign({}, r, { percent: percent, hw_total: total || null, hw_title: h.title || "", hw_kind: h.kind || "" });
  });
}

export default async (req) => {
  if (!SUPABASE_URL || !SUPABASE_KEY) return json(500, { error: "服务端尚未配置 Supabase 环境变量" });

  const url = new URL(req.url, "http://localhost");
  const qAction = url.searchParams.get("action") || "";

  // ---------- 一次性初始化管理员 ----------
  // 库里还没有任何 owner 时可用；建好首个 owner 后此入口永久失效（返回 409）。
  if (req.method === "POST" && qAction === "bootstrap") {
    const given = String(req.headers.get("x-bootstrap-pass") || "").trim();
    if (!ADMIN_PASS) return json(500, { error: "服务端未配置初始化口令" });
    if (given !== ADMIN_PASS) return json(401, { error: "初始化口令不正确" });
    const owners = await countOwners();
    if (owners < 0) return json(502, { error: "读取账号库失败" });
    if (owners > 0) return json(409, { error: "管理员账号已存在，初始化入口已关闭" });

    let body = {};
    try { body = await req.json(); } catch (e) { return json(400, { error: "请求体不是合法 JSON" }); }
    const r = await createAccount({
      account: body.account, real_name: body.real_name, password: body.password, role: "owner"
    });
    if (!r.ok) return json(r.status || 400, { error: r.error, detail: r.detail });
    return json(200, { ok: true, account: r.account, message: "管理员账号已创建，请用该账号在账号登录页登录" });
  }

  // ---------- 学生也可用的自助动作（在角色拦截之前处理）----------
  // 注意：POST 的请求体只能读一次。这里读完后缓存到 bodyCache，
  // 后面的写操作（create-account / import-accounts / ban / delete / reset-password…）
  // 直接复用，避免二次 req.json() 报「请求体不是合法 JSON」（曾导致整页写操作全部失败）。
  let bodyCache = null;
  if (req.method === "POST") {
    let bodyS = {};
    try { const txtS = await req.text(); bodyS = txtS ? JSON.parse(txtS) : {}; } catch (e) { bodyS = {}; }
    bodyCache = bodyS;
    const actS = String(bodyS.action || "");
    if (actS === "touch-login" || actS === "me-update" || actS === "class-join") {
      let self;
      try {
        self = await resolveActor(req, true);
      } catch (e) {
        return json(502, { error: "鉴权服务暂不可用：" + e.message });
      }
      if (!self.ok) return json(self.status, { error: self.error, needLogin: !!self.needLogin });
      const meS = self.actor;
      req._body = bodyS;

      if (actS === "touch-login") {
        await fetch(SUPABASE_URL + "/rest/v1/profiles?id=eq." + encodeURIComponent(meS.id), {
          method: "PATCH", headers: sbHeaders({ Prefer: "return=minimal" }),
          body: JSON.stringify({ last_login_at: new Date().toISOString() })
        }).catch(function () {});
        return json(200, { ok: true });
      }

      if (actS === "me-update") {
        const patch = {};
        if (bodyS.real_name != null) {
          const rn = clean(bodyS.real_name, 30).replace(/[<>]/g, "");
          if (rn.length < 2) return json(400, { error: "请填写真实姓名（至少 2 个字）" });
          patch.real_name = rn;
          patch.nickname = rn;   // 兼容旧字段：昵称与实名同值，站内不再单独显示昵称
        }
        if (bodyS.phone != null) {
          const ph = clean(bodyS.phone, 20);
          if (!/^1[3-9]\d{9}$/.test(ph)) return json(400, { error: "请填写正确的 11 位手机号" });
          const dupP = await fetch(SUPABASE_URL + "/rest/v1/profiles?phone=eq." + encodeURIComponent(ph) + "&id=neq." + encodeURIComponent(meS.id) + "&select=id&limit=1", { headers: sbHeaders() });
          const pRows = dupP.ok ? await dupP.json().catch(function () { return []; }) : [];
          if (Array.isArray(pRows) && pRows.length) return json(409, { error: "该手机号已被其他账号使用" });
          patch.phone = ph;
        }
        if (bodyS.email != null) {
          const em = clean(bodyS.email, 100).toLowerCase();
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) return json(400, { error: "请填写正确的邮箱" });
          const dupE = await fetch(SUPABASE_URL + "/rest/v1/profiles?email=eq." + encodeURIComponent(em) + "&id=neq." + encodeURIComponent(meS.id) + "&select=id&limit=1", { headers: sbHeaders() });
          const eRows = dupE.ok ? await dupE.json().catch(function () { return []; }) : [];
          if (Array.isArray(eRows) && eRows.length) return json(409, { error: "该邮箱已被其他账号使用" });
          patch.email = em;
        }
        if (bodyS.qq != null) {
          const qq = clean(bodyS.qq, 12);
          if (qq && !/^\d{5,12}$/.test(qq)) return json(400, { error: "QQ 号应为 5–12 位数字" });
          patch.qq = qq;
        }
        if (bodyS.student_code != null) {
          const sc = clean(bodyS.student_code, 30);
          if (!sc) return json(400, { error: "学号不能为空" });
          const dup = await fetch(SUPABASE_URL + "/rest/v1/profiles?student_code=eq." + encodeURIComponent(sc) + "&id=neq." + encodeURIComponent(meS.id) + "&select=id&limit=1", { headers: sbHeaders() });
          const dRows = dup.ok ? await dup.json().catch(function () { return []; }) : [];
          if (Array.isArray(dRows) && dRows.length) return json(409, { error: "该学号已被其他账号使用（学号全站唯一）" });
          patch.student_code = sc;
        }
        if (!Object.keys(patch).length) return json(400, { error: "没有需要修改的字段" });
        const upS = await fetch(SUPABASE_URL + "/rest/v1/profiles?id=eq." + encodeURIComponent(meS.id), {
          method: "PATCH", headers: sbHeaders({ Prefer: "return=minimal" }), body: JSON.stringify(patch)
        });
        if (!upS.ok) { const dS = await upS.json().catch(function () { return {}; }); return json(502, { error: "保存失败", detail: dS }); }
        await auditLog(req, meS, "self-update", { type: "self", id: meS.id, account: meS.account }, patch);
        return json(200, { ok: true, message: "资料已保存" });
      }

      // class-join：仅学生
      if (meS.role !== "student") return json(403, { error: "只有学生账号可用班级码入班" });
      const code = clean(bodyS.code, 20).toUpperCase();
      if (!code) return json(400, { error: "请填写班级码" });
      const cr = await fetch(SUPABASE_URL + "/rest/v1/classes?code=eq." + encodeURIComponent(code) + "&disabled=eq.false&select=id,name&limit=1", { headers: sbHeaders() });
      const cRows = cr.ok ? await cr.json().catch(function () { return []; }) : [];
      const cls = Array.isArray(cRows) && cRows[0] ? cRows[0] : null;
      if (!cls) return json(400, { error: "班级码无效，请向任课老师确认" });
      // 一个学生可以加入多个班级：用另一个班的班级码即可直接追加
      const joined = (meS.classes && meS.classes.length) ? meS.classes.slice()
        : (meS.class_name ? [meS.class_name] : []);
      if (joined.indexOf(cls.name) >= 0) {
        return json(200, { ok: true, already: true, class_name: cls.name, my_classes: joined,
          message: "你已经在班级「" + cls.name + "」里了" });
      }
      const nextList = joined.concat([cls.name]);
      const keepMain = meS.class_name || cls.name;
      const upJ = await fetch(SUPABASE_URL + "/rest/v1/profiles?id=eq." + encodeURIComponent(meS.id), {
        method: "PATCH", headers: sbHeaders({ Prefer: "return=minimal" }),
        body: JSON.stringify({
          class_id: cls.id, class_name: keepMain, class_names: nextList
        })
      });
      if (!upJ.ok) { const dJ = await upJ.json().catch(function () { return {}; }); return json(502, { error: "入班失败", detail: dJ }); }
      await auditLog(req, meS, "class-join", { type: "class", id: cls.id, account: cls.name }, { code: code });
      return json(200, { ok: true, class_name: keepMain, my_classes: nextList, joined: cls.name,
        need_student_code: !meS.student_code,
        message: "已加入班级「" + cls.name + "」，你现在在 " + nextList.length + " 个班级（" + nextList.join("、") + "）" +
          (meS.student_code ? "" : "，请补填学号") });
    }
  }

  // ---------- 鉴权 ----------
  let resolved;
  try {
    // 「学生查本人明细」是学生端学习台看成绩用的只读接口，按学生身份放行（路由内再校验 id 必须等于本人）
    const wantSelf = req.method === "GET" && qAction === "student-detail";
    resolved = await resolveActor(req, wantSelf);
  } catch (e) {
    return json(502, { error: "鉴权服务暂不可用：" + e.message });
  }
  if (!resolved.ok) {
    return json(resolved.status, {
      error: resolved.error,
      needLogin: !!resolved.needLogin
    });
  }
  const actor = resolved.actor;
  const action = qAction || (req.method === "GET" ? "me" : "");

  // ---------- 身份信息 ----------
  if (req.method === "GET" && action === "me") {
    return json(200, {
      actor: { role: actor.role, role_label: ROLE_LABEL[actor.role], name: actor.name, account: actor.account, scope: actor.scope }
    });
  }

  // ---------- 班级主数据（含班级码；教师只看本人管辖班级）----------
  if (req.method === "GET" && action === "classes") {
    const cr = await fetch(
      SUPABASE_URL + "/rest/v1/classes?select=id,name,term,head_teacher_id,code,disabled,created_at&order=name.asc&limit=500",
      { headers: sbHeaders() }
    );
    const rows = cr.ok ? await cr.json().catch(function () { return []; }) : [];
    const list = (Array.isArray(rows) ? rows : []).filter(function (c) {
      return actor.role === "owner" ? true : classAllowed(actor, c.name || "");
    });
    const out = [];
    for (let i = 0; i < list.length; i++) {
      const c = list[i];
      const cnt = await fetch(
        SUPABASE_URL + "/rest/v1/profiles?class_name=eq." + encodeURIComponent(c.name) +
          "&role=eq.student&select=id",
        { headers: sbHeaders({ Prefer: "count=exact", Range: "0-0" }) }
      );
      let total = null;
      try {
        const cr2 = cnt.headers.get("content-range") || "";
        total = cr2.indexOf("/") >= 0 ? Number(cr2.split("/")[1]) : null;
      } catch (e) { total = null; }
      out.push({
        id: c.id, name: c.name, term: c.term || "", code: c.code || "",
        disabled: !!c.disabled, head_teacher_id: c.head_teacher_id || null,
        student_count: Number.isFinite(total) ? total : null,
        managed: actor.role === "owner" ? true : classAllowed(actor, c.name || "")
      });
    }
    return json(200, { classes: out, can_create: (actor.role === "owner" || actor.role === "teacher") });
  }

  // ---------- 审计日志（仅管理员）----------
  if (req.method === "GET" && action === "audit") {
    if (actor.role !== "owner") return json(403, { error: "仅管理员可查看审计日志" });
    const limit = Math.min(Math.max(Number(url.searchParams.get("limit") || 200), 1), 500);
    const tf = String(url.searchParams.get("target") || "").trim();
    let qs = "/rest/v1/admin_audit_logs?select=*&order=created_at.desc&limit=" + limit;
    if (tf && RE_UUID.test(tf)) qs += "&target_id=eq." + encodeURIComponent(tf);
    const ar = await fetch(SUPABASE_URL + qs, { headers: sbHeaders() });
    const logs = ar.ok ? await ar.json().catch(function () { return []; }) : [];
    return json(200, { logs: Array.isArray(logs) ? logs : [] });
  }

  // ---------- 全站概况（只读，仅管理员）----------
  if (req.method === "GET" && action === "overview") {
    if (actor.role !== "owner") return json(403, { error: "仅管理员可查看全站概况" });
    async function cnt(path) {
      try {
        const r = await fetch(SUPABASE_URL + path, { headers: sbHeaders({ Prefer: "count=exact", Range: "0-0" }) });
        const cr = r.headers.get("content-range") || "";
        const m = cr.match(/\/(\d+)/);
        if (m) return Number(m[1]);
        const rows = r.ok ? await r.json().catch(function () { return []; }) : [];
        return Array.isArray(rows) ? rows.length : 0;
      } catch (e) { return null; }
    }
    const iso7 = new Date(Date.now() - 7 * 86400000).toISOString();
    const iso30 = new Date(Date.now() - 30 * 86400000).toISOString();
    const [stuA, stuNull, tea, own, banned, clsAll, clsOff, clsCode, recAll, rec7, hwPub, hwDraft, subAll, subPend, postAll] =
      await Promise.all([
        cnt("/rest/v1/profiles?role=eq.student&select=id"),
        cnt("/rest/v1/profiles?role=is.null&select=id"),
        cnt("/rest/v1/profiles?role=eq.teacher&select=id"),
        cnt("/rest/v1/profiles?role=eq.owner&select=id"),
        cnt("/rest/v1/profiles?banned=is.true&select=id"),
        cnt("/rest/v1/classes?select=id"),
        cnt("/rest/v1/classes?disabled=is.true&select=id"),
        cnt("/rest/v1/classes?code=not.is.null&select=id"),
        cnt("/rest/v1/activity_records?select=id"),
        cnt("/rest/v1/activity_records?created_at=gte." + encodeURIComponent(iso7) + "&select=id"),
        cnt("/rest/v1/homework?status=eq.published&select=id"),
        cnt("/rest/v1/homework?status=eq.draft&select=id"),
        cnt("/rest/v1/homework_submissions?select=id"),
        cnt("/rest/v1/homework_submissions?graded=is.false&select=id"),
        cnt("/rest/v1/class_posts?select=id")
      ]);
    // 近 30 天按工具/模块统计（最多取 5000 行，够用且不会拖慢页面）
    let byTool = [];
    let active7 = null;
    let u7set = {};
    try {
      const rr = await fetch(SUPABASE_URL + "/rest/v1/activity_records?created_at=gte." + encodeURIComponent(iso30) +
        "&select=user_id,tool&order=created_at.desc&limit=5000", { headers: sbHeaders() });
      const rows = rr.ok ? await rr.json().catch(function () { return []; }) : [];
      const list = Array.isArray(rows) ? rows : [];
      const map = {};
      const u7 = {};
      const t7 = new Date(iso7).getTime();
      list.forEach(function (r) {
        const k = String(r.tool || "其他");
        map[k] = (map[k] || 0) + 1;
        if (r.user_id && r.created_at && new Date(r.created_at).getTime() >= t7) u7[r.user_id] = 1;
      });
      byTool = Object.keys(map).map(function (k) { return { tool: k, n: map[k] }; })
        .sort(function (a, b) { return b.n - a.n; }).slice(0, 10);
      active7 = Object.keys(u7).length;
      u7set = u7;
    } catch (e) { /* 统计失败不影响其它数字 */ }
    // 班级健康度（只读）：人数 / 近 7 日有练习的人数 / 待批主观题份数
    let classHealth = [];
    try {
      const pr = await fetch(SUPABASE_URL + "/rest/v1/profiles?role=eq.student&select=id,class_name&limit=5000", { headers: sbHeaders() });
      const prows = pr.ok ? await pr.json().catch(function () { return []; }) : [];
      const byCls = {};
      (Array.isArray(prows) ? prows : []).forEach(function (p) {
        const c = String(p.class_name || "").trim() || "（未填班级）";
        if (!byCls[c]) byCls[c] = { cls: c, total: 0, active7: 0, pending: 0 };
        byCls[c].total++;
        if (u7set[p.id]) byCls[c].active7++;
      });
      const hr = await fetch(SUPABASE_URL + "/rest/v1/homework?status=eq.published&select=id,class_name,total_score&limit=500", { headers: sbHeaders() });
      const hrows = hr.ok ? await hr.json().catch(function () { return []; }) : [];
      const hw2cls = {};
      const hwTotal = {};
      (Array.isArray(hrows) ? hrows : []).forEach(function (h) {
        hw2cls[h.id] = String(h.class_name || "").trim() || "（未填班级）";
        hwTotal[h.id] = Number(h.total_score || 0);
      });
      const sr = await fetch(SUPABASE_URL + "/rest/v1/homework_submissions?graded=is.false&select=homework_id&limit=5000", { headers: sbHeaders() });
      const srows = sr.ok ? await sr.json().catch(function () { return []; }) : [];
      (Array.isArray(srows) ? srows : []).forEach(function (r) {
        const c = hw2cls[r.homework_id];
        if (c && byCls[c]) byCls[c].pending++;
      });
      // 按班级并列用的两个补充数字：近 30 天练习条数、已交作业份数与均分（只读）
      const uidCls = {};
      (Array.isArray(prows) ? prows : []).forEach(function (p) { uidCls[p.id] = String(p.class_name || "").trim() || "（未填班级）"; });
      (Array.isArray(list) ? list : []).forEach(function (r) {
        const c = uidCls[r.user_id]; if (!c) return;
        if (!byCls[c]) byCls[c] = { cls: c, total: 0, active7: 0, pending: 0 };
        byCls[c].records = (byCls[c].records || 0) + 1;
      });
      try {
        const ar = await fetch(SUPABASE_URL + "/rest/v1/homework_submissions?select=homework_id,score&limit=5000", { headers: sbHeaders() });
        const arows = ar.ok ? await ar.json().catch(function () { return []; }) : [];
        (Array.isArray(arows) ? arows : []).forEach(function (r) {
          const c = hw2cls[r.homework_id]; if (!c) return;
          if (!byCls[c]) byCls[c] = { cls: c, total: 0, active7: 0, pending: 0 };
          byCls[c].hw_sub = (byCls[c].hw_sub || 0) + 1;
          const tot = hwTotal[r.homework_id] || 0;
          if (tot > 0 && r.score != null) {
            const pct = Math.max(0, Math.min(100, Number(r.score) / tot * 100));
            byCls[c].pct_sum = (byCls[c].pct_sum || 0) + pct;
            byCls[c].pct_n = (byCls[c].pct_n || 0) + 1;
          }
        });
      } catch (e) { /* 提交统计失败不影响其它数字 */ }
      classHealth = Object.keys(byCls).map(function (k) {
        const x = byCls[k];
        x.rate = x.total ? Math.round(x.active7 / x.total * 100) : 0;
        x.records = x.records || 0;
        x.hw_sub = x.hw_sub || 0;
        x.hw_avg = x.pct_n ? Math.round(x.pct_sum / x.pct_n * 10) / 10 : null;
        delete x.pct_sum; delete x.pct_n;
        return x;
      }).sort(function (a, b) {
        if (a.cls === "（未填班级）") return 1;
        if (b.cls === "（未填班级）") return -1;
        return b.total - a.total;
      }).slice(0, 40);
    } catch (e) { classHealth = []; }

    // 需留意（只读巡检）：停用账号仍活跃、学生未填班级/缺学号、班级无班级码、教师未指派班级
    let alerts = [];
    try {
      const pr2 = await fetch(SUPABASE_URL + "/rest/v1/profiles?select=id,role,class_name,student_no,student_code,banned,scope,real_name,nickname&limit=5000",
        { headers: sbHeaders() });
      const prows2 = pr2.ok ? await pr2.json().catch(function () { return []; }) : [];
      const list2 = Array.isArray(prows2) ? prows2 : [];
      const nm = function (p) { return p.real_name || p.nickname || p.student_no || p.id; };
      const bannedActive = list2.filter(function (p) { return p.banned === true && u7set[p.id]; }).map(nm);
      const noClass = list2.filter(function (p) { return (p.role || "student") === "student" && !String(p.class_name || "").trim(); }).map(nm);
      const noCode = list2.filter(function (p) { return (p.role || "student") === "student" && !String(p.student_code || "").trim(); }).map(nm);
      const teaNoScope = list2.filter(function (p) {
        if (p.role !== "teacher") return false;
        const sc = p.scope;
        return !(Array.isArray(sc) && sc.length) && !sc;
      }).map(nm);
      let clsNoCode = 0;
      try {
        const cr = await fetch(SUPABASE_URL + "/rest/v1/classes?select=id,name,code,disabled&limit=500", { headers: sbHeaders() });
        const crows = cr.ok ? await cr.json().catch(function () { return []; }) : [];
        clsNoCode = (Array.isArray(crows) ? crows : []).filter(function (c) { return !c.disabled && !String(c.code || "").trim(); }).length;
      } catch (e) { clsNoCode = 0; }
      const push = function (kind, level, title, arr, tip) {
        if (kind === "class_no_code") {
          if (!clsNoCode) return;
          alerts.push({ kind: kind, level: level, title: title, n: clsNoCode, tip: tip, sample: [] });
          return;
        }
        if (!arr.length) return;
        alerts.push({ kind: kind, level: level, title: title, n: arr.length, tip: tip, sample: arr.slice(0, 6) });
      };
      push("banned_active", "warn", "停用账号近 7 天仍有练习", bannedActive, "可能是误停用：账号被停用后仍在产生练习记录");
      push("no_class", "info", "学生未填班级", noClass, "未填班级的学生看不到班级作业，也不会进班级统计");
      push("no_code", "info", "学生缺学号", noCode, "学号是全站唯一标识，缺学号的账号在名单与导出里只能显示账号");
      push("class_no_code", "warn", "启用中的班级没有班级码", [], "没有班级码，学生无法用邀请码自助入班");
      push("teacher_no_scope", "info", "教师未指派班级", teaNoScope, "未指派班级的教师登进去只能看到空列表");
      // 已发布但已过截止、仍挂着的作业/考试
      try {
        const nowIso = new Date().toISOString();
        const hr2 = await fetch(SUPABASE_URL + "/rest/v1/homework?status=eq.published&due_at=lt." + encodeURIComponent(nowIso) +
          "&select=id,title,class_name,due_at&order=due_at.asc&limit=200", { headers: sbHeaders() });
        const hrows2 = hr2.ok ? await hr2.json().catch(function () { return []; }) : [];
        const arr2 = Array.isArray(hrows2) ? hrows2 : [];
        if (arr2.length) {
          alerts.push({ kind: "overdue_open", level: "info", title: "已过截止但仍是「已发布」", n: arr2.length,
            tip: "过了截止还保持发布状态，学生端仍可能看到入口；如需收卷请到作业页把它「关闭」",
            sample: arr2.slice(0, 6).map(function (h) { return (h.title || h.id) + "（" + String(h.due_at || "").slice(5, 10).replace("-", "/") + "）"; }) });
        }
      } catch (e) {}
    } catch (e) { alerts = []; }

    // 整班 7 天零练习（依赖上面的班级健康度）
    try {
      const dead = classHealth.filter(function (x) { return x.total > 0 && x.active7 === 0 && x.cls !== "（未填班级）"; });
      if (dead.length) {
        alerts.push({ kind: "dead_class", level: "warn", title: "近 7 天整班无练习", n: dead.length,
          tip: "这些班近 7 天没有任何练习记录，可能是班级已弃用、学生改用别的账号，或还没开始用",
          sample: dead.slice(0, 6).map(function (x) { return x.cls + "（" + x.total + " 人）"; }) });
      }
    } catch (e) {}

    let auditRows = [];
    try {
      const ar = await fetch(SUPABASE_URL + "/rest/v1/admin_audit_logs?select=id,actor_name,action,target_label,created_at&order=created_at.desc&limit=6",
        { headers: sbHeaders() });
      const aj = ar.ok ? await ar.json().catch(function () { return []; }) : [];
      auditRows = Array.isArray(aj) ? aj : [];
    } catch (e) { auditRows = []; }
    return json(200, {
      at: new Date().toISOString(),
      users: { student: (stuA || 0) + (stuNull || 0), teacher: tea || 0, owner: own || 0, banned: banned || 0 },
      classes: { total: clsAll || 0, disabled: clsOff || 0, withCode: clsCode || 0 },
      practice: { total: recAll, last7: rec7, active7: active7, byTool: byTool, window: "30d", capped: (rec7 != null && rec7 > 5000) },
      homework: { published: hwPub || 0, draft: hwDraft || 0, submissions: subAll || 0, pending: subPend || 0 },
      posts: postAll || 0,
      class_health: classHealth,
      class_total: (function () {
        const t = { cls: "全站合计", total: 0, active7: 0, pending: 0, records: 0, hw_sub: 0, hw_avg: null, rate: 0, _s: 0, _n: 0 };
        classHealth.forEach(function (x) {
          t.total += x.total || 0; t.active7 += x.active7 || 0; t.pending += x.pending || 0;
          t.records += x.records || 0; t.hw_sub += x.hw_sub || 0;
          if (x.hw_avg != null) { t._s += x.hw_avg * (x.hw_sub || 0); t._n += (x.hw_sub || 0); }
        });
        t.rate = t.total ? Math.round(t.active7 / t.total * 100) : 0;
        t.hw_avg = t._n ? Math.round(t._s / t._n * 10) / 10 : null;
        delete t._s; delete t._n;
        return t;
      })(),
      alerts: alerts,
      audit: auditRows
    });
  }

  // ---------- 本周计划提醒记录（教师看本人发出的，管理员看全部）----------
  if (req.method === "GET" && action === "notify-log") {
    let qs = "/rest/v1/messages_dm?content=like." + encodeURIComponent("【本周计划】*") +
      "&select=id,to_id,to_name,class_name,content,created_at,read_at&order=created_at.desc&limit=200";
    if (actor.role !== "owner") qs += "&from_id=eq." + encodeURIComponent(actor.id);
    const r = await fetch(SUPABASE_URL + qs, { headers: sbHeaders() });
    const rows = r.ok ? await r.json().catch(function () { return []; }) : [];
    const list = Array.isArray(rows) ? rows : [];
    const read = list.filter(function (x) { return x.read_at; }).length;
    return json(200, { logs: list, total: list.length, read: read });
  }

  // ---------- 学生端「本周 15 分钟计划」完成度（教师看本班，管理员按所选班级看）----------
  // 2027-01-01 第四十二轮：改为按班查询（class=），不再全站拼所有班级的学生数组
  if (req.method === "GET" && action === "week-plan") {
    const cls = clean(url.searchParams.get("class") || "", 40);
    const bjNow = new Date(Date.now() + 8 * 3600000);
    const dow = (bjNow.getUTCDay() + 6) % 7;
    const monUTC = Date.UTC(bjNow.getUTCFullYear(), bjNow.getUTCMonth(), bjNow.getUTCDate() - dow);
    const monStr = new Date(monUTC).toISOString().slice(0, 10);
    const since = new Date(monUTC - 8 * 3600000).toISOString();   // 北京周一 00:00 → UTC
    const scopeOut = actor.role === "owner" ? "all" : (actor.scope || []);
    if (!cls) {
      return json(200, { week_mon: monStr, scope: scopeOut, needClass: true,
        summary: { total: 0, started: 0, rate: 0, avg_days: 0 }, classes: [] });
    }
    if (!classAllowed(actor, cls)) return json(403, { error: "无权查看该班级的本周计划" });
    const stu = await fetchClassStudents(actor, cls);
    const ids = stu.map(function (p) { return p.id; });
    const byUser = {};
    for (let i = 0; i < ids.length; i += 60) {
      const chunk = ids.slice(i, i + 60);
      try {
        const rr = await fetch(SUPABASE_URL + "/rest/v1/activity_records?tool=eq.review_week&created_at=gte." +
          encodeURIComponent(since) + "&user_id=in.(" + chunk.map(encodeURIComponent).join(",") +
          ")&select=user_id,payload,created_at&order=created_at.desc&limit=1000", { headers: sbHeaders() });
        const rows = rr.ok ? await rr.json().catch(function () { return []; }) : [];
        (Array.isArray(rows) ? rows : []).forEach(function (r) {
          if (!r.user_id || byUser[r.user_id] !== undefined) return;
          const p = r.payload || {};
          if (p.mon !== monStr) return;
          const done = Array.isArray(p.done) ? p.done.map(Number).filter(function (d) { return d >= 0 && d < 7; }) : [];
          byUser[r.user_id] = done;
        });
      } catch (e) {}
    }
    const g = { class_name: cls, total: 0, started: 0, days_sum: 0, students: [] };
    stu.forEach(function (p) {
      g.total++;
      const done = byUser[p.id] || [];
      if (done.length) { g.started++; g.days_sum += done.length; }
      g.students.push({
        id: p.id, name: p.real_name || p.nickname || p.student_no || "",
        student_no: p.student_no || p.student_code || "", days: done.length, done: done
      });
    });
    g.avg_days = g.total ? Math.round(g.days_sum / g.total * 10) / 10 : 0;
    g.rate = g.total ? Math.round(g.started / g.total * 100) : 0;
    g.students.sort(function (a, b) { return b.days - a.days || String(a.name).localeCompare(String(b.name)); });
    return json(200, {
      week_mon: monStr,
      scope: scopeOut,
      class: cls,
      summary: {
        total: g.total, started: g.started,
        rate: g.total ? Math.round(g.started / g.total * 100) : 0,
        avg_days: g.total ? Math.round(g.days_sum / g.total * 10) / 10 : 0
      },
      classes: [g]
    });
  }

  // ---------- 学生列表（teacher 按班级过滤）----------
  // 2027-01-01 第四十二轮：数据量防爆——服务端按班查询，不再全站拉 profiles/activity_records
  if (req.method === "GET" && action === "list") {
    const actorOut = { role: actor.role, role_label: ROLE_LABEL[actor.role], name: actor.name, account: actor.account, scope: actor.scope };
    const metaMode = String(url.searchParams.get("meta") || "") === "1";
    if (metaMode) {
      const classes = await visibleClassNamesLight(actor);
      const totalAll = await countStudentsExact();
      let totalStu = totalAll;
      if (actor.role === "teacher" && actor.scope.indexOf("*") < 0) {
        const pairs = await fetchClassPairs();
        const mine = (actor.scope || []);
        totalStu = mine.length ? pairs.filter(function (p) { return classListsOf(p).some(function (c) { return mine.indexOf(c) >= 0; }); }).length : 0;
      }
      return json(200, { meta: 1, students: [], classes: classes, total_students: totalStu, total_classes: classes.length, actor: actorOut });
    }
    const qRaw = String(url.searchParams.get("q") || "").trim();
    const q = qRaw.toLowerCase();
    const classFilter = clean(url.searchParams.get("class") || "", 40);
    const limit = Math.min(Math.max(Number(url.searchParams.get("limit") || 500), 1), 2000);
    function mapStudent(p, recordMap) {
      const agg = recordMap.get(p.id) || { count: 0, tools: {}, avg: null };
      return {
        id: p.id, student_no: p.student_no, student_code: p.student_code || "",
        real_name: p.real_name || "", nickname: p.nickname, phone: p.phone || "", email: p.email || "", qq: p.qq || "",
        class_name: p.class_name || "",
        class_names: (Array.isArray(p.class_names) && p.class_names.length) ? p.class_names : (p.class_name ? [p.class_name] : []),
        role: p.role || "student", banned: !!p.banned, banned_reason: p.banned_reason || "",
        created_at: p.created_at, last_login_at: p.last_login_at,
        record_count: agg.count, avg_score: agg.avg
      };
    }
    function kwHit(p) {
      if (!q) return true;
      return [p.student_no, p.student_code, p.real_name, p.nickname, p.phone, p.email, p.qq, p.class_name].some(function (f) {
        return String(f || "").toLowerCase().includes(q);
      });
    }
    let classesCache = null;
    async function classesOf() { if (!classesCache) classesCache = await visibleClassNamesLight(actor); return classesCache; }

    if (classFilter) {
      if (!classAllowed(actor, classFilter)) return json(403, { error: "无权查看该班级的学生" });
      const all = await fetchClassStudents(actor, classFilter);
      const matched = q ? all.filter(kwHit) : all;
      const total = matched.length;
      const page = matched.slice(0, limit);
      const recordMap = await fetchRecordMap(page.map(function (p) { return p.id; }));
      const out = page.map(function (p) { return mapStudent(p, recordMap); });
      return json(200, { students: out, total: total, truncated: total > out.length, classes: await classesOf(), class: classFilter, actor: actorOut });
    }
    if (q) {
      // 未选班级时的全站搜索：服务端 ilike 限定，最多 200 条，不再扫全表
      const kw = qRaw.replace(/[,()*]/g, " ").trim();
      if (!kw) return json(200, { students: [], total: 0, truncated: false, classes: await classesOf(), actor: actorOut });
      const or = ["student_no", "student_code", "real_name", "nickname"].map(function (f) {
        return f + ".ilike.*" + encodeURIComponent(kw) + "*";
      }).join(",");
      let rows = [];
      try {
        const r = await fetch(SUPABASE_URL + "/rest/v1/profiles?role=eq.student&or=(" + or + ")&select=" + STU_COLS + "&order=created_at.desc&limit=200", { headers: sbHeaders() });
        rows = r.ok ? await r.json().catch(function () { return []; }) : [];
      } catch (e) { rows = []; }
      rows = Array.isArray(rows) ? rows : [];
      if (actor.role === "teacher" && actor.scope.indexOf("*") < 0) {
        const mine = actor.scope || [];
        rows = rows.filter(function (p) { return classListsOf(p).some(function (c) { return mine.indexOf(c) >= 0; }); });
      }
      const recordMap = await fetchRecordMap(rows.map(function (p) { return p.id; }));
      const out = rows.map(function (p) { return mapStudent(p, recordMap); });
      return json(200, { students: out, total: out.length, truncated: false, classes: await classesOf(), actor: actorOut });
    }
    // 没选班级也没关键词：不回学生（防全量展开）
    return json(200, { students: [], total: 0, truncated: false, classes: await classesOf(), actor: actorOut, needClass: true });
  }

  // ---------- 管理员/老师账号列表（仅 owner；分页 + 搜索，防账号增多卡死）----------
  if (req.method === "GET" && action === "accounts") {
    if (actor.role !== "owner") return json(403, { error: "仅管理员可查看并管理管理员与老师账号" });
    const limit = Math.min(Math.max(Number(url.searchParams.get("limit") || 200), 1), 500);
    const offset = Math.max(Number(url.searchParams.get("offset") || 0), 0);
    const roleF = String(url.searchParams.get("role") || "").trim();
    const kw = String(url.searchParams.get("q") || "").replace(/[,()*]/g, " ").trim();
    const sel = "id,student_no,real_name,nickname,class_name,role,scope_classes,banned,created_at,last_login_at";
    let u = SUPABASE_URL + "/rest/v1/profiles?select=" + sel + "&order=role.asc,created_at.desc&role=" +
      ((roleF === "owner" || roleF === "teacher") ? ("eq." + roleF) : "in.(owner,teacher)");
    if (kw) {
      u += "&or=(" + ["student_no", "real_name", "nickname"].map(function (f) { return f + ".ilike.*" + encodeURIComponent(kw) + "*"; }).join(",") + ")";
    }
    const up = await fetch(u, { headers: sbHeaders({ Prefer: "count=exact", Range: offset + "-" + (offset + limit - 1) }) });
    if (!up.ok) throw new Error("读取管理员/老师列表失败");
    const rows = await up.json().catch(function () { return []; });
    let total = null;
    const m = (up.headers.get("content-range") || "").match(/\/(\d+)/);
    if (m) total = Number(m[1]);
    const accounts = Array.isArray(rows) ? rows : [];
    return json(200, { accounts: accounts, total: total == null ? accounts.length : total, offset: offset, limit: limit,
      truncated: total != null ? (offset + accounts.length < total) : false });
  }

  // ---------- 本班成绩汇总（按人聚合：练习 + 作业/考试）----------
  // ---------- 首屏待办：未交人数 / 待批主观题 ----------
  // 2027-01-01 第四十二轮：不再全量拉 profiles（select=*）；只用「id+班级」两列轻量统计，按班聚合人数，防数据量剧增卡死。
  if (req.method === "GET" && action === "todo") {
    const pairsAll = await fetchClassPairs();
    let pairs = pairsAll;
    if (actor.role === "teacher" && actor.scope.indexOf("*") < 0) {
      const mine = (actor.scope || []);
      pairs = mine.length ? pairsAll.filter(function (p) { return classListsOf(p).some(function (c) { return mine.indexOf(c) >= 0; }); }) : [];
    }
    const stuN = pairs.length;
    const clsCount = {};
    pairs.forEach(function (p) {
      const c = String(p.class_name || "").trim();
      if (c) clsCount[c] = (clsCount[c] || 0) + 1;
    });
    const classes = Object.keys(clsCount);
    let hws = [];
    if (classes.length || actor.role === "owner") {
      let qh = SUPABASE_URL + "/rest/v1/homework?select=id,title,kind,class_name,status,due_at,question_count&status=eq.published&limit=200&order=created_at.desc";
      if (actor.role === "teacher") {
        if (classes.length) qh += "&class_name=in.(" + classes.map(encodeURIComponent).join(",") + ")";
        else qh += "&class_name=eq.__none__";
      }
      const r = await fetch(qh, { headers: sbHeaders() });
      const rr = r.ok ? await r.json().catch(function () { return []; }) : [];
      hws = Array.isArray(rr) ? rr : [];
    }
    const stuIdSet = {};
    pairs.forEach(function (p) { if (p.id) stuIdSet[p.id] = 1; });
    const hwIds = hws.map(function (x) { return x.id; });
    let subs = [];
    if (hwIds.length && stuN) {
      for (let i = 0; i < hwIds.length; i += 80) {
        const c = hwIds.slice(i, i + 80).map(encodeURIComponent).join(",");
        const up = await fetch(SUPABASE_URL + "/rest/v1/homework_submissions?homework_id=in.(" + c +
          ")&select=homework_id,student_id,graded&limit=5000", { headers: sbHeaders() });
        if (up.ok) {
          const rows = await up.json().catch(function () { return []; });
          subs = subs.concat(Array.isArray(rows) ? rows : []);
        }
      }
    }
    const perHw = {};
    let toGrade = 0;
    const seenSub = {};
    subs.forEach(function (s) {
      if (!stuIdSet[s.student_id]) return;
      const k = s.homework_id + "|" + s.student_id;
      if (!seenSub[k]) { seenSub[k] = 1; perHw[s.homework_id] = (perHw[s.homework_id] || 0) + 1; }
      if (s.graded === false) toGrade += 1;
    });
    let unsubmitted = 0;
    let unsubmittedPapers = 0;
    const items = [];
    hws.forEach(function (h) {
      const clsCountN = clsCount[h.class_name || ""] || 0;
      if (!clsCountN) return;
      const done = perHw[h.id] || 0;
      const miss = Math.max(0, clsCountN - done);
      unsubmitted += miss;
      if (miss > 0) unsubmittedPapers += 1;
      items.push({ id: h.id, title: h.title, kind: h.kind, class_name: h.class_name, due_at: h.due_at,
        total: clsCountN, done: done, missing: miss });
    });
    items.sort(function (a, b) { return (b.missing - a.missing) || String(a.due_at || "").localeCompare(String(b.due_at || "")); });
    // 未读私信条数
    let unread = 0;
    try {
      const urg = await fetch(SUPABASE_URL + "/rest/v1/messages_dm?to_id=eq." + encodeURIComponent(actor.id) +
        "&read_at=is.null&select=id", { headers: sbHeaders({ Prefer: "count=exact" }) });
      const cr = urg.headers.get("content-range") || "";
      const m0 = cr.match(/\/(\d+)/);
      if (m0) unread = Number(m0[1]) || 0;
      else { const rows0 = urg.ok ? await urg.json().catch(function () { return []; }) : []; unread = Array.isArray(rows0) ? rows0.length : 0; }
    } catch (e) { unread = 0; }
    function cnDay(iso) {
      if (!iso) return "";
      const t = new Date(iso).getTime();
      if (!isFinite(t)) return "";
      return new Date(t + 8 * 3600 * 1000).toISOString().slice(0, 10);
    }
    const today = new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10);
    const dueToday = items.filter(function (x) { return x.missing > 0 && cnDay(x.due_at) === today; }).length;
    return json(200, { students: stuN, classes: classes.length, homework: hws.length,
      unsubmitted: unsubmitted, unsubmittedPapers: unsubmittedPapers, toGrade: toGrade, unread: unread,
      dueToday: dueToday, items: items.slice(0, 6) });
  }

  // 2027-01-01 第四十二轮：成绩汇总改为「先选班级」，服务端按班查（不再全站聚合）
  if (req.method === "GET" && action === "scores") {
    const metaMode = String(url.searchParams.get("meta") || "") === "1";
    const cls = clean(url.searchParams.get("class") || url.searchParams.get("class_name") || "", 40);
    let pairs = await fetchClassPairs();
    let visClasses;
    let counts = {};
    if (actor.role === "teacher" && actor.scope.indexOf("*") < 0) {
      const mine = (actor.scope || []);
      pairs = pairs.filter(function (p) { return classListsOf(p).some(function (c) { return mine.indexOf(c) >= 0; }); });
    }
    visClasses = await visibleClassNamesLight(actor);
    pairs.forEach(function (p) {
      classListsOf(p).forEach(function (c) { if (c) counts[c] = (counts[c] || 0) + 1; });
    });
    let totalStu = pairs.length;
    if (metaMode) {
      return json(200, { meta: 1, classes: visClasses, counts: counts, total_students: totalStu,
        total_classes: visClasses.length, needClass: true });
    }
    if (!cls) {
      return json(200, { students: [], classes: visClasses, counts: counts, count: 0, missing_code: 0,
        needClass: true, message: "请先选择班级" });
    }
    if (!classAllowed(actor, cls)) return json(403, { error: "无权查看该班级的成绩" });
    const students = await fetchClassStudents(actor, cls);
    const ids = students.map(function (p) { return p.id; });
    const recordMap = await fetchRecordMap(ids);

    let subs = [];
    if (ids.length) {
      for (let i = 0; i < ids.length; i += 80) {
        const c = ids.slice(i, i + 80);
        const u = SUPABASE_URL + "/rest/v1/homework_submissions?student_id=in.(" + c.map(encodeURIComponent).join(",") +
          ")&select=student_id,homework_id,score,late,graded,submitted_at";
        const up = await fetch(u, { headers: sbHeaders() });
        if (up.ok) {
          const rows = await up.json().catch(function () { return []; });
          subs = subs.concat(Array.isArray(rows) ? rows : []);
        }
      }
    }
    subs = await attachPercent(subs);
    const subMap = new Map();
    subs.forEach(function (r) {
      if (!subMap.has(r.student_id)) subMap.set(r.student_id, { done: 0, late: 0, scores: [], hw: [], exam: [], last: "" });
      const a = subMap.get(r.student_id);
      a.done += 1;
      if (r.late) a.late += 1;
      if (r.percent != null) {
        a.scores.push(Number(r.percent));
        if (r.hw_kind === "exam") a.exam.push(Number(r.percent)); else a.hw.push(Number(r.percent));
      }
      if (r.submitted_at && r.submitted_at > a.last) a.last = r.submitted_at;
    });

    const limit = Math.min(Math.max(Number(url.searchParams.get("limit") || 1000), 1), 2000);
    const allRows = students.map(function (p) {
      const agg = recordMap.get(p.id) || { count: 0, avg: null, tools: {}, toolAvg: {} };
      const hw = subMap.get(p.id) || { done: 0, late: 0, scores: [], hw: [], exam: [], last: "" };
      return {
        id: p.id,
        student_code: p.student_code || "",
        student_no: p.student_no,
        real_name: p.real_name || "",
        nickname: p.nickname || "",
        class_name: p.class_name || "",
        class_names: (Array.isArray(p.class_names) && p.class_names.length) ? p.class_names : (p.class_name ? [p.class_name] : []),
        banned: !!p.banned,
        record_count: agg.count,
        avg_score: agg.avg,
        tools: agg.tools || {},
        tool_avg: agg.toolAvg || {},
        hw_done: hw.done,
        hw_late: hw.late,
        hw_avg: hw.scores.length ? Math.round(hw.scores.reduce(function (a, b) { return a + b; }, 0) / hw.scores.length * 10) / 10 : null,
        homework_avg: hw.hw.length ? Math.round(hw.hw.reduce(function (a, b) { return a + b; }, 0) / hw.hw.length * 10) / 10 : null,
        exam_avg: hw.exam.length ? Math.round(hw.exam.reduce(function (a, b) { return a + b; }, 0) / hw.exam.length * 10) / 10 : null,
        homework_count: hw.hw.length,
        exam_count: hw.exam.length,
        last_submit: hw.last || "",
        last_login_at: p.last_login_at || "",
        created_at: p.created_at || ""
      };
    });
    const rows = allRows.slice(0, limit);

    return json(200, {
      students: rows,
      classes: visClasses,
      counts: counts,
      class: cls,
      total: allRows.length,
      truncated: allRows.length > rows.length,
      count: rows.length,
      missing_code: allRows.filter(function (r) { return !r.student_code; }).length
    });
  }

  // ---------- 班级名单（教师导入的姓名+学号，用于与自注册学生匹配）----------
  if (req.method === "GET" && action === "roster") {
    const cls = String(url.searchParams.get("class_name") || "");
    if (!cls) return json(400, { error: "请指定班级" });
    if (!inScope(actor, cls)) return json(403, { error: "只能查看本人管辖班级的名单" });
    const r = await fetch(SUPABASE_URL + "/rest/v1/class_roster?class_name=eq." + encodeURIComponent(cls) +
      "&select=*&order=student_no.asc&limit=5000", { headers: sbHeaders() });
    const rows = r.ok ? await r.json().catch(function () { return []; }) : [];
    const list = Array.isArray(rows) ? rows : [];
    // 实时核对：以 profiles 为准判断是否已入班（学号字段 student_code 优先，兼容只填账号的存量数据）
    const key = function (v) { return String(v == null ? "" : v).trim().toUpperCase(); };
    const nos = list.map(function (x) { return x.student_no; });
    let profMap = {};
    if (nos.length) {
      for (let i = 0; i < nos.length; i += 80) {
        const chunk = nos.slice(i, i + 80).map(encodeURIComponent).join(",");
        const p = await fetch(SUPABASE_URL + "/rest/v1/profiles?or=(student_code.in.(" + chunk + "),student_no.in.(" + chunk + "))" +
          "&select=id,student_no,real_name,class_name,student_code&limit=1000", { headers: sbHeaders() });
        const pr = p.ok ? await p.json().catch(function () { return []; }) : [];
        (Array.isArray(pr) ? pr : []).forEach(function (x) {
          if (x.student_code) profMap["C:" + key(x.student_code)] = x;
          if (x.student_no) profMap["N:" + key(x.student_no)] = x;
        });
      }
    }
    const items = list.map(function (x) {
      const p = profMap["C:" + key(x.student_no)] || profMap["N:" + key(x.student_no)] || null;
      const state = !p ? "pending" : (p.class_name === x.class_name ? "joined" : (p.class_name ? "other" : "pending"));
      return { id: x.id, class_name: x.class_name, student_no: x.student_no, real_name: x.real_name,
        profile_id: p ? p.id : (x.profile_id || null), profile_real_name: p ? (p.real_name || "") : "",
        profile_class: p ? (p.class_name || "") : "", student_code: p ? (p.student_code || "") : "",
        state: state };
    });
    const joined = items.filter(function (x) { return x.state === "joined"; }).length;
    // 已注册但没进「导入名单」的学生也补进名册：否则名册 0 行、学生名单 2 人，两个口径对不上
    try {
      const inList = {};
      items.forEach(function (x) { inList[key(x.student_no)] = 1; });
      const q2 = SUPABASE_URL + "/rest/v1/profiles?class_name=eq." + encodeURIComponent(cls) +
        "&role=eq.student&select=id,student_no,real_name,class_name,student_code&order=student_no.asc&limit=2000";
      const p2 = await fetch(q2, { headers: sbHeaders() });
      const extra = p2.ok ? await p2.json().catch(function () { return []; }) : [];
      (Array.isArray(extra) ? extra : []).forEach(function (p) {
        const sn = p.student_code || p.student_no || "";
        if (!sn || inList[key(sn)] || inList[key(p.student_no || "")]) return;
        inList[key(sn)] = 1;
        items.push({ id: null, class_name: p.class_name || cls, student_no: sn, real_name: p.real_name || "",
          profile_id: p.id, profile_real_name: p.real_name || "", profile_class: p.class_name || "",
          student_code: p.student_code || "", state: "joined", from_profile: true });
      });
      items.sort(function (a, b) { return String(a.student_no).localeCompare(String(b.student_no)); });
    } catch (e) { /* 补全失败不影响原有名册 */ }
    const joined2 = items.filter(function (x) { return x.state === "joined"; }).length;
    return json(200, { ok: true, items: items, total: items.length, joined: joined2, pending: items.length - joined2 });
  }

  // ---------- 本班作业/考试提交明细（导出用）----------
  // 2027-01-01 第四十二轮：按所选班级取（class=），不再全站拉全部学生
  if (req.method === "GET" && action === "hw-records") {
    const clsF = clean(url.searchParams.get("class") || "", 40);
    let stuList = [];
    if (clsF) {
      if (!classAllowed(actor, clsF)) return json(403, { error: "无权查看该班级的作业记录" });
      stuList = await fetchClassStudents(actor, clsF);
    } else if (actor.role === "teacher") {
      const sc = (actor.scope || []).filter(function (x) { return x && x !== "*"; });
      for (const c1 of sc) {
        const part = await fetchClassStudents(actor, c1);
        stuList = stuList.concat(part);
      }
      const seenT = {}; stuList = stuList.filter(function (p) { if (seenT[p.id]) return false; seenT[p.id] = 1; return true; });
    } else {
      return json(400, { error: "请先选择班级", needClass: true });
    }
    const ids = stuList.map(function (p) { return p.id; });
    if (!ids.length) return json(200, { records: [], homework: [], class: clsF });
    let recs = [];
    for (let i = 0; i < ids.length; i += 80) {
      const c = ids.slice(i, i + 80);
      const u = SUPABASE_URL + "/rest/v1/homework_submissions?student_id=in.(" + c.map(encodeURIComponent).join(",") +
        ")&select=student_id,student_no,student_name,score,auto_score,manual_score,late,graded,submitted_at,homework:homework_id(title,kind,due_at)&order=submitted_at.desc&limit=5000";
      const up = await fetch(u, { headers: sbHeaders() });
      if (up.ok) {
        const rows = await up.json().catch(function () { return []; });
        recs = recs.concat(Array.isArray(rows) ? rows : []);
      }
    }
    recs = await attachPercent(recs);
    return json(200, { records: recs, class: clsF });
  }

  // ---------- 某生全量明细（练习 + 作业/考试）----------
  if (req.method === "GET" && action === "student-detail") {
    const id = String(url.searchParams.get("id") || "");
    if (!id) return json(400, { error: "缺少学生 id" });
    const me2 = await getProfileById(id);
    // 学生本人可查自己的明细（用于学习台「我的成绩」看板），教师/管理员按管辖范围
    const self = actor && actor.id && actor.id === id;
    if (!me2 || (!inScope(actor, me2) && !self)) return json(403, { error: "无权查看该学生，或该生不在你的管辖范围" });

    const recUrl = SUPABASE_URL + "/rest/v1/activity_records?user_id=eq." + encodeURIComponent(id) +
      "&select=tool,score,duration_sec,payload,created_at&order=created_at.desc&limit=500";
    const recUp = await fetch(recUrl, { headers: sbHeaders() });
    const records = recUp.ok ? await recUp.json().catch(function () { return []; }) : [];

    const subUrl = SUPABASE_URL + "/rest/v1/homework_submissions?student_id=eq." + encodeURIComponent(id) +
      "&select=homework_id,score,auto_score,manual_score,late,graded,submitted_at,answers&order=submitted_at.desc&limit=200";
    const subUp = await fetch(subUrl, { headers: sbHeaders() });
    const submissions = subUp.ok ? await subUp.json().catch(function () { return []; }) : [];

    let hwTitles = {};
    const hwIds = Array.from(new Set((Array.isArray(submissions) ? submissions : []).map(function (x) { return x.homework_id; })));
    if (hwIds.length) {
      const hwUp = await fetch(SUPABASE_URL + "/rest/v1/homework?id=in.(" + hwIds.map(encodeURIComponent).join(",") +
        ")&select=id,title,kind,due_at", { headers: sbHeaders() });
      const hwRows = hwUp.ok ? await hwUp.json().catch(function () { return []; }) : [];
      (Array.isArray(hwRows) ? hwRows : []).forEach(function (h) { hwTitles[h.id] = h; });
    }

    const subsOut = await attachPercent(Array.isArray(submissions) ? submissions : []);
    return json(200, { profile: me2, records: Array.isArray(records) ? records : [],
      submissions: subsOut, homework: hwTitles });
  }

  // ---------- 某生练习明细 ----------
  if (req.method === "GET" && action === "records") {
    const id = String(url.searchParams.get("id") || "");
    if (!id) return json(400, { error: "缺少学生 id" });
    const me = await getProfileById(id);
    if (!me || !inScope(actor, me)) return json(403, { error: "无权查看该学生，或该生不在你的管辖范围" });

    const recUrl = SUPABASE_URL + "/rest/v1/activity_records?user_id=eq." + encodeURIComponent(id) +
      "&select=tool,score,duration_sec,payload,created_at&order=created_at.desc&limit=500";
    const upstream = await fetch(recUrl, { headers: sbHeaders() });
    if (!upstream.ok) throw new Error("读取练习记录失败");
    const records = await upstream.json();
    return json(200, { profile: me, records: Array.isArray(records) ? records : [] });
  }

  // ---------- 班级公告 / 通知 / 讨论板（教师限本班，owner 全部）----------
  if (req.method === "GET" && action === "class-posts") {
    const cls = clean(url.searchParams.get("class"), 40);
    if (cls && !classAllowed(actor, cls)) return json(403, { error: "无权查看该班级的公告与讨论" });
    let u = SUPABASE_URL + "/rest/v1/class_posts?select=id,class_name,kind,title,content,author_name,author_role,pinned,created_at,reply_count" +
      "&order=pinned.desc,created_at.desc&limit=200";
    if (cls) u += "&class_name=eq." + encodeURIComponent(cls);
    else if (actor.role === "teacher" && actor.scope.indexOf("*") < 0) {
      if (!actor.scope.length) u += "&class_name=eq.__none__";
      else u += "&class_name=in.(" + actor.scope.map(encodeURIComponent).join(",") + ")";
    }
    const up = await fetch(u, { headers: sbHeaders() });
    if (!up.ok) return json(502, { error: "读取班级公告失败" });
    const posts = await up.json().catch(function () { return []; });

    let clsList = actor.role === "owner" ? [] : actor.scope.slice();
    if (actor.role === "owner") {
      // 班级清单一并收集附加班（class_names），避免只出现主班
      const cp = await fetch(SUPABASE_URL + "/rest/v1/profiles?select=class_name,class_names&limit=5000", { headers: sbHeaders() });
      const rows0 = cp.ok ? await cp.json().catch(function () { return []; }) : [];
      const seen = {};
      (Array.isArray(rows0) ? rows0 : []).forEach(function (r) {
        if (r && r.class_name) seen[r.class_name] = 1;
        (Array.isArray(r && r.class_names) ? r.class_names : []).forEach(function (c) { if (c) seen[c] = 1; });
      });
      clsList = Object.keys(seen).sort();
    }
    return json(200, { posts: Array.isArray(posts) ? posts : [], classes: clsList });
  }

  // ---------- 导出 CSV ----------
  if (req.method === "GET" && action === "export") {
    const type = String(url.searchParams.get("type") || "list");
    const classFilter = String(url.searchParams.get("class") || "").trim();
    const profiles = await fetchAllProfiles(actor);
    const recordMap = await fetchRecordMap();

    // 一个学生可加入多个班级：class_names 为准，主班 class_name 兜底；主班排在最前
    const clsListOf = function (p) {
      const main = (p.class_name || "").trim();
      const arr = (Array.isArray(p.class_names) ? p.class_names : [])
        .map(function (x) { return String(x || "").trim(); }).filter(Boolean);
      if (main && arr.indexOf(main) < 0) arr.unshift(main);
      return arr;
    };
    const inCls = function (p, c) {
      if (!c) return true;
      return clsListOf(p).indexOf(c) >= 0;
    };

    const profList = classFilter ? profiles.filter(function (p) { return inCls(p, classFilter); }) : profiles;
    let rows = profList.map(function (p) {
      const agg = recordMap.get(p.id) || { count: 0, avg: null };
      return {
        student_no: p.student_no, student_code: p.student_code || "", real_name: p.real_name || "", nickname: p.nickname,
        phone: p.phone || "", email: p.email || "", qq: p.qq || "", class_name: clsListOf(p).join("、"),
        role: ROLE_LABEL[p.role || "student"] || "学生", banned: p.banned ? "停用" : "正常",
        created_at: p.created_at || "", last_login_at: p.last_login_at || "",
        record_count: agg.count, avg_score: agg.avg == null ? "" : agg.avg
      };
    });

    let csv, filename, columns;
    if (type === "records") {
      const allUrl = SUPABASE_URL + "/rest/v1/activity_records?select=user_id,tool,score,duration_sec,payload,created_at&order=created_at.desc&limit=5000";
      const allUp = await fetch(allUrl, { headers: sbHeaders() });
      const allRec = allUp.ok ? await allUp.json() : [];
      const profMap = new Map(profiles.map(function (p) { return [p.id, p]; }));
      rows = (Array.isArray(allRec) ? allRec : []).filter(function (r) {
        const p = profMap.get(r.user_id);
        return p && inCls(p, classFilter);
      }).map(function (r) {
        const p = profMap.get(r.user_id);
        let payloadSummary = "";
        if (r.payload && typeof r.payload === "object") {
          payloadSummary = Object.keys(r.payload).slice(0, 6).map(function (k) {
            return k + "=" + r.payload[k];
          }).join("; ");
        }
        return {
          student_no: p.student_no, student_code: p.student_code || "", real_name: p.real_name || "", nickname: p.nickname,
          phone: p.phone || "", email: p.email || "", qq: p.qq || "", class_name: clsListOf(p).join("、"),
          tool: r.tool, score: r.score == null ? "" : r.score, duration_sec: r.duration_sec == null ? "" : r.duration_sec,
          created_at: r.created_at || "", detail: payloadSummary
        };
      });
      columns = [
        { key: "student_no", label: "账号" }, { key: "student_code", label: "学号" }, { key: "real_name", label: "实名" },
        { key: "nickname", label: "昵称" }, { key: "phone", label: "手机" },
        { key: "email", label: "邮箱" }, { key: "qq", label: "QQ" },
        { key: "class_name", label: "班级" }, { key: "tool", label: "工具" },
        { key: "score", label: "正确率/主指标" }, { key: "duration_sec", label: "用时(秒)" },
        { key: "created_at", label: "时间" }, { key: "detail", label: "明细" }
      ];
      filename = "creativelearn-成绩表.csv";
    } else {
      columns = [
        { key: "student_no", label: "账号" }, { key: "student_code", label: "学号" }, { key: "real_name", label: "实名" },
        { key: "nickname", label: "昵称" }, { key: "phone", label: "手机" },
        { key: "email", label: "邮箱" }, { key: "qq", label: "QQ" },
        { key: "class_name", label: "班级" }, { key: "role", label: "身份" },
        { key: "banned", label: "状态" }, { key: "record_count", label: "练习条数" },
        { key: "avg_score", label: "自主学习均分（听力/阅读）" }, { key: "created_at", label: "注册时间" },
        { key: "last_login_at", label: "最近登录" }
      ];
      filename = "creativelearn-账号名单.csv";
    }

    csv = buildCsv(rows, columns);
    return new Response(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": "attachment; filename=" + encodeURIComponent(filename)
      }
    });
  }

  // ---------- 写操作 ----------
  if (req.method === "POST") {
    const body = bodyCache;
    if (!body || typeof body !== "object") return json(400, { error: "请求体不是合法 JSON" });
    const action2 = String(body.action || "");
    const id = String(body.id || "");

    // ---------- 班级主数据：建班（仅管理员）----------
    if (action2 === "class-create") {
      if (!(actor.role === "owner" || actor.role === "teacher")) return json(403, { error: "仅管理员与教师可创建班级" });
      const name = clean(body.name, 30);
      const term = clean(body.term, 20);
      if (!name) return json(400, { error: "请填写班级名称" });
      const dup = await fetch(
        SUPABASE_URL + "/rest/v1/classes?name=eq." + encodeURIComponent(name) + "&term=eq." + encodeURIComponent(term) + "&select=id&limit=1",
        { headers: sbHeaders() }
      );
      const dRows = dup.ok ? await dup.json().catch(function () { return []; }) : [];
      if (Array.isArray(dRows) && dRows.length) return json(409, { error: "该班级已存在（同名同学期）" });
      const payload = { name: name, term: term, code: newClassCode() };
      const head = clean(body.head_teacher_account, 30);
      if (actor.role === "teacher") {
        // 教师自己建的班：自动成为班主任，并把该班加入本人管辖范围
        payload.head_teacher_id = actor.id;
      } else if (head) {
        const hr = await fetch(
          SUPABASE_URL + "/rest/v1/profiles?student_no=eq." + encodeURIComponent(head.toLowerCase()) + "&role=in.(teacher,owner)&select=id&limit=1",
          { headers: sbHeaders() }
        );
        const hRows = hr.ok ? await hr.json().catch(function () { return []; }) : [];
        if (!Array.isArray(hRows) || !hRows[0]) return json(400, { error: "班主任账号不存在或不是教师账户" });
        payload.head_teacher_id = hRows[0].id;
      }
      const up = await fetch(SUPABASE_URL + "/rest/v1/classes", {
        method: "POST", headers: sbHeaders({ Prefer: "return=representation" }),
        body: JSON.stringify(payload)
      });
      const rows = up.ok ? await up.json().catch(function () { return []; }) : [];
      const cls = Array.isArray(rows) ? rows[0] : null;
      if (!cls) { const d = await up.json().catch(function () { return {}; }); return json(502, { error: "建班失败", detail: d }); }
      // 教师建班后把班名并入本人 scope_classes，否则列表里看不到自己建的班
      if (actor.role === "teacher") {
        const scope = Array.isArray(actor.scope) ? actor.scope.slice() : [];
        if (scope.indexOf("*") < 0 && scope.indexOf(cls.name) < 0) {
          scope.push(cls.name);
          await fetch(SUPABASE_URL + "/rest/v1/profiles?id=eq." + encodeURIComponent(actor.id), {
            method: "PATCH", headers: sbHeaders({ Prefer: "return=minimal" }),
            body: JSON.stringify({ scope_classes: scope })
          }).catch(function () {});
        }
      }
      await auditLog(req, actor, "class-create", { type: "class", id: cls.id, account: name }, { term: term, code: cls.code });
      return json(200, { ok: true, class: { id: cls.id, name: cls.name, term: cls.term, code: cls.code },
        message: "班级已创建，班级码 " + cls.code + "（发给学生即可入班）" });
    }

    // ---------- 班级主数据：改名 / 换学期 / 停用 / 换班级码（仅管理员）----------
    if (action2 === "class-update") {
      if (!(actor.role === "owner" || actor.role === "teacher")) return json(403, { error: "仅教师与管理员可维护班级" });
      if (!id) return json(400, { error: "缺少班级 id" });
      const g = await fetch(
        SUPABASE_URL + "/rest/v1/classes?id=eq." + encodeURIComponent(id) + "&select=*&limit=1",
        { headers: sbHeaders() }
      );
      const gRows = g.ok ? await g.json().catch(function () { return []; }) : [];
      const cur = Array.isArray(gRows) ? gRows[0] : null;
      if (!cur) return json(404, { error: "班级不存在" });
      const isOwner = actor.role === "owner";
      if (!isOwner) {
        const sc = Array.isArray(actor.scope) ? actor.scope : [];
        if (!sc.some(function (x) { return x === cur.name || x === "*"; })) {
          return json(403, { error: "你只能修改本人管辖班级的名称" });
        }
        if (body.new_code || body.disabled != null || body.term != null) {
          return json(403, { error: "换班级码 / 停用 / 换学期仅管理员可操作" });
        }
      }
      const patch = { updated_at: new Date().toISOString() };
      const newName = body.name != null ? clean(body.name, 30) : "";
      if (newName && newName !== cur.name) patch.name = newName;
      if (body.term != null) patch.term = clean(body.term, 20);
      if (body.disabled != null) patch.disabled = !!body.disabled;
      if (body.new_code) patch.code = newClassCode();
      const up = await fetch(SUPABASE_URL + "/rest/v1/classes?id=eq." + encodeURIComponent(id), {
        method: "PATCH", headers: sbHeaders({ Prefer: "return=minimal" }), body: JSON.stringify(patch)
      });
      if (!up.ok) { const d = await up.json().catch(function () { return {}; }); return json(502, { error: "保存失败", detail: d }); }
      // 改名 → 同步冗余字段（学生档案 / 作业 / 班级公告 / 私信）
      if (patch.name) {
        const tables = ["profiles", "homework", "class_posts", "messages_dm"];
        for (let i = 0; i < tables.length; i++) {
          await fetch(SUPABASE_URL + "/rest/v1/" + tables[i] + "?class_name=eq." + encodeURIComponent(cur.name), {
            method: "PATCH", headers: sbHeaders({ Prefer: "return=minimal" }),
            body: JSON.stringify({ class_name: patch.name })
          }).catch(function () {});
        }
      }
      await auditLog(req, actor, "class-update", { type: "class", id: id, account: patch.name || cur.name }, patch);
      return json(200, { ok: true, code: patch.code || cur.code, message: "班级已更新" + (patch.name ? "，并同步了学生、作业与班级内容" : "") });
    }

    // ---------- 提醒本周计划未开始的学生（教师/管理员，站内私信，24 小时内不重复）----------
    if (action2 === "notify-week") {
      if (actor.role === "student") return json(403, { error: "只有教师或管理员可以提醒" });
      const clsName = String(body.class_name || "").trim();
      if (!clsName) return json(400, { error: "请指定班级" });
      if (actor.role === "teacher") {
        const sc = Array.isArray(actor.scope) ? actor.scope : [];
        if (sc.indexOf("*") < 0 && sc.indexOf(clsName) < 0) return json(403, { error: "不在你的管辖班级范围" });
      }
      // 本周一（北京时间），与 week-plan 一致
      const bjNow2 = new Date(Date.now() + 8 * 3600000);
      const dow2 = (bjNow2.getUTCDay() + 6) % 7;
      const monUTC2 = Date.UTC(bjNow2.getUTCFullYear(), bjNow2.getUTCMonth(), bjNow2.getUTCDate() - dow2);
      const monStr2 = new Date(monUTC2).toISOString().slice(0, 10);
      const since2 = new Date(monUTC2 - 8 * 3600000).toISOString();

      const stuRaw = await fetchClassStudents(actor, clsName);
      const stu = stuRaw.map(function (p) { return { id: p.id, real_name: p.real_name, nickname: p.nickname, student_no: p.student_no }; });
      if (!stu.length) return json(200, { ok: true, sent: 0, skipped: 0, message: "该班没有学生账号" });

      let recs2 = [];
      try {
        const rr = await fetch(SUPABASE_URL + "/rest/v1/activity_records?tool=eq.review_week&created_at=gte." +
          encodeURIComponent(since2) + "&select=user_id,payload,created_at&order=created_at.desc&limit=3000",
          { headers: sbHeaders() });
        const rows2 = rr.ok ? await rr.json().catch(function () { return []; }) : [];
        recs2 = Array.isArray(rows2) ? rows2 : [];
      } catch (e) { recs2 = []; }
      const dmap = {};
      recs2.forEach(function (r) {
        if (!r.user_id || dmap[r.user_id]) return;
        const p = r.payload || {};
        if (p.mon !== monStr2) return;
        dmap[r.user_id] = Array.isArray(p.done) ? p.done.length : 0;
      });

      const want = Array.isArray(body.ids) && body.ids.length
        ? stu.filter(function (p) { return body.ids.indexOf(p.id) >= 0; })
        : stu.filter(function (p) { return !dmap[p.id]; });
      if (!want.length) return json(200, { ok: true, sent: 0, skipped: 0, message: "该班所有学生本周都已开始，无需提醒" });

      // 24 小时内已提醒过的不重复发
      const iso24 = new Date(Date.now() - 24 * 3600000).toISOString();
      let already = {};
      try {
        const mr = await fetch(SUPABASE_URL + "/rest/v1/messages_dm?from_id=eq." + encodeURIComponent(actor.id) +
          "&created_at=gte." + encodeURIComponent(iso24) + "&content=like." + encodeURIComponent("【本周计划】*") +
          "&select=to_id&limit=1000", { headers: sbHeaders() });
        const mrows = mr.ok ? await mr.json().catch(function () { return []; }) : [];
        (Array.isArray(mrows) ? mrows : []).forEach(function (m) { already[m.to_id] = 1; });
      } catch (e) { already = {}; }

      const text = String(body.text || "").trim().slice(0, 200) ||
        "本周 15 分钟计划还没开始～到学习台「🧭 复盘中心」里的「🗓 本周 15 分钟计划」，每天只排一件事（约 10–15 分钟），按顺序练完点个打勾就行。";
      const content = "【本周计划】" + text;
      const rows = [];
      want.forEach(function (p) {
        if (already[p.id]) return;
        rows.push({
          from_id: actor.id, from_name: actor.real_name || actor.realName || actor.name || "", from_role: actor.role,
          from_account: actor.account || "", to_id: p.id, to_name: p.real_name || p.nickname || p.student_no || "",
          to_role: "student", class_name: clsName, content: content
        });
      });
      const skipped = want.length - rows.length;
      if (!rows.length) return json(200, { ok: true, sent: 0, skipped: skipped, message: "这些学生 24 小时内已经提醒过一次，本次未重复发送" });

      let sent = 0;
      for (let i = 0; i < rows.length; i += 100) {
        const chunk = rows.slice(i, i + 100);
        const ins = await fetch(SUPABASE_URL + "/rest/v1/messages_dm", {
          method: "POST", headers: sbHeaders({ Prefer: "return=minimal" }), body: JSON.stringify(chunk)
        });
        if (ins.ok) sent += chunk.length;
      }
      await auditLog(req, actor, "notify-week", { type: "class", id: "", account: clsName },
        { sent: sent, skipped: skipped, week_mon: monStr2 });
      return json(200, {
        ok: true, sent: sent, skipped: skipped,
        message: "已提醒 " + sent + " 名学生" + (skipped ? ("（" + skipped + " 人 24 小时内已提醒过，未重复发）") : "") + "。"
      });
    }

    // ---------- 班级合并：把 A 班并进 B 班（仅管理员），A 班随后停用 ----------
    if (action2 === "class-merge") {
      if (actor.role !== "owner") return json(403, { error: "只有管理员可以合并班级" });
      const fromId = String(body.from_id || "");
      const toId = String(body.to_id || "");
      if (!fromId || !toId) return json(400, { error: "请指定要合并的班级与目标班级" });
      if (fromId === toId) return json(400, { error: "不能把班级并到自己" });
      const get1 = async function (cid) {
        const r = await fetch(SUPABASE_URL + "/rest/v1/classes?id=eq." + encodeURIComponent(cid) + "&select=id,name,disabled&limit=1", { headers: sbHeaders() });
        const rows = r.ok ? await r.json().catch(function () { return []; }) : [];
        return (Array.isArray(rows) ? rows[0] : null);
      };
      const from = await get1(fromId), to = await get1(toId);
      if (!from || !to) return json(404, { error: "班级不存在" });
      if (from.name === to.name) return json(400, { error: "两个班同名，无需合并" });

      const countOf = async function (table, filter) {
        try {
          const r = await fetch(SUPABASE_URL + "/rest/v1/" + table + "?" + filter + "&select=id",
            { headers: sbHeaders({ Prefer: "count=exact", Range: "0-0" }) });
          const cr = r.headers.get("content-range") || "";
          const m = cr.match(/\/(\d+)/);
          if (m) return Number(m[1]);
          const rows = r.ok ? await r.json().catch(function () { return []; }) : [];
          return Array.isArray(rows) ? rows.length : 0;
        } catch (e) { return 0; }
      };

      const filter = "class_name=eq." + encodeURIComponent(from.name);
      const moved = {};
      const tables = ["profiles", "homework", "class_posts", "messages_dm"];
      for (let i = 0; i < tables.length; i++) {
        moved[tables[i]] = await countOf(tables[i], filter);
        await fetch(SUPABASE_URL + "/rest/v1/" + tables[i] + "?" + filter, {
          method: "PATCH", headers: sbHeaders({ Prefer: "return=minimal" }),
          body: JSON.stringify({ class_name: to.name })
        }).catch(function () {});
      }
      // 名册：按人 merge，已有重复的跳过（class_roster 可能有唯一约束）
      let rosterMoved = 0, rosterSkipped = 0;
      try {
        const rr = await fetch(SUPABASE_URL + "/rest/v1/class_roster?class_name=eq." + encodeURIComponent(from.name) +
          "&select=id,student_no&limit=2000", { headers: sbHeaders() });
        const rrows = rr.ok ? await rr.json().catch(function () { return []; }) : [];
        for (const x of (Array.isArray(rrows) ? rrows : [])) {
          const up = await fetch(SUPABASE_URL + "/rest/v1/class_roster?id=eq." + encodeURIComponent(x.id), {
            method: "PATCH", headers: sbHeaders({ Prefer: "return=minimal" }),
            body: JSON.stringify({ class_name: to.name })
          });
          if (up.ok) rosterMoved++; else rosterSkipped++;
        }
      } catch (e) {}

      // A 班停用：班级码随之失效，避免学生继续从旧码入班
      await fetch(SUPABASE_URL + "/rest/v1/classes?id=eq." + encodeURIComponent(from.id), {
        method: "PATCH", headers: sbHeaders({ Prefer: "return=minimal" }),
        body: JSON.stringify({ disabled: true, updated_at: new Date().toISOString() })
      }).catch(function () {});

      await auditLog(req, actor, "class-merge", { type: "class", id: from.id, account: from.name },
        { from: from.name, to: to.name, moved: moved, roster: { moved: rosterMoved, skipped: rosterSkipped } });
      const totalMoved = Object.keys(moved).reduce(function (a, k) { return a + moved[k]; }, 0) + rosterMoved;
      return json(200, {
        ok: true, from: from.name, to: to.name, moved: moved, roster_moved: rosterMoved, roster_skipped: rosterSkipped,
        message: "已把「" + from.name + "」并入「" + to.name + "」：学生 " + (moved.profiles || 0) + " 人、作业 " +
          (moved.homework || 0) + " 份、班级内容 " + ((moved.class_posts || 0) + (moved.messages_dm || 0)) + " 条、名册 " +
          rosterMoved + " 行；原班已停用（班级码失效）。"
      });
    }

    // 建账号：owner / teacher（仅 owner）
    if (action2 === "create-account") {
      if (actor.role !== "owner") return json(403, { error: "仅管理员可创建管理员与老师账号" });
      const role = String(body.role || "teacher");
      if (role === "student") return json(400, { error: "学生账号请走学生自主注册或批量导入" });
      if (role !== "owner" && role !== "teacher") return json(400, { error: "角色只能是 owner 或 teacher" });
      if (PROTECTED_ACCOUNTS.indexOf(String(body.account || "").trim().toLowerCase()) >= 0) {
        return json(409, { error: "该账号名为系统保留账号，不可创建" });
      }
      const r = await createAccount({
        account: body.account, real_name: body.real_name, password: body.password,
        role: role, scope_classes: body.scope_classes, class_name: body.class_name
      });
      if (!r.ok) return json(r.status || 400, { error: r.error, detail: r.detail });
      await auditLog(req, actor, "create-account", { type: "account", id: r.id, account: r.account }, { role: role, scope: normScope(body.scope_classes), class_name: clean(body.class_name, 30) });
      return json(200, { ok: true, id: r.id || null, account: r.account, role: r.role, role_label: r.role_label, message: "账号已创建，可直接在账号登录页登录" });
    }

    // 建学生账号：教师（限本班）/ owner
    if (action2 === "create-student") {
      if (actor.role !== "teacher" && actor.role !== "owner") return json(403, { error: "仅教师账户或管理员可创建学生账号" });
      const cls = clean(body.class_name, 30);
      if (!cls) return json(400, { error: "请填写班级" });
      if (!classAllowed(actor, cls)) return json(403, { error: "只能在自己管辖的班级下创建学生账号" });
      const pwd = String(body.password || "");
      if (pwd.length < 6) return json(400, { error: "初始密码至少 6 位" });
      const code = clean(body.student_code, 30);
      if (!code) return json(400, { error: "学生入班必须填写学号（学号与登录账号是两件事）" });
      const r = await createAccount({
        account: body.account, real_name: body.real_name, password: pwd, role: "student", class_name: cls, student_code: code
      });
      if (!r.ok) return json(r.status || 400, { error: r.error, detail: r.detail });
      await auditLog(req, actor, "create-student", { type: "student", id: r.id, account: r.account }, { class_name: cls, student_code: code });
      return json(200, { ok: true, account: r.account, id: r.id, message: "学生账号已创建，可用该账号与初始密码登录" });
    }

    // 改学生班级 / 姓名（教师限本班，且目标班级也须在本班）
    if (action2 === "update-student") {
      if (actor.role !== "teacher" && actor.role !== "owner") return json(403, { error: "仅教师账户或管理员可修改学生账号" });
      if (!id) return json(400, { error: "缺少学生 id" });
      const g = await fetch(
        SUPABASE_URL + "/rest/v1/profiles?id=eq." + encodeURIComponent(id) + "&select=id,role,class_name,class_names,real_name,nickname,student_code&limit=1",
        { headers: sbHeaders() }
      );
      const gRows = g.ok ? await g.json().catch(function () { return []; }) : [];
      const t0 = Array.isArray(gRows) ? gRows[0] : null;
      if (!t0) return json(404, { error: "账号不存在" });
      if ((t0.role || "student") !== "student") return json(403, { error: "这里只能修改学生账号" });
      if (!classAllowed(actor, t0.class_name || "")) return json(403, { error: "该生不在你的管辖范围" });

      const patch = {};
      if (body.class_name != null) {
        const nc = clean(body.class_name, 30);
        if (!nc) return json(400, { error: "班级不能为空" });
        if (!classAllowed(actor, nc)) return json(403, { error: "目标班级不在你的管辖范围" });
        const cls2 = await ensureClass(nc);
        patch.class_name = nc;
        patch.class_id = cls2 ? cls2.id : null;
        // 同步多班列表：主班一定在列表里（旧班保留为附加班，不丢）
        const keep = (Array.isArray(t0.class_names) ? t0.class_names.slice() : []);
        if (t0.class_name && keep.indexOf(t0.class_name) < 0) keep.unshift(t0.class_name);
        if (keep.indexOf(nc) < 0) keep.push(nc);
        patch.class_names = keep.filter(function (x) { return x && String(x).trim(); });
      }
      if (body.student_code != null) {
        const sc = clean(body.student_code, 30);
        if (!sc) return json(400, { error: "学号不能为空" });
        patch.student_code = sc;
      }
      if (body.real_name != null) patch.real_name = clean(body.real_name, 30) || t0.real_name || "";
      if (body.nickname != null) {
        const nn = clean(body.nickname, 30);
        if (nn) patch.nickname = nn;
      }
      // 多班：追加 / 移出某个班级（不动主班，除非移出的正是主班）
      const curList = (function () {
        const a = Array.isArray(t0.class_names) ? t0.class_names.slice() : [];
        if (t0.class_name && a.indexOf(t0.class_name) < 0) a.unshift(t0.class_name);
        return a.filter(function (x) { return x && String(x).trim(); });
      })();
      let nextList = null;
      if (body.add_class != null) {
        const ac = clean(body.add_class, 30);
        if (!ac) return json(400, { error: "要加入的班级不能为空" });
        if (!classAllowed(actor, ac)) return json(403, { error: "目标班级不在你的管辖范围" });
        await ensureClass(ac);
        nextList = curList.slice();
        if (nextList.indexOf(ac) < 0) nextList.push(ac);
        if (!patch.class_name && !t0.class_name) { patch.class_name = ac; }
      }
      if (body.remove_class != null) {
        const rc = clean(body.remove_class, 30);
        if (!rc) return json(400, { error: "要移出的班级不能为空" });
        nextList = (nextList || curList).filter(function (x) { return x !== rc; });
        if ((patch.class_name || t0.class_name) === rc) patch.class_name = nextList[0] || "";
      }
      if (nextList) {
        patch.class_names = nextList;
        const main = patch.class_name != null ? patch.class_name : (t0.class_name || "");
        if (main) { patch.class_name = main; const c3 = await ensureClass(main); patch.class_id = c3 ? c3.id : null; }
        else { patch.class_id = null; }
      }

      if (!Object.keys(patch).length) return json(400, { error: "没有需要修改的字段" });
      if (patch.real_name && !patch.nickname && !t0.nickname) patch.nickname = patch.real_name;
      const up1 = await fetch(SUPABASE_URL + "/rest/v1/profiles?id=eq." + encodeURIComponent(id), {
        method: "PATCH", headers: sbHeaders({ Prefer: "return=minimal" }), body: JSON.stringify(patch)
      });
      if (!up1.ok) { const d1 = await up1.json().catch(function () { return {}; }); return json(502, { error: "更新失败", detail: d1 }); }
      await auditLog(req, actor, "update-student", { type: "student", id: id, account: t0.student_no }, patch);
      return json(200, { ok: true, message: "学生信息已更新" });
    }

    // 整班改名（把 A 班全部学生与班级内容改为 B 班）
    if (action2 === "rename-class") {
      if (actor.role !== "teacher" && actor.role !== "owner") return json(403, { error: "仅教师账户或管理员可修改班级名称" });
      const from = clean(body.from, 30);
      const to = clean(body.to, 30);
      if (!from || !to) return json(400, { error: "请填写原班级与新班级名称" });
      if (from === to) return json(400, { error: "新班级名称与原名称相同" });
      if (!classAllowed(actor, from)) return json(403, { error: "原班级不在你的管辖范围" });
      if (!classAllowed(actor, to)) return json(403, { error: "目标班级不在你的管辖范围" });

      const upA = await fetch(SUPABASE_URL + "/rest/v1/profiles?class_name=eq." + encodeURIComponent(from) + "&select=id", {
        method: "PATCH", headers: sbHeaders({ Prefer: "return=representation" }), body: JSON.stringify({ class_name: to })
      });
      if (!upA.ok) { const dA = await upA.json().catch(function () { return {}; }); return json(502, { error: "班级改名失败", detail: dA }); }
      const moved = await upA.json().catch(function () { return []; });

      // 班级公告 / 讨论与已布置作业一起跟着搬（课堂系统 cl_classrooms 是独立班级码体系，不在此改名）
      await fetch(SUPABASE_URL + "/rest/v1/class_posts?class_name=eq." + encodeURIComponent(from), {
        method: "PATCH", headers: sbHeaders({ Prefer: "return=minimal" }), body: JSON.stringify({ class_name: to })
      });
      await fetch(SUPABASE_URL + "/rest/v1/homework?class_name=eq." + encodeURIComponent(from), {
        method: "PATCH", headers: sbHeaders({ Prefer: "return=minimal" }), body: JSON.stringify({ class_name: to })
      });

      // 教师自己的管辖班级同步改名
      if (actor.role === "teacher" && actor.scope.indexOf(from) >= 0) {
        const newScope = actor.scope.map(function (c) { return c === from ? to : c; });
        const newScope2 = Array.from(new Set(newScope));
        await fetch(SUPABASE_URL + "/rest/v1/profiles?id=eq." + encodeURIComponent(actor.id), {
          method: "PATCH", headers: sbHeaders({ Prefer: "return=minimal" }), body: JSON.stringify({ scope_classes: newScope2 })
        });
      }
      return json(200, { ok: true, moved: Array.isArray(moved) ? moved.length : 0, message: "已把「" + from + "」改名为「" + to + "」，共 " + (Array.isArray(moved) ? moved.length : 0) + " 名学生随之调整" });
    }

    // 发布班级通知 / 公告 / 讨论主题（教师限本班）
    if (action2 === "add-post") {
      const cls = clean(body.class_name, 30);
      const kind = String(body.kind || "notice");
      if (!cls) return json(400, { error: "请选择班级" });
      if (!classAllowed(actor, cls)) return json(403, { error: "只能在本班发布通知与公告" });
      if (["notice", "announcement", "discussion"].indexOf(kind) < 0) return json(400, { error: "类型只能是通知 / 公告 / 讨论" });
      const title = clean(body.title, 80);
      const content = clean(body.content, 4000);
      if (!content) return json(400, { error: "请填写内容" });
      const up2 = await fetch(SUPABASE_URL + "/rest/v1/class_posts", {
        method: "POST",
        headers: sbHeaders({ Prefer: "return=representation" }),
        body: JSON.stringify({
          class_name: cls, kind: kind, title: title, content: content,
          author_id: actor.id, author_name: actor.name, author_role: actor.role,
          pinned: !!body.pinned
        })
      });
      if (!up2.ok) { const d2 = await up2.json().catch(function () { return {}; }); return json(502, { error: "发布失败", detail: d2 }); }
      return json(200, { ok: true, message: "已发布" });
    }

    // 删除班级通知 / 公告 / 讨论主题
    if (action2 === "delete-post") {
      if (!id) return json(400, { error: "缺少内容 id" });
      const gp = await fetch(SUPABASE_URL + "/rest/v1/class_posts?id=eq." + encodeURIComponent(id) + "&select=id,class_name&limit=1", { headers: sbHeaders() });
      const pRows = gp.ok ? await gp.json().catch(function () { return []; }) : [];
      const post = Array.isArray(pRows) ? pRows[0] : null;
      if (!post) return json(404, { error: "内容不存在或已删除" });
      if (!classAllowed(actor, post.class_name)) return json(403, { error: "无权删除本班之外的内容" });
      const up3 = await fetch(SUPABASE_URL + "/rest/v1/class_posts?id=eq." + encodeURIComponent(id), { method: "DELETE", headers: sbHeaders() });
      if (!up3.ok) return json(502, { error: "删除失败" });
      return json(200, { ok: true, message: "已删除" });
    }

    // 批量导入：老师 / 学生（仅 owner）
    // 导入班级名单：只要姓名 + 学号（班级可选），只匹配不覆盖
    if (action2 === "roster-import") {
      if (actor.role !== "owner" && actor.role !== "teacher") return json(403, { error: "仅教师与管理员可导入名单" });
      const defCls = clean(body.class_name, 40);
      let rows = Array.isArray(body.rows) ? body.rows : [];
      if (!rows.length) return json(400, { error: "没有可导入的行" });
      const cap = actor.role === "teacher" ? 500 : 5000;
      if (rows.length > cap) return json(400, { error: "单次最多导入 " + cap + " 行" });
      const outcomes = [];
      for (let i = 0; i < rows.length; i++) {
        const row = rows[i] || {};
        const no = clean(row.student_no, 30);
        const nm = clean(row.real_name, 30);
        const cls = clean(row.class_name, 40) || defCls;
        if (!no) { outcomes.push({ line: i + 1, student_no: "", ok: false, error: "缺学号" }); continue; }
        if (!cls) { outcomes.push({ line: i + 1, student_no: no, ok: false, error: "缺班级" }); continue; }
        if (!inScope(actor, cls)) { outcomes.push({ line: i + 1, student_no: no, ok: false, error: "不在你管辖的班级" }); continue; }
        // 只匹配：学号优先匹配学生自填的 student_code，其次匹配账号 student_no
        const pu = await fetch(SUPABASE_URL + "/rest/v1/profiles?or=(" +
          "student_code.eq." + encodeURIComponent(no) + ",student_no.eq." + encodeURIComponent(no) + ")" +
          "&select=id,student_no,student_code,real_name,nickname,class_name&limit=1", { headers: sbHeaders() });
        const pr = pu.ok ? await pu.json().catch(function () { return []; }) : [];
        const prof = Array.isArray(pr) ? pr[0] : null;
        let state = "pending", joinedAt = null, pid = null, renamed = false;
        if (prof) {
          pid = prof.id;
          // 教师上传的姓名优先：学生自填姓名与名单不一致时以名单为准
          if (nm && String(prof.real_name || "") !== nm) {
            const rn = await fetch(SUPABASE_URL + "/rest/v1/profiles?id=eq." + encodeURIComponent(prof.id), {
              method: "PATCH", headers: sbHeaders({ Prefer: "return=minimal" }),
              body: JSON.stringify({ real_name: nm, nickname: nm })
            });
            if (rn.ok) renamed = true;
          }
          if (prof.class_name === cls) { state = "joined"; joinedAt = new Date().toISOString(); }
          else if (!prof.class_name) {
            // 有账号但没班：按名单直接入班（不覆盖已有班级）
            const up = await fetch(SUPABASE_URL + "/rest/v1/profiles?id=eq." + encodeURIComponent(prof.id), {
              method: "PATCH", headers: sbHeaders({ Prefer: "return=minimal" }),
              body: JSON.stringify({ class_name: cls })
            });
            if (up.ok) { state = "joined"; joinedAt = new Date().toISOString(); }
            else state = "matched_not_joined";
          } else state = "other";   // 已在别的班：只标注，不改动
        }
        const upsert = await fetch(SUPABASE_URL + "/rest/v1/class_roster?on_conflict=class_name,student_no", {
          method: "POST", headers: sbHeaders({ Prefer: "resolution=merge-duplicates,return=minimal" }),
          body: JSON.stringify([{ class_name: cls, student_no: no, real_name: nm || (prof ? (prof.real_name || "") : ""),
            profile_id: pid, joined_at: joinedAt, created_by: actor.name }])
        });
        outcomes.push({ line: i + 1, student_no: no, real_name: nm, class_name: cls,
          ok: upsert.ok, state: state, renamed: renamed, error: upsert.ok ? "" : "写入名单失败" });
      }
      const okCount = outcomes.filter(function (x) { return x.ok; }).length;
      const joinedCount = outcomes.filter(function (x) { return x.state === "joined"; }).length;
      const renamedCount = outcomes.filter(function (x) { return x.renamed; }).length;
      await auditLog(req, actor, "roster-import", { type: "batch", id: null, account: "" }, { total: outcomes.length, success: okCount });
      return json(200, { ok: true, total: outcomes.length, success: okCount, joined: joinedCount,
        pending: okCount - joinedCount,
        renamed: renamedCount,
        message: "名单已导入：" + okCount + " 条，其中已加入班级 " + joinedCount + " 人、未加入 " + (okCount - joinedCount) + " 人（学生注册后按学号自动匹配）" +
          (renamedCount ? ("；已按名单更正 " + renamedCount + " 名学生的姓名") : ""),
        results: outcomes });
    }

    if (action2 === "import-accounts") {
      if (actor.role !== "owner" && actor.role !== "teacher") return json(403, { error: "仅管理员或教师账户可批量导入账号" });
      const rows = Array.isArray(body.rows) ? body.rows : [];
      if (!rows.length) return json(400, { error: "没有可导入的行" });
      const importCap = actor.role === "teacher" ? 500 : MAX_IMPORT;
      if (rows.length > importCap) return json(400, { error: "单次最多导入 " + importCap + " 行" });
      if (actor.role === "teacher" && rows.some(function (r) { return r && (r.role === "teacher" || r.role === "owner"); })) {
        return json(403, { error: "教师账户只能批量导入学生账号" });
      }
      if (actor.role === "teacher" && rows.some(function (r) { return r && !classAllowed(actor, r.class_name); })) {
        return json(403, { error: "教师账户只能往自己管辖的班级导入学生" });
      }
      const results = [];
      for (let i = 0; i < rows.length; i++) {
        const row = rows[i] || {};
        const r = await createAccount({
          account: row.account, real_name: row.real_name, password: row.password,
          class_name: row.class_name, role: row.role === "teacher" || row.role === "owner" ? row.role : "student",
          scope_classes: row.scope_classes, student_code: row.student_code
        });
        results.push({
          line: i + 1,
          account: clean(row.account, 30),
          role: row.role || "student",
          ok: !!r.ok,
          error: r.ok ? "" : (r.error || "创建失败")
        });
      }
      const okCount = results.filter(function (x) { return x.ok; }).length;
      await auditLog(req, actor, "import-accounts", { type: "batch", id: null, account: "" }, { total: results.length, success: okCount });
      return json(200, { ok: true, total: results.length, success: okCount, failed: results.length - okCount, results: results });
    }

    // 改角色 / 管辖班级 / 姓名（仅 owner，且只作用于 owner/teacher 账号）
    if (action2 === "update-account") {
      if (actor.role !== "owner") return json(403, { error: "仅管理员可修改管理员与老师账号" });
      if (!id) return json(400, { error: "缺少账号 id" });
      const patch = {};
      if (body.real_name != null) patch.real_name = clean(body.real_name, 30);
      if (Array.isArray(body.scope_classes) || typeof body.scope_classes === "string") patch.scope_classes = normScope(body.scope_classes);
      if (Array.isArray(patch.scope_classes)) {
        for (const sc of patch.scope_classes) { await ensureClass(sc); }
      }
      if (body.role != null) {
        const role = String(body.role);
        if (role !== "owner" && role !== "teacher") return json(400, { error: "角色只能是 owner 或 teacher" });
        if (id === actor.id && role !== "owner") return json(400, { error: "不能降级当前登录的管理员账号" });
        if (role !== "owner") {
          const tgt = await getProfileById(id);
          if (isProtectedAccount(tgt)) return json(403, { error: "该账号为系统主管理员账号，受保护不可降级" });
        }
        patch.role = role;
      }
      if (!Object.keys(patch).length) return json(400, { error: "没有需要修改的字段" });
      const up = await fetch(SUPABASE_URL + "/rest/v1/profiles?id=eq." + encodeURIComponent(id), {
        method: "PATCH", headers: sbHeaders({ Prefer: "return=minimal" }), body: JSON.stringify(patch)
      });
      if (!up.ok) { const d = await up.json().catch(function () { return {}; }); return json(up.status, { error: "更新失败", detail: d }); }
      return json(200, { ok: true, message: "已更新" });
    }

    if (action2 === "reset-batch") {
    const ids = Array.isArray(body.ids) ? body.ids.slice(0, 500) : [];
    if (!ids.length) return json(400, { error: "没有选中学生" });
    const given = String(body.password || "");
    const out = [];
    const allAuth = await listAllAuthUsers();   // 一次拉全量，循环内只做内存匹配，避免逐账号翻页
    for (let i = 0; i < ids.length; i++) {
      const sid = String(ids[i] || "");
      const pg = await fetch(SUPABASE_URL + "/rest/v1/profiles?id=eq." + encodeURIComponent(sid) + "&select=id,role,class_name,student_code,student_no&limit=1", { headers: sbHeaders() });
      const pr = pg.ok ? await pg.json().catch(function () { return []; }) : [];
      const st = Array.isArray(pr) ? pr[0] : null;
      if (!st) { out.push({ id: sid, ok: false, error: "账号不存在" }); continue; }
      if ((st.role || "student") !== "student") { out.push({ id: sid, ok: false, error: "只能重置学生账号" }); continue; }
      if (!classAllowed(actor, st.class_name || "")) { out.push({ id: sid, ok: false, error: "不在你的管辖范围" }); continue; }
      const pwd = given || st.student_code || "";
      if (pwd.length < 6) { out.push({ id: sid, ok: false, error: "该生没有学号，无法按学号重置，请指定密码" }); continue; }
      const rpArr = await setPasswordEverywhere(st.student_no, sid, pwd, allAuth);
      const okOne = rpArr.some(function (x) { return x.ok; });
      out.push({ id: sid, ok: okOne, account: st.student_no, error: okOne ? "" : "重置失败" });
    }
    const okN = out.filter(function (x) { return x.ok; }).length;
    await auditLog(req, actor, "reset-batch", { type: "batch", id: null, account: "" }, { total: out.length, success: okN, ids: ids.slice(0, 200) });
    return json(200, { ok: true, total: out.length, success: okN, failed: out.length - okN, results: out,
      message: "已重置 " + okN + " 个账号" + (given ? "" : "（默认密码 = 学号）") });
    }

    // 批量调班：仅管理员用（教师端不做跨班调动，避免两边撞车）
    if (action2 === "update-class-batch") {
      if (actor.role !== "owner") return json(403, { error: "只有管理员可以批量调班" });
      const ids = Array.isArray(body.ids) ? body.ids.slice(0, 500) : [];
      const tgtClass = String(body.class_name || "").trim();
      if (!ids.length) return json(400, { error: "没有选中学生" });
      if (!tgtClass) return json(400, { error: "请填写目标班级" });
      if (tgtClass.length > 40) return json(400, { error: "班级名称过长（最多 40 字）" });
      const out = [];
      for (let i = 0; i < ids.length; i++) {
        const sid = String(ids[i] || "");
        const pg2 = await fetch(SUPABASE_URL + "/rest/v1/profiles?id=eq." + encodeURIComponent(sid) +
          "&select=id,role,class_name,student_no&limit=1", { headers: sbHeaders() });
        const pr2 = pg2.ok ? await pg2.json().catch(function () { return []; }) : [];
        const st2 = Array.isArray(pr2) ? pr2[0] : null;
        if (!st2) { out.push({ id: sid, ok: false, error: "账号不存在" }); continue; }
        if ((st2.role || "student") !== "student") { out.push({ id: sid, ok: false, error: "只能调学生账号" }); continue; }
        if ((st2.class_name || "") === tgtClass) { out.push({ id: sid, ok: true, account: st2.student_no, skipped: true, error: "" }); continue; }
        const up2 = await fetch(SUPABASE_URL + "/rest/v1/profiles?id=eq." + encodeURIComponent(sid), {
          method: "PATCH", headers: sbHeaders({ Prefer: "return=minimal" }),
          body: JSON.stringify({ class_name: tgtClass })
        });
        out.push({ id: sid, ok: up2.ok, account: st2.student_no, from: st2.class_name || "", error: up2.ok ? "" : "写入失败" });
      }
      const okN2 = out.filter(function (x) { return x.ok && !x.skipped; }).length;
      const skipN = out.filter(function (x) { return x.skipped; }).length;
      const failN = out.filter(function (x) { return !x.ok; }).length;
      await auditLog(req, actor, "update-class-batch", { type: "batch", id: null, account: "" },
        { class_name: tgtClass, total: ids.length, success: okN2, skipped: skipN, failed: failN, ids: ids.slice(0, 200) });
      return json(200, { ok: true, total: ids.length, success: okN2, skipped: skipN, failed: failN, results: out,
        message: "已把 " + okN2 + " 名学生调到「" + tgtClass + "」" + (skipN ? ("，" + skipN + " 名原本就在该班") : "") + (failN ? ("，" + failN + " 名失败") : "") });
    }

    if (!id) return json(400, { error: "缺少账号 id" });

    const target = await getProfileById(id);
    const isPrivilegedTarget = !!(target && (target.role === "owner" || target.role === "teacher"));

    if (isPrivilegedTarget && actor.role !== "owner") {
      return json(403, { error: "只有管理员可以操作管理员或老师账号" });
    }
    if (!target) return json(403, { error: "无权操作该账号，或该账号不在你的管辖范围" });
    if (!isPrivilegedTarget && !inScope(actor, target)) {
      return json(403, { error: "无权操作该学生，或该生不在你的管辖范围" });
    }

    if (action2 === "ban") {
      if (isProtectedAccount(target)) return json(403, { error: "该账号为系统主管理员账号，受保护不可停用" });
      const reason = String(body.reason || "").trim();
      await fetch(SUPABASE_URL + "/auth/v1/admin/users/" + encodeURIComponent(id), {
        method: "PUT", headers: sbHeaders(), body: JSON.stringify({ ban_duration: "876000h" })
      });
      const up = await fetch(SUPABASE_URL + "/rest/v1/profiles?id=eq." + encodeURIComponent(id), {
        method: "PATCH", headers: sbHeaders({ Prefer: "return=minimal" }),
        body: JSON.stringify({ banned: true, banned_reason: reason })
      });
      if (!up.ok) return json(up.status, { error: "停用失败" });
      await auditLog(req, actor, "ban", { type: target.role === "student" ? "student" : "account", id: id, account: target.student_no }, { reason: reason });
      return json(200, { ok: true, message: "已停用该账号" });
    }

    if (action2 === "unban") {
      await fetch(SUPABASE_URL + "/auth/v1/admin/users/" + encodeURIComponent(id), {
        method: "PUT", headers: sbHeaders(), body: JSON.stringify({ ban_duration: "none" })
      });
      const up = await fetch(SUPABASE_URL + "/rest/v1/profiles?id=eq." + encodeURIComponent(id), {
        method: "PATCH", headers: sbHeaders({ Prefer: "return=minimal" }),
        body: JSON.stringify({ banned: false, banned_reason: null })
      });
      if (!up.ok) return json(up.status, { error: "解禁失败" });
      await auditLog(req, actor, "unban", { type: target.role === "student" ? "student" : "account", id: id, account: target.student_no }, null);
      return json(200, { ok: true, message: "已解禁" });
    }

    if (action2 === "delete") {
      if (id === actor.id) return json(400, { error: "不能删除当前登录的账号" });
      if (isProtectedAccount(target)) return json(403, { error: "该账号为系统主管理员账号，受保护不可删除" });
      if (isPrivilegedTarget) {
        const owners = await countOwners();
        if (owners <= 1 && target.role === "owner") return json(400, { error: "至少要保留一个管理员账号" });
      }
      const up = await fetch(SUPABASE_URL + "/auth/v1/admin/users/" + encodeURIComponent(id), {
        method: "DELETE", headers: sbHeaders()
      });
      if (!up.ok) { const d = await up.json().catch(function () { return {}; }); return json(up.status, { error: "删除账号失败", detail: d }); }
      await auditLog(req, actor, "delete-account", { type: "account", id: id, account: target.student_no }, { role: target.role });
      return json(200, { ok: true, message: "账号已删除（关联记录已级联清除）" });
    }

    if (action2 === "reset-password") {
      let pwd = String(body.password || "");
      let byCode = false;
      if (!pwd) {
        const g2 = await fetch(SUPABASE_URL + "/rest/v1/profiles?id=eq." + encodeURIComponent(id) + "&select=student_code,student_no&limit=1", { headers: sbHeaders() });
        const r2 = g2.ok ? await g2.json().catch(function () { return []; }) : [];
        const row2 = (Array.isArray(r2) && r2[0]) || {};
        // 默认密码＝学号（没填学号则退回账号本身）
        pwd = row2.student_code || row2.student_no || "";
        byCode = !!pwd;
        if (!pwd) return json(400, { error: "该账号既没有学号也没有账号名，无法默认重置，请指定密码" });
      }
      if (pwd.length < 6) return json(400, { error: "新密码至少 6 位" });
      const synced = await setPasswordEverywhere(target.student_no, id, pwd);
      if (!synced.some(function (x) { return x.ok; })) return json(502, { error: "重置密码失败", detail: synced });
      await auditLog(req, actor, "reset-password", { type: target.role === "student" ? "student" : "account", id: id, account: target.student_no }, { by_student_code: byCode, synced: synced.length });
      const syncedNote = synced.length > 1 ? ("（已同步该账号的 " + synced.length + " 个登录档案）") : "";
      return json(200, { ok: true, message: (byCode ? ("密码已重置为学号（" + pwd + "），学生登录后可在「我的账号」自行修改") : "密码已重置") + syncedNote });
    }

    return json(400, { error: "未知操作" });
  }

  return json(405, { error: "仅支持 GET / POST 请求" });
};
