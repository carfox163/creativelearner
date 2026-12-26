// =============================================================
// CreativeLearner AI 助教 · 课堂管理后端  v2
// 浏览器 → 本站 /api/classroom → Supabase（service_role key 只存 Netlify 环境变量）
//
// 鉴权：
//   教师操作带 { key } 且须等于建班口令；学生操作只需班级码 { code }。
//   { uid } 为 Supabase Auth 用户 id，仅用于「找回我的班级 / 绑定座位」，敏感管理仍需口令。
// 接口（POST，body = { action, ... }）：
//   班级：class-create / class-get / class-update / class-claim / my-classes
//   成员：member-join / member-import / member-add / member-del / member-list
//   签到：checkin-start / checkin-end / checkin-submit / checkin-list / checkin-active / sessions-list / my-checkins
//   成绩：score-save / score-del / score-list / my-scores
//   讨论：discussion-post / discussion-list / discussion-like / discussion-del
//   互评：peer-submit / peer-list / peer-summary
//   答题：quiz-create / quiz-list / quiz-answer / quiz-results / quiz-close / quiz-del / quiz-active
//   作业：hw-create / hw-list / hw-submit / hw-submits / hw-grade / hw-del / hw-mine
//   问答：qa-ask / qa-list / qa-answer / qa-del
//   考试：exam-create / exam-list / exam-publish / exam-get / exam-submit / exam-records / exam-del
//   反馈：fb-submit / fb-list / fb-summary
// 前端在后端不可用时自动降级为 localStorage 单机模式，功能不中断。
// =============================================================

const SUPABASE_URL = process.env.SUPABASE_URL;
// 服务端密钥：Netlify 用 SUPABASE_SECRET_KEY，Cloudflare Worker 历史上用的是
// SUPABASE_SERVICE_ROLE_KEY（同一个 service_role 值），这里两种命名都认，避免换平台就报「未配置」。
const SUPABASE_KEY =
  process.env.SUPABASE_SECRET_KEY ||
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SERVICE_KEY;

function json(status, obj) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Access-Control-Allow-Origin": "*" }
  });
}
function sb(extra) {
  return {
    "Content-Type": "application/json",
    apikey: SUPABASE_KEY,
    Authorization: "Bearer " + SUPABASE_KEY,
    Prefer: "return=representation",
    ...(extra || {})
  };
}
async function api(path, opts) {
  const r = await fetch(SUPABASE_URL + "/rest/v1/" + path, opts);
  const txt = await r.text();
  let data = null;
  try { data = txt ? JSON.parse(txt) : null; } catch (e) { data = txt; }
  if (!r.ok) throw new Error((data && data.message) || ("HTTP " + r.status));
  return data;
}
function code6() {
  const c = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  for (let i = 0; i < 6; i++) s += c[Math.floor(Math.random() * c.length)];
  return s;
}
const num = (v, d) => { const n = parseFloat(v); return isFinite(n) ? n : d; };
/* 两点球面距离（米） */
function haversine(lat1, lng1, lat2, lng2) {
  const R = 6371000, rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * rad, dLng = (lng2 - lng1) * rad;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
}
/* 答案归一化：忽略大小写/空格/顺序（适配多选 AB 与 BA） */
function normAns(s) {
  return String(s == null ? "" : s).replace(/\s+/g, "").toUpperCase().split("").sort().join("");
}
/* ============ 动态签到码（防转发远程签到） ============
   码 = FNV1a(会话 salt | 10秒时间片) 取 6 位。salt 由服务端在发起签到时随机生成并存进 session，
   因此外部无法仅凭班级码 + 会话ID 反推；每 10 秒换一片，旧截图约 10 秒后即失效。
   校验只认当前片（微助教同款）；跨片的请求需重新扫描屏幕上最新二维码。 */
const SIGN_WINDOW_MS = 10000;
function randSalt() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}
function signCode(salt, windowIdx) {
  const str = String(salt || "") + "|" + windowIdx;
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return String(h % 1000000).padStart(6, "0");
}
function signCheck(sessionSalt, sign, nowMs) {
  const salt = String(sessionSalt || "");
  const w = Math.floor((nowMs == null ? Date.now() : nowMs) / SIGN_WINDOW_MS);
  const code = String(sign || "").replace(/\D/g, "");
  if (!/^\d{6}$/.test(code)) return false;
  // 只认当前片：截图约 10 秒后失效（微助教同款）；跨片需重新扫码
  return signCode(salt, w) === code;
}

export default async (req) => {
  if (req.method === "OPTIONS") return json(204, {});
  if (req.method !== "POST") return json(405, { error: "仅支持 POST" });
  if (!SUPABASE_URL || !SUPABASE_KEY) return json(503, { error: "服务端尚未配置 Supabase 环境变量" });

  let p;
  try { p = await req.json(); } catch (e) { return json(400, { error: "请求体不是合法 JSON" }); }
  const a = String(p.action || "");
  const uid = String(p.uid || "").trim();

  try {
    /* ---------------- 探活 ---------------- */
    if (a === "ping") {
      // 顺带确认关键表已建好，前端据此决定云端/单机模式
      try {
        await api("cl_classrooms?select=id&limit=1", { headers: sb() });
        return json(200, { ok: true, cloud: true, migrated: true });
      } catch (e) {
        return json(200, { ok: true, cloud: true, migrated: false });
      }
    }

    /* Realtime 订阅配置：只返回 classId，密钥用前端内置 publishable key（公开） */
    if (a === "realtime-config") {
      const c = await getClass(false);
      return json(200, { ok: true, classId: c.id });
    }

    /* ---------------- 班级 ---------------- */
    if (a === "class-create") {
      const name = String(p.name || "").trim();
      if (!name) return json(400, { error: "请填写课堂名称" });
      const key = String(p.key || "").trim() || code6().slice(0, 4);
      let code = code6();
      for (let i = 0; i < 5; i++) {
        const ex = await api("cl_classrooms?code=eq." + code + "&select=id");
        if (!ex || !ex.length) break;
        code = code6();
      }
      const rows = await api("cl_classrooms", { method: "POST", headers: sb(), body: JSON.stringify({
        code, name, owner: String(p.owner || "").trim(), class_key: key,
        term: String(p.term || "").trim(), teacher_uid: uid
      })});
      return json(200, { ok: true, code, key, id: rows[0].id });
    }

    async function getClass(needKey) {
      const code = String(p.code || "").trim().toUpperCase();
      if (!code) throw new Error("缺少班级码");
      const rows = await api("cl_classrooms?code=eq." + encodeURIComponent(code) + "&select=*&limit=1");
      const c = rows && rows[0];
      if (!c) throw new Error("班级码不存在，请核对后重试");
      if (needKey && String(p.key || "") !== c.class_key) throw new Error("教师口令不正确");
      return c;
    }

    if (a === "class-get") {
      const c = await getClass(false);
      const mem = await api("cl_members?class_id=eq." + c.id + "&select=id", { headers: sb() });
      const sess = await api("cl_checkin_sessions?class_id=eq." + c.id + "&select=id,mode,title,started_at,ended_at,duration_sec&order=started_at.desc&limit=1", { headers: sb() });
      return json(200, { ok: true, name: c.name, owner: c.owner, term: c.term, members: mem.length,
        session: sess[0] || null, join_open: c.join_open !== false, gps: c.lat != null && c.lng != null });
    }
    if (a === "class-update") {
      const c = await getClass(true);
      const patch = {};
      if (p.name != null) patch.name = String(p.name).trim();
      if (p.term != null) patch.term = String(p.term).trim();
      if (p.owner != null) patch.owner = String(p.owner).trim();
      if (p.join_open != null) patch.join_open = !!p.join_open;
      if (p.lat != null && p.lng != null) { patch.lat = num(p.lat, null); patch.lng = num(p.lng, null); }
      if (p.radius_m != null) patch.radius_m = Math.max(20, Math.min(20000, parseInt(p.radius_m, 10) || 300));
      if (!Object.keys(patch).length) return json(400, { error: "没有需要更新的字段" });
      const rows = await api("cl_classrooms?code=eq." + encodeURIComponent(c.code), { method: "PATCH", headers: sb(), body: JSON.stringify(patch) });
      return json(200, { ok: true, class: rows[0] });
    }
    /* 教师用账号认领班级：需口令，成功后写入 teacher_uid */
    if (a === "class-claim") {
      const c = await getClass(true);
      if (!uid) return json(400, { error: "请先登录账号" });
      await api("cl_classrooms?code=eq." + encodeURIComponent(c.code), { method: "PATCH", headers: sb(), body: JSON.stringify({ teacher_uid: uid }) });
      return json(200, { ok: true, code: c.code, name: c.name, key: c.class_key, owner: c.owner, term: c.term });
    }
    /* 教师登录后找回自己的班级 */
    if (a === "my-classes") {
      if (!uid) return json(400, { error: "请先登录账号" });
      const rows = await api("cl_classrooms?teacher_uid=eq." + encodeURIComponent(uid) +
        "&select=code,name,owner,term,class_key,created_at&order=created_at.desc&limit=50", { headers: sb() });
      return json(200, { ok: true, list: (rows || []).map(r => ({ code: r.code, name: r.name, owner: r.owner, term: r.term, key: r.class_key })) });
    }

    /* ---------------- 成员 ---------------- */
    if (a === "member-join") {
      const c = await getClass(false);
      if (c.join_open === false) return json(403, { error: "该课堂已关闭加入，请联系老师" });
      const no = String(p.student_no || "").trim();
      const name = String(p.name || "").trim();
      if (!no || !name) return json(400, { error: "请填写学号和姓名" });
      const body = { class_id: c.id, student_no: no, name, nickname: name };
      if (uid) body.user_uid = uid;
      const rows = await api("cl_members", {
        method: "POST", headers: sb({ Prefer: "resolution=merge-duplicates,return=representation" }),
        body: JSON.stringify(body)
      });
      return json(200, { ok: true, member: rows[0] || { student_no: no, name } });
    }
    if (a === "member-import") {
      const c = await getClass(true);
      const list = Array.isArray(p.list) ? p.list : [];
      if (!list.length) return json(400, { error: "名单为空" });
      const rows = list.map(x => ({
        class_id: c.id,
        student_no: String(x.no || x.student_no || "").trim(),
        name: String(x.name || "").trim(),
        nickname: String(x.name || "").trim(),
        group_no: parseInt(x.group || x.group_no || 0, 10) || 0
      })).filter(x => x.student_no && x.name);
      if (!rows.length) return json(400, { error: "名单中没有有效数据（需含学号、姓名）" });
      await api("cl_members", { method: "POST", headers: sb({ Prefer: "resolution=merge-duplicates" }), body: JSON.stringify(rows) });
      return json(200, { ok: true, imported: rows.length });
    }
    if (a === "member-add") {
      const c = await getClass(true);
      const no = String(p.student_no || "").trim(), name = String(p.name || "").trim();
      if (!no || !name) return json(400, { error: "请填写学号和姓名" });
      await api("cl_members", { method: "POST", headers: sb({ Prefer: "resolution=merge-duplicates" }), body: JSON.stringify({ class_id: c.id, student_no: no, name, nickname: name, group_no: +p.group || 0 }) });
      return json(200, { ok: true });
    }
    if (a === "member-del") {
      const c = await getClass(true);
      await api("cl_members?class_id=eq." + c.id + "&student_no=eq." + encodeURIComponent(String(p.student_no || "")), { method: "DELETE", headers: sb() });
      return json(200, { ok: true });
    }
    if (a === "member-list") {
      const c = await getClass(true);
      const rows = await api("cl_members?class_id=eq." + c.id + "&select=student_no,name,nickname,group_no,joined_at,user_uid&order=joined_at.asc", { headers: sb() });
      return json(200, { ok: true, list: rows });
    }
    if (a === "member-set-group") {
      const c = await getClass(true);
      const no = String(p.student_no || "").trim();
      await api("cl_members?class_id=eq." + c.id + "&student_no=eq." + encodeURIComponent(no), {
        method: "PATCH", headers: sb(), body: JSON.stringify({ group_no: parseInt(p.group_no, 10) || 0 })
      });
      return json(200, { ok: true });
    }

    /* ---------------- 签到 ---------------- */
    if (a === "checkin-start") {
      const c = await getClass(true);
      const mode = ["qr", "gps", "normal"].includes(p.mode) ? p.mode : "qr";
      await api("cl_checkin_sessions?class_id=eq." + c.id + "&ended_at=is.null", { method: "PATCH", headers: sb(), body: JSON.stringify({ ended_at: new Date().toISOString() }) });
      const rows = await api("cl_checkin_sessions", { method: "POST", headers: sb(), body: JSON.stringify({
        class_id: c.id, mode, title: String(p.title || "").trim(), duration_sec: parseInt(p.duration || 0, 10) || 0,
        sign_salt: mode === "qr" ? randSalt() : null, sign_window_ms: SIGN_WINDOW_MS
      })});
      return json(200, { ok: true, session: rows[0] });
    }
    /* 教师端获取当前动态签到码（用于刷新二维码）；同时返回 salt 窗口以便前端自算 */
    if (a === "checkin-sign") {
      const c = await getClass(true);
      const sess = await api("cl_checkin_sessions?class_id=eq." + c.id + "&ended_at=is.null&select=id,mode,sign_salt,sign_window_ms&order=started_at.desc&limit=1", { headers: sb() });
      if (!sess || !sess.length || sess[0].mode !== "qr") return json(200, { ok: true, sign: null });
      const s = sess[0];
      const wms = s.sign_window_ms || SIGN_WINDOW_MS;
      const w = Math.floor(Date.now() / wms);
      return json(200, { ok: true, sid: s.id, salt: s.sign_salt || "", windowMs: wms, window: w,
        sign: signCode(s.sign_salt || "", w), expiresInMs: wms - (Date.now() % wms) });
    }
    if (a === "checkin-end") {
      const c = await getClass(true);
      await api("cl_checkin_sessions?class_id=eq." + c.id + "&ended_at=is.null", { method: "PATCH", headers: sb(), body: JSON.stringify({ ended_at: new Date().toISOString() }) });
      return json(200, { ok: true });
    }
    if (a === "checkin-active") {
      const c = await getClass(false);
      const sess = await api("cl_checkin_sessions?class_id=eq." + c.id + "&ended_at=is.null&select=id,mode,title,started_at,duration_sec&order=started_at.desc&limit=1", { headers: sb() });
      if (!sess || !sess.length) return json(200, { ok: true, session: null });
      const cnt = await api("cl_checkins?session_id=eq." + sess[0].id + "&select=id", { headers: sb() });
      const mine = await api("cl_checkins?session_id=eq." + sess[0].id + "&student_no=eq." + encodeURIComponent(String(p.student_no || "")) + "&select=id", { headers: sb() });
      return json(200, { ok: true, session: sess[0], count: cnt.length, mine: !!(mine && mine.length) });
    }
    if (a === "checkin-submit") {
      const c = await getClass(false);
      const sess = await api("cl_checkin_sessions?class_id=eq." + c.id + "&ended_at=is.null&select=id,mode,duration_sec,started_at&order=started_at.desc&limit=1", { headers: sb() });
      if (!sess || !sess.length) return json(400, { error: "当前没有进行中的签到" });
      const s = sess[0];
      // 超时校验（教师设定了倒计时）
      if (s.duration_sec > 0) {
        const over = (Date.now() - new Date(s.started_at).getTime()) / 1000 > s.duration_sec;
        if (over) return json(400, { error: "签到已结束，请联系老师补签" });
      }
      // 动态二维码校验：qr 模式必须持有效动态码（防止转发旧二维码远程签到）
      if (s.mode === "qr") {
        const full = await api("cl_checkin_sessions?id=eq." + s.id + "&select=sign_salt,sign_window_ms", { headers: sb() });
        const salt = full && full[0] ? full[0].sign_salt : "";
        if (!signCheck(salt, p.sign)) return json(400, { error: "签到码无效或已过期，请重新扫描老师屏幕上最新的二维码" });
      }
      // GPS 半径校验
      let note = String(p.note || "").trim();
      if (s.mode === "gps" && c.lat != null && c.lng != null) {
        const la = num(p.lat, NaN), ln = num(p.lng, NaN);
        if (!isFinite(la) || !isFinite(ln)) return json(400, { error: "GPS 签到需要开启定位权限" });
        const d = haversine(la, ln, c.lat, c.lng);
        const radius = c.radius_m || 300;
        if (d > radius) return json(400, { error: "你距课堂约 " + Math.round(d) + " 米，超出 " + radius + " 米范围" });
        note = (note ? note + " " : "") + "距 " + Math.round(d) + "m";
      }
      const no = String(p.student_no || "").trim();
      if (!no) return json(400, { error: "请填写学号" });
      await api("cl_checkins", { method: "POST", headers: sb({ "Prefer": "resolution=merge-duplicates" }), body: JSON.stringify({
        session_id: s.id, student_no: no, name: String(p.name || "").trim(),
        method: String(p.method || s.mode || "qr"), note
      })});
      return json(200, { ok: true });
    }
    if (a === "my-checkins") {
      const c = await getClass(false);
      const no = String(p.student_no || "").trim();
      const rows = await api("cl_checkins?student_no=eq." + encodeURIComponent(no) +
        "&select=checked_at,method,note,session:cl_checkin_sessions!inner(title,started_at,cl_classrooms!inner(code))&order=checked_at.desc&limit=100", { headers: sb() });
      const mine = Array.isArray(rows) ? rows.filter(r => r.session && r.session.cl_classrooms && r.session.cl_classrooms.code === c.code) : [];
      return json(200, { ok: true, list: mine });
    }
    if (a === "sessions-list") {
      const c = await getClass(true);
      const rows = await api("cl_checkin_sessions?class_id=eq." + c.id + "&select=*&order=started_at.desc&limit=100", { headers: sb() });
      return json(200, { ok: true, list: rows });
    }
    if (a === "checkin-list") {
      const c = await getClass(true);
      const sid = String(p.session_id || "");
      if (!sid) return json(400, { error: "缺少签到会话" });
      const s = await api("cl_checkin_sessions?id=eq." + encodeURIComponent(sid) + "&class_id=eq." + c.id + "&select=id", { headers: sb() });
      if (!s || !s.length) return json(403, { error: "无权查看该签到" });
      const rows = await api("cl_checkins?session_id=eq." + encodeURIComponent(sid) + "&select=student_no,name,method,note,checked_at&order=checked_at.asc", { headers: sb() });
      return json(200, { ok: true, list: rows });
    }

    /* ---------------- 成绩 ---------------- */
    if (a === "score-save") {
      const c = await getClass(true);
      await api("cl_scores", { method: "POST", headers: sb(), body: JSON.stringify({
        class_id: c.id, student_no: String(p.student_no || "").trim(), item: String(p.item || "课堂表现").trim(),
        score: num(p.score, 0), full_score: num(p.full_score, 100), note: String(p.note || "").trim()
      })});
      return json(200, { ok: true });
    }
    if (a === "score-del") {
      const c = await getClass(true);
      await api("cl_scores?class_id=eq." + c.id + "&id=eq." + encodeURIComponent(String(p.id || "")), { method: "DELETE", headers: sb() });
      return json(200, { ok: true });
    }
    if (a === "score-list") {
      const c = await getClass(true);
      const rows = await api("cl_scores?class_id=eq." + c.id + "&select=id,student_no,item,score,full_score,note,created_at&order=created_at.desc&limit=5000", { headers: sb() });
      return json(200, { ok: true, list: rows });
    }
    if (a === "my-scores") {
      const c = await getClass(false);
      const rows = await api("cl_scores?class_id=eq." + c.id + "&student_no=eq." + encodeURIComponent(String(p.student_no || "")) +
        "&select=item,score,full_score,note,created_at&order=created_at.desc", { headers: sb() });
      return json(200, { ok: true, list: rows });
    }

    /* ---------------- 讨论 ---------------- */
    if (a === "discussion-post") {
      const c = await getClass(false);
      const content = String(p.content || "").trim();
      if (!content) return json(400, { error: "内容不能为空" });
      const rows = await api("cl_discussions", { method: "POST", headers: sb(), body: JSON.stringify({
        class_id: c.id, author: String(p.author || "匿名").trim(), content, parent_id: p.parent_id || null
      })});
      return json(200, { ok: true, post: rows[0] });
    }
    if (a === "discussion-list") {
      const c = await getClass(false);
      const rows = await api("cl_discussions?class_id=eq." + c.id + "&select=id,author,content,parent_id,likes,created_at&order=created_at.asc&limit=2000", { headers: sb() });
      return json(200, { ok: true, list: rows });
    }
    if (a === "discussion-like") {
      const c = await getClass(false);
      const id = String(p.id || "");
      const rows = await api("cl_discussions?id=eq." + encodeURIComponent(id) + "&class_id=eq." + c.id + "&select=likes", { headers: sb() });
      if (!rows || !rows.length) return json(404, { error: "帖子不存在" });
      await api("cl_discussions?id=eq." + encodeURIComponent(id), { method: "PATCH", headers: sb(), body: JSON.stringify({ likes: (rows[0].likes || 0) + 1 }) });
      return json(200, { ok: true });
    }
    if (a === "discussion-del") {
      const c = await getClass(true);
      await api("cl_discussions?id=eq." + encodeURIComponent(String(p.id || "")) + "&class_id=eq." + c.id, { method: "DELETE", headers: sb() });
      return json(200, { ok: true });
    }

    /* ---------------- 互评 ---------------- */
    if (a === "peer-submit") {
      const c = await getClass(false);
      const task = String(p.task || "").trim(), reviewer = String(p.reviewer || "").trim(), target = String(p.target || "").trim();
      if (!task || !reviewer || !target) return json(400, { error: "缺少互评任务/评价者/被评者" });
      await api("cl_peer_reviews", { method: "POST", headers: sb({ "Prefer": "resolution=merge-duplicates" }), body: JSON.stringify({
        class_id: c.id, task, reviewer, target, score: num(p.score, 0), comment: String(p.comment || "").trim()
      })});
      return json(200, { ok: true });
    }
    if (a === "peer-list") {
      const c = await getClass(false);
      const task = String(p.task || "");
      let q = "cl_peer_reviews?class_id=eq." + c.id + "&select=task,reviewer,target,score,comment,created_at&order=created_at.desc&limit=5000";
      if (task) q += "&task=eq." + encodeURIComponent(task);
      const rows = await api(q, { headers: sb() });
      return json(200, { ok: true, list: rows });
    }
    if (a === "peer-summary") {
      const c = await getClass(true);
      const rows = await api("cl_peer_reviews?class_id=eq." + c.id + "&select=task,target,score,reviewer&limit=5000", { headers: sb() });
      const agg = {};
      (rows || []).forEach(r => {
        const k = r.target;
        if (!agg[k]) agg[k] = { target: k, sum: 0, n: 0, reviewers: new Set() };
        agg[k].sum += num(r.score, 0); agg[k].n++; agg[k].reviewers.add(r.reviewer);
      });
      const list = Object.values(agg).map(x => ({ target: x.target, avg: x.n ? +(x.sum / x.n).toFixed(1) : 0, n: x.n, reviewers: x.reviewers.size }));
      return json(200, { ok: true, list });
    }

    /* ---------------- 课堂答题 ---------------- */
    if (a === "quiz-create") {
      const c = await getClass(true);
      const stem = String(p.stem || "").trim();
      if (!stem) return json(400, { error: "请填写题干" });
      const kind = ["choice", "multi", "tf", "short"].includes(p.kind) ? p.kind : "choice";
      const options = Array.isArray(p.options) ? p.options.map(x => String(x || "").trim()).filter(Boolean) : [];
      if ((kind === "choice" || kind === "multi") && options.length < 2) return json(400, { error: "选择题至少需要 2 个选项" });
      const rows = await api("cl_quizzes", { method: "POST", headers: sb(), body: JSON.stringify({
        class_id: c.id, title: String(p.title || "").trim(), kind, stem, options,
        answer: String(p.answer || "").trim().toUpperCase()
      })});
      return json(200, { ok: true, quiz: rows[0] });
    }
    if (a === "quiz-list") {
      const c = await getClass(false);
      const rows = await api("cl_quizzes?class_id=eq." + c.id + "&select=*&order=created_at.desc&limit=50", { headers: sb() });
      return json(200, { ok: true, list: rows || [] });
    }
    if (a === "quiz-active") {
      const c = await getClass(false);
      const rows = await api("cl_quizzes?class_id=eq." + c.id + "&closed=eq.false&select=*&order=created_at.desc&limit=1", { headers: sb() });
      const q = rows && rows[0] ? rows[0] : null;
      let mine = null, count = 0;
      if (q) {
        const ans = await api("cl_quiz_answers?quiz_id=eq." + q.id + "&select=student_no,answer,correct&limit=500", { headers: sb() });
        count = (ans || []).length;
        mine = (ans || []).find(x => x.student_no === String(p.student_no || "")) || null;
      }
      return json(200, { ok: true, quiz: q, count, mine });
    }
    if (a === "quiz-answer") {
      const c = await getClass(false);
      const qid = String(p.quiz_id || "");
      const rows = await api("cl_quizzes?id=eq." + encodeURIComponent(qid) + "&class_id=eq." + c.id + "&select=*", { headers: sb() });
      const q = rows && rows[0];
      if (!q) return json(404, { error: "题目不存在" });
      if (q.closed) return json(400, { error: "该题已结束作答" });
      const no = String(p.student_no || "").trim();
      if (!no) return json(400, { error: "缺少学号" });
      const my = String(p.answer || "").trim();
      let correct = null;
      if (q.kind !== "short" && q.answer) correct = normAns(my) === normAns(q.answer);
      await api("cl_quiz_answers", { method: "POST", headers: sb({ "Prefer": "resolution=merge-duplicates" }), body: JSON.stringify({
        quiz_id: qid, student_no: no, name: String(p.name || "").trim(), answer: my, correct
      })});
      return json(200, { ok: true, correct });
    }
    if (a === "quiz-results") {
      const c = await getClass(true);
      const qid = String(p.quiz_id || "");
      const q = await api("cl_quizzes?id=eq." + encodeURIComponent(qid) + "&class_id=eq." + c.id + "&select=*", { headers: sb() });
      if (!q || !q.length) return json(404, { error: "题目不存在" });
      const ans = await api("cl_quiz_answers?quiz_id=eq." + encodeURIComponent(qid) + "&select=student_no,name,answer,correct,created_at&order=created_at.asc", { headers: sb() });
      const list = ans || [];
      const dist = {};
      list.forEach(x => { const k = x.answer || "（空）"; dist[k] = (dist[k] || 0) + 1; });
      const right = list.filter(x => x.correct === true).length;
      return json(200, { ok: true, quiz: q[0], list, dist, right, total: list.length });
    }
    if (a === "quiz-close") {
      const c = await getClass(true);
      await api("cl_quizzes?id=eq." + encodeURIComponent(String(p.quiz_id || "")) + "&class_id=eq." + c.id, {
        method: "PATCH", headers: sb(), body: JSON.stringify({ closed: true })
      });
      return json(200, { ok: true });
    }
    if (a === "quiz-del") {
      const c = await getClass(true);
      await api("cl_quizzes?id=eq." + encodeURIComponent(String(p.quiz_id || "")) + "&class_id=eq." + c.id, { method: "DELETE", headers: sb() });
      return json(200, { ok: true });
    }

    /* ---------------- 作业 ---------------- */
    if (a === "hw-create") {
      const c = await getClass(true);
      const title = String(p.title || "").trim();
      if (!title) return json(400, { error: "请填写作业标题" });
      const rows = await api("cl_homework", { method: "POST", headers: sb(), body: JSON.stringify({
        class_id: c.id, title, content: String(p.content || "").trim(),
        due_at: p.due_at ? new Date(p.due_at).toISOString() : null
      })});
      return json(200, { ok: true, homework: rows[0] });
    }
    if (a === "hw-list") {
      const c = await getClass(false);
      const rows = await api("cl_homework?class_id=eq." + c.id + "&select=*&order=created_at.desc&limit=100", { headers: sb() });
      const list = rows || [];
      // 附带提交数
      for (const h of list) {
        const s = await api("cl_homework_submits?homework_id=eq." + h.id + "&select=id", { headers: sb() });
        h.submits = (s || []).length;
      }
      return json(200, { ok: true, list });
    }
    if (a === "hw-submit") {
      const c = await getClass(false);
      const hid = String(p.homework_id || "");
      const h = await api("cl_homework?id=eq." + encodeURIComponent(hid) + "&class_id=eq." + c.id + "&select=id,due_at", { headers: sb() });
      if (!h || !h.length) return json(404, { error: "作业不存在" });
      const no = String(p.student_no || "").trim();
      if (!no) return json(400, { error: "缺少学号" });
      await api("cl_homework_submits", { method: "POST", headers: sb({ "Prefer": "resolution=merge-duplicates" }), body: JSON.stringify({
        homework_id: hid, student_no: no, name: String(p.name || "").trim(),
        content: String(p.content || "").trim(), submitted_at: new Date().toISOString()
      })});
      return json(200, { ok: true });
    }
    if (a === "hw-submits") {
      const c = await getClass(true);
      const hid = String(p.homework_id || "");
      const h = await api("cl_homework?id=eq." + encodeURIComponent(hid) + "&class_id=eq." + c.id + "&select=id", { headers: sb() });
      if (!h || !h.length) return json(403, { error: "无权查看该作业" });
      const rows = await api("cl_homework_submits?homework_id=eq." + encodeURIComponent(hid) + "&select=*&order=submitted_at.asc", { headers: sb() });
      return json(200, { ok: true, list: rows || [] });
    }
    if (a === "hw-grade") {
      const c = await getClass(true);
      const hid = String(p.homework_id || "");
      const h = await api("cl_homework?id=eq." + encodeURIComponent(hid) + "&class_id=eq." + c.id + "&select=id", { headers: sb() });
      if (!h || !h.length) return json(403, { error: "无权操作该作业" });
      await api("cl_homework_submits?homework_id=eq." + encodeURIComponent(hid) + "&student_no=eq." + encodeURIComponent(String(p.student_no || "")), {
        method: "PATCH", headers: sb(), body: JSON.stringify({
          score: num(p.score, 0), comment: String(p.comment || "").trim(), graded_at: new Date().toISOString()
        })
      });
      return json(200, { ok: true });
    }
    if (a === "hw-del") {
      const c = await getClass(true);
      await api("cl_homework?id=eq." + encodeURIComponent(String(p.homework_id || "")) + "&class_id=eq." + c.id, { method: "DELETE", headers: sb() });
      return json(200, { ok: true });
    }
    if (a === "hw-mine") {
      const c = await getClass(false);
      const no = String(p.student_no || "").trim();
      const hs = await api("cl_homework?class_id=eq." + c.id + "&select=id,title,content,due_at,created_at&order=created_at.desc&limit=100", { headers: sb() });
      const list = [];
      for (const h of (hs || [])) {
        const s = await api("cl_homework_submits?homework_id=eq." + h.id + "&student_no=eq." + encodeURIComponent(no) + "&select=content,score,comment,submitted_at,graded_at", { headers: sb() });
        list.push({ ...h, mine: (s && s[0]) || null });
      }
      return json(200, { ok: true, list });
    }

    /* ---------------- 问答 ---------------- */
    if (a === "qa-ask") {
      const c = await getClass(false);
      const question = String(p.question || "").trim();
      if (!question) return json(400, { error: "请填写问题" });
      const rows = await api("cl_qa", { method: "POST", headers: sb(), body: JSON.stringify({
        class_id: c.id, author: String(p.author || "匿名").trim(), question
      })});
      return json(200, { ok: true, qa: rows[0] });
    }
    if (a === "qa-list") {
      const c = await getClass(false);
      const rows = await api("cl_qa?class_id=eq." + c.id + "&select=*&order=created_at.desc&limit=300", { headers: sb() });
      return json(200, { ok: true, list: rows || [] });
    }
    if (a === "qa-answer") {
      const c = await getClass(true);
      const rows = await api("cl_qa?id=eq." + encodeURIComponent(String(p.id || "")) + "&class_id=eq." + c.id, {
        method: "PATCH", headers: sb(), body: JSON.stringify({
          answer: String(p.answer || "").trim(), answered_by: String(p.by || "老师").trim(),
          resolved: true, answered_at: new Date().toISOString()
        })
      });
      return json(200, { ok: true, qa: rows && rows[0] });
    }
    if (a === "qa-del") {
      const c = await getClass(true);
      await api("cl_qa?id=eq." + encodeURIComponent(String(p.id || "")) + "&class_id=eq." + c.id, { method: "DELETE", headers: sb() });
      return json(200, { ok: true });
    }

    /* ---------------- 考试 ---------------- */
    if (a === "exam-create") {
      const c = await getClass(true);
      const title = String(p.title || "").trim();
      if (!title) return json(400, { error: "请填写试卷名称" });
      const qs = Array.isArray(p.questions) ? p.questions : [];
      if (!qs.length) return json(400, { error: "试卷至少需要 1 道题" });
      const rows = await api("cl_exams", { method: "POST", headers: sb(), body: JSON.stringify({
        class_id: c.id, title, duration_min: Math.max(1, parseInt(p.duration_min, 10) || 30),
        questions: qs, published: false
      })});
      return json(200, { ok: true, exam: rows[0] });
    }
    if (a === "exam-list") {
      const c = await getClass(false);
      const rows = await api("cl_exams?class_id=eq." + c.id + "&select=id,title,duration_min,published,created_at,questions&order=created_at.desc&limit=50", { headers: sb() });
      const list = (rows || []).map(e => ({ id: e.id, title: e.title, duration_min: e.duration_min, published: e.published, created_at: e.created_at, count: (e.questions || []).length }));
      return json(200, { ok: true, list });
    }
    if (a === "exam-publish") {
      const c = await getClass(true);
      const rows = await api("cl_exams?id=eq." + encodeURIComponent(String(p.exam_id || "")) + "&class_id=eq." + c.id, {
        method: "PATCH", headers: sb(), body: JSON.stringify({ published: !!p.published })
      });
      return json(200, { ok: true, exam: rows && rows[0] });
    }
    if (a === "exam-get") {
      const c = await getClass(false);
      const eid = String(p.exam_id || "");
      const rows = await api("cl_exams?id=eq." + encodeURIComponent(eid) + "&class_id=eq." + c.id + "&select=*", { headers: sb() });
      const e = rows && rows[0];
      if (!e) return json(404, { error: "试卷不存在" });
      const isTeacher = String(p.key || "") === c.class_key;
      if (!e.published && !isTeacher) return json(403, { error: "该试卷尚未发布" });
      // 学生端隐藏答案
      const out = { ...e };
      if (!isTeacher) {
        out.questions = (e.questions || []).map(q => ({ stem: q.stem, options: q.options || [], kind: q.kind || "choice" }));
      }
      return json(200, { ok: true, exam: out, teacher: isTeacher });
    }
    if (a === "exam-submit") {
      const c = await getClass(false);
      const eid = String(p.exam_id || "");
      const rows = await api("cl_exams?id=eq." + encodeURIComponent(eid) + "&class_id=eq." + c.id + "&select=*", { headers: sb() });
      const e = rows && rows[0];
      if (!e) return json(404, { error: "试卷不存在" });
      const no = String(p.student_no || "").trim();
      if (!no) return json(400, { error: "缺少学号" });
      const ans = Array.isArray(p.answers) ? p.answers : [];
      const qs = e.questions || [];
      let right = 0;
      const detail = qs.map((q, i) => {
        const k = String(q.answer || "").trim();
        const ok = k ? normAns(ans[i]) === normAns(k) : null;
        if (ok === true) right++;
        return { i, ok, correct: k };
      });
      const score = qs.length ? Math.round(right / qs.length * 100) : 0;
      await api("cl_exam_records", { method: "POST", headers: sb({ "Prefer": "resolution=merge-duplicates" }), body: JSON.stringify({
        exam_id: eid, student_no: no, name: String(p.name || "").trim(),
        answers: ans, score, submitted_at: new Date().toISOString()
      })});
      return json(200, { ok: true, score, right, total: qs.length, detail });
    }
    if (a === "exam-records") {
      const c = await getClass(true);
      const eid = String(p.exam_id || "");
      const e = await api("cl_exams?id=eq." + encodeURIComponent(eid) + "&class_id=eq." + c.id + "&select=id", { headers: sb() });
      if (!e || !e.length) return json(403, { error: "无权查看该试卷" });
      const rows = await api("cl_exam_records?exam_id=eq." + encodeURIComponent(eid) + "&select=student_no,name,score,submitted_at&order=submitted_at.asc", { headers: sb() });
      return json(200, { ok: true, list: rows || [] });
    }
    if (a === "exam-del") {
      const c = await getClass(true);
      await api("cl_exams?id=eq." + encodeURIComponent(String(p.exam_id || "")) + "&class_id=eq." + c.id, { method: "DELETE", headers: sb() });
      return json(200, { ok: true });
    }

    /* ---------------- 课堂反馈 ---------------- */
    if (a === "fb-submit") {
      const c = await getClass(false);
      const mood = Math.max(1, Math.min(5, parseInt(p.mood, 10) || 3));
      const rows = await api("cl_feedback", { method: "POST", headers: sb(), body: JSON.stringify({
        class_id: c.id, student_no: String(p.student_no || "").trim(), mood, text: String(p.text || "").trim()
      })});
      return json(200, { ok: true, fb: rows[0] });
    }
    if (a === "fb-list") {
      const c = await getClass(true);
      const rows = await api("cl_feedback?class_id=eq." + c.id + "&select=mood,text,created_at&order=created_at.desc&limit=500", { headers: sb() });
      const list = rows || [];
      const dist = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
      list.forEach(x => { dist[x.mood] = (dist[x.mood] || 0) + 1; });
      const avg = list.length ? +(list.reduce((s, x) => s + x.mood, 0) / list.length).toFixed(2) : 0;
      return json(200, { ok: true, list, dist, avg, total: list.length });
    }

    return json(400, { error: "未知操作：" + a });
  } catch (e) {
    const msg = (e && e.message) || "服务端错误";
    // 表未创建 / schema 缓存未刷新 → 视为"后端未就绪"，前端据此自动降级单机模式
    if (/does not exist|42P01|schema cache|Could not find the table/i.test(msg)) {
      return json(503, { error: "云端数据表尚未创建，请先执行 supabase/migration-20261213-classroom.sql" });
    }
    return json(500, { error: msg });
  }
};
