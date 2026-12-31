// 科研成果论文板块 · 管理员端（serverless function）
// 浏览器 → 本站 /api/papers-admin → Supabase（service_role key 只存 Netlify 环境变量，不下发前端）
// 鉴权：统一账号体系（2026-12-27 起）—— 请求头 Authorization: Bearer <access_token>，
//       由 /auth/v1/user 校验后读 profiles.role，仅 owner（管理员/一级管理员）可进入；
//       不再使用 x-admin-pass 明文口令门。
//   GET    : 列出全部论文（含待上架 / 已下架）+ 全部评论（含待审 / 已公开 / 已驳回）
//   POST   : body { action, ... }
//              条目：paper-create / paper-update / paper-delete / paper-pin / paper-unpin
//              评论：comment-approve / comment-reject / comment-delete
// 说明（2026-12-31）：审稿编辑时「网址」改为选填（可与正文二选一）；新增置顶 / 取消置顶。
// 管理员口令不写进前端页面、不进入公开仓库；只配置在 Netlify 后台环境变量。

const SUPABASE_URL = process.env.SUPABASE_URL;
// 服务端密钥：Netlify 用 SUPABASE_SECRET_KEY，Cloudflare Worker 历史上用的是
// SUPABASE_SERVICE_ROLE_KEY（同一个 service_role 值），这里两种命名都认，避免换平台就报「未配置」。
const SUPABASE_KEY =
  process.env.SUPABASE_SECRET_KEY ||
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SERVICE_KEY;
import { resolveActor as baseResolveActor } from "./_actor.mjs";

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

// 统一使用 _actor.mjs 的角色鉴权，避免分叉实现
function resolveActor(req) {
  return baseResolveActor(req, {
    roles: ["owner"],
    denyText: "论文审核后台仅限管理员使用"
  });
}

function clean(s, max) {
  return String(s == null ? "" : s).trim().slice(0, max);
}

export default async (req) => {
  if (!SUPABASE_URL || !SUPABASE_KEY) {
    return json(500, { error: "服务端尚未配置 Supabase 环境变量" });
  }
  // 「我是谁」只判登录、不判角色：教师/学生打开本页也能拿到身份，前端据此提示
  // “仅管理员可进入”，避免先抛一个 403 让页面卡在“已登录，重试”。
  const url0 = new URL(req.url, "http://localhost");
  if (req.method === "GET" && url0.searchParams.get("action") === "me") {
    let who;
    try {
      who = await baseResolveActor(req, { roles: ["owner", "teacher", "student"] });
    } catch (e) {
      return json(502, { error: "鉴权服务暂不可用：" + e.message });
    }
    if (!who.ok) return json(who.status, { error: who.error, needLogin: !!who.needLogin });
    return json(200, {
      ok: true,
      actor: who.actor,                       // 兼容前端读 d.actor.role
      role: who.actor.role,
      is_owner: who.actor.role === "owner",
      name: who.actor.real_name || who.actor.nickname || who.actor.student_no || ""
    });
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


  // ---------- 列出全部论文 + 全部评论 ----------
  if (req.method === "GET") {
    let papersUp, commentsUp;
    try {
      papersUp = await fetch(
        SUPABASE_URL +
          "/rest/v1/papers?status=neq.draft&select=*" +
          "&order=pinned.desc,created_at.desc,id.desc",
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
      const content = typeof body.content === "string" ? body.content.slice(0, 120000) : "";
      const category = CATEGORIES.includes(body.category) ? body.category : "论文";
      const sort = Number(body.sort) || 0;
      const pinned = !!body.pinned;
      const status = PAPER_STATUS.includes(body.status) ? body.status : "approved";

      if (!title) return json(400, { error: "请填写文章标题" });
      // 网址选填：但「网址 / 正文」不能都空，否则公开页是一张空卡
      if (!url && !content.trim() && !summary) {
        return json(400, { error: "请至少填写网址、正文或摘要中的一项" });
      }
      if (url && !/^https?:\/\//i.test(url)) return json(400, { error: "链接需以 http(s):// 开头（也可留空）" });

      const record = { title, url, summary, content, category, sort, pinned, status };
      if (pinned) record.pinned_at = new Date().toISOString();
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
      if (url && !/^https?:\/\//i.test(url)) return json(400, { error: "链接需以 http(s):// 开头（也可留空）" });

      const patch = {
        title, url, summary, category, sort, status,
        updated_at: new Date().toISOString()
      };
      // 正文只在明确传入时才改，避免「上架 / 下架」这类局部操作把正文清空
      if (typeof body.content === "string") patch.content = body.content.slice(0, 120000);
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

    // ---- 条目：置顶 / 取消置顶（管理员专属，公开端置顶优先） ----
    if (["paper-pin", "paper-unpin"].includes(action)) {
      const id = Number(body.id);
      if (!id) return json(400, { error: "缺少条目标识" });
      const pin = action === "paper-pin";
      const upstream = await fetch(SUPABASE_URL + "/rest/v1/papers?id=eq." + id, {
        method: "PATCH",
        headers: supabaseHeaders({ Prefer: "return=representation" }),
        body: JSON.stringify({
          pinned: pin,
          pinned_at: pin ? new Date().toISOString() : null,
          updated_at: new Date().toISOString()
        })
      });
      if (!upstream.ok) {
        const data = await upstream.json().catch(() => ({}));
        return json(upstream.status, { error: pin ? "置顶失败" : "取消置顶失败", detail: data });
      }
      return json(200, { ok: true, message: pin ? "已置顶" : "已取消置顶" });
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
