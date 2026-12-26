// =============================================================
// 用户管理后台 · serverless function
// 浏览器 → 本站 /api/users-admin → Supabase（service_role key 只存 Netlify 环境变量）
//
// 分权：
//   · 站主人 owner：口令 = 环境变量 ADMIN_PASS，全权限，可管理老师口令；
//   · 二级老师 teacher：口令存 public.admins，按 scope_classes 仅管本班学生；
//   · 未命中口令一律 401；teacher 越班操作一律 403。
//
// 接口（GET 读 / POST 写，均带请求头 x-admin-pass）：
//   GET  ?action=me                      → 当前操作者身份与管辖范围
//   GET  ?action=list&q=&class=          → 学生列表（含练习条数）
//   GET  ?action=records&id=<uuid>       → 某生练习明细
//   GET  ?action=export&type=list|records&class= → 导出 CSV
//   POST {action:"ban"|"unban"|"delete"|"reset-password", id, ...}
//   POST {action:"admin-create"|"admin-update"|"admin-delete"|"admin-toggle", ...}  仅 owner
// =============================================================

const SUPABASE_URL = process.env.SUPABASE_URL;
// 服务端密钥：Netlify 用 SUPABASE_SECRET_KEY，Cloudflare Worker 历史上用的是
// SUPABASE_SERVICE_ROLE_KEY（同一个 service_role 值），这里两种命名都认，避免换平台就报「未配置」。
const SUPABASE_KEY =
  process.env.SUPABASE_SECRET_KEY ||
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SERVICE_KEY;
const ADMIN_PASS = process.env.ADMIN_PASS || "";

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

// 解析操作者：owner 口令优先；否则按老师口令查 admins 表
async function resolveActor(req) {
  const pass = String(req.headers.get("x-admin-pass") || "").trim();
  if (!pass) return { ok: false, status: 401, error: "请输入后台口令" };

  if (ADMIN_PASS && pass === ADMIN_PASS) {
    return { ok: true, actor: { role: "owner", name: "站主人", scope: null, adminId: null } };
  }

  const url = SUPABASE_URL + "/rest/v1/admins?pass=eq." + encodeURIComponent(pass) +
    "&active=eq.true&limit=1";
  const upstream = await fetch(url, { headers: sbHeaders() });
  if (!upstream.ok) return { ok: false, status: 401, error: "口令不正确或已停用" };
  const rows = await upstream.json();
  const row = Array.isArray(rows) ? rows[0] : null;
  if (!row) return { ok: false, status: 401, error: "口令不正确或已停用" };

  return {
    ok: true,
    actor: {
      role: "teacher",
      name: row.name,
      scope: Array.isArray(row.scope_classes) ? row.scope_classes : [],
      adminId: row.id
    }
  };
}

// 老师是否有权管理该学生（owner 全部放行）
function inScope(actor, profile) {
  if (actor.role === "owner") return true;
  const cls = String(profile.class_name || "").trim();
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

async function fetchAllProfiles(actor) {
  let url = SUPABASE_URL + "/rest/v1/profiles?select=*";
  if (actor.role === "teacher" && actor.scope.length) {
    const inList = actor.scope.map(encodeURIComponent).join(",");
    url += "&class_name=in.(" + inList + ")";
  }
  const upstream = await fetch(url, { headers: sbHeaders() });
  if (!upstream.ok) throw new Error("读取学生列表失败");
  return upstream.json();
}

// 一次性取近期记录，内存统计练习条数与汇总（避免 N+1 查询）
async function fetchRecordMap() {
  const url = SUPABASE_URL + "/rest/v1/activity_records?select=user_id,tool,score,duration_sec,created_at&order=created_at.desc&limit=10000";
  const upstream = await fetch(url, { headers: sbHeaders() });
  if (!upstream.ok) return new Map();
  const rows = await upstream.json();
  const map = new Map();
  (Array.isArray(rows) ? rows : []).forEach(function (r) {
    if (!r.user_id) return;
    if (!map.has(r.user_id)) map.set(r.user_id, { count: 0, tools: {}, avg: null, scores: [] });
    const agg = map.get(r.user_id);
    agg.count += 1;
    agg.tools[r.tool] = (agg.tools[r.tool] || 0) + 1;
    if (r.score != null && r.score !== "") agg.scores.push(Number(r.score));
  });
  map.forEach(function (agg) {
    if (agg.scores.length) agg.avg = Math.round(agg.scores.reduce(function (a, b) { return a + b; }, 0) / agg.scores.length * 10) / 10;
  });
  return map;
}

export default async (req) => {
  if (!SUPABASE_URL || !SUPABASE_KEY) return json(500, { error: "服务端尚未配置 Supabase 环境变量" });

  // ---------- 老师账号登录（不走 x-admin-pass 口令门）----------
  // 后台「添加老师」只是往 public.admins 写一行 name + pass，并不是 Supabase Auth 用户，
  // 所以老师在 /app/00-账号登录/ 用账号密码走 auth 登录一定失败（报「账号或密码不正确」）。
  // 这里给登录页一个专门的入口：按 name + pass 校验 admins 表，成功后前端记住口令并跳管理后台。
  if (req.method === "POST" && (new URL(req.url, "http://localhost").searchParams.get("action") || "") === "teacher-login") {
    let tb = {};
    try { tb = await req.json(); } catch (e) { return json(400, { error: "请求体不是合法 JSON" }); }
    const tname = String(tb.name || tb.account || "").trim();
    const tpass = String(tb.pass || tb.password || "");
    if (!tname || !tpass) return json(400, { error: "请填写账号与密码" });
    const tq = SUPABASE_URL + "/rest/v1/admins?select=id,name,scope_classes&name=eq." +
      encodeURIComponent(tname) + "&pass=eq." + encodeURIComponent(tpass) + "&active=eq.true&limit=1";
    const tup = await fetch(tq, { headers: sbHeaders() });
    if (!tup.ok) return json(401, { error: "账号或密码不正确" });
    const trows = await tup.json().catch(function () { return []; });
    const trow = Array.isArray(trows) ? trows[0] : null;
    if (!trow) return json(401, { error: "账号或密码不正确" });
    try {
      await fetch(SUPABASE_URL + "/rest/v1/admins?id=eq." + encodeURIComponent(trow.id), {
        method: "PATCH", headers: sbHeaders(), body: JSON.stringify({ last_login_at: new Date().toISOString() })
      });
    } catch (e) { /* 记录最近登录失败不影响登录本身 */ }
    return json(200, {
      ok: true,
      teacher: { name: trow.name, scope_classes: Array.isArray(trow.scope_classes) ? trow.scope_classes : [] }
    });
  }

  let resolved;
  try {
    resolved = await resolveActor(req);
  } catch (e) {
    return json(502, { error: "鉴权服务暂不可用：" + e.message });
  }
  if (!resolved.ok) return json(resolved.status, { error: resolved.error });
  const actor = resolved.actor;

  const url = new URL(req.url, "http://localhost");
  const action = url.searchParams.get("action") || (req.method === "GET" ? "me" : "");

  // ---------- 身份信息 ----------
  if (req.method === "GET" && action === "me") {
    return json(200, { actor: { role: actor.role, name: actor.name, scope: actor.scope } });
  }

  // ---------- 学生列表 ----------
  if (req.method === "GET" && action === "list") {
    let profiles = await fetchAllProfiles(actor);
    const recordMap = await fetchRecordMap();
    const q = String(url.searchParams.get("q") || "").trim().toLowerCase();
    const classFilter = String(url.searchParams.get("class") || "").trim();

    const rows = profiles.map(function (p) {
      const agg = recordMap.get(p.id) || { count: 0, tools: {}, avg: null };
      return {
        id: p.id,
        student_no: p.student_no,
        real_name: p.real_name || "",
        nickname: p.nickname,
        phone: p.phone || "",
        email: p.email || "",
        qq: p.qq || "",
        class_name: p.class_name || "",
        role: p.role,
        banned: !!p.banned,
        banned_reason: p.banned_reason || "",
        created_at: p.created_at,
        last_login_at: p.last_login_at,
        record_count: agg.count,
        avg_score: agg.avg
      };
    }).filter(function (r) {
      if (classFilter && r.class_name !== classFilter) return false;
      if (!q) return true;
      return [r.student_no, r.real_name, r.nickname, r.phone, r.email, r.qq, r.class_name].some(function (f) {
        return String(f || "").toLowerCase().includes(q);
      });
    });

    const classes = Array.from(new Set(profiles.map(function (p) { return p.class_name || ""; }).filter(Boolean))).sort();
    return json(200, { students: rows, classes: classes, actor: { role: actor.role, name: actor.name, scope: actor.scope } });
  }

  // ---------- 老师口令列表（仅 owner） ----------
  if (req.method === "GET" && action === "admins") {
    if (actor.role !== "owner") return json(403, { error: "仅站主人可查看老师账号" });
    const up = await fetch(SUPABASE_URL + "/rest/v1/admins?select=id,name,pass,scope_classes,active,created_at,last_login_at&order=created_at.desc", { headers: sbHeaders() });
    if (!up.ok) throw new Error("读取老师列表失败");
    const admins = await up.json();
    return json(200, { admins: Array.isArray(admins) ? admins : [] });
  }

  // ---------- 某生练习明细 ----------
  if (req.method === "GET" && action === "records") {
    const id = String(url.searchParams.get("id") || "");
    if (!id) return json(400, { error: "缺少学生 id" });
    const profiles = await fetchAllProfiles(actor);
    const me = profiles.find(function (p) { return p.id === id; });
    if (!me) return json(403, { error: "无权查看该学生，或该生不在你的管辖范围" });

    const recUrl = SUPABASE_URL + "/rest/v1/activity_records?user_id=eq." + encodeURIComponent(id) +
      "&select=tool,score,duration_sec,payload,created_at&order=created_at.desc&limit=500";
    const upstream = await fetch(recUrl, { headers: sbHeaders() });
    if (!upstream.ok) throw new Error("读取练习记录失败");
    const records = await upstream.json();
    return json(200, { profile: me, records: Array.isArray(records) ? records : [] });
  }

  // ---------- 导出 CSV ----------
  if (req.method === "GET" && action === "export") {
    const type = String(url.searchParams.get("type") || "list");
    const classFilter = String(url.searchParams.get("class") || "").trim();
    const profiles = await fetchAllProfiles(actor);
    const recordMap = await fetchRecordMap();

    let rows = profiles.map(function (p) {
      const agg = recordMap.get(p.id) || { count: 0, avg: null };
      return {
        student_no: p.student_no, real_name: p.real_name || "", nickname: p.nickname,
        phone: p.phone || "", email: p.email || "", qq: p.qq || "", class_name: p.class_name || "",
        role: p.role, banned: p.banned ? "禁用" : "正常",
        created_at: p.created_at || "", last_login_at: p.last_login_at || "",
        record_count: agg.count, avg_score: agg.avg == null ? "" : agg.avg
      };
    });
    if (classFilter) rows = rows.filter(function (r) { return r.class_name === classFilter; });

    let csv, filename, columns;
    if (type === "records") {
      // 成绩明细：拉取记录并关联学生信息
      const allUrl = SUPABASE_URL + "/rest/v1/activity_records?select=user_id,tool,score,duration_sec,payload,created_at&order=created_at.desc&limit=5000";
      const allUp = await fetch(allUrl, { headers: sbHeaders() });
      const allRec = allUp.ok ? await allUp.json() : [];
      const profMap = new Map(profiles.map(function (p) { return [p.id, p]; }));
      rows = (Array.isArray(allRec) ? allRec : []).filter(function (r) {
        const p = profMap.get(r.user_id);
        return p && (!classFilter || (p.class_name || "") === classFilter);
      }).map(function (r) {
        const p = profMap.get(r.user_id);
        let payloadSummary = "";
        if (r.payload && typeof r.payload === "object") {
          payloadSummary = Object.keys(r.payload).slice(0, 6).map(function (k) {
            return k + "=" + r.payload[k];
          }).join("; ");
        }
        return {
          student_no: p.student_no, real_name: p.real_name || "", nickname: p.nickname,
          phone: p.phone || "", email: p.email || "", qq: p.qq || "", class_name: p.class_name || "",
          tool: r.tool, score: r.score == null ? "" : r.score, duration_sec: r.duration_sec == null ? "" : r.duration_sec,
          created_at: r.created_at || "", detail: payloadSummary
        };
      });
      columns = [
        { key: "student_no", label: "账号" }, { key: "real_name", label: "实名" },
        { key: "nickname", label: "昵称" }, { key: "phone", label: "手机" },
        { key: "email", label: "邮箱" }, { key: "qq", label: "QQ" },
        { key: "class_name", label: "班级" }, { key: "tool", label: "工具" },
        { key: "score", label: "正确率/主指标" }, { key: "duration_sec", label: "用时(秒)" },
        { key: "created_at", label: "时间" }, { key: "detail", label: "明细" }
      ];
      filename = "creativelearn-成绩表.csv";
    } else {
      columns = [
        { key: "student_no", label: "账号" }, { key: "real_name", label: "实名" },
        { key: "nickname", label: "昵称" }, { key: "phone", label: "手机" },
        { key: "email", label: "邮箱" }, { key: "qq", label: "QQ" },
        { key: "class_name", label: "班级" }, { key: "role", label: "身份" },
        { key: "banned", label: "状态" }, { key: "record_count", label: "练习条数" },
        { key: "avg_score", label: "平均主指标" }, { key: "created_at", label: "注册时间" },
        { key: "last_login_at", label: "最近登录" }
      ];
      filename = "creativelearn-学生名单.csv";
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
    let body = {};
    try { body = await req.json(); } catch (e) { return json(400, { error: "请求体不是合法 JSON" }); }
    const action = String(body.action || "");
    const id = String(body.id || "");

    // 老师口令管理：仅 owner
    if (action.startsWith("admin-")) {
      if (actor.role !== "owner") return json(403, { error: "仅站主人可管理老师账号" });

      if (action === "admin-create") {
        const name = String(body.name || "").trim();
        const pass = String(body.pass || "").trim();
        const scope = Array.isArray(body.scope_classes) ? body.scope_classes.map(function (s) { return String(s).trim(); }).filter(Boolean) : [];
        if (!name || !pass) return json(400, { error: "请填写老师称呼与口令" });
        if (pass.length < 6) return json(400, { error: "口令至少 6 位" });
        const row = { name: name, pass: pass, scope_classes: scope, active: true };
        const up = await fetch(SUPABASE_URL + "/rest/v1/admins", {
          method: "POST", headers: sbHeaders({ Prefer: "return=representation" }), body: JSON.stringify(row)
        });
        if (!up.ok) { const d = await up.json().catch(() => ({})); return json(up.status, { error: "创建老师失败", detail: d }); }
        const created = await up.json().catch(() => []);
        return json(200, { ok: true, admin: Array.isArray(created) ? created[0] : created });
      }

      if (action === "admin-update") {
        if (!id) return json(400, { error: "缺少老师 id" });
        const patch = {};
        if (body.name != null) patch.name = String(body.name).trim();
        if (body.pass != null) {
          const p = String(body.pass).trim();
          if (p && p.length < 6) return json(400, { error: "口令至少 6 位" });
          if (p) patch.pass = p;
        }
        if (Array.isArray(body.scope_classes)) patch.scope_classes = body.scope_classes.map(function (s) { return String(s).trim(); }).filter(Boolean);
        const up = await fetch(SUPABASE_URL + "/rest/v1/admins?id=eq." + encodeURIComponent(id), {
          method: "PATCH", headers: sbHeaders({ Prefer: "return=representation" }), body: JSON.stringify(patch)
        });
        if (!up.ok) { const d = await up.json().catch(() => ({})); return json(up.status, { error: "更新老师失败", detail: d }); }
        return json(200, { ok: true });
      }

      if (action === "admin-delete") {
        if (!id) return json(400, { error: "缺少老师 id" });
        const up = await fetch(SUPABASE_URL + "/rest/v1/admins?id=eq." + encodeURIComponent(id), { method: "DELETE", headers: sbHeaders() });
        if (!up.ok) return json(up.status, { error: "删除老师失败" });
        return json(200, { ok: true });
      }

      if (action === "admin-toggle") {
        if (!id) return json(400, { error: "缺少老师 id" });
        const active = !!body.active;
        const up = await fetch(SUPABASE_URL + "/rest/v1/admins?id=eq." + encodeURIComponent(id), {
          method: "PATCH", headers: sbHeaders({ Prefer: "return=representation" }), body: JSON.stringify({ active: active })
        });
        if (!up.ok) return json(up.status, { error: "操作失败" });
        return json(200, { ok: true });
      }

      return json(400, { error: "未知的老师操作" });
    }

    // 学生侧操作
    if (!id) return json(400, { error: "缺少学生 id" });
    const profiles = await fetchAllProfiles(actor);
    const target = profiles.find(function (p) { return p.id === id; });
    if (!target) return json(403, { error: "无权操作该学生，或该生不在你的管辖范围" });

    if (action === "ban") {
      const reason = String(body.reason || "").trim();
      const up = await fetch(SUPABASE_URL + "/rest/v1/profiles?id=eq." + encodeURIComponent(id), {
        method: "PATCH", headers: sbHeaders({ Prefer: "return=representation" }),
        body: JSON.stringify({ banned: true, banned_reason: reason })
      });
      if (!up.ok) return json(up.status, { error: "禁用失败" });
      return json(200, { ok: true, message: "已禁用该账号" });
    }

    if (action === "unban") {
      const up = await fetch(SUPABASE_URL + "/rest/v1/profiles?id=eq." + encodeURIComponent(id), {
        method: "PATCH", headers: sbHeaders({ Prefer: "return=representation" }),
        body: JSON.stringify({ banned: false, banned_reason: null })
      });
      if (!up.ok) return json(up.status, { error: "解禁失败" });
      return json(200, { ok: true, message: "已解禁" });
    }

    if (action === "delete") {
      const up = await fetch(SUPABASE_URL + "/auth/v1/admin/users/" + encodeURIComponent(id), {
        method: "DELETE", headers: sbHeaders()
      });
      if (!up.ok) { const d = await up.json().catch(() => ({})); return json(up.status, { error: "删除账号失败", detail: d }); }
      return json(200, { ok: true, message: "账号已删除（关联记录已级联清除）" });
    }

    if (action === "reset-password") {
      const pwd = String(body.password || "");
      if (pwd.length < 6) return json(400, { error: "新密码至少 6 位" });
      const up = await fetch(SUPABASE_URL + "/auth/v1/admin/users/" + encodeURIComponent(id), {
        method: "PUT", headers: sbHeaders(), body: JSON.stringify({ password: pwd })
      });
      if (!up.ok) { const d = await up.json().catch(() => ({})); return json(up.status, { error: "重置密码失败", detail: d }); }
      return json(200, { ok: true, message: "密码已重置" });
    }

    return json(400, { error: "未知的学生操作" });
  }

  return json(405, { error: "仅支持 GET / POST 请求" });
};
