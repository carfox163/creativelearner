// 留言板 · 公开端（serverless function）
// 浏览器 → 本站 /api/board-public → Supabase（service_role key 只存 Netlify 环境变量，不下发前端）
//   GET  : 只返回 status = approved 的已公开留言，按时间倒序
//   POST : 访客提交留言，强制写入 status = pending（先审核后公开）
// 审核 / 删除由管理员端 board-admin.mjs 持 service_role 处理。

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
    headers: { "Content-Type": "application/json; charset=utf-8" }
  });
}

function supabaseHeaders() {
  return {
    "Content-Type": "application/json",
    apikey: SUPABASE_KEY,
    Authorization: "Bearer " + SUPABASE_KEY
  };
}

function clean(s, max) {
  return String(s == null ? "" : s).trim().slice(0, max);
}

export default async (req) => {
  if (!SUPABASE_URL || !SUPABASE_KEY) {
    return json(500, { error: "服务端尚未配置 Supabase 环境变量" });
  }

  // ---------- 读取已公开留言 ----------
  if (req.method === "GET") {
    const url = SUPABASE_URL +
      "/rest/v1/messages?status=eq.approved" +
      "&select=guest_name,contact,content,reply,replied_at,approved_at,created_at" +
      "&order=created_at.desc&limit=200";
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

  // ---------- 提交新留言（待审） ----------
  if (req.method === "POST") {
    let body = {};
    try {
      body = await req.json();
    } catch (e) {
      return json(400, { error: "请求体不是合法 JSON" });
    }

    const guestName = clean(body.guest_name, 20);
    const content = clean(body.content, 500);
    const contact = clean(body.contact, 50);

    if (!guestName) return json(400, { error: "请填写昵称" });
    if (!content) return json(400, { error: "请填写留言内容" });

    const record = {
      guest_name: guestName,
      content: content,
      contact: contact || null,
      status: "pending"
    };

    const upstream = await fetch(SUPABASE_URL + "/rest/v1/messages", {
      method: "POST",
      headers: supabaseHeaders(),
      body: JSON.stringify(record)
    });

    if (!upstream.ok) {
      const data = await upstream.json().catch(() => ({}));
      return json(upstream.status, { error: "提交留言失败", detail: data });
    }
    return json(200, { ok: true, message: "留言已提交，审核通过后会公开显示。" });
  }

  return json(405, { error: "仅支持 GET / POST 请求" });
};
