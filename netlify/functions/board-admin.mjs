// 留言板 · 管理员端（serverless function）
// 浏览器 → 本站 /api/board-admin → Supabase（service_role key 只存 Netlify 环境变量，不下发前端）
// 鉴权：请求头 x-admin-pass 与环境变量 ADMIN_PASS 比对，不通过一律 401。
//   GET    : 列出全部留言（含待审 / 已公开 / 已驳回），按时间倒序
//   POST   : body { id, action }
//              action = approve  → 置为 approved，记录审核时间与审核人
//              action = reject   → 置为 rejected
//              action = delete   → 物理删除该留言
// 管理员口令不写进前端页面、不进入公开仓库；只配置在 Netlify 后台环境变量。

const SUPABASE_URL = process.env.SUPABASE_URL;
// 服务端密钥：Netlify 用 SUPABASE_SECRET_KEY，Cloudflare Worker 历史上用的是
// SUPABASE_SERVICE_ROLE_KEY（同一个 service_role 值），这里两种命名都认，避免换平台就报「未配置」。
const SUPABASE_KEY =
  process.env.SUPABASE_SECRET_KEY ||
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SERVICE_KEY;
const ADMIN_PASS = process.env.ADMIN_PASS || "";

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

function authorized(req) {
  if (!ADMIN_PASS) return false;
  const pass = String(req.headers.get("x-admin-pass") || "").trim();
  return pass === ADMIN_PASS;
}

export default async (req) => {
  if (!SUPABASE_URL || !SUPABASE_KEY) {
    return json(500, { error: "服务端尚未配置 Supabase 环境变量" });
  }
  if (!authorized(req)) {
    return json(401, { error: "管理员口令不正确或未登录" });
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
    if (!id || !["approve", "reject", "delete"].includes(action)) {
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

    const patch =
      action === "approve"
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
    const row = await upstream.json().catch(() => ({}));
    return json(200, { ok: true, message: action === "approve" ? "已通过并公开" : "已驳回", row });
  }

  return json(405, { error: "仅支持 GET / POST 请求" });
};
