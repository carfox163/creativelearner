// =============================================================
// 作业 / 在线考试 · 服务端接口（2026-12-27 四期）
//   鉴权：Authorization: Bearer <Supabase access_token> → profiles（角色/班级）
//   GET  ?action=list                 ：教师/校管理员=本人管辖班级全部；学生=本班已发布
//   GET  ?action=get&id=              ：取一份卷（学生额外返回本人提交）
//   GET  ?action=results&id=          ：教师/校管理员查看全班提交与成绩
//   POST action=create                ：创建并发布（或存草稿）
//   POST action=update                ：改标题/说明/起止时间/补交规则/状态
//   POST action=delete                ：删除（连同提交）
//   POST action=submit                ：学生提交作答（自动判客观题）
//   POST action=grade                 ：教师给主观题/整卷人工分
// 客观题判分：题目 answer 为答案字符串（选择题 "C"、判断题 "T/F"、填空文本）
// service_role 仅存在于服务端环境变量。
// =============================================================

// 百分制换算：学生成绩一律按 实际得分 / 试卷总分 × 100 显示
function pct(score, total) {
  const t = Number(total || 0), v = Number(score);
  if (!isFinite(v) || !t) return null;
  return Math.round((v / t) * 1000) / 10;
}

// 标题选填：为空时自动生成「X老师的阅读/听力 作业/考试（序号）」
function surnameOf(name) {
  const t = String(name == null ? "" : name).trim();
  if (!t) return "";
  if (/[\u4e00-\u9fa5]/.test(t)) return t.charAt(0);
  return t.charAt(0).toUpperCase();
}
async function autoHomeworkTitle(actor, kind, bank) {
  const bankLabel = bank === "AALTS-QB" ? "听力" : (bank === "AARTS-QB" ? "阅读" : "");
  const kindLabel = kind === "exam" ? "考试" : "作业";
  const who = (surnameOf(actor.name) || "任课") + "老师";
  let seq = 1;
  try {
    const c = await fetch(SUPABASE_URL + "/rest/v1/homework?author_id=eq." + encodeURIComponent(actor.id) +
      "&kind=eq." + kind + "&select=id", { headers: sbHeaders({ Prefer: "count=exact" }) });
    const rows = c.ok ? await c.json().catch(function () { return []; }) : [];
    seq = (Array.isArray(rows) ? rows.length : 0) + 1;
  } catch (e) { seq = 1; }
  return who + "的" + bankLabel + kindLabel + "（" + seq + "）";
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
function normScope(v) {
  if (Array.isArray(v)) return v.map(function (x) { return String(x || "").trim(); }).filter(Boolean).slice(0, 30);
  if (typeof v === "string") {
    return v.split(/[,，、;；\n]/).map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 30);
  }
  return [];
}
function inScope(actor, className) {
  if (actor.role === "owner") return true;
  if (!actor.scope || !actor.scope.length) return false;      // 未指派班级 = 暂无管辖
  if (actor.scope.indexOf("*") >= 0) return true;             // "*" = 全部班级
  return actor.scope.indexOf(String(className || "")) >= 0;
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

  const pu = await fetch(
    SUPABASE_URL + "/rest/v1/profiles?id=eq." + encodeURIComponent(user.id) +
      "&select=id,student_no,student_code,real_name,nickname,role,class_name,scope_classes,banned&limit=1",
    { headers: sbHeaders() }
  );
  const rows = pu.ok ? await pu.json().catch(function () { return []; }) : [];
  const p = Array.isArray(rows) ? rows[0] : null;
  if (!p) return { ok: false, status: 403, error: "账号档案不存在" };
  if (p.banned) return { ok: false, status: 403, error: "该账号已被停用" };

  return {
    ok: true,
    actor: {
      id: p.id,
      account: p.student_no || "",
      studentCode: p.student_code || "",
      name: p.nickname || p.real_name || p.student_no || "用户",
      realName: p.real_name || "",
      role: p.role || "student",
      class_name: p.class_name || "",
      scope: normScope(p.scope_classes)
    }
  };
}

// ---------- 后台可配置项（学期结束日期） ----------
async function getSetting(key) {
  try {
    const r = await fetch(SUPABASE_URL + "/rest/v1/app_settings?key=eq." + encodeURIComponent(key) +
      "&select=value&limit=1", { headers: sbHeaders() });
    if (!r.ok) return null;
    const rows = await r.json().catch(function () { return []; });
    const v = Array.isArray(rows) && rows[0] ? rows[0].value : null;
    return v === undefined ? null : v;
  } catch (e) { return null; }
}
async function setSetting(key, value, actor) {
  const up = await fetch(SUPABASE_URL + "/rest/v1/app_settings?on_conflict=key", {
    method: "POST",
    headers: sbHeaders({ Prefer: "resolution=merge-duplicates" }),
    body: JSON.stringify([{ key: key, value: value, updated_by: actor.name, updated_at: new Date().toISOString() }])
  });
  return up.ok;
}

// ---------- 判分 ----------
function normAns(s) {
  return String(s == null ? "" : s).trim().toUpperCase().replace(/\s+/g, " ");
}
function isObjective(q) {
  const t = String(q.type || "single");
  return t === "single" || t === "multiple" || t === "judge" || t === "fill" || t === "blank";
}
function gradeOne(q, given) {
  const t = String(q.type || "single");
  if (!isObjective(q)) return 0;
  const ansRaw = String(q.answer == null ? "" : q.answer);
  const alts = ansRaw.split("|").map(function (x) { return normAns(x); }).filter(Boolean);
  const mine = normAns(given);
  if (!mine) return 0;
  if (t === "multiple") {
    const set = function (s) { return s.replace(/[^A-Z]/g, "").split("").sort().join(""); };
    return alts.some(function (a) { return set(a) === set(mine); }) ? Number(q.score || 0) : 0;
  }
  if (t === "fill" || t === "blank") {
    return alts.some(function (a) { return a === mine || a.replace(/[.,;:!?'"]/g, "") === mine.replace(/[.,;:!?'"]/g, ""); })
      ? Number(q.score || 0) : 0;
  }
  return alts.indexOf(mine) >= 0 ? Number(q.score || 0) : 0;
}

export default async (req) => {
  const url = new URL(req.url);
  const action = url.searchParams.get("action") || "list";
  const au = await resolveUser(req);
  if (!au.ok) return json(au.status, { error: au.error, needLogin: !!au.needLogin });
  const actor = au.actor;
  const isStaff = actor.role === "owner" || actor.role === "teacher";

  // ---------------- 后台配置读取 ----------------
  if (req.method === "GET" && action === "settings") {
    return json(200, { term_end_at: await getSetting("term_end_at"), can_configure: actor.role === "owner" });
  }

  // 综合作业成绩权重（自主学习 / 作业 / 考试）；按班级存，未设则三项平均
  if (req.method === "GET" && action === "grade-weights") {
    const raw = await getSetting("grade_weights");
    let map = {};
    try { map = raw ? (JSON.parse(raw) || {}) : {}; } catch (e) { map = {}; }
    return json(200, { ok: true, weights: map });
  }

  // ---------------- 自建试题库列表 ----------------
  if (req.method === "GET" && action === "custom-papers") {
    let q = SUPABASE_URL + "/rest/v1/qb_custom_papers?select=*&order=created_at.desc&limit=200";
    if (actor.role !== "owner") {
      q += "&or=(owner_id.eq." + encodeURIComponent(actor.id) + ",shared.eq.true)";
    }
    const up = await fetch(q, { headers: sbHeaders() });
    const rows = up.ok ? await up.json().catch(function () { return []; }) : [];
    const items = (Array.isArray(rows) ? rows : []).map(function (r) {
      return {
        id: r.id, title: r.title, class_name: r.class_name, shared: !!r.shared,
        owner_id: r.owner_id, owner_name: r.owner_name, created_at: r.created_at,
        label: r.title,
        sharer: r.owner_name || "教师",
        mine: !!(actor && r.owner_id === actor.id),
        question_count: (r.paper_json && Array.isArray(r.paper_json.questions)) ? r.paper_json.questions.length : 0
      };
    });
    return json(200, { items: items });
  }

  // ---------------- 列表 ----------------
  if (req.method === "GET" && action === "list") {
    let filter = "";
    if (!isStaff) {
      if (!actor.class_name) return json(200, { items: [], my_class: "" });
      filter = "&class_name=eq." + encodeURIComponent(actor.class_name) + "&status=eq.published";
    } else if (actor.role === "teacher") {
      if (!actor.scope.length) return json(200, { items: [], my_class: "", role: actor.role, submissions: {},
        hint: "账号还没有被指派班级，请联系管理员设置管辖班级" });
      if (actor.scope.indexOf("*") < 0) {
        filter = "&class_name=in.(" + actor.scope.map(encodeURIComponent).join(",") + ")";
      }
    }
    const u = SUPABASE_URL + "/rest/v1/homework?select=id,class_name,title,kind,instructions,source,question_count,total_score,open_at,due_at,allow_late,late_due_at,status,author_name,created_at&order=created_at.desc&limit=200" + filter;
    const up = await fetch(u, { headers: sbHeaders() });
    const items = up.ok ? await up.json().catch(function () { return []; }) : [];

    // 学生：附本人提交摘要
    let mine = {};
    if (!isStaff && Array.isArray(items) && items.length) {
      const ids = items.map(function (x) { return x.id; });
      const su = await fetch(SUPABASE_URL + "/rest/v1/homework_submissions?student_id=eq." + encodeURIComponent(actor.id) +
        "&homework_id=in.(" + ids.map(encodeURIComponent).join(",") + ")&select=homework_id,score,auto_score,graded,late,submitted_at",
        { headers: sbHeaders() });
      const rows = su.ok ? await su.json().catch(function () { return []; }) : [];
      const totalMap = {};
      items.forEach(function (x) { totalMap[x.id] = x.total_score; });
      (Array.isArray(rows) ? rows : []).forEach(function (r) {
        mine[r.homework_id] = Object.assign({}, r, { percent: pct(r.score, totalMap[r.homework_id]) });
      });
    }

    return json(200, {
      items: Array.isArray(items) ? items : [],
      my_class: actor.class_name,
      role: actor.role,
      submissions: mine
    });
  }

  // ---------------- 取卷 ----------------
  if (req.method === "GET" && action === "get") {
    const id = String(url.searchParams.get("id") || "");
    if (!id) return json(400, { error: "缺少作业 id" });
    const up = await fetch(SUPABASE_URL + "/rest/v1/homework?id=eq." + encodeURIComponent(id) + "&limit=1", { headers: sbHeaders() });
    const rows = up.ok ? await up.json().catch(function () { return []; }) : [];
    const hw = Array.isArray(rows) ? rows[0] : null;
    if (!hw) return json(404, { error: "作业不存在或已删除" });
    if (!isStaff && hw.class_name !== actor.class_name) return json(403, { error: "这不是你所在班级的作业" });
    if (isStaff && !inScope(actor, hw.class_name)) return json(403, { error: "不在你的管辖班级范围" });

    let sub = null;
    const su = await fetch(SUPABASE_URL + "/rest/v1/homework_submissions?homework_id=eq." + encodeURIComponent(id) +
      "&student_id=eq." + encodeURIComponent(actor.id) + "&limit=1", { headers: sbHeaders() });
    const srows = su.ok ? await su.json().catch(function () { return []; }) : [];
    sub = Array.isArray(srows) ? (srows[0] || null) : null;

    // 学生作答时不返回答案与解析
    if (!isStaff && hw.paper_json && Array.isArray(hw.paper_json.questions)) {
      const pj = JSON.parse(JSON.stringify(hw.paper_json));
      if (!sub) {
        pj.questions.forEach(function (q) { delete q.answer; delete q.explain; });
      }
      hw.paper_json = pj;
    }
    if (sub) sub = Object.assign({}, sub, { percent: pct(sub.score, hw.total_score) });
    return json(200, { homework: hw, submission: sub });
  }

  // ---------------- 全班结果 ----------------
  if (req.method === "GET" && action === "results") {
    if (!isStaff) return json(403, { error: "仅教师与校管理员可查看全班结果" });
    const id = String(url.searchParams.get("id") || "");
    if (!id) return json(400, { error: "缺少作业 id" });
    const hup = await fetch(SUPABASE_URL + "/rest/v1/homework?id=eq." + encodeURIComponent(id) + "&limit=1", { headers: sbHeaders() });
    const hrows = hup.ok ? await hup.json().catch(function () { return []; }) : [];
    const hw = Array.isArray(hrows) ? hrows[0] : null;
    if (!hw) return json(404, { error: "作业不存在" });
    if (!inScope(actor, hw.class_name)) return json(403, { error: "不在你的管辖班级范围" });

    const su = await fetch(SUPABASE_URL + "/rest/v1/homework_submissions?homework_id=eq." + encodeURIComponent(id) +
      "&select=student_id,student_no,student_name,score,auto_score,manual_score,graded,late,duration_sec,submitted_at,answers&order=score.desc.nullslast", { headers: sbHeaders() });
    const subs = su.ok ? await su.json().catch(function () { return []; }) : [];

    const pu = await fetch(SUPABASE_URL + "/rest/v1/profiles?class_name=eq." + encodeURIComponent(hw.class_name) +
      "&role=eq.student&select=id,student_no,student_code,real_name,nickname,banned&limit=1000", { headers: sbHeaders() });
    const students = pu.ok ? await pu.json().catch(function () { return []; }) : [];

    const subsOut = (Array.isArray(subs) ? subs : []).map(function (r) {
      return Object.assign({}, r, { percent: pct(r.score, hw.total_score) });
    });
    return json(200, { homework: hw, submissions: subsOut, students: Array.isArray(students) ? students : [] });
  }

  // ================= POST =================
  if (req.method !== "POST") return json(405, { error: "仅支持 GET / POST" });

  let body = {};
  try { body = await req.json(); } catch (e) { return json(400, { error: "请求体不是合法 JSON" }); }
  const action2 = String(body.action || "");

  // ---------------- 后台配置：学期结束日期（仅 owner） ----------------
  if (action2 === "set-grade-weights") {
    if (!isStaff) return json(403, { error: "仅教师与校管理员可设置成绩比例" });
    const cls = clean(body.class_name, 40) || "_default";
    if (cls !== "_default" && !inScope(actor, cls)) return json(403, { error: "你只能设置本人管辖班级的比例" });
    const pv = Number(body.practice), hv = Number(body.homework), ev = Number(body.exam);
    if (![pv, hv, ev].every(function (x) { return isFinite(x) && x >= 0; })) return json(400, { error: "三项比例都要填非负数字" });
    const sum = pv + hv + ev;
    if (!(sum > 0)) return json(400, { error: "三项比例不能全为 0" });
    let map = {};
    try { const raw = await getSetting("grade_weights"); map = raw ? (JSON.parse(raw) || {}) : {}; } catch (e) { map = {}; }
    map[cls] = { practice: pv, homework: hv, exam: ev };
    const ok = await setSetting("grade_weights", JSON.stringify(map), actor);
    if (!ok) return json(502, { error: "保存比例失败" });
    return json(200, { ok: true, weights: map,
      message: "已保存" + (cls === "_default" ? "默认" : cls) + "综合作业成绩比例：自主学习 " + pv + "% / 作业 " + hv + "% / 考试 " + ev + "%" });
  }

  if (action2 === "set-term-end") {
    if (actor.role !== "owner") return json(403, { error: "仅校管理员可配置学期结束日期" });
    let v = null;
    if (body.term_end_at) {
      const d = new Date(body.term_end_at);
      if (isNaN(d.getTime())) return json(400, { error: "学期结束日期格式不正确" });
      v = d.toISOString();
    }
    const ok = await setSetting("term_end_at", v, actor);
    if (!ok) return json(502, { error: "保存配置失败" });
    return json(200, { ok: true, term_end_at: v,
      message: v ? ("已设置本学期期末：" + v.slice(0, 16).replace("T", " ") + "，未填截止时间的作业将自动于期末到期")
                 : "已清空学期结束日期，未填截止时间的作业默认不过期" });
  }

  // ---------------- 教师自建试题库（后台 QB 文件夹） ----------------
  if (action2 === "save-custom-paper") {
    if (!isStaff) return json(403, { error: "仅教师与校管理员可保存自建试题" });
    const title = clean(body.title, 120);
    if (!title) return json(400, { error: "请填写试题名称" });
    const qs = Array.isArray(body.paper && body.paper.questions) ? body.paper.questions : [];
    if (!qs.length) return json(400, { error: "试卷里还没有题目" });
    if (qs.length > 200) return json(400, { error: "单份试卷题目不能超过 200 题" });
    const questions = qs.map(function (q, i) {
      return {
        no: i + 1,
        type: String(q.type || "single"),
        stem: clean(q.stem, 4000),
        passage: clean(q.passage, 20000),
        options: Array.isArray(q.options) ? q.options.map(function (o) { return clean(o, 500); }).slice(0, 8) : [],
        answer: clean(q.answer, 500),
        explain: clean(q.explain, 4000),
        score: Math.max(0, Math.min(100, Number(q.score || 0)))
      };
    });
    const paper = { title: title, instructions: clean(body.instructions, 4000), questions: questions };
    const up = await fetch(SUPABASE_URL + "/rest/v1/qb_custom_papers", {
      method: "POST", headers: sbHeaders({ Prefer: "return=representation" }),
      body: JSON.stringify({
        title: title, owner_id: actor.id, owner_name: actor.name,
        class_name: clean(body.class_name, 40), paper_json: paper, shared: !!body.shared
      })
    });
    if (!up.ok) { const d = await up.json().catch(function () { return {}; }); return json(up.status, { error: "保存失败", detail: d }); }
    return json(200, { ok: true, message: "已存入自建试题库：" + title });
  }

  if (action2 === "load-custom-paper" || action2 === "toggle-custom-share" || action2 === "delete-custom-paper") {
    if (!isStaff) return json(403, { error: "仅教师与校管理员可访问自建试题库" });
    const id = clean(body.id, 40);
    if (!id) return json(400, { error: "缺少试题 id" });
    const g = await fetch(SUPABASE_URL + "/rest/v1/qb_custom_papers?id=eq." + encodeURIComponent(id) + "&select=*&limit=1", { headers: sbHeaders() });
    const grows = g.ok ? await g.json().catch(function () { return []; }) : [];
    const p = Array.isArray(grows) ? grows[0] : null;
    if (!p) return json(404, { error: "自建试题不存在" });
    const mine = actor.role === "owner" || p.owner_id === actor.id;
    if (action2 === "load-custom-paper") {
      if (!mine && !p.shared) return json(403, { error: "该试题未公开分享" });
      return json(200, { paper: p.paper_json, title: p.title,
        label: p.title, sharer: p.owner_name || "教师",
        shared: !!p.shared, mine: mine });
    }
    if (!mine) return json(403, { error: "只能修改或删除本人自建的试题" });
    if (action2 === "delete-custom-paper") {
      const d = await fetch(SUPABASE_URL + "/rest/v1/qb_custom_papers?id=eq." + encodeURIComponent(id), { method: "DELETE", headers: sbHeaders() });
      if (!d.ok) return json(502, { error: "删除失败" });
      return json(200, { ok: true, message: "已删除" });
    }
    const u = await fetch(SUPABASE_URL + "/rest/v1/qb_custom_papers?id=eq." + encodeURIComponent(id), {
      method: "PATCH", headers: sbHeaders({ Prefer: "return=minimal" }),
      body: JSON.stringify({ shared: !!body.shared, updated_at: new Date().toISOString() })
    });
    if (!u.ok) return json(502, { error: "更新分享状态失败" });
    return json(200, { ok: true, shared: !!body.shared, message: body.shared ? "已公开分享给其他教师" : "已取消分享" });
  }

  // ---------------- 创建 ----------------
  if (action2 === "create") {
    if (!isStaff) return json(403, { error: "仅教师与校管理员可发布作业与考试" });
    let title = clean(body.title, 120);
    const cls = clean(body.class_name, 40);
    if (!cls) return json(400, { error: "请选择班级" });
    if (!title) title = await autoHomeworkTitle(actor, body.kind === "exam" ? "exam" : "homework", clean(body.bank, 30));
    if (!inScope(actor, cls)) return json(403, { error: "你只能给本人管辖的班级发布（当前班级：" + cls + "）" });

    const pj = body.paper || {};
    const qs = Array.isArray(pj.questions) ? pj.questions : [];
    if (!qs.length) return json(400, { error: "试卷里还没有题目" });
    if (qs.length > 200) return json(400, { error: "单份试卷题目不能超过 200 题" });

    const questions = qs.map(function (q, i) {
      return {
        no: i + 1,
        type: String(q.type || "single"),
        stem: clean(q.stem, 4000),
        passage: clean(q.passage, 20000),
        options: Array.isArray(q.options) ? q.options.map(function (o) { return clean(o, 500); }).slice(0, 8) : [],
        answer: clean(q.answer, 500),
        explain: clean(q.explain, 4000),
        score: Math.max(0, Math.min(100, Number(q.score || 0)))
      };
    });
    const totalScore = questions.reduce(function (a, b) { return a + b.score; }, 0);
    const paper = { title: title, instructions: clean(body.instructions, 4000), questions: questions };

    const kind = body.kind === "exam" ? "exam" : "homework";
    const status = body.status === "draft" ? "draft" : "published";
    // 截止时间默认：未填时取后台配置的「本学期期末」；未配置则不过期（null）
    const termEnd = await getSetting("term_end_at");
    const dueIso = body.due_at ? new Date(body.due_at).toISOString() : (termEnd || null);
    let lateIso = body.late_due_at ? new Date(body.late_due_at).toISOString() : null;
    if (!body.due_at && termEnd && body.allow_late && !lateIso) lateIso = termEnd;
    const row = {
      class_name: cls,
      title: title,
      kind: kind,
      instructions: clean(body.instructions, 4000),
      source: ["qb", "custom", "template"].indexOf(String(body.source)) >= 0 ? String(body.source) : "custom",
      paper_ref: clean(body.paper_ref, 200) || null,
      paper_json: paper,
      question_count: questions.length,
      total_score: totalScore,
      open_at: body.open_at ? new Date(body.open_at).toISOString() : null,
      due_at: dueIso,
      allow_late: !!body.allow_late,
      late_due_at: lateIso,
      auto_grade: body.auto_grade !== false,
      status: status,
      author_id: actor.id,
      author_name: actor.name
    };
    const up = await fetch(SUPABASE_URL + "/rest/v1/homework", {
      method: "POST", headers: sbHeaders({ Prefer: "return=representation" }), body: JSON.stringify(row)
    });
    if (!up.ok) { const d = await up.json().catch(function () { return {}; }); return json(up.status, { error: "发布失败", detail: d }); }
    const created = await up.json().catch(function () { return []; });
    return json(200, { ok: true, id: (Array.isArray(created) ? created[0] : created || {}).id || null,
      message: (status === "draft" ? "已存为草稿" : "已发布") + "：" + title + "（" + questions.length + " 题，卷面 " + totalScore + " 分，学生成绩按百分制换算）" });
  }

  // ---------------- 修改 ----------------
  if (action2 === "update") {
    if (!isStaff) return json(403, { error: "仅教师与校管理员可修改" });
    const id = clean(body.id, 40);
    if (!id) return json(400, { error: "缺少作业 id" });
    const hup = await fetch(SUPABASE_URL + "/rest/v1/homework?id=eq." + encodeURIComponent(id) + "&select=id,class_name,status&limit=1", { headers: sbHeaders() });
    const hrows = hup.ok ? await hup.json().catch(function () { return []; }) : [];
    const hw = Array.isArray(hrows) ? hrows[0] : null;
    if (!hw) return json(404, { error: "作业不存在" });
    if (!inScope(actor, hw.class_name)) return json(403, { error: "不在你的管辖班级范围" });

    const patch = {};
    if (body.title != null) patch.title = clean(body.title, 120);
    if (body.instructions != null) patch.instructions = clean(body.instructions, 4000);
    if (body.open_at !== undefined) patch.open_at = body.open_at ? new Date(body.open_at).toISOString() : null;
    if (body.due_at !== undefined) patch.due_at = body.due_at ? new Date(body.due_at).toISOString() : null;
    if (body.allow_late != null) patch.allow_late = !!body.allow_late;
    if (body.late_due_at !== undefined) patch.late_due_at = body.late_due_at ? new Date(body.late_due_at).toISOString() : null;
    if (body.status != null) {
      const st = String(body.status);
      if (["draft", "published", "closed"].indexOf(st) < 0) return json(400, { error: "状态只能是 draft / published / closed" });
      patch.status = st;
    }
    if (!Object.keys(patch).length) return json(400, { error: "没有需要修改的字段" });
    const up = await fetch(SUPABASE_URL + "/rest/v1/homework?id=eq." + encodeURIComponent(id), {
      method: "PATCH", headers: sbHeaders({ Prefer: "return=minimal" }), body: JSON.stringify(patch)
    });
    if (!up.ok) { const d = await up.json().catch(function () { return {}; }); return json(up.status, { error: "修改失败", detail: d }); }
    return json(200, { ok: true, message: "已更新" });
  }

  // ---------------- 删除 ----------------
  if (action2 === "delete") {
    if (!isStaff) return json(403, { error: "仅教师与校管理员可删除" });
    const id = clean(body.id, 40);
    if (!id) return json(400, { error: "缺少作业 id" });
    const hup = await fetch(SUPABASE_URL + "/rest/v1/homework?id=eq." + encodeURIComponent(id) + "&select=id,class_name,author_id&limit=1", { headers: sbHeaders() });
    const hrows = hup.ok ? await hup.json().catch(function () { return []; }) : [];
    const hw = Array.isArray(hrows) ? hrows[0] : null;
    if (!hw) return json(404, { error: "作业不存在" });
    if (!inScope(actor, hw.class_name)) return json(403, { error: "不在你的管辖班级范围" });
    await fetch(SUPABASE_URL + "/rest/v1/homework_submissions?homework_id=eq." + encodeURIComponent(id), { method: "DELETE", headers: sbHeaders() });
    const up = await fetch(SUPABASE_URL + "/rest/v1/homework?id=eq." + encodeURIComponent(id), { method: "DELETE", headers: sbHeaders() });
    if (!up.ok) return json(up.status, { error: "删除失败" });
    return json(200, { ok: true, message: "已删除该作业/考试及其提交记录" });
  }

  // ---------------- 学生提交 ----------------
  if (action2 === "submit") {
    if (isStaff) return json(403, { error: "教师账号不参与作答，请用学生账号提交" });
    const id = clean(body.homework_id, 40);
    if (!id) return json(400, { error: "缺少作业 id" });
    const hup = await fetch(SUPABASE_URL + "/rest/v1/homework?id=eq." + encodeURIComponent(id) + "&limit=1", { headers: sbHeaders() });
    const hrows = hup.ok ? await hup.json().catch(function () { return []; }) : [];
    const hw = Array.isArray(hrows) ? hrows[0] : null;
    if (!hw) return json(404, { error: "作业不存在" });
    if (hw.class_name !== actor.class_name) return json(403, { error: "这不是你所在班级的作业" });
    if (hw.status !== "published") return json(403, { error: hw.status === "closed" ? "该作业/考试已关闭" : "该作业/考试尚未发布" });

    const now = Date.now();
    if (hw.open_at && now < new Date(hw.open_at).getTime()) return json(403, { error: "还未到开始时间" });
    let late = false;
    if (hw.due_at && now > new Date(hw.due_at).getTime()) {
      if (!hw.allow_late) return json(403, { error: "已过截止时间，且不允许补交" });
      if (hw.late_due_at && now > new Date(hw.late_due_at).getTime()) return json(403, { error: "已过补交截止时间" });
      late = true;
    }

    const existing = await fetch(SUPABASE_URL + "/rest/v1/homework_submissions?homework_id=eq." + encodeURIComponent(id) +
      "&student_id=eq." + encodeURIComponent(actor.id) + "&select=id&limit=1", { headers: sbHeaders() });
    const erows = existing.ok ? await existing.json().catch(function () { return []; }) : [];
    if (Array.isArray(erows) && erows.length) return json(409, { error: "你已经提交过这份作业，不能重复提交" });

    const answersIn = body.answers && typeof body.answers === "object" ? body.answers : {};
    const qs = (hw.paper_json && Array.isArray(hw.paper_json.questions)) ? hw.paper_json.questions : [];
    let auto = 0, objectiveTotal = 0, hasSubjective = false;
    const detail = [];
    qs.forEach(function (q) {
      const given = answersIn[String(q.no)] == null ? "" : answersIn[String(q.no)];
      if (isObjective(q)) {
        objectiveTotal += Number(q.score || 0);
        const got = gradeOne(q, given);
        auto += got;
        detail.push({ no: q.no, given: String(given), correct: String(q.answer || ""), got: got, ok: got >= Number(q.score || 0) });
      } else {
        hasSubjective = true;
        detail.push({ no: q.no, given: String(given), got: null, ok: null });
      }
    });
    auto = Math.round(auto * 10) / 10;
    const graded = !hasSubjective && hw.auto_grade !== false;

    const row = {
      homework_id: id,
      student_id: actor.id,
      student_no: actor.account,
      student_name: actor.realName || actor.name,
      answers: { raw: answersIn, detail: detail },
      auto_score: auto,
      manual_score: null,
      score: graded ? auto : null,
      graded: graded,
      late: late,
      duration_sec: Math.max(0, Math.min(86400 * 3, Number(body.duration_sec || 0)))
    };
    const up = await fetch(SUPABASE_URL + "/rest/v1/homework_submissions", {
      method: "POST", headers: sbHeaders({ Prefer: "return=representation" }), body: JSON.stringify(row)
    });
    if (!up.ok) { const d = await up.json().catch(function () { return {}; }); return json(up.status, { error: "提交失败", detail: d }); }
    const created = await up.json().catch(function () { return []; });
    const sub = Array.isArray(created) ? created[0] : created;

    return json(200, {
      ok: true,
      submission: sub,
      auto_score: auto,
      objective_total: objectiveTotal,
      total_score: Number(hw.total_score || 0),
      percent: graded ? pct(auto, Number(hw.total_score || 0)) : null,
      graded: graded,
      has_subjective: hasSubjective,
      late: late,
      detail: detail,
      message: graded
        ? ("提交成功，得分 " + pct(auto, Number(hw.total_score || 0)) + " 分（百分制，卷面 " + auto + " / " + Number(hw.total_score || 0) + "）")
        : ("提交成功，客观题得分 " + auto + " / " + objectiveTotal + "，主观题待教师批改后按百分制出总分")
    });
  }

  // ---------------- 教师批改 ----------------
  if (action2 === "grade") {
    if (!isStaff) return json(403, { error: "仅教师与校管理员可批改" });
    const sid = clean(body.submission_id, 40);
    if (!sid) return json(400, { error: "缺少提交记录 id" });
    const su = await fetch(SUPABASE_URL + "/rest/v1/homework_submissions?id=eq." + encodeURIComponent(sid) + "&limit=1", { headers: sbHeaders() });
    const srows = su.ok ? await su.json().catch(function () { return []; }) : [];
    const sub = Array.isArray(srows) ? srows[0] : null;
    if (!sub) return json(404, { error: "提交记录不存在" });

    const hup = await fetch(SUPABASE_URL + "/rest/v1/homework?id=eq." + encodeURIComponent(sub.homework_id) + "&limit=1", { headers: sbHeaders() });
    const hrows = hup.ok ? await hup.json().catch(function () { return []; }) : [];
    const hw = Array.isArray(hrows) ? hrows[0] : null;
    if (!hw) return json(404, { error: "作业不存在" });
    if (!inScope(actor, hw.class_name)) return json(403, { error: "不在你的管辖班级范围" });

    const manual = Number(body.manual_score);
    if (!isFinite(manual) || manual < 0) return json(400, { error: "请给出有效的主观题/整卷人工分" });
    const total = Math.round((Number(sub.auto_score || 0) + manual) * 10) / 10;
    const up = await fetch(SUPABASE_URL + "/rest/v1/homework_submissions?id=eq." + encodeURIComponent(sid), {
      method: "PATCH", headers: sbHeaders({ Prefer: "return=minimal" }),
      body: JSON.stringify({ manual_score: manual, score: total, graded: true, graded_at: new Date().toISOString(), graded_by: actor.name })
    });
    if (!up.ok) return json(up.status, { error: "批改失败" });
    return json(200, { ok: true, score: total, percent: pct(total, Number(hw.total_score || 0)),
      message: "已批改：卷面 " + total + " / " + Number(hw.total_score || 0) + "，折合百分制 " + pct(total, Number(hw.total_score || 0)) + " 分" });
  }

  return json(400, { error: "未知操作：" + action2 });
};
