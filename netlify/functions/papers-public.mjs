// 科研成果论文板块 · 公开端（serverless function）
// 浏览器 → 本站 /api/papers-public → Supabase（service_role key 只存 Netlify 环境变量，不下发前端）
//   GET  : 返回已公开（status=approved）的论文条目，排序口径（2027-01-01 起）：
//            置顶优先（pinned desc）→ 发布时间倒序（published_at desc，空值排后）→ 创建时间倒序
//            → 旧条目保留历史编排（sort asc、id asc）；并附带每篇已公开评论
//          返回字段含：作者（author_name）、发布时间 published_at / 更新时间 updated_at、
//          摘要 summary、关键字 keywords、正文 content、参考文献 refs、项目说明 project_desc、备注 remarks
//          （org / contact / ai_* 等仅后台可见字段绝不下发）
//          【2027-01-01 第三十六轮】支持服务端全文检索：
//            GET /api/papers-public?q=关键词1 关键词2&cat=论文
//            → 走 Postgres 函数 papers_search(p_q, p_cat)（pg_trgm + ILIKE 跨 题目/摘要/关键字/正文/作者/分类，多词 AND）
//            → 返回 search:{ q, cat, mode:"server" }；RPC 不可用时自动降级为整表查询（mode:"fallback"），前端据 mode 决定是否本地过滤
//   POST : 访客对某篇论文提交评论，强制写入 status = pending（先审核后公开）
// 审核 / 删除、条目增删改由管理员端 papers-admin.mjs 持 service_role 处理。

const SUPABASE_URL = process.env.SUPABASE_URL;
// 服务端密钥：Netlify 用 SUPABASE_SECRET_KEY，Cloudflare Worker 历史上用的是
// SUPABASE_SERVICE_ROLE_KEY（同一个 service_role 值），这里两种命名都认，避免换平台就报「未配置」。
const SUPABASE_KEY =
  process.env.SUPABASE_SECRET_KEY ||
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SERVICE_KEY;

const CATEGORIES = ["论文", "讲座", "讲义", "概念"];
// 对外白名单字段：RPC（papers_search 返回整行 papers）时必须按此过滤，绝不能把 org/contact/ai_* 带出去
const PUBLIC_COLS = [
  "id", "title", "url", "summary", "keywords", "content", "refs", "remarks", "project_desc",
  "category", "sort", "pinned", "pinned_at", "published_at", "created_at", "updated_at", "author_name"
];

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
function pickPublic(p) {
  const o = {};
  for (const k of PUBLIC_COLS) if (p && p[k] !== undefined) o[k] = p[k];
  return o;
}

export default async (req) => {
  if (!SUPABASE_URL || !SUPABASE_KEY) {
    return json(500, { error: "服务端尚未配置 Supabase 环境变量" });
  }

  // ---------- 读取已公开论文 + 已公开评论（带服务端检索） ----------
  if (req.method === "GET") {
    const reqUrl = new URL(req.url, "http://localhost");
    const q = clean(reqUrl.searchParams.get("q"), 80);
    const catIn = clean(reqUrl.searchParams.get("cat"), 10);
    const cat = CATEGORIES.includes(catIn) ? catIn : "";
    const needSearch = !!(q || cat);

    let papersUp = null, commentsUp = null, mode = "none", papers = null;
    try {
      if (needSearch) {
        // 服务端全文检索：Postgres 函数 papers_search（pg_trgm 索引 + 跨列 ILIKE + 多词 AND）
        const rpcUp = await fetch(SUPABASE_URL + "/rest/v1/rpc/papers_search", {
          method: "POST",
          headers: supabaseHeaders(),
          body: JSON.stringify({ p_q: q, p_cat: cat })
        });
        if (rpcUp.ok) {
          const rows = await rpcUp.json().catch(() => null);
          if (Array.isArray(rows)) { papers = rows.map(pickPublic); mode = "server"; }
        }
      }
      if (!papers) {
        papersUp = await fetch(
          SUPABASE_URL +
            "/rest/v1/papers?status=eq.approved&select=" + PUBLIC_COLS.join(",") +
            "&order=pinned.desc,published_at.desc.nullslast,created_at.desc,sort.asc,id.asc",
          { headers: supabaseHeaders() }
        );
        mode = needSearch ? "fallback" : "none";
      }
      commentsUp = await fetch(
        SUPABASE_URL +
          "/rest/v1/paper_comments?status=eq.approved" +
          "&select=id,paper_id,guest_name,content,approved_at,created_at" +
          "&order=created_at.asc",
        { headers: supabaseHeaders() }
      );
    } catch (e) {
      return json(502, { error: "读取论文失败：" + e.message });
    }

    if (!papers) {
      if (!papersUp.ok) {
        const data = await papersUp.json().catch(() => ({}));
        return json(papersUp.status, { error: "读取论文失败", detail: data });
      }
      papers = await papersUp.json();
    }
    const comments = commentsUp && commentsUp.ok ? await commentsUp.json().catch(() => []) : [];

    const byPaper = {};
    (Array.isArray(comments) ? comments : []).forEach((c) => {
      if (!byPaper[c.paper_id]) byPaper[c.paper_id] = [];
      byPaper[c.paper_id].push(c);
    });

    const list = (Array.isArray(papers) ? papers : []).map((p) => ({
      ...p,
      comments: byPaper[p.id] || []
    }));

    return json(200, { papers: list, search: { q: q, cat: cat || "全部", mode: mode } });
  }

  // ---------- 提交新评论（待审） ----------
  if (req.method === "POST") {
    let body = {};
    try {
      body = await req.json();
    } catch (e) {
      return json(400, { error: "请求体不是合法 JSON" });
    }

    const paperId = Number(body.paper_id);
    const guestName = clean(body.guest_name, 20);
    const content = clean(body.content, 500);

    if (!paperId) return json(400, { error: "缺少论文标识" });
    if (!guestName) return json(400, { error: "请填写昵称" });
    if (!content) return json(400, { error: "请填写评论内容" });

    // 校验论文存在且已公开，避免向未上架条目挂评论
    const paperUp = await fetch(
      SUPABASE_URL + "/rest/v1/papers?id=eq." + paperId + "&status=eq.approved&select=id",
      { headers: supabaseHeaders() }
    );
    if (!paperUp.ok) {
      const data = await paperUp.json().catch(() => ({}));
      return json(paperUp.status, { error: "校验论文失败", detail: data });
    }
    const paperRows = await paperUp.json();
    if (!Array.isArray(paperRows) || !paperRows.length) {
      return json(404, { error: "该文章不存在或已下架" });
    }

    const record = {
      paper_id: paperId,
      guest_name: guestName,
      content: content,
      status: "pending"
    };

    const upstream = await fetch(SUPABASE_URL + "/rest/v1/paper_comments", {
      method: "POST",
      headers: supabaseHeaders(),
      body: JSON.stringify(record)
    });

    if (!upstream.ok) {
      const data = await upstream.json().catch(() => ({}));
      return json(upstream.status, { error: "提交评论失败", detail: data });
    }
    return json(200, { ok: true, message: "评论已提交，审核通过后会公开显示。" });
  }

  return json(405, { error: "仅支持 GET / POST 请求" });
};
