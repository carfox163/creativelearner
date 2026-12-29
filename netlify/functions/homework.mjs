// =============================================================
// 作业 / 在线考试 · 服务端接口（2026-12-27 四期）
//   鉴权：Authorization: Bearer <Supabase access_token> → profiles（角色/班级）
//   GET  ?action=list                 ：教师/管理员=本人管辖班级全部；学生=本班已发布
//   GET  ?action=get&id=              ：取一份卷（学生额外返回本人提交）
//   GET  ?action=results&id=          ：教师/管理员查看全班提交与成绩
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
  // 待批（score 为 null / 空）必须返回 null，不能当成 0 分，否则主观题未批改会显示「0 分」
  if (score === null || score === undefined || score === "" || score === "null") return null;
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
  let existing = [];
  try {
    const c = await fetch(SUPABASE_URL + "/rest/v1/homework?author_id=eq." + encodeURIComponent(actor.id) +
      "&kind=eq." + kind + "&select=title", { headers: sbHeaders({ Prefer: "count=exact" }) });
    existing = c.ok ? await c.json().catch(function () { return []; }) : [];
    seq = (Array.isArray(existing) ? existing.length : 0) + 1;
  } catch (e) { seq = 1; }
  // 序号可能撞名（删除过作业、或同一序号被历史数据占用）：一路往后推到不重复为止
  const taken = {};
  (Array.isArray(existing) ? existing : []).forEach(function (r) { taken[String(r.title || "")] = 1; });
  let title = who + "的" + bankLabel + kindLabel + "（" + seq + "）";
  let guard = 0;
  while (taken[title] && guard < 200) { seq += 1; title = who + "的" + bankLabel + kindLabel + "（" + seq + "）"; guard += 1; }
  return title;
}

// 小题分值非必填：题库没预设分值时，按真题卷的题型标准分兜底（相对分，成绩最终换算百分制）
const STD_SCORE = {
  short_news: 1, long_conversation: 1, listening_passage: 2, lecture: 2, dictation: 1, retelling: 2,
  banked: 0.5, matching: 1, careful: 2, reading: 2,
  single: 1, multiple: 1, judge: 1, fill: 1, blank: 1, short: 2, summary: 3, conclude: 2,
  translation: 3, writing: 5
};
function stdScore(type, bank) {
  const t = String(type || "single").toLowerCase();
  if (STD_SCORE[t] != null) return STD_SCORE[t];
  if (/AALTS/i.test(String(bank || ""))) return 1;
  return 1;
}

// ---------------------------------------------------------------------------
// 听力篇判定（兼容 A-10 之前创建的存量卷：那些卷没有 glisten 字段，
// 学生端会把听力原文当「阅读材料」整篇展示出来 —— 等于听力可以看稿作答。
// 判据按可靠性排序，标题不可信：线上存在「听力作业」里装阅读文章的旧卷。）
// ---------------------------------------------------------------------------
const LISTEN_TYPES = ["listening", "listen", "dictation", "retelling", "short_news", "long_conversation",
  "passage", "lecture", "news", "conversation", "single"];
function looksLikeListenScript(text) {
  const head = String(text || "").slice(0, 240);
  // 听力稿特征：播音角色标记（N: / W: / M: / Q: / Man: / Woman: / Narrator:）
  if (/^\s*(N|W|M|Q|Man|Woman|Narrator|Speaker|Announcer)\s*[:：]/im.test(head)) return true;
  return false;
}
function inferListen(q) {
  const p = String(q.passage || "");
  if (looksLikeListenScript(p)) return true;
  const tag = String(q.bank || "") + " " + String(q.source || "") + " " + String(q.gbank || "");
  if (/AALTS/i.test(tag)) return true;
  const t = String(q.type || "").toLowerCase();
  if (LISTEN_TYPES.some(function (k) { return t === k; })) return true;
  return false;
}
// 给一份卷的所有题目补齐 glisten / glang（不改动已有明确值的题目）
function normalizeListenFlags(hw) {
  if (!hw || !hw.paper_json || !Array.isArray(hw.paper_json.questions)) return hw;
  hw.paper_json.questions.forEach(function (q) {
    if (q.glisten === undefined || q.glisten === null) q.glisten = inferListen(q);
    if (!q.glang) q.glang = /[\u4e00-\u9fff]/.test(String(q.passage || q.stem || "").slice(0, 200)) ? "zh" : "en";
  });
  return hw;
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
      "&select=id,student_no,student_code,real_name,nickname,role,class_name,class_names,scope_classes,banned&limit=1",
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
      name: p.real_name || p.nickname || p.student_no || "用户",
      realName: p.real_name || "",
      role: p.role || "student",
      class_name: p.class_name || "",
      // 一个学生可加入多个班级：class_names 为准（老账号回落主班 class_name）
      classes: (function () {
        const arr = Array.isArray(p.class_names) ? p.class_names.filter(function (x) { return x && String(x).trim(); }) : [];
        if (arr.length) return arr;
        return p.class_name ? [p.class_name] : [];
      })(),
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

// =============================================================
// 截止前 24 小时站内私信提醒
//   触发：Cloudflare Worker 每日 scheduled（带 x-cl-cron-key: <SUPABASE_SECRET_KEY>）或管理员手动
//   去重：homework_reminders(homework_id, student_id) 唯一，每份作业每人只提醒一次
// =============================================================
function fmtCnDate(iso) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return String(iso || "");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const mi = String(d.getMinutes()).padStart(2, "0");
  return mm + "-" + dd + " " + hh + ":" + mi;
}
async function runRemindTick() {
  const now = Date.now();
  const horizon = new Date(now + 24 * 3600 * 1000).toISOString();
  const nowIso = new Date(now).toISOString();
  const hurl = SUPABASE_URL + "/rest/v1/homework?status=eq.published&due_at=gt." + encodeURIComponent(nowIso) +
    "&due_at=lte." + encodeURIComponent(horizon) +
    "&select=id,title,kind,class_name,due_at,author_id,author_name&limit=100";
  const hr = await fetch(hurl, { headers: sbHeaders() });
  const hws = hr.ok ? await hr.json().catch(function () { return []; }) : [];
  if (!Array.isArray(hws) || !hws.length) return { ok: true, checked: 0, sent: 0, message: "未来 24 小时内没有到期的作业或考试" };
  const ids = hws.map(function (h) { return h.id; });
  const classes = Array.from(new Set(hws.map(function (h) { return h.class_name; }).filter(Boolean)));
  if (!classes.length) return { ok: true, checked: hws.length, sent: 0, message: "到期作业没有绑定班级" };

  // 一个学生可加入多个班级：主班命中或附加班里含该班，都算这个班的学生
  const pr = await fetch(SUPABASE_URL + "/rest/v1/profiles?role=eq.student&banned=eq.false&select=id,class_name,class_names,real_name,nickname,student_no&limit=5000", { headers: sbHeaders() });
  const studsAll = pr.ok ? await pr.json().catch(function () { return []; }) : [];
  const inCls = function (p, c) {
    if (p.class_name === c) return true;
    const a = Array.isArray(p.class_names) ? p.class_names : [];
    return a.indexOf(c) >= 0;
  };
  const studs = (Array.isArray(studsAll) ? studsAll : []).filter(function (p) {
    return classes.some(function (c) { return inCls(p, c); });
  });
  const sr = await fetch(SUPABASE_URL + "/rest/v1/homework_submissions?homework_id=in.(" + ids.map(encodeURIComponent).join(",") +
    ")&select=homework_id,student_id&limit=20000", { headers: sbHeaders() });
  const subs = sr.ok ? await sr.json().catch(function () { return []; }) : [];
  const done = {};
  (Array.isArray(subs) ? subs : []).forEach(function (x) { done[x.homework_id + "|" + x.student_id] = 1; });
  const rr = await fetch(SUPABASE_URL + "/rest/v1/homework_reminders?homework_id=in.(" + ids.map(encodeURIComponent).join(",") +
    ")&select=homework_id,student_id&limit=20000", { headers: sbHeaders() });
  const rem = rr.ok ? await rr.json().catch(function () { return []; }) : [];
  const sent = {};
  (Array.isArray(rem) ? rem : []).forEach(function (x) { sent[x.homework_id + "|" + x.student_id] = 1; });

  const rows = [];
  hws.forEach(function (h) {
    (Array.isArray(studs) ? studs : []).forEach(function (p) {
      if (!inCls(p, h.class_name)) return;
      const key = h.id + "|" + p.id;
      if (done[key] || sent[key]) return;
      const kindLabel = h.kind === "exam" ? "考试" : "作业";
      const content = "【" + kindLabel + "截止提醒】《" + String(h.title || "") + "》将于 " + fmtCnDate(h.due_at) +
        " 截止，系统显示你还没有提交。请尽快完成，逾期是否可交以教师设置为准。";
      rows.push({
        hid: h.id,
        from_id: h.author_id || null, from_name: h.author_name || "系统提醒", from_role: "teacher",
        to_id: p.id, to_name: p.real_name || p.nickname || p.student_no || "", to_role: "student",
        class_name: p.class_name || "", content: content
      });
      sent[key] = 1;
    });
  });

  // 教师侧：每份到期作业给任课教师发一条缺交汇总（与学生提醒同样只发一次）
  const hwMissing = {};
  rows.forEach(function (r) {
    hwMissing[r.hid] = hwMissing[r.hid] || [];
    hwMissing[r.hid].push(r.to_name || "学生");
  });
  const teacherRows = [];
  hws.forEach(function (h) {
    const miss = hwMissing[h.id] || [];
    if (!miss.length || !h.author_id) return;
    const key = "t|" + h.id + "|" + h.author_id;
    if (sent[key]) return;
    sent[key] = 1;
    const kindLabel = h.kind === "exam" ? "考试" : "作业";
    teacherRows.push({
      hid: h.id,
      from_id: h.author_id, from_name: "系统提醒", from_role: "teacher",
      to_id: h.author_id, to_name: h.author_name || "任课教师", to_role: "teacher",
      class_name: h.class_name || "",
      content: "【" + kindLabel + "截止提醒】《" + String(h.title || "") + "》将于 " + fmtCnDate(h.due_at) +
        " 截止，" + String(h.class_name || "") + " 还有 " + miss.length + " 人未交：" + miss.slice(0, 12).join("、") +
        (miss.length > 12 ? " 等" : "") + "。系统已同步私信提醒未交学生。"
    });
  });
  Array.prototype.push.apply(rows, teacherRows);

  let okCount = 0;
  for (let i = 0; i < rows.length; i += 100) {
    const chunk = rows.slice(i, i + 100).map(function (r) {
      return { from_id: r.from_id, from_name: r.from_name, from_role: r.from_role,
        to_id: r.to_id, to_name: r.to_name, to_role: r.to_role, class_name: r.class_name, content: r.content };
    });
    const ins = await fetch(SUPABASE_URL + "/rest/v1/messages_dm", {
      method: "POST", headers: sbHeaders({ Prefer: "return=minimal" }), body: JSON.stringify(chunk)
    });
    if (ins.ok) okCount += chunk.length;
  }
  // 记录已提醒（无论发送成败都记账，避免重复轰炸；失败会提示数量）
  const marks = rows.map(function (r) { return { homework_id: r.hid, student_id: r.to_id }; });
  if (marks.length) {
    await fetch(SUPABASE_URL + "/rest/v1/homework_reminders?on_conflict=homework_id,student_id", {
      method: "POST", headers: sbHeaders({ Prefer: "resolution=ignore-duplicates,return=minimal" }), body: JSON.stringify(marks)
    }).catch(function () {});
  }
  return { ok: true, checked: hws.length, candidates: rows.length, sent: okCount,
    message: "检查 " + hws.length + " 份 24 小时内到期的作业，向 " + okCount + " 名未交学生发送了截止提醒" };
}

export default async (req) => {
  const url = new URL(req.url);
  const action = url.searchParams.get("action") || "list";
  // 定时任务（Cloudflare Worker scheduled）：用服务端密钥作内部凭据，外部无法伪造
  const cronKey = String(req.headers.get("x-cl-cron-key") || "");
  const cronSecret = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY || "";
  if (action === "remind-tick" && cronSecret && cronKey === cronSecret) {
    try { return json(200, await runRemindTick()); }
    catch (e) { return json(500, { error: "提醒任务失败", detail: (e && e.message) || String(e) }); }
  }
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
    function meta(paperJson) {
      const qs0 = (paperJson && Array.isArray(paperJson.questions)) ? paperJson.questions : [];
      return {
        question_count: qs0.length,
        banks: Array.from(new Set(qs0.map(function (x) { return String(x.bank || x.source || "qb"); }))),
        types: Array.from(new Set(qs0.map(function (x) { return String(x.type || "single"); })))
      };
    }
    const items = (Array.isArray(rows) ? rows : []).map(function (r) {
      const m = meta(r.paper_json);
      return {
        id: r.id, title: r.title, class_name: r.class_name, shared: !!r.shared,
        owner_id: r.owner_id, owner_name: r.owner_name, created_at: r.created_at,
        label: r.title,
        sharer: r.owner_name || "教师",
        mine: !!(actor && r.owner_id === actor.id),
        from_hw: false,
        question_count: m.question_count, banks: m.banks, types: m.types
      };
    });
    // 已经发布过的作业/考试也进「我的自建试题」：教师不必再另存一次就能分享或引用重发
    let hq = SUPABASE_URL + "/rest/v1/homework?select=id,title,class_name,paper_json,author_id,author_name,created_at,status" +
      "&order=created_at.desc&limit=200";
    if (actor.role !== "owner") hq += "&author_id=eq." + encodeURIComponent(actor.id);
    const hp2 = await fetch(hq, { headers: sbHeaders() });
    const hrows = hp2.ok ? await hp2.json().catch(function () { return []; }) : [];
    const seen = {};
    items.forEach(function (it) {
      const m = it.question_count + "|" + String(it.title || "");
      seen[m] = 1;
    });
    (Array.isArray(hrows) ? hrows : []).forEach(function (h) {
      const m2 = meta(h.paper_json);
      const key = m2.question_count + "|" + String(h.title || "");
      if (seen[key]) return;                       // 同一套卷已存在于自建库，避免重复列出
      seen[key] = 1;
      items.push({
        id: "hw:" + h.id, title: h.title, class_name: h.class_name, shared: false,
        owner_id: h.author_id, owner_name: h.author_name, created_at: h.created_at,
        label: h.title, sharer: h.author_name || "教师",
        mine: !!(actor && h.author_id === actor.id),
        from_hw: true,
        question_count: m2.question_count, banks: m2.banks, types: m2.types
      });
    });
    return json(200, { items: items });
  }

  // ---------------- 列表 ----------------
  if (req.method === "GET" && action === "list") {
    let filter = "";
    if (!isStaff) {
      const myCls = (actor.classes && actor.classes.length) ? actor.classes : (actor.class_name ? [actor.class_name] : []);
      if (!myCls.length) return json(200, { items: [], my_class: "", my_classes: [] });
      filter = "&class_name=in.(" + myCls.map(encodeURIComponent).join(",") + ")&status=eq.published";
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
        "&homework_id=in.(" + ids.map(encodeURIComponent).join(",") + ")&select=homework_id,score,auto_score,graded,late,submitted_at,answers",
        { headers: sbHeaders() });
      const rows = su.ok ? await su.json().catch(function () { return []; }) : [];
      const totalMap = {};
      items.forEach(function (x) { totalMap[x.id] = x.total_score; });
      (Array.isArray(rows) ? rows : []).forEach(function (r) {
        // 学生端「作业错题」用：只回传答错的客观题（题号/我的答案/正确答案），不把整份 answers 抛给前端
        var wrong = [];
        try {
          ((r.answers && r.answers.detail) || []).forEach(function (d) {
            if (d && d.ok === false) wrong.push({ no: d.no, got: d.got, correct: d.correct, score: d.got, mine: d.given });
          });
        } catch (e) {}
        var plain = Object.assign({}, r);
        delete plain.answers;
        mine[r.homework_id] = Object.assign(plain, { percent: pct(r.score, totalMap[r.homework_id]), wrong: wrong });
      });
    }

    // 教师/管理员：附「待批」份数（该份作业里已交但尚未判分的主观题提交数），供跨班待批队列汇总
    let pendingMap = {}, pendingTotal = 0, pendingHw = 0, pendingMinTotal = 0;
    if (isStaff && Array.isArray(items) && items.length) {
      const allIds = items.map(function (x) { return x.id; });
      for (let i = 0; i < allIds.length; i += 50) {
        const chunk = allIds.slice(i, i + 50);
        const pu = await fetch(SUPABASE_URL + "/rest/v1/homework_submissions?homework_id=in.(" +
          chunk.map(encodeURIComponent).join(",") + ")&select=homework_id,graded,score,manual_score&limit=5000",
          { headers: sbHeaders() });
        const prows = pu.ok ? await pu.json().catch(function () { return []; }) : [];
        (Array.isArray(prows) ? prows : []).forEach(function (r) {
          if (r.graded === true) return;
          pendingMap[r.homework_id] = (pendingMap[r.homework_id] || 0) + 1;
        });
      }
      items.forEach(function (x) {
        x.pending = pendingMap[x.id] || 0;
        if (x.pending) { pendingTotal += x.pending; pendingHw += 1; }
      });

      // 批改工作量预估：主观题逐题人工判分，写作/翻译按每题 90 秒、其他主观题 30 秒，客观题自动判不计
      const GER = new Set(["short", "translation", "writing", "note"]);
      const pendIds = items.filter(function (x) { return x.pending > 0; }).map(function (x) { return x.id; });
      if (pendIds.length) {
        const secMap = {};
        for (let i = 0; i < pendIds.length; i += 40) {
          const chunk = pendIds.slice(i, i + 40);
          const pu = await fetch(SUPABASE_URL + "/rest/v1/homework?id=in.(" + chunk.map(encodeURIComponent).join(",") +
            ")&select=id,paper_json", { headers: sbHeaders() });
          const prows = pu.ok ? await pu.json().catch(function () { return []; }) : [];
          (Array.isArray(prows) ? prows : []).forEach(function (h) {
            let sec = 0, n = 0;
            const qs = (h.paper_json && Array.isArray(h.paper_json.questions)) ? h.paper_json.questions : [];
            qs.forEach(function (q) {
              const t = String((q && q.type) || "");
              if (!GER.has(t)) return;
              n++;
              sec += (t === "writing" || t === "translation") ? 90 : 30;
            });
            secMap[h.id] = { sec: sec || (n ? n * 30 : 0), n: n };
          });
        }
        items.forEach(function (x) {
          if (!(x.pending > 0)) { x.subj_count = 0; x.pending_min = 0; return; }
          const m = secMap[x.id] || { sec: 0, n: 0 };
          x.subj_count = m.n;
          const sec = m.sec || 120;                                  // 拿不到卷时按每题 2 分钟保守估
          x.pending_min = Math.max(1, Math.round(x.pending * sec / 60));
          pendingMinTotal += x.pending_min;
        });
      }
    }

    return json(200, {
      items: Array.isArray(items) ? items : [],
      my_class: actor.class_name,
      my_classes: (actor.classes && actor.classes.length) ? actor.classes : (actor.class_name ? [actor.class_name] : []),
      role: actor.role,
      submissions: mine,
      pending_total: pendingTotal,
      pending_homework: pendingHw,
      pending_min_total: pendingMinTotal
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
    if (!isStaff) {
      const mine = (actor.classes && actor.classes.length) ? actor.classes : (actor.class_name ? [actor.class_name] : []);
      if (mine.indexOf(hw.class_name) < 0) return json(403, { error: "这不是你所在班级的作业" });
    }
    if (isStaff && !inScope(actor, hw.class_name)) return json(403, { error: "不在你的管辖班级范围" });

    let sub = null;
    const su = await fetch(SUPABASE_URL + "/rest/v1/homework_submissions?homework_id=eq." + encodeURIComponent(id) +
      "&student_id=eq." + encodeURIComponent(actor.id) + "&limit=1", { headers: sbHeaders() });
    const srows = su.ok ? await su.json().catch(function () { return []; }) : [];
    sub = Array.isArray(srows) ? (srows[0] || null) : null;

    // 兼容存量卷：补齐 glisten / glang，避免听力篇被当成阅读材料整篇展示
    normalizeListenFlags(hw);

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
  // ---------------- AI 预览（只算不写）：教师批量给分时的锚点 ----------------
  // 为什么单独做一个只读接口：教师「按题批量给分」需要知道整班这一题的大致水平，
  // 但直接点「采纳 AI」会把建议分写进 ai_items。这个接口只跑本地规则、不落库，
  // 让老师先看到「中位数 / 区间」，再决定统一给分还是逐份看。
  if (req.method === "GET" && action === "ai-preview") {
    if (!isStaff) return json(403, { error: "仅教师与管理员可使用" });
    const idv = String(url.searchParams.get("id") || "");
    if (!idv) return json(400, { error: "缺少作业 id" });
    const hv = await fetch(SUPABASE_URL + "/rest/v1/homework?id=eq." + encodeURIComponent(idv) + "&limit=1", { headers: sbHeaders() });
    const hvs = hv.ok ? await hv.json().catch(function () { return []; }) : [];
    const hwv = Array.isArray(hvs) ? hvs[0] : null;
    if (!hwv) return json(404, { error: "作业不存在" });
    if (!inScope(actor, hwv.class_name)) return json(403, { error: "不在你的管辖班级范围" });
    const qsv = (hwv.paper_json && Array.isArray(hwv.paper_json.questions)) ? hwv.paper_json.questions : [];
    const subjv = qsv.filter(function (q) { return !isObjective(q); });
    if (!subjv.length) return json(200, { homework_id: idv, items: [], rows: [], note: "这份作业没有主观题" });
    const au = await fetch(SUPABASE_URL + "/rest/v1/homework_submissions?homework_id=eq." + encodeURIComponent(idv) +
      "&select=id,student_id,student_no,student_name,answers,manual_items,ai_items&limit=1000", { headers: sbHeaders() });
    const rowsRaw = au.ok ? await au.json().catch(function () { return []; }) : [];
    const ai = await import("./_ai-suggest.mjs");
    const rows = [];
    const bucket = {};   // qno -> [score...]
    subjv.forEach(function (q) { bucket[String(q.no)] = []; });
    (Array.isArray(rowsRaw) ? rowsRaw : []).forEach(function (r) {
      const givenMap = {};
      ((r.answers && r.answers.detail) || []).forEach(function (d) { givenMap[String(d.no)] = d.given; });
      const manualNos = (Array.isArray(r.manual_items) ? r.manual_items : []).map(function (it) { return Number(it.no); });
      const items = [];
      subjv.forEach(function (q) {
        const g = String(givenMap[String(q.no)] == null ? "" : givenMap[String(q.no)]);
        const it = ai.ruleSuggest({ q: q, given: g, pts: Number(q.score || 0) });
        items.push({ no: Number(q.no), score: it.score, max: it.max, empty: !g.trim() });
        if (g.trim()) bucket[String(q.no)].push(Number(it.score || 0));
      });
      rows.push({ submission_id: r.id, student_no: r.student_no || "", student_name: r.student_name || "", manual_nos: manualNos, items: items });
    });
    const itemsOut = subjv.map(function (q) {
      const arr = (bucket[String(q.no)] || []).slice().sort(function (a, b) { return a - b; });
      const mid = arr.length ? (arr.length % 2 ? arr[(arr.length - 1) / 2] : Math.round(((arr[arr.length / 2 - 1] + arr[arr.length / 2]) / 2) * 10) / 10) : null;
      return {
        no: Number(q.no), type: q.type || "", max: Number(q.score || 0),
        answered: arr.length,
        median: mid,
        min: arr.length ? arr[0] : null,
        max_score: arr.length ? arr[arr.length - 1] : null
      };
    });
    return json(200, {
      homework_id: idv, items: itemsOut, rows: rows,
      note: "规则建议分只按篇幅与参考要点折算，未做语法精判；仅作给分锚点，不写入任何成绩。"
    });
  }

  if (req.method === "GET" && action === "results") {
    if (!isStaff) return json(403, { error: "仅教师与管理员可查看全班结果" });
    const id = String(url.searchParams.get("id") || "");
    if (!id) return json(400, { error: "缺少作业 id" });
    const hup = await fetch(SUPABASE_URL + "/rest/v1/homework?id=eq." + encodeURIComponent(id) + "&limit=1", { headers: sbHeaders() });
    const hrows = hup.ok ? await hup.json().catch(function () { return []; }) : [];
    const hw = Array.isArray(hrows) ? hrows[0] : null;
    if (!hw) return json(404, { error: "作业不存在" });
    if (!inScope(actor, hw.class_name)) return json(403, { error: "不在你的管辖班级范围" });

    const su = await fetch(SUPABASE_URL + "/rest/v1/homework_submissions?homework_id=eq." + encodeURIComponent(id) +
      "&select=id,student_id,student_no,student_name,score,auto_score,manual_score,manual_items,ai_score,ai_items,ai_comment,graded,late,duration_sec,submitted_at,answers&order=score.desc.nullslast", { headers: sbHeaders() });
    const subs = su.ok ? await su.json().catch(function () { return []; }) : [];

    const pu = await fetch(SUPABASE_URL + "/rest/v1/profiles?role=eq.student&select=id,student_no,student_code,real_name,nickname,banned,class_name,class_names&limit=2000", { headers: sbHeaders() });
    const puAll = pu.ok ? await pu.json().catch(function () { return []; }) : [];
    const students = (Array.isArray(puAll) ? puAll : []).filter(function (p) {
      if (p.class_name === hw.class_name) return true;
      const a = Array.isArray(p.class_names) ? p.class_names : [];
      return a.indexOf(hw.class_name) >= 0;
    }).map(function (p) {
      return { id: p.id, student_no: p.student_no, student_code: p.student_code, real_name: p.real_name, nickname: p.nickname, banned: p.banned };
    });

    const subsOut = (Array.isArray(subs) ? subs : []).map(function (r) {
      return Object.assign({}, r, { percent: pct(r.score, hw.total_score) });
    });
    return json(200, { homework: hw, submissions: subsOut, students: Array.isArray(students) ? students : [] });
  }

  // ---- 共享组（多班共享一份作业）合并统计 ----
  if (req.method === "GET" && action === "results-group") {
    if (!isStaff) return json(403, { error: "仅教师与管理员可查看全班结果" });
    const g = String(url.searchParams.get("group") || "");
    if (!g) return json(400, { error: "缺少共享组标识" });
    const hu = await fetch(SUPABASE_URL + "/rest/v1/homework?share_group=eq." + encodeURIComponent(g) +
      "&select=id,class_name,title,total_score,question_count,status&limit=50", { headers: sbHeaders() });
    const hws = hu.ok ? await hu.json().catch(function () { return []; }) : [];
    if (!Array.isArray(hws) || !hws.length) return json(404, { error: "该共享组不存在" });
    for (const h of hws) if (!inScope(actor, h.class_name)) return json(403, { error: "不在你的管辖班级范围" });

    const groups = [];
    let mStudents = 0, mSubs = 0, mScoreSum = 0;
    for (const h of hws) {
      const su = await fetch(SUPABASE_URL + "/rest/v1/homework_submissions?homework_id=eq." + encodeURIComponent(h.id) +
        "&select=student_id,score,submitted_at&limit=2000", { headers: sbHeaders() });
      const subs = su.ok ? await su.json().catch(function () { return []; }) : [];
      const pu = await fetch(SUPABASE_URL + "/rest/v1/profiles?role=eq.student&banned=eq.false&select=id,class_name,class_names&limit=2000", { headers: sbHeaders() });
      const puAll2 = pu.ok ? await pu.json().catch(function () { return []; }) : [];
      const stu = (Array.isArray(puAll2) ? puAll2 : []).filter(function (p) {
        if (p.class_name === h.class_name) return true;
        const a = Array.isArray(p.class_names) ? p.class_names : [];
        return a.indexOf(h.class_name) >= 0;
      });
      const arr = Array.isArray(subs) ? subs : [];
      const done = new Set(arr.filter(function (x) { return x.score != null; }).map(function (x) { return x.student_id; }));
      let sum = 0, cnt = 0;
      arr.forEach(function (x) { if (x.score != null) { sum += pct(x.score, h.total_score); cnt++; } });
      const n = Array.isArray(stu) ? stu.length : 0;
      mStudents += n; mSubs += cnt; mScoreSum += sum;
      groups.push({
        class_name: h.class_name, homework_id: h.id, title: h.title,
        total_score: h.total_score, question_count: h.question_count, status: h.status,
        students: n, submitted: cnt, missing: Math.max(0, n - cnt),
        graded: done.size, avg: cnt ? Math.round(sum / cnt * 10) / 10 : null
      });
    }
    return json(200, {
      share_group: g,
      classes: groups,
      merged: {
        classes: groups.length, students: mStudents, submitted: mSubs,
        missing: Math.max(0, mStudents - mSubs),
        avg: mSubs ? Math.round(mScoreSum / mSubs * 10) / 10 : null
      }
    });
  }

  // ---------------- 催交留痕（跨设备可见） ----------------
  if (req.method === "GET" && action === "nudges") {
    if (!isStaff) return json(403, { error: "仅教师与管理员可查看" });
    const idn = String(url.searchParams.get("id") || "");
    if (!idn) return json(400, { error: "缺少作业 id" });
    const hn = await fetch(SUPABASE_URL + "/rest/v1/homework?id=eq." + encodeURIComponent(idn) + "&limit=1", { headers: sbHeaders() });
    const hns = hn.ok ? await hn.json().catch(function () { return []; }) : [];
    const hwn = Array.isArray(hns) ? hns[0] : null;
    if (!hwn) return json(404, { error: "作业不存在" });
    if (!inScope(actor, hwn.class_name)) return json(403, { error: "不在你的管辖班级范围" });
    const nn = await fetch(SUPABASE_URL + "/rest/v1/homework_nudges?homework_id=eq." + encodeURIComponent(idn) +
      "&select=student_id,day,created_at&order=created_at.desc&limit=1000", { headers: sbHeaders() });
    const nitems = nn.ok ? await nn.json().catch(function () { return []; }) : [];
    return json(200, { ok: true, items: Array.isArray(nitems) ? nitems : [] });
  }

  // ================= POST =================
  if (req.method !== "POST") return json(405, { error: "仅支持 GET / POST" });

  let body = {};
  try { body = await req.json(); } catch (e) { return json(400, { error: "请求体不是合法 JSON" }); }
  const action2 = String(body.action || "");

  // ---------------- 催交留痕（发信由 /api/messages 完成，这里只记「谁在哪天被催过」） ----------------
  if (action2 === "nudge") {
    if (!isStaff) return json(403, { error: "仅教师与管理员可催交" });
    const hwId = clean(body.id, 60);
    const ids = Array.isArray(body.student_ids) ? body.student_ids.filter(function (x) { return x && String(x).length <= 60; }).slice(0, 500) : [];
    if (!hwId) return json(400, { error: "缺少作业 id" });
    if (!ids.length) return json(400, { error: "缺少学生 id" });
    const hq = await fetch(SUPABASE_URL + "/rest/v1/homework?id=eq." + encodeURIComponent(hwId) + "&limit=1", { headers: sbHeaders() });
    const hqs = hq.ok ? await hq.json().catch(function () { return []; }) : [];
    const hwr = Array.isArray(hqs) ? hqs[0] : null;
    if (!hwr) return json(404, { error: "作业不存在" });
    if (!inScope(actor, hwr.class_name)) return json(403, { error: "不在你的管辖班级范围" });
    const rowsIn = ids.map(function (sid) {
      return { homework_id: hwId, student_id: sid, teacher_id: actor.id };
    });
    // 同一天同一份作业只留一条（唯一约束 homework_id+student_id+day）
    const up = await fetch(SUPABASE_URL + "/rest/v1/homework_nudges?on_conflict=homework_id,student_id,day", {
      method: "POST",
      headers: sbHeaders({ Prefer: "resolution=merge-duplicates,return=representation" }),
      body: JSON.stringify(rowsIn)
    });
    if (!up.ok) { const d = await up.json().catch(function () { return {}; }); return json(up.status, { error: "记录催交失败", detail: d }); }
    const saved = await up.json().catch(function () { return []; });
    return json(200, { ok: true, saved: Array.isArray(saved) ? saved.length : ids.length });
  }

  // ---------------- 后台配置：学期结束日期（仅 owner） ----------------
  if (action2 === "set-grade-weights") {
    if (!isStaff) return json(403, { error: "仅教师与管理员可设置成绩比例" });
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
    if (actor.role !== "owner") return json(403, { error: "仅管理员可配置学期结束日期" });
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
    if (!isStaff) return json(403, { error: "仅教师与管理员可保存自建试题" });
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
        answer: clean(q.answer, 900),
        explain: clean(q.explain, 4000),
        score: (function () {
          const v = Math.max(0, Math.min(100, Number(q.score || 0)));
          return v > 0 ? v : stdScore(q.type, q.bank || body.bank);
        })(),
        gid: clean(q.gid, 60),
        glisten: !!q.glisten,
        glang: (q.glang === "zh" ? "zh" : "en")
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
    if (!isStaff) return json(403, { error: "仅教师与管理员可访问自建试题库" });
    const rawId = clean(body.id, 60);
    if (!rawId) return json(400, { error: "缺少试题 id" });
    // 来自「已发布作业/考试」的卷（id 带 hw: 前缀）：先取作业原文，再做分享/引用
    if (rawId.indexOf("hw:") === 0) {
      const hwId = rawId.slice(3);
      const hg = await fetch(SUPABASE_URL + "/rest/v1/homework?id=eq." + encodeURIComponent(hwId) +
        "&select=id,title,class_name,paper_json,author_id,author_name&limit=1", { headers: sbHeaders() });
      const hrows2 = hg.ok ? await hg.json().catch(function () { return []; }) : [];
      const h = Array.isArray(hrows2) ? hrows2[0] : null;
      if (!h) return json(404, { error: "这套作业/考试不存在或已删除" });
      const mineHw = actor.role === "owner" || h.author_id === actor.id;
      if (action2 === "load-custom-paper") {
        return json(200, { paper: h.paper_json, title: h.title, label: h.title,
          sharer: h.author_name || "教师", shared: false, mine: mineHw, from_hw: true });
      }
      if (!mineHw) return json(403, { error: "只能分享本人发布的作业/考试" });
      if (action2 === "delete-custom-paper") return json(400, { error: "已发布的作业/考试请在作业列表里删除，不能从自建库删" });
      // 分享：把该卷复制进自建试题库并标记公开，其他教师就能在共享区看到
      const ins = await fetch(SUPABASE_URL + "/rest/v1/qb_custom_papers", {
        method: "POST", headers: sbHeaders({ Prefer: "return=representation" }),
        body: JSON.stringify({
          title: h.title, owner_id: actor.id, owner_name: actor.name,
          class_name: h.class_name || "", paper_json: h.paper_json, shared: !!body.shared
        })
      });
      if (!ins.ok) return json(502, { error: "分享失败，请稍后重试" });
      const irows = await ins.json().catch(function () { return []; });
      const np = Array.isArray(irows) ? irows[0] : null;
      return json(200, { ok: true, shared: !!body.shared, id: np ? np.id : null,
        message: body.shared ? "已公开分享：其他教师与管理员可在共享试卷里看到这套卷" : "已保存到我的自建试题库" });
    }
    const id = rawId;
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
    if (!isStaff) return json(403, { error: "仅教师与管理员可发布作业与考试" });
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
        answer: clean(q.answer, 900),
        explain: clean(q.explain, 4000),
        score: (function () {
          const v = Math.max(0, Math.min(100, Number(q.score || 0)));
          return v > 0 ? v : stdScore(q.type, q.bank || body.bank);
        })(),
        // 篇标识必须保留：学生端按篇分组（一篇 = 一个固定单位），丢了 gid 只能按正文猜
        gid: clean(q.gid, 60),
        // 听力篇：学生端不展示文字稿（朗读/播放仍用 passage 原文）
        glisten: !!q.glisten,
        glang: (q.glang === "zh" ? "zh" : "en")
      };
    });
    const totalScore = questions.reduce(function (a, b) { return a + b.score; }, 0);
    const paper = { title: title, instructions: clean(body.instructions, 4000), questions: questions };

    const kind = body.kind === "exam" ? "exam" : "homework";
    const status = body.status === "draft" ? "draft" : "published";
    // —— 多班共享（2026-12-28）：一次发布到多个班，各班一行、同一 share_group，学生端查询不变、各班独立统计 ——
    let clsList = Array.isArray(body.class_names)
      ? body.class_names.map(function (c) { return clean(c, 40); }).filter(Boolean)
      : [];
    clsList = Array.from(new Set(clsList));
    if (!clsList.length) clsList = [cls];
    if (clsList.indexOf(cls) < 0) clsList.unshift(cls);
    for (const c of clsList) {
      if (!inScope(actor, c)) return json(403, { error: "你只能给本人管辖的班级发布（不包含：" + c + "）" });
    }
    const shareGroup = clsList.length > 1
      ? ("sg_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8))
      : null;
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
    const rows = clsList.map(function (c) {
      return Object.assign({}, row, { class_name: c, share_group: shareGroup });
    });
    const up = await fetch(SUPABASE_URL + "/rest/v1/homework", {
      method: "POST", headers: sbHeaders({ Prefer: "return=representation" }), body: JSON.stringify(rows)
    });
    if (!up.ok) { const d = await up.json().catch(function () { return {}; }); return json(up.status, { error: "发布失败", detail: d }); }
    const created = await up.json().catch(function () { return []; });
    const cl = Array.isArray(created) ? created : [created];
    return json(200, { ok: true, id: (cl[0] || {}).id || null, ids: cl.map(function (x) { return x && x.id; }).filter(Boolean),
      class_names: clsList, share_group: shareGroup,
      message: (status === "draft" ? "已存为草稿" : "已发布") + "：" + title + "（" + questions.length + " 题，卷面 " + totalScore + " 分）"
        + (clsList.length > 1 ? "，同步 " + clsList.length + " 个班（" + clsList.join("、") + "），各班独立收卷与统计" : "（学生成绩按百分制换算）") });
  }

  // ---------------- 多班共享：把已发布的这份作业同步到其他班级 ----------------
  if (action2 === "share-to") {
    if (!isStaff) return json(403, { error: "仅教师与管理员可同步作业" });
    const id0 = clean(body.id, 40);
    if (!id0) return json(400, { error: "缺少作业 id" });
    const hu = await fetch(SUPABASE_URL + "/rest/v1/homework?id=eq." + encodeURIComponent(id0) + "&limit=1", { headers: sbHeaders() });
    const hr = hu.ok ? await hu.json().catch(function () { return []; }) : [];
    const src = Array.isArray(hr) ? hr[0] : null;
    if (!src) return json(404, { error: "作业不存在" });
    if (!inScope(actor, src.class_name)) return json(403, { error: "不在你的管辖班级范围" });
    let targets = Array.isArray(body.class_names) ? body.class_names.map(function (c) { return clean(c, 40); }).filter(Boolean) : [];
    targets = Array.from(new Set(targets)).filter(function (c) { return c !== src.class_name; });
    if (!targets.length) return json(400, { error: "请至少选择一个要同步的其他班级" });
    for (const c of targets) if (!inScope(actor, c)) return json(403, { error: "不在你的管辖班级范围：" + c });

    const g = src.share_group || ("sg_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8));
    // 原行补上共享组（若是单班新建的）
    if (!src.share_group) {
      await fetch(SUPABASE_URL + "/rest/v1/homework?id=eq." + encodeURIComponent(id0), {
        method: "PATCH", headers: sbHeaders({ Prefer: "return=minimal" }), body: JSON.stringify({ share_group: g })
      });
    }
    // 该组里已有的班级不再重复插入
    const gu = await fetch(SUPABASE_URL + "/rest/v1/homework?share_group=eq." + encodeURIComponent(g) + "&select=class_name&limit=500", { headers: sbHeaders() });
    const gs = gu.ok ? await gu.json().catch(function () { return []; }) : [];
    const have = new Set((Array.isArray(gs) ? gs : []).map(function (x) { return x.class_name; }));
    const toAdd = targets.filter(function (c) { return !have.has(c); });

    const rows = toAdd.map(function (c) {
      return {
        class_name: c, share_group: g, title: src.title, kind: src.kind,
        instructions: src.instructions, source: src.source, paper_ref: src.paper_ref || null,
        paper_json: src.paper_json, question_count: src.question_count, total_score: src.total_score,
        open_at: src.open_at, due_at: src.due_at, allow_late: src.allow_late, late_due_at: src.late_due_at,
        auto_grade: src.auto_grade, status: src.status, author_id: actor.id, author_name: actor.name
      };
    });
    let ids = [];
    if (rows.length) {
      const ins = await fetch(SUPABASE_URL + "/rest/v1/homework", {
        method: "POST", headers: sbHeaders({ Prefer: "return=representation" }), body: JSON.stringify(rows)
      });
      if (!ins.ok) { const d = await ins.json().catch(function () { return {}; }); return json(ins.status, { error: "同步失败", detail: d }); }
      const made = await ins.json().catch(function () { return []; });
      ids = (Array.isArray(made) ? made : []).map(function (x) { return x.id; });
    }
    return json(200, { ok: true, share_group: g, added: toAdd, skipped: targets.filter(function (c) { return have.has(c); }), ids: ids,
      message: "已同步到 " + toAdd.length + " 个班" + (targets.length - toAdd.length ? ("（" + (targets.length - toAdd.length) + " 个班已有，跳过）") : "")
        + "；各班独立收卷与统计，可在列表用「合并统计」看全组汇总" });
  }

  // ---------------- 修改 ----------------
  if (action2 === "update") {
    if (!isStaff) return json(403, { error: "仅教师与管理员可修改" });
    const id = clean(body.id, 40);
    if (!id) return json(400, { error: "缺少作业 id" });
    const hup = await fetch(SUPABASE_URL + "/rest/v1/homework?id=eq." + encodeURIComponent(id) + "&select=id,class_name,status,share_group&limit=1", { headers: sbHeaders() });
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
    // 多班共享组：改标题/说明/时间/状态要同步到同组所有班，否则会出现「一班改了截止、别的班没改」
    // 题目本身（paper_json）不在 patch 里，不会被这里带上，避免误改别人的卷子
    let synced = 0;
    if (hw.share_group) {
      const syncUp = await fetch(SUPABASE_URL + "/rest/v1/homework?share_group=eq." +
        encodeURIComponent(hw.share_group) + "&id=neq." + encodeURIComponent(id), {
        method: "PATCH", headers: sbHeaders({ Prefer: "return=representation" }), body: JSON.stringify(patch)
      });
      if (syncUp.ok) {
        const made = await syncUp.json().catch(function () { return []; });
        synced = Array.isArray(made) ? made.length : 0;
      }
    }
    return json(200, { ok: true, synced: synced, message: "已更新" + (synced ? ("（同组另有 " + synced + " 个班已同步）") : "") });
  }

  // ---------------- 删除 ----------------
  if (action2 === "delete") {
    if (!isStaff) return json(403, { error: "仅教师与管理员可删除" });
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
  // 主观题 AI 建议（逐题）：给出每题建议分 + 逐题评语，写入 ai_items/ai_comment/ai_score，不自动改分
  //   body: { submission_id, qno? }   qno 有值 = 只评这一题（前端串行队列调用，规避限流）
  if (action2 === "ai-grade") {
    if (!isStaff) return json(403, { error: "仅教师与管理员可使用 AI 批阅" });
    const sid0 = clean(body.submission_id, 40);
    if (!sid0) return json(400, { error: "缺少提交记录 id" });
    const su0 = await fetch(SUPABASE_URL + "/rest/v1/homework_submissions?id=eq." + encodeURIComponent(sid0) + "&limit=1", { headers: sbHeaders() });
    const srows0 = su0.ok ? await su0.json().catch(function () { return []; }) : [];
    const sub0 = Array.isArray(srows0) ? srows0[0] : null;
    if (!sub0) return json(404, { error: "提交记录不存在" });
    const hup0 = await fetch(SUPABASE_URL + "/rest/v1/homework?id=eq." + encodeURIComponent(sub0.homework_id) + "&limit=1", { headers: sbHeaders() });
    const hrows0 = hup0.ok ? await hup0.json().catch(function () { return []; }) : [];
    const hw0 = Array.isArray(hrows0) ? hrows0[0] : null;
    if (!hw0) return json(404, { error: "作业不存在" });
    if (!inScope(actor, hw0.class_name)) return json(403, { error: "不在你的管辖班级范围" });

    const qs0 = (hw0.paper_json && Array.isArray(hw0.paper_json.questions)) ? hw0.paper_json.questions : [];
    const subj = qs0.filter(function (q) { return !isObjective(q); });
    if (!subj.length) return json(400, { error: "这份作业没有主观题：客观题已由系统自动判分，不需要 AI 批阅" });
    const subjTotal = Math.round(subj.reduce(function (a, q) { return a + Number(q.score || 0); }, 0) * 10) / 10;
    const givenMap = {};
    ((sub0.answers && sub0.answers.detail) || []).forEach(function (d) { givenMap[String(d.no)] = d.given; });

    const key = process.env.SILICONFLOW_API_KEY || "";

    const only = body.qno != null ? Number(body.qno) : null;
    const targets = (only != null) ? subj.filter(function (q) { return Number(q.no) === only; }) : subj;
    if (!targets.length) return json(400, { error: "没有找到第 " + only + " 题（该题不是主观题）" });

    // ── 未配置大模型时的免费通道：本地规则给可解释的参考分，写回同一套字段，教师照样一键采纳 ──
    if (!key) {
      const ai = await import("./_ai-suggest.mjs");
      let aiItemsR = Array.isArray(sub0.ai_items) ? sub0.ai_items.slice() : [];
      if (!aiItemsR.length && sub0.ai_comment) {
        try { const p0 = JSON.parse(sub0.ai_comment); if (p0 && Array.isArray(p0.items)) aiItemsR = p0.items.slice(); } catch (e) {}
      }
      const resultsR = [];
      for (let i = 0; i < targets.length; i++) {
        const q = targets[i];
        const it = ai.ruleSuggest({ q: q, given: givenMap[String(q.no)], pts: Number(q.score || 0) });
        aiItemsR = aiItemsR.filter(function (x) { return Number(x.no) !== Number(it.no); });
        aiItemsR.push(it);
        resultsR.push(it);
      }
      aiItemsR.sort(function (a, b) { return Number(a.no) - Number(b.no); });
      const scoredR = aiItemsR.filter(function (x) { return x.score != null; });
      const aiTotalR = Math.round(scoredR.reduce(function (a, x) { return a + Number(x.score || 0); }, 0) * 10) / 10;
      const allDoneR = subj.every(function (q) { return aiItemsR.some(function (x) { return Number(x.no) === Number(q.no) && x.score != null; }); });
      const commentTextR = "建议分（" + ai.aiChannel().model + "）：\n" + aiItemsR.map(function (x) {
        return "第" + x.no + "题 " + (x.score == null ? "未给分" : (x.score + "/" + x.max)) + (x.comment ? ("　" + x.comment) : "");
      }).join("\n");
      const upR = await fetch(SUPABASE_URL + "/rest/v1/homework_submissions?id=eq." + encodeURIComponent(sid0), {
        method: "PATCH", headers: sbHeaders({ Prefer: "return=minimal" }),
        body: JSON.stringify({ ai_items: aiItemsR, ai_score: allDoneR ? aiTotalR : null, ai_comment: commentTextR, ai_at: new Date().toISOString() })
      });
      if (!upR.ok) return json(upR.status, { error: "建议分保存失败" });
      return json(200, {
        ok: true, source: "rule", model: ai.aiChannel().model,
        items: resultsR, all_items: aiItemsR, subjective_total: subjTotal,
        ai_total: allDoneR ? aiTotalR : null, done: allDoneR,
        message: only != null
          ? ("第" + only + "题建议分（规则）：" + (resultsR[0] && resultsR[0].score != null ? (resultsR[0].score + "/" + resultsR[0].max + " 分") : "未给分"))
          : ("规则建议分：" + scoredR.length + "/" + subj.length + " 题已给分，合计 " + aiTotalR + " / " + subjTotal)
      });
    }

    // 已有结果（逐题累积）
    let aiItems = [];
    if (Array.isArray(sub0.ai_items)) aiItems = sub0.ai_items.slice();
    else if (sub0.ai_comment) {
      try { const p0 = JSON.parse(sub0.ai_comment); if (p0 && Array.isArray(p0.items)) aiItems = p0.items.slice(); } catch (e) {}
    }
    const putItem = function (it) {
      aiItems = aiItems.filter(function (x) { return Number(x.no) !== Number(it.no); });
      aiItems.push(it);
      aiItems.sort(function (a, b) { return Number(a.no) - Number(b.no); });
    };

    // 逐题串行调用（单次请求只评 1 题；整卷也逐题排队，避免触发 RPM）
    const results = [];
    let lastErr = "";
    for (let i = 0; i < targets.length; i++) {
      const q = targets[i];
      const pts = Number(q.score || 0);
      const userMsg = "作业：" + String(hw0.title || "") + "（" + String(hw0.kind || "homework") + "）\n" +
        "题目类型：" + String(q.type || "subjective") + "，本题满分 " + pts + " 分\n" +
        "题目：" + String(q.stem || "").slice(0, 1500) + "\n" +
        (q.passage ? ("材料：" + String(q.passage).slice(0, 2000) + "\n") : "") +
        "参考答案：" + String(q.answer || "（未提供）").slice(0, 1500) + "\n" +
        "学生作答：" + String(givenMap[String(q.no)] || "（未作答）").slice(0, 2000) + "\n\n" +
        "请给本题打分（0 到 " + pts + " 之间，可含一位小数）并写 30-80 字中文评语，指出亮点与主要问题。\n" +
        '只输出 JSON：{"score": 数字, "comment": "评语"}';
      let okThis = false, attempt = 0;
      while (!okThis && attempt < 3) {
        attempt += 1;
        try {
          const r = await fetch("https://api.siliconflow.cn/v1/chat/completions", {
            method: "POST",
            headers: { "Content-Type": "application/json", Authorization: "Bearer " + key },
            body: JSON.stringify({
              model: process.env.AI_MODEL || "THUDM/GLM-4-9B-0414",
              messages: [
                { role: "system", content: "你是大学英语教师，负责批改翻译/写作等主观题。严格按参考答案与语言质量打分，评语具体、克制、可执行。只输出 JSON。" },
                { role: "user", content: userMsg }
              ],
              temperature: 0.2, max_tokens: 700
            })
          });
          const d0 = await r.json().catch(function () { return {}; });
          if (!r.ok) {
            lastErr = (d0 && (d0.message || d0.error)) || ("HTTP " + r.status);
            const limited = /RPM|rate|limit|429/i.test(String(lastErr));
            if (limited && attempt < 3) { await new Promise(function (rs) { setTimeout(rs, 1500 * attempt); }); continue; }
            break;
          }
          const txt = (d0 && d0.choices && d0.choices[0] && d0.choices[0].message && d0.choices[0].message.content) || "";
          const m0 = txt.match(/\{[\s\S]*\}/);
          let j0 = null;
          if (m0) { try { j0 = JSON.parse(m0[0]); } catch (e) { j0 = null; } }
          let sc = j0 ? Number(j0.score) : NaN;
          if (!isFinite(sc)) sc = null; else sc = Math.max(0, Math.min(pts, Math.round(sc * 10) / 10));
          const cm = (j0 && String(j0.comment || "")) || String(txt || "").slice(0, 300);
          const it = { no: Number(q.no), score: sc, max: pts, comment: cm.slice(0, 800) };
          putItem(it); results.push(it);
          okThis = true;
        } catch (e) {
          lastErr = (e && e.message) || String(e);
          if (attempt < 3) { await new Promise(function (rs) { setTimeout(rs, 1200 * attempt); }); }
        }
      }
      if (!okThis) results.push({ no: Number(q.no), score: null, max: pts, comment: "", error: lastErr || "AI 调用失败" });
    }

    const scored = aiItems.filter(function (x) { return x.score != null; });
    const aiTotal = Math.round(scored.reduce(function (a, x) { return a + Number(x.score || 0); }, 0) * 10) / 10;
    const allDone = subj.every(function (q) { return aiItems.some(function (x) { return Number(x.no) === Number(q.no) && x.score != null; }); });
    const commentText = "AI 逐题建议（满分合计 " + subjTotal + "）：\n" + aiItems.map(function (x) {
      return "第" + x.no + "题 " + (x.score == null ? "未给分" : (x.score + "/" + x.max)) + (x.comment ? ("　" + x.comment) : "");
    }).join("\n");

    const up = await fetch(SUPABASE_URL + "/rest/v1/homework_submissions?id=eq." + encodeURIComponent(sid0), {
      method: "PATCH", headers: sbHeaders({ Prefer: "return=minimal" }),
      body: JSON.stringify({ ai_items: aiItems, ai_score: allDone ? aiTotal : null, ai_comment: commentText, ai_at: new Date().toISOString() })
    });
    if (!up.ok) return json(up.status, { error: "AI 建议保存失败" });
    return json(200, {
      ok: true, items: results, all_items: aiItems, subjective_total: subjTotal,
      ai_total: allDone ? aiTotal : null, done: allDone,
      message: only != null
        ? ("第" + only + "题 AI 建议：" + (results[0] && results[0].score != null ? (results[0].score + "/" + results[0].max + " 分") : "未给分"))
        : ("AI 逐题建议：" + scored.length + "/" + subj.length + " 题已给分，合计 " + aiTotal + " / " + subjTotal)
    });
  }

  if (action2 === "grade") {
    if (!isStaff) return json(403, { error: "仅教师与管理员可批改" });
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

    let manualItems = null;
    if (Array.isArray(body.items) && body.items.length) {
      manualItems = body.items.map(function (x) {
        const it = { no: Number(x.no), score: Math.max(0, Math.min(9999, Number(x.score || 0))) };
        if (x.max != null) it.max = Math.max(0, Number(x.max) || 0);
        const cm = String(x.comment == null ? "" : x.comment).trim().slice(0, 500);
        if (cm) it.comment = cm;
        return it;
      }).filter(function (x) { return isFinite(x.no); });
    }
    const manual = manualItems
      ? Math.round(manualItems.reduce(function (a, x) { return a + x.score; }, 0) * 10) / 10
      : Number(body.manual_score);
    if (!isFinite(manual) || manual < 0) return json(400, { error: "请给出有效的主观题/整卷人工分" });
    const total = Math.round((Number(sub.auto_score || 0) + manual) * 10) / 10;
    const up = await fetch(SUPABASE_URL + "/rest/v1/homework_submissions?id=eq." + encodeURIComponent(sid), {
      method: "PATCH", headers: sbHeaders({ Prefer: "return=minimal" }),
      body: JSON.stringify({ manual_score: manual, manual_items: manualItems, score: total, graded: true, graded_at: new Date().toISOString(), graded_by: actor.name })
    });
    if (!up.ok) return json(up.status, { error: "批改失败" });
    return json(200, { ok: true, score: total, percent: pct(total, Number(hw.total_score || 0)),
      message: "已批改：卷面 " + total + " / " + Number(hw.total_score || 0) + "，折合百分制 " + pct(total, Number(hw.total_score || 0)) + " 分" });
  }

  return json(400, { error: "未知操作：" + action2 });
};
