// 金考帮 · 经验分享（公开端，serverless function）
// 浏览器 → 本站 /api/shares-public → Supabase（service_role key 只存 Netlify 环境变量，不下发前端）
//   GET  : 返回已公开的经验分享（status = approved），按时间倒序
//   POST : 访客提交经验分享（可署名 / 可匿名），默认直接公开；
//          设环境变量 SHARE_REQUIRE_REVIEW = "1" 则改为待审（pending），审核通过后才展示。
//
// 设计沿用留言板（board-public）的分层约定：
//   · 浏览器只经 Netlify 函数读写，函数持 service_role key；RLS 全开，不暴露 anon 权限。
//   · 表名 share_experiences，与留言 messages / 论文 comments 分开，互不影响。
//
// 分享内容有两个用途：
//   1) 在手册「💡 经验分享墙」章节同页展示，供其他老师直接参考；
//   2) 作为「🤖 问 AI」的上下文补充（前端取回后随问题一起发给模型），让 AI 能引用真实实战经验。

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_SECRET_KEY;

const TOPICS = ["题库导入", "命题审核", "答题卡", "阅卷", "评分标准", "扫描识别", "成绩归档", "OBE", "系统权限", "其他"];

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

// 去掉尖括号与控制字符：内容按纯文本存，前端渲染时再转义，杜绝存储型注入
function sanitize(s, max) {
  return clean(s, max)
    .replace(/[<>]/g, "")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "")
    .replace(/\r\n/g, "\n");
}

async function sha256(text) {
  try {
    const { createHash } = await import("node:crypto");
    return createHash("sha256").update(text).digest("hex").slice(0, 32);
  } catch (e) {
    // 兜底：非加密散列也够用（只用于限流计数，不承担安全职责）
    let h = 5381;
    for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) >>> 0;
    return "h" + h.toString(16);
  }
}

function clientIp(req) {
  return req.headers.get("x-nf-client-connection-ip")
    || (req.headers.get("x-forwarded-for") || "").split(",")[0].trim()
    || req.headers.get("true-client-ip")
    || "";
}

export default async (req) => {
  if (!SUPABASE_URL || !SUPABASE_KEY) {
    return json(500, { error: "服务端尚未配置 Supabase 环境变量" });
  }

  // ---------- 读取已公开的经验分享 ----------
  if (req.method === "GET") {
    const url = SUPABASE_URL +
      "/rest/v1/share_experiences?status=eq.approved" +
      "&select=id,title,content,guest_name,topic,created_at" +
      "&order=created_at.desc&limit=200";
    let upstream;
    try {
      upstream = await fetch(url, { headers: supabaseHeaders() });
    } catch (e) {
      return json(502, { error: "读取经验分享失败：" + e.message });
    }
    if (!upstream.ok) {
      const data = await upstream.json().catch(() => ({}));
      return json(upstream.status, { error: "读取经验分享失败", detail: data });
    }
    const rows = await upstream.json();
    const shares = (Array.isArray(rows) ? rows : []).map((r) => ({
      id: r.id,
      title: r.title,
      content: r.content,
      guest_name: r.guest_name || "",   // 空 = 匿名
      topic: r.topic || "其他",
      created_at: r.created_at
    }));
    return json(200, { shares, topics: TOPICS });
  }

  // ---------- 提交经验分享 ----------
  if (req.method === "POST") {
    let body = {};
    try {
      body = await req.json();
    } catch (e) {
      return json(400, { error: "请求体不是合法 JSON" });
    }

    const title = sanitize(body.title, 60);
    const content = sanitize(body.content, 2000);
    const guestName = sanitize(body.guest_name, 20);   // 留空 = 匿名
    const contact = sanitize(body.contact, 60);
    const topic = TOPICS.includes(body.topic) ? body.topic : "其他";

    if (!title) return json(400, { error: "请填写经验标题" });
    if (!content) return json(400, { error: "请填写经验内容" });
    if (title.length < 4) return json(400, { error: "标题太短了（至少 4 个字）" });
    if (content.length < 10) return json(400, { error: "经验内容太短了（至少 10 个字）" });

    // ---- 限流：同一 IP 60 秒内只允许提交 1 条（ip 只存散列，不存原始地址）----
    const ip = clientIp(req);
    const ipHash = ip ? await sha256(ip + (process.env.SHARE_SALT || "creativelearner")) : "";
    if (ipHash) {
      try {
        // 只按 ip_hash 取最近一条，时间比较放在服务端做：
        // 避开 PostgREST 对 timestamptz 的 gte 过滤在不同版本上的解析差异。
        const q = await fetch(
          SUPABASE_URL +
            "/rest/v1/share_experiences?ip_hash=eq." + encodeURIComponent(ipHash) +
            "&select=id,created_at&order=created_at.desc&limit=1",
          { headers: supabaseHeaders() }
        );
        const rows = await q.json().catch(() => []);
        if (Array.isArray(rows) && rows.length && rows[0] && rows[0].created_at) {
          const age = Date.now() - new Date(rows[0].created_at).getTime();
          if (age >= 0 && age < 60 * 1000) {
            return json(429, { error: "提交太频繁了，请 1 分钟后再试。" });
          }
        }
      } catch (e) {
        // 限流检查失败不阻断提交（宁可少限流，也不让功能不可用）
      }
    }

    const requireReview = String(process.env.SHARE_REQUIRE_REVIEW || "") === "1";
    const record = {
      title,
      content,
      guest_name: guestName,
      topic,
      contact: contact || null,
      ip_hash: ipHash,
      status: requireReview ? "pending" : "approved"   // 显式写入，不依赖表默认值
    };

    const upstream = await fetch(SUPABASE_URL + "/rest/v1/share_experiences", {
      method: "POST",
      headers: Object.assign(supabaseHeaders(), { Prefer: "return=representation" }),
      body: JSON.stringify(record)
    });

    if (!upstream.ok) {
      const data = await upstream.json().catch(() => ({}));
      return json(upstream.status, { error: "发布失败", detail: data });
    }

    // return=representation 会返回刚插入的记录数组；拿不到 id 时前端仍可正常显示
    const inserted = await upstream.json().catch(() => []);
    const row = Array.isArray(inserted) ? inserted[0] : (inserted && inserted.id ? inserted : null);

    return json(200, {
      ok: true,
      share: {
        id: row && row.id ? row.id : 0,
        title,
        content,
        guest_name: guestName,
        topic,
        created_at: row && row.created_at ? row.created_at : new Date().toISOString()
      },
      message: requireReview
        ? "已提交，审核通过后会出现在分享墙。"
        : "发布成功，已出现在分享墙。"
    });
  }

  return json(405, { error: "仅支持 GET / POST 请求" });
};
