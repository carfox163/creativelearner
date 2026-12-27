// 留言板 · 管理员端（serverless function）
// 浏览器 → 本站 /api/board-admin → Supabase（service_role key 只存 Netlify 环境变量，不下发前端）
// 鉴权（2026-12-27 起）：统一账号体系 —— Authorization: Bearer <access_token>，
//       由 /auth/v1/user 验票后读 profiles.role，仅 owner（校管理员）可进入；不再使用 x-admin-pass 明文口令。
//   GET    : 列出全部留言（含待审 / 已公开 / 已驳回），按时间倒序
//   POST   : body { id, action }
//              action = approve  → 置为 approved，记录审核时间与审核人
//              action = reject   → 置为 rejected
//              action = reply    → 写入校管理员回复（自动置为 approved 并记录回复时间）
//              action = delete   → 物理删除该留言
// 鉴权凭据一律来自账号登录后的短效令牌，页面不保存任何独立口令。

import { resolveActor, json, supabaseHeaders, supabaseConfigured } from "./_actor.mjs";

const SUPABASE_URL = process.env.SUPABASE_URL;

export default async (req) => {
  if (!supabaseConfigured()) {
    return json(500, { error: "服务端尚未配置 Supabase 环境变量" });
  }
  let resolved;
  try {
    resolved = await resolveActor(req, { roles: ["owner"], denyText: "留言管理后台仅限校管理员（一级管理员）使用" });
  } catch (e) {
    return json(502, { error: "鉴权服务暂不可用：" + e.message });
  }
  if (!resolved.ok) {
    return json(resolved.status, { error: resolved.error, needLogin: !!resolved.needLogin });
  }

  // ---------- 当前操作者 ----------
  if (req.method === "GET" && new URL(req.url).searchParams.get("action") === "me") {
    return json(200, { actor: { account: resolved.actor.account, name: resolved.actor.name, role: resolved.actor.role } });
  }

  // ---------- 列出全部留言 ----------
  if (req.method === "GET") {
    const url = SUPABASE_URL +
      "/rest/v1/messages?select=id,guest_name,contact,content,status,approved_at,moderated_by,created_at" +
      "&order=created_at.desc&limit=500";
    let upstream;
    try {
      upstream = await fetch(url, { headers: supabaseHeaders() });
    } catch (e) {
      return json(502, { error: "读取留言失败：" + e.message });
    }
    if (!upstream.ok) {
      const data = await upstream.json().catch(() => ({}));
      return json(upstream.status, { error: "读取留言失败", detail: data });
    }
    const rows = await upstream.json();
    return json(200, { messages: Array.isArray(rows) ? rows : [] });
  }

  // ---------- 审核 / 删除 ----------
  if (req.method === "POST") {
    let body = {};
    try {
      body = await req.json();
    } catch (e) {
      return json(400, { error: "请求体不是合法 JSON" });
    }
    const id = Number(body.id);
    const action = String(body.action || "");
    if (!id || !["approve", "reject", "reply", "delete"].includes(action)) {
      return json(400, { error: "参数不合法" });
    }

    const target = SUPABASE_URL + "/rest/v1/messages?id=eq." + id;

    if (action === "delete") {
      const upstream = await fetch(target, { method: "DELETE", headers: supabaseHeaders() });
      if (!upstream.ok) {
        const data = await upstream.json().catch(() => ({}));
        return json(upstream.status, { error: "删除失败", detail: data });
      }
      return json(200, { ok: true, message: "留言已删除" });
    }

    if (action === "reply") {
      const replyText = String(body.reply == null ? "" : body.reply).trim().slice(0, 800);
      if (!replyText) return json(400, { error: "请填写回复内容" });
      const ranked = await fetch(target, {
        method: "PATCH",
        headers: supabaseHeaders({ Prefer: "return=representation" }),
        body: JSON.stringify({
          reply: replyText,
          replied_at: new Date().toISOString(),
          status: "approved",
          approved_at: new Date().toISOString(),
          moderated_by: resolved.actor.account || "owner"
        })
      });
      if (!ranked.ok) {
        const data = await ranked.json().catch(() => ({}));
        return json(ranked.status, { error: "回复失败", detail: data });
      }
      const row = await ranked.json().catch(() => ({}));
      return json(200, { ok: true, message: "已回复并公开该留言", row });
    }

    const patch =
      action === "approve"
        ? { status: "approved", approved_at: new Date().toISOString(), moderated_by: resolved.actor.account || "owner" }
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
    const row = await upstream.json().catch(() => ({}));
    return json(200, { ok: true, message: action === "approve" ? "已通过并公开" : "已驳回", row });
  }

  return json(405, { error: "仅支持 GET / POST 请求" });
};
