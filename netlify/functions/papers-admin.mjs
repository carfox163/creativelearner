// 科研成果论文板块 · 管理员端（serverless function）
// 浏览器 → 本站 /api/papers-admin → Supabase（service_role key 只存 Netlify 环境变量，不下发前端）
// 鉴权：统一账号体系（2026-12-27 起）—— 请求头 Authorization: Bearer <access_token>，
//       由 /auth/v1/user 校验后读 profiles.role，仅 owner（站主人/一级管理员）可进入；
//       不再使用 x-admin-pass 明文口令门。
//   GET    : 列出全部论文（含待上架 / 已下架）+ 全部评论（含待审 / 已公开 / 已驳回）
//   POST   : body { action, ... }
//              条目：paper-create / paper-update / paper-delete
//              评论：comment-approve / comment-reject / comment-delete
// 管理员口令不写进前端页面、不进入公开仓库；只配置在 Netlify 后台环境变量。

const SUPABASE_URL = process.env.SUPABASE_URL;
// 服务端密钥：Netlify 用 SUPABASE_SECRET_KEY，Cloudflare Worker 历史上用的是
// SUPABASE_SERVICE_ROLE_KEY（同一个 service_role 值），这里两种命名都认，避免换平台就报「未配置」。
const SUPABASE_KEY =
  process.env.SUPABASE_SECRET_KEY ||
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SERVICE_KEY;
const ADMIN_PASS = process.env.ADMIN_PASS || "";

const CATEGORIES = ["论文", "讲座", "讲义", "概念"];
const PAPER_STATUS = ["pending", "approved", "rejected"];

function json(status, obj) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" }
  });
}

function supabaseHeaders(extra) {
  return {
    "Content-Type": "application/json",
    apikey: SUPABASE_KEY,
    Authorization: "Bearer " + SUPABASE_KEY,
    ...(extra || {})
  };
}

// 解析操作者：Bearer 令牌 → profiles → 仅 owner 放行
async function resolveActor(req) {
  const raw = String(req.headers.get("authorization") || "");
  const m = raw.match(/^Bearer\s+(.+)$/i);
  if (!m) return { ok: false, status: 401, error: "请先登录站主人账号", needLogin: true };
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
      "&select=student_no,real_name,nickname,role,banned&limit=1",
    { headers: supabaseHeaders() }
  );
  const rows = pu.ok ? await pu.json().catch(function () { return []; }) : [];
  const p = Array.isArray(rows) ? rows[0] : null;
  if (!p) return { ok: false, status: 403, error: "账号档案不存在" };
  if (p.banned) return { ok: false, status: 403, error: "该账号已被停用" };
  if (p.role !== "owner") return { ok: false, status: 403, error: "论文审核后台仅限站主人（一级管理员）使用" };
  return { ok: true, actor: { account: p.student_no || "", name: p.nickname || p.real_name || p.student_no || "站主人" } };
}

function clean(s, max) {
  return String(s == null ? "" : s).trim().slice(0, max);
}

export default async (req) => {
  if (!SUPABASE_URL || !SUPABASE_KEY) {
    return json(500, { error: "服务端尚未配置 Supabase 环境变量" });
  }
  let resolved;
  try {
    resolved = await resolveActor(req);
  } catch (e) {
    return json(502, { error: "鉴权服务暂不可用：" + e.message });
  }
  if (!resolved.ok) {
    return json(resolved.status, { error: resolved.error, needLogin: !!resolved.needLogin });
  }
  const actor = resolved.actor;

  // ---------- 身份 ----------
  if (req.method === "GET" && new URL(req.url, "http://localhost").searchParams.get("action") === "me") {
    return json(200, { actor: actor });
  }

  // ---------- 列出全部论文 + 全部评论 ----------
  if (req.method === "GET") {
    let papersUp, commentsUp;
    try {
      papersUp = await fetch(
        SUPABASE_URL +
          "/rest/v1/papers?select=*" +
          "&order=sort.asc,id.asc",
        { headers: supabaseHeaders() }
      );
      commentsUp = await fetch(
        SUPABASE_URL +
          "/rest/v1/paper_comments?select=id,paper_id,guest_name,content,status,approved_at,moderated_by,created_at" +
          "&order=created_at.desc&limit=1000",
        { headers: supabaseHeaders() }
      );
    } catch (e) {
      return json(502, { error: "读取失败：" + e.message });
    }
    if (!papersUp.ok) {
      const data = await papersUp.json().catch(() => ({}));
      return json(papersUp.status, { error: "读取论文失败", detail: data });
    }
    const papers = await papersUp.json();
    const comments = commentsUp.ok ? await commentsUp.json().catch(() => []) : [];

    const titleMap = {};
    (Array.isArray(papers) ? papers : []).forEach((p) => { titleMap[p.id] = p.title; });
    const commentsWithTitle = (Array.isArray(comments) ? comments : []).map((c) => ({
      ...c,
      paper_title: titleMap[c.paper_id] || "（条目已删除）"
    }));

    return json(200, { papers, comments: commentsWithTitle });
  }

  // ---------- 增删改 / 评论审核 ----------
  if (req.method === "POST") {
    let body = {};
    try {
      body = await req.json();
    } catch (e) {
      return json(400, { error: "请求体不是合法 JSON" });
    }
    const action = String(body.action || "");

    // ---- 评论：通过 / 驳回 / 删除 ----
    if (["comment-approve", "comment-reject", "comment-delete"].includes(action)) {
      const id = Number(body.id);
      if (!id) return json(400, { error: "缺少评论标识" });
      const target = SUPABASE_URL + "/rest/v1/paper_comments?id=eq." + id;

      if (action === "comment-delete") {
        const upstream = await fetch(target, { method: "DELETE", headers: supabaseHeaders() });
        if (!upstream.ok) {
          const data = await upstream.json().catch(() => ({}));
          return json(upstream.status, { error: "删除失败", detail: data });
        }
        return json(200, { ok: true, message: "评论已删除" });
      }

      const patch =
        action === "comment-approve"
          ? { status: "approved", approved_at: new Date().toISOString(), moderated_by: "admin" }
          : { status: "rejected" };

      const upstream = await fetch(target, {
        method: "PATCH",
        headers: supabaseHeaders({ Prefer: "return=representation" }),
        body: JSON.stringify(patch)
      });
      if (!upstream.ok) {
        const data = await upstream.json().catch(() => ({}));
        return json(upstream.status, { error: "操作失败", detail: data });
      }
      return json(200, { ok: true, message: action === "comment-approve" ? "已通过并公开" : "已驳回" });
    }

    // ---- 条目：人工复核（通过上线 / 驳回） ----
    if (["paper-approve", "paper-reject"].includes(action)) {
      const id = Number(body.id);
      if (!id) return json(400, { error: "缺少条目标识" });
      const approved = action === "paper-approve";
      const feedback = clean(body.feedback, 300);
      const patch = {
        status: approved ? "approved" : "rejected",
        reviewer: "admin",
        reviewed_at: new Date().toISOString()
      };
      if (feedback) patch.ai_feedback = feedback;
      const upstream = await fetch(SUPABASE_URL + "/rest/v1/papers?id=eq." + id, {
        method: "PATCH",
        headers: supabaseHeaders({ Prefer: "return=representation" }),
        body: JSON.stringify(patch)
      });
      if (!upstream.ok) {
        const data = await upstream.json().catch(() => ({}));
        return json(upstream.status, { error: "复核失败", detail: data });
      }
      return json(200, { ok: true, message: approved ? "已通过并公开" : "已驳回" });
    }

    // ---- 条目：新增 ----
    if (action === "paper-create") {
      const title = clean(body.title, 120);
      const url = clean(body.url, 500);
      const summary = clean(body.summary, 300);
      const category = CATEGORIES.includes(body.category) ? body.category : "论文";
      const sort = Number(body.sort) || 0;
      const status = PAPER_STATUS.includes(body.status) ? body.status : "approved";

      if (!title) return json(400, { error: "请填写文章标题" });
      if (!url) return json(400, { error: "请填写文章链接" });

      const record = { title, url, summary, category, sort, status };
      const upstream = await fetch(SUPABASE_URL + "/rest/v1/papers", {
        method: "POST",
        headers: supabaseHeaders({ Prefer: "return=representation" }),
        body: JSON.stringify(record)
      });
      if (!upstream.ok) {
        const data = await upstream.json().catch(() => ({}));
        return json(upstream.status, { error: "新增失败", detail: data });
      }
      const row = await upstream.json().catch(() => ({}));
      return json(200, { ok: true, message: "条目已新增", row });
    }

    // ---- 条目：更新 ----
    if (action === "paper-update") {
      const id = Number(body.id);
      if (!id) return json(400, { error: "缺少条目标识" });
      const title = clean(body.title, 120);
      const url = clean(body.url, 500);
      const summary = clean(body.summary, 300);
      const category = CATEGORIES.includes(body.category) ? body.category : "论文";
      const sort = Number(body.sort) || 0;
      const status = PAPER_STATUS.includes(body.status) ? body.status : "approved";

      if (!title) return json(400, { error: "请填写文章标题" });
      if (!url) return json(400, { error: "请填写文章链接" });

      const patch = {
        title, url, summary, category, sort, status,
        updated_at: new Date().toISOString()
      };
      const upstream = await fetch(SUPABASE_URL + "/rest/v1/papers?id=eq." + id, {
        method: "PATCH",
        headers: supabaseHeaders({ Prefer: "return=representation" }),
        body: JSON.stringify(patch)
      });
      if (!upstream.ok) {
        const data = await upstream.json().catch(() => ({}));
        return json(upstream.status, { error: "更新失败", detail: data });
      }
      const row = await upstream.json().catch(() => ({}));
      return json(200, { ok: true, message: "条目已更新", row });
    }

    // ---- 条目：删除（连带其评论级联删除） ----
    if (action === "paper-delete") {
      const id = Number(body.id);
      if (!id) return json(400, { error: "缺少条目标识" });
      const upstream = await fetch(SUPABASE_URL + "/rest/v1/papers?id=eq." + id, {
        method: "DELETE",
        headers: supabaseHeaders()
      });
      if (!upstream.ok) {
        const data = await upstream.json().catch(() => ({}));
        return json(upstream.status, { error: "删除失败", detail: data });
      }
      return json(200, { ok: true, message: "条目已删除" });
    }

    return json(400, { error: "不支持的操作：" + action });
  }

  return json(405, { error: "仅支持 GET / POST 请求" });
};
