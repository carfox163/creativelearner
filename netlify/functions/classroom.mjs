// =============================================================
// CreativeLearner AI 助教 · 课堂管理后端
// 浏览器 → 本站 /api/classroom → Supabase（service_role key 只存 Netlify 环境变量）
//
// 鉴权：教师操作带 { key } 且须等于建班口令；学生操作只需班级码 { code }。
// 接口（POST，body = { action, ... }）：
//   教师：class-create / class-update / member-import / member-add / member-del /
//         member-list / checkin-start / checkin-end / checkin-list / sessions-list /
//         score-save / score-del / score-list / discussion-del
//   学生：class-get / member-join / checkin-submit / my-checkins /
//         discussion-post / discussion-list / discussion-like / peer-submit / peer-list
// 前端在后端不可用时自动降级为 localStorage 单机模式，功能不中断。
// =============================================================

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_SECRET_KEY;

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

export default async (req) => {
  if (req.method === "OPTIONS") return json(204, {});
  if (req.method !== "POST") return json(405, { error: "仅支持 POST" });
  if (!SUPABASE_URL || !SUPABASE_KEY) return json(503, { error: "服务端尚未配置 Supabase 环境变量" });

  let p;
  try { p = await req.json(); } catch (e) { return json(400, { error: "请求体不是合法 JSON" }); }
  const a = String(p.action || "");

  try {
    // ---------- 教师：建班 ----------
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
        code, name, owner: String(p.owner || "").trim(), class_key: key, term: String(p.term || "").trim()
      })});
      return json(200, { ok: true, code, key, id: rows[0].id });
    }

    // 按 code 找到班级；教师操作校验 key
    async function getClass(needKey) {
      const code = String(p.code || "").trim().toUpperCase();
      if (!code) throw new Error("缺少班级码");
      const rows = await api("cl_classrooms?code=eq." + encodeURIComponent(code) + "&select=*&limit=1");
      const c = rows && rows[0];
      if (!c) throw new Error("班级码不存在，请核对后重试");
      if (needKey && String(p.key || "") !== c.class_key) throw new Error("教师口令不正确");
      return c;
    }

    // ---------- 学生：查班 / 加入 ----------
    if (a === "class-get") {
      const c = await getClass(false);
      const mem = await api("cl_members?class_id=eq." + c.id + "&select=id", { headers: sb() });
      const sess = await api("cl_checkin_sessions?class_id=eq." + c.id + "&select=id,mode,title,started_at,ended_at,duration_sec&order=started_at.desc&limit=1", { headers: sb() });
      return json(200, { ok: true, name: c.name, owner: c.owner, term: c.term, members: mem.length, session: sess[0] || null });
    }
    if (a === "member-join") {
      const c = await getClass(false);
      const no = String(p.student_no || "").trim();
      const name = String(p.name || "").trim();
      if (!no || !name) return json(400, { error: "请填写学号和姓名" });
      const rows = await api("cl_members", { method: "POST", headers: sb({ "Prefer": "resolution=merge-duplicates,return=representation" }),
        body: JSON.stringify({ class_id: c.id, student_no: no, name, nickname: name }) });
      return json(200, { ok: true, member: rows[0] || { student_no: no, name } });
    }

    // ---------- 教师：名单 / 成员 ----------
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
      await api("cl_members", { method: "POST", headers: sb({ "Prefer": "resolution=merge-duplicates" }), body: JSON.stringify(rows) });
      return json(200, { ok: true, imported: rows.length });
    }
    if (a === "member-add") {
      const c = await getClass(true);
      const no = String(p.student_no || "").trim(), name = String(p.name || "").trim();
      if (!no || !name) return json(400, { error: "请填写学号和姓名" });
      await api("cl_members", { method: "POST", headers: sb(), body: JSON.stringify({ class_id: c.id, student_no: no, name, nickname: name, group_no: +p.group || 0 }) });
      return json(200, { ok: true });
    }
    if (a === "member-del") {
      const c = await getClass(true);
      await api("cl_members?class_id=eq." + c.id + "&student_no=eq." + encodeURIComponent(String(p.student_no || "")), { method: "DELETE", headers: sb() });
      return json(200, { ok: true });
    }
    if (a === "member-list") {
      const c = await getClass(true);
      const rows = await api("cl_members?class_id=eq." + c.id + "&select=student_no,name,nickname,group_no,joined_at&order=joined_at.asc", { headers: sb() });
      return json(200, { ok: true, list: rows });
    }

    // ---------- 签到 ----------
    if (a === "checkin-start") {
      const c = await getClass(true);
      const mode = ["qr", "gps", "normal"].includes(p.mode) ? p.mode : "qr";
      // 结束该班未结束的会话
      await api("cl_checkin_sessions?class_id=eq." + c.id + "&ended_at=is.null", { method: "PATCH", headers: sb(), body: JSON.stringify({ ended_at: new Date().toISOString() }) });
      const rows = await api("cl_checkin_sessions", { method: "POST", headers: sb(), body: JSON.stringify({
        class_id: c.id, mode, title: String(p.title || "").trim(), duration_sec: parseInt(p.duration || 0, 10) || 0
      })});
      return json(200, { ok: true, session: rows[0] });
    }
    if (a === "checkin-end") {
      const c = await getClass(true);
      await api("cl_checkin_sessions?class_id=eq." + c.id + "&ended_at=is.null", { method: "PATCH", headers: sb(), body: JSON.stringify({ ended_at: new Date().toISOString() }) });
      return json(200, { ok: true });
    }
    if (a === "checkin-submit") {
      // 找最新未结束会话（凭班级码）
      const c = await getClass(false);
      const sess = await api("cl_checkin_sessions?class_id=eq." + c.id + "&ended_at=is.null&select=id,mode&order=started_at.desc&limit=1", { headers: sb() });
      if (!sess || !sess.length) return json(400, { error: "当前没有进行中的签到" });
      const no = String(p.student_no || "").trim();
      if (!no) return json(400, { error: "请填写学号" });
      await api("cl_checkins", { method: "POST", headers: sb({ "Prefer": "resolution=merge-duplicates" }), body: JSON.stringify({
        session_id: sess[0].id, student_no: no, name: String(p.name || "").trim(),
        method: String(p.method || sess[0].mode || "qr"), note: String(p.note || "").trim()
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

    // ---------- 成绩 ----------
    if (a === "score-save") {
      const c = await getClass(true);
      await api("cl_scores", { method: "POST", headers: sb(), body: JSON.stringify({
        class_id: c.id, student_no: String(p.student_no || "").trim(), item: String(p.item || "课堂表现").trim(),
        score: parseFloat(p.score) || 0, full_score: parseFloat(p.full_score) || 100, note: String(p.note || "").trim()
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
    // 学生查本人成绩
    if (a === "my-scores") {
      const c = await getClass(false);
      const rows = await api("cl_scores?class_id=eq." + c.id + "&student_no=eq." + encodeURIComponent(String(p.student_no || "")) +
        "&select=item,score,full_score,note,created_at&order=created_at.desc", { headers: sb() });
      return json(200, { ok: true, list: rows });
    }

    // ---------- 讨论 ----------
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

    // ---------- 互评 ----------
    if (a === "peer-submit") {
      const c = await getClass(false);
      const task = String(p.task || "").trim(), reviewer = String(p.reviewer || "").trim(), target = String(p.target || "").trim();
      if (!task || !reviewer || !target) return json(400, { error: "缺少互评任务/评价者/被评者" });
      await api("cl_peer_reviews", { method: "POST", headers: sb({ "Prefer": "resolution=merge-duplicates" }), body: JSON.stringify({
        class_id: c.id, task, reviewer, target, score: parseFloat(p.score) || 0, comment: String(p.comment || "").trim()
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

    return json(400, { error: "未知操作：" + a });
  } catch (e) {
    return json(500, { error: e.message || "服务端错误" });
  }
};
