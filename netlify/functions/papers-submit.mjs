// =============================================================
// 科研成果论文板块 · 在线投稿（serverless function）
// 浏览器 → 本站 /api/papers-submit → Supabase（service_role key 只存 Netlify 环境变量）
//
// 鉴权：请求头 Authorization: Bearer <Supabase access_token>，服务端调 /auth/v1/user 验签；
//   未登录 / 令牌失效一律 401。投稿人身份取自登录态，昵称兜底取 profiles。
//
// 接口：
//   GET  : 返回本人（author_id = 当前用户）投稿列表，含审核状态与 AI 反馈；不返回他人稿件。
//   POST : 投稿 → 写库 → 立即返回（**不再在本请求里跑 AI 初审**，见下方「2026-12-31 修复」）
//            管理员（owner / 审稿人）投稿 → status='approved' 免审直接公开；
//            教师 / 学生投稿 → status='pending' 待人工复核，ai_status 先置空。
//   POST { action:"ai-review", id } : 单独跑 AI 初审并回写结论（前端在投稿成功后再发一次）。
// 人工复核由 papers-admin.mjs 持管理员口令处理（通过 → approved，驳回 → rejected）。
//
// 【2026-12-31 修复：投稿报「提交失败：Failed to fetch」】
//   原实现把 AI 初审（15s 超时 + 失败重试一次 ≈ 最长 31s）放在同一个投稿请求里，
//   Netlify / Cloudflare 的函数墙钟上限（10s / 30s）会被打穿，连接被平台直接掐断：
//   浏览器侧 fetch 抛 TypeError（Failed to fetch），而库里那条记录其实已经插进去了
//   （历史数据里 status=approved 但 ai_status 一直停在 reviewing 的条目就是这种情况）。
//   现在投稿请求只做校验 + 写库，几百毫秒返回；AI 初审拆成独立的第二次请求，
//   即使 AI 这一步超时或失败，也只是「AI 未出结论、转人工」，绝不会让投稿整体失败。
// =============================================================

const SUPABASE_URL = process.env.SUPABASE_URL;
// 服务端密钥：Netlify 用 SUPABASE_SECRET_KEY，Cloudflare Worker 历史上用的是
// SUPABASE_SERVICE_ROLE_KEY（同一个 service_role 值），这里两种命名都认，避免换平台就报「未配置」。
const SUPABASE_KEY =
  process.env.SUPABASE_SECRET_KEY ||
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SERVICE_KEY;

const CATEGORIES = ["论文", "讲座", "讲义", "概念"];
// 每日投稿上限：管理员不限、教师 5 篇、学生 2 篇（按北京时间自然日计）
const DAILY_LIMIT_BY_ROLE = { owner: 0, teacher: 5, student: 2 };
function dailyLimitOf(profile) {
  const role = profile && profile.role === "owner" ? "owner" : (profile && profile.role === "teacher" ? "teacher" : "student");
  return DAILY_LIMIT_BY_ROLE[role];
}
// 北京时间当天 00:00 对应的 UTC ISO 字符串
function bjDayStartIso() {
  const now = Date.now();
  const bj = new Date(now + 8 * 3600 * 1000);
  const startUtc = Date.UTC(bj.getUTCFullYear(), bj.getUTCMonth(), bj.getUTCDate()) - 8 * 3600 * 1000;
  return new Date(startUtc).toISOString();
}

const PROVIDERS = {
  siliconflow: {
    url: "https://api.siliconflow.cn/v1/chat/completions",
    envKey: "SILICONFLOW_API_KEY",
    defaultModel: "THUDM/GLM-4-9B-0414"
  },
  zhipu: {
    url: "https://open.bigmodel.cn/api/paas/v4/chat/completions",
    envKey: "ZHIPU_API_KEY",
    defaultModel: "glm-4-plus"
  },
  volcengine: {
    url: "https://ark.cn-beijing.volces.com/api/v3/chat/completions",
    envKey: "ARK_API_KEY",
    defaultModel: "doubao-seed-2-1-lite-260915"
  }
};

function json(status, obj) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" }
  });
}
function sbHeaders(extra) {
  return {
    "Content-Type": "application/json",
    apikey: SUPABASE_KEY,
    Authorization: "Bearer " + SUPABASE_KEY,
    Prefer: "return=representation",
    ...(extra || {})
  };
}
function clean(s, max) {
  return String(s == null ? "" : s).trim().slice(0, max);
}

// ---------- 正文抓取 / 标题推断 ----------
function stripHtml(html) {
  let t = String(html || "");
  t = t.replace(/<script[\s\S]*?<\/script>/gi, " ")
       .replace(/<style[\s\S]*?<\/style>/gi, " ")
       .replace(/<!--[\s\S]*?-->/g, " ");
  t = t.replace(/<(br|\/p|\/div|\/li|\/h[1-6]|\/tr)[^>]*>/gi, "\n");
  t = t.replace(/<[^>]+>/g, " ");
  t = t.replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
       .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&ldquo;|&rdquo;/g, '"');
  t = t.replace(/[ \t\u00a0]+/g, " ").replace(/\n{2,}/g, "\n").trim();
  return t;
}
async function grabArticle(u) {
  try {
    const up = await fetch(u, {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; CreativeLearnerBot/1.0)", "Accept": "text/html,*/*" },
      redirect: "follow"
    });
    if (!up.ok) return null;
    const ct = up.headers.get("content-type") || "";
    if (!/text|html|json/i.test(ct)) return null;
    const raw = (await up.text()).slice(0, 400000);
    let title = "";
    const mt = raw.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    if (mt) title = stripHtml(mt[1]).slice(0, 120);
    // 优先取常见正文容器，取不到就整页去标签
    let body = "";
    const cand = [/<article[^>]*>([\s\S]*?)<\/article>/i, /<div[^>]+class="[^"]*(article|content|doc-content|post)[^"]*"[^>]*>([\s\S]*?)<\/div>/i];
    for (const re of cand) {
      const m = raw.match(re);
      if (m) { const piece = stripHtml(m[m.length - 1] || ""); if (piece.length > body.length) body = piece; }
    }
    if (body.length < 120) body = stripHtml(raw);
    return { title, text: body.slice(0, 120000) };
  } catch (e) { return null; }
}
function inferTitle(text) {
  const lines = String(text || "").split("\n").map((x) => x.trim()).filter(Boolean);
  const first = lines[0] || "";
  if (first && first.length <= 60) return first;
  return first ? first.slice(0, 40) + "…" : "";
}

function normUrl(u) {
  try {
    const x = new URL(u);
    return (x.protocol + "//" + x.host.toLowerCase() + x.pathname.replace(/\/+$/, "")).toLowerCase();
  } catch (e) {
    return String(u || "").trim();
  }
}

// ---------- 登录态校验：返回 { ok, user, profile, error, status } ----------
async function authenticate(req) {
  const h = req.headers.get("Authorization") || "";
  const m = h.match(/^Bearer\s+(.+)$/i);
  if (!m) return { ok: false, status: 401, error: "请先登录后再投稿" };
  const token = m[1].trim();
  let authUp;
  try {
    authUp = await fetch(SUPABASE_URL + "/auth/v1/user", {
      headers: { Authorization: "Bearer " + token, apikey: SUPABASE_KEY }
    });
  } catch (e) {
    return { ok: false, status: 502, error: "登录校验失败：" + e.message };
  }
  if (!authUp.ok) return { ok: false, status: 401, error: "登录状态已失效，请重新登录" };
  const user = await authUp.json().catch(() => ({}));
  if (!user || !user.id) return { ok: false, status: 401, error: "登录状态已失效，请重新登录" };

  // 取档案（昵称 / 封禁状态）
  let profile = null;
  const profUp = await fetch(SUPABASE_URL + "/rest/v1/profiles?id=eq." + user.id +
    "&select=nickname,real_name,role,banned,banned_reason", { headers: sbHeaders() });
  if (profUp.ok) {
    const rows = await profUp.json().catch(() => []);
    if (Array.isArray(rows) && rows[0]) profile = rows[0];
  }
  if (profile && profile.banned) {
    return { ok: false, status: 403, error: "该账号已被禁用，无法投稿" };
  }
  return { ok: true, user, profile };
}

// ---------- AI 初审：返回 { pass, score, reason }；不可用时返回 null 转人工 ----------
// 关键改进（2026-12-28）：之前只把「标题/链接/摘要」发给模型，摘要常为空 → 模型判定「内容空洞」
// 一律驳回，用户看到的就是「AI 审稿总是失效」。现在改为：
//   ① 把正文片段（前 1600 字）一起送去判；
//   ② 策略放宽——只有明确的广告/违规/跑题才驳回，内容偏少或读不到正文时给「通过 + 低分 + 建议」；
//   ③ 15 秒超时、失败重试 1 次、兼容 ```json 代码块包裹。
function pickAiText(content, summary, title) {
  const body = String(content || "").replace(/\s+/g, " ").trim();
  const head = body.slice(0, 1600);
  return "标题：" + String(title || "") + "\n摘要：" + String(summary || "") + "\n正文（前 1600 字）：" + head;
}

async function aiReview({ title, url, summary, category, content }, opts) {
  const timeoutMs = (opts && opts.timeoutMs) || 8000;
  const allowRetry = !!(opts && opts.retry);
  const name = process.env.AI_PROVIDER || "siliconflow";
  const prov = PROVIDERS[name] || PROVIDERS.siliconflow;
  const key = process.env[prov.envKey];
  if (!key) return null;

  const system = [
    "你是外语教育网站的稿件收录编辑。判断投稿是否适合收录到「AI 赋能语言教育 / 外语教学 / 学习方法 / 讲座讲义 / 学习心得」栏目。",
    "只有三种情况才判 pass=false：①明显广告或引流（卖课、卖资料、拉群）；②违法违规或人身攻击；③与外语教育完全无关（如纯产品说明书、娱乐八卦）。",
    "正文偏短、只有链接、只有摘要、表述一般都不算不合格：这类一律 pass=true，给 60-75 分，并在 reason 里写一句改进建议。",
    "严格只输出 JSON：{\"pass\": true 或 false, \"score\": 0到100的整数, \"reason\": \"不超过60字的中文理由\"}。不要输出任何其他文字。"
  ].join("");

  const userMsg = pickAiText(content, summary, title) + "\n分类：" + category + (url ? ("\n链接：" + url) : "");

  async function once() {
    const ctl = new AbortController();
    const timer = setTimeout(function () { ctl.abort(); }, timeoutMs);
    try {
      const up = await fetch(prov.url, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + key },
        body: JSON.stringify({
          model: prov.defaultModel,
          messages: [{ role: "system", content: system }, { role: "user", content: userMsg }],
          temperature: 0.2,
          max_tokens: 300
        }),
        signal: ctl.signal
      });
      if (!up.ok) return null;
      const data = await up.json().catch(function () { return {}; });
      const content2 = data.choices && data.choices[0] && data.choices[0].message ? data.choices[0].message.content : "";
      if (!content2) return null;
      const txt = String(content2).replace(/^```(?:json)?/i, "").replace(/```$/,'').trim();
      const brace = txt.indexOf("{");
      const last = txt.lastIndexOf("}");
      const body = brace >= 0 && last > brace ? txt.slice(brace, last + 1) : txt;
      const j = JSON.parse(body);
      return {
        pass: j.pass === undefined ? true : !!j.pass,
        score: Math.max(0, Math.min(100, Number(j.score) || 60)),
        reason: clean(j.reason, 200) || ""
      };
    } catch (e) {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  let r = await once();
  // 只有调用方明确允许时才重试（独立 ai-review 请求默认不重试，保证整体在函数墙钟内结束）
  if (!r && allowRetry) { await new Promise(function (res) { setTimeout(res, 1000); }); r = await once(); }
  return r;
}

export default async (req) => {
  if (!SUPABASE_URL || !SUPABASE_KEY) {
    return json(500, { error: "服务端尚未配置 Supabase 环境变量" });
  }

  const auth = await authenticate(req);
  if (!auth.ok) return json(auth.status, { error: auth.error });
  const { user, profile } = auth;

  // ---------- GET：本人投稿列表 ----------
  if (req.method === "GET") {
    const up = await fetch(
      SUPABASE_URL + "/rest/v1/papers?author_id=eq." + user.id +
      "&select=*" +
      "&order=created_at.desc",
      { headers: sbHeaders() }
    );
    if (!up.ok) {
      const data = await up.json().catch(() => ({}));
      return json(up.status, { error: "读取投稿失败", detail: data });
    }
    const papers = await up.json().catch(() => []);
    return json(200, { papers, me: { id: user.id, nickname: (profile && (profile.real_name || profile.nickname)) || "" } });
  }

  // ---------- POST：投稿 ----------
  if (req.method !== "POST") return json(405, { error: "仅支持 GET / POST 请求" });

  let body = {};
  try { body = await req.json(); } catch (e) { return json(400, { error: "请求体不是合法 JSON" }); }

  // 管理员（owner / 审稿人）：投稿免审、直接发布；查重与当日配额一并对管理员放开
  const isOwner = !!(profile && profile.role === "owner");

  // ---------- 独立 AI 初审：投稿成功后再发一次（短请求，超时也只影响这一步） ----------
  if (body.action === "ai-review") {
    const pid = Number(body.id) || 0;
    if (!pid) return json(400, { error: "缺少稿件编号" });
    const q = SUPABASE_URL + "/rest/v1/papers?id=eq." + pid +
      "&select=id,title,url,summary,category,content,status,ai_status" +
      (isOwner ? "" : ("&author_id=eq." + user.id));
    const up = await fetch(q, { headers: sbHeaders() });
    const rows = up.ok ? await up.json().catch(() => []) : [];
    const paper = Array.isArray(rows) ? rows[0] : null;
    if (!paper) return json(404, { error: "稿件不存在或无权查看" });
    if (paper.status === "draft") return json(400, { error: "草稿不做初审" });

    // 先置「审核中」，前端可在「我的投稿」里看到进度
    await fetch(SUPABASE_URL + "/rest/v1/papers?id=eq." + pid, {
      method: "PATCH", headers: sbHeaders(),
      body: JSON.stringify({ ai_status: "reviewing" })
    });
    const review = await aiReview(
      { title: paper.title, url: paper.url, summary: paper.summary, category: paper.category, content: paper.content },
      { timeoutMs: 7000 }
    );
    let patch;
    if (review) {
      patch = review.pass
        ? { ai_status: "approved", ai_score: review.score, ai_feedback: review.reason || "" }
        // AI 不通过也不自动驳回（一次误判不能永久卡死）：只记建议，仍交人工复核
        : { ai_status: "rejected", ai_score: review.score, ai_feedback: review.reason || "" };
    } else {
      patch = { ai_status: "skipped", ai_feedback: "AI 初审未完成（超时或暂不可用），已转人工复核" };
    }
    const patched = await fetch(SUPABASE_URL + "/rest/v1/papers?id=eq." + pid, {
      method: "PATCH", headers: sbHeaders(),
      body: JSON.stringify(patch)
    });
    if (!patched.ok) {
      const data = await patched.json().catch(() => ({}));
      return json(patched.status, { error: "AI 初审结论回写失败", detail: data });
    }
    return json(200, { ok: true, message: review ? "AI 初审已完成" : "AI 初审未完成，已转人工", ai: patch });
  }

  let title = clean(body.title, 120);
  let url = clean(body.url, 500);
  const content = typeof body.content === "string" ? body.content.slice(0, 120000) : "";
  let fullText = content.trim();
  const summary = clean(body.summary, 300);
  const category = CATEGORIES.includes(body.category) ? body.category : "论文";
  const org = clean(body.org, 60);
  const contact = clean(body.contact, 60);
  const authorName = clean(body.author_name, 30) || (profile && (profile.real_name || profile.nickname)) || "匿名作者";

  // ---------- 草稿：保存 / 更新 / 删除（不查重、不计当日配额、不跑 AI 初审） ----------
  const draftIdIn = Number(body.draft_id) || 0;
  const wantDraft = !!body.draft && !body.publish;
  if (body.action === "delete-draft") {
    const did = Number(body.id) || 0;
    if (!did) return json(400, { error: "缺少草稿编号" });
    const del = await fetch(
      SUPABASE_URL + "/rest/v1/papers?id=eq." + did + "&author_id=eq." + user.id + "&status=eq.draft&select=id",
      { method: "DELETE", headers: sbHeaders({ Prefer: "return=representation" }) }
    );
    const dd = del.ok ? await del.json().catch(() => []) : [];
    if (!del.ok) return json(del.status, { error: "删除草稿失败", detail: dd });
    if (!Array.isArray(dd) || !dd.length) return json(404, { error: "草稿不存在或已不是草稿" });
    return json(200, { ok: true, message: "草稿已删除" });
  }
  if (wantDraft) {
    if (url && !/^https?:\/\//i.test(url)) return json(400, { error: "链接需以 http(s):// 开头" });
    if (!fullText && !url) return json(400, { error: "草稿至少要有正文或链接" });
    const dTitle = title || inferTitle(fullText) || (url ? ("链接草稿：" + url.replace(/^https?:\/\//, "").slice(0, 50)) : "（未命名草稿）");
    const rec = {
      title: dTitle, url: url, summary: summary, category: category, org: org, contact: contact,
      content: fullText.slice(0, 120000), author_id: user.id, author_name: authorName,
      status: "draft", ai_status: null, sort: 0
    };
    if (draftIdIn) {
      const own = await fetch(
        SUPABASE_URL + "/rest/v1/papers?id=eq." + draftIdIn + "&author_id=eq." + user.id + "&status=eq.draft&select=id",
        { headers: sbHeaders() }
      );
      const ownRows = own.ok ? await own.json().catch(() => []) : [];
      if (!Array.isArray(ownRows) || !ownRows.length) return json(404, { error: "草稿不存在或已提交，无法继续编辑" });
      const upd = await fetch(SUPABASE_URL + "/rest/v1/papers?id=eq." + draftIdIn, {
        method: "PATCH",
        headers: sbHeaders({ Prefer: "return=representation" }),
        body: JSON.stringify(rec)
      });
      const ud = upd.ok ? await upd.json().catch(() => []) : [];
      if (!upd.ok) return json(upd.status, { error: "草稿保存失败", detail: ud });
      const urow = Array.isArray(ud) ? ud[0] : ud;
      return json(200, { ok: true, paper: { id: (urow && urow.id) || draftIdIn, status: "draft" }, message: "草稿已更新" });
    }
    const ins = await fetch(SUPABASE_URL + "/rest/v1/papers", {
      method: "POST", headers: sbHeaders({ Prefer: "return=representation" }), body: JSON.stringify(rec)
    });
    const idata = ins.ok ? await ins.json().catch(() => []) : [];
    if (!ins.ok) return json(ins.status, { error: "草稿保存失败", detail: idata });
    const irow = Array.isArray(idata) ? idata[0] : idata;
    if (!irow || !irow.id) return json(500, { error: "草稿保存失败：未取得条目编号" });
    return json(200, { ok: true, paper: { id: irow.id, status: "draft" }, message: "已存草稿，可在「我的投稿」里继续编辑后提交" });
  }

  // 允许两种投稿方式：整篇粘贴正文（不需要链接）或只给链接
  if (url && !/^https?:\/\//i.test(url)) return json(400, { error: "链接需以 http(s):// 开头" });
  if (url) {
    try { if (!new URL(url).hostname) throw new Error("bad"); } catch (e) { return json(400, { error: "链接格式不正确" }); }
  }
  if (!fullText && url) {
    const grabbed = await grabArticle(url);
    if (grabbed && grabbed.text) { fullText = grabbed.text; if (!title && grabbed.title) title = grabbed.title; }
  }
  if (!fullText && !url) return json(400, { error: "请粘贴文章正文，或填写文章链接" });
  if (!title) title = inferTitle(fullText);
  if (!title) return json(400, { error: "请填写文章标题" });
  if (!url) url = "";

  // 查重：同标题或同链接，且未被驳回（管理员免审发布，不做查重拦截）
  const norm = url ? normUrl(url) : "";
  if (!isOwner) {
    const dupUp = await fetch(
      SUPABASE_URL + "/rest/v1/papers?select=id,title,url,status",
      { headers: sbHeaders() }
    );
    if (dupUp.ok) {
      const rows = await dupUp.json().catch(() => []);
      const dup = (Array.isArray(rows) ? rows : []).find((p) =>
        p.id !== draftIdIn && p.status !== "rejected" && p.status !== "draft" &&
        ((norm && normUrl(p.url) === norm) || clean(p.title, 120).replace(/\s+/g, "") === title.replace(/\s+/g, ""))
      );
      if (dup) return json(409, { error: "该文章或链接已收录，请勿重复投稿" });
    }
  }

  // 风控：当日投稿上限（管理员不限 / 教师 5 / 学生 2，北京自然日）
  const limit = dailyLimitOf(profile);
  if (limit > 0) {
    const since = encodeURIComponent(bjDayStartIso());
    const dayUp = await fetch(
      SUPABASE_URL + "/rest/v1/papers?author_id=eq." + user.id + "&created_at=gte." + since + "&select=id",
      { headers: sbHeaders() }
    );
    if (dayUp.ok) {
      const today = await dayUp.json().catch(() => []);
      if (Array.isArray(today) && today.length >= limit) {
        return json(429, { error: "今日投稿已达上限（" + limit + " 篇），请明天再投" });
      }
    }
  }

  // 写库：管理员免审直接公开；教师 / 学生写入待人工复核
  const now = new Date().toISOString();
  const record = {
    title, url, summary, category, org, contact,
    content: fullText.slice(0, 120000),
    author_id: user.id,
    author_name: authorName,
    status: isOwner ? "approved" : "pending",
    ai_status: isOwner ? "approved" : null,
    sort: 0
  };
  if (isOwner) {
    record.ai_feedback = "管理员（审稿人）投稿，免审直接发布";
    record.reviewer = "owner";
    record.reviewed_at = now;
  }
  let row = null;
  if (draftIdIn) {
    // 发布草稿：改成正式投稿（内容以本次提交为准），不进新条目
    const own = await fetch(
      SUPABASE_URL + "/rest/v1/papers?id=eq." + draftIdIn + "&author_id=eq." + user.id + "&status=eq.draft&select=id",
      { headers: sbHeaders() }
    );
    const ownRows = own.ok ? await own.json().catch(() => []) : [];
    if (!Array.isArray(ownRows) || !ownRows.length) return json(404, { error: "草稿不存在或已提交" });
    const upd = await fetch(SUPABASE_URL + "/rest/v1/papers?id=eq." + draftIdIn, {
      method: "PATCH", headers: sbHeaders({ Prefer: "return=representation" }), body: JSON.stringify(record)
    });
    if (!upd.ok) {
      const data = await upd.json().catch(() => ({}));
      return json(upd.status, { error: "投稿失败", detail: data });
    }
    const ud = await upd.json().catch(() => []);
    row = Array.isArray(ud) ? ud[0] : ud;
  } else {
    const insertUp = await fetch(SUPABASE_URL + "/rest/v1/papers", {
      method: "POST",
      headers: sbHeaders(),
      body: JSON.stringify(record)
    });
    if (!insertUp.ok) {
      const data = await insertUp.json().catch(() => ({}));
      return json(insertUp.status, { error: "投稿失败", detail: data });
    }
    const inserted = await insertUp.json().catch(() => []);
    row = Array.isArray(inserted) ? inserted[0] : inserted;
  }
  if (!row || !row.id) return json(500, { error: "投稿失败：未取得条目编号" });

  // 注意：AI 初审不在这里跑（避免拖垮投稿请求），由前端紧接着发 action:"ai-review"
  return json(200, {
    ok: true,
    message: isOwner
      ? "已投稿并直接发布（管理员免审），公开页立即可见。"
      : "已提交，等待人工复核。",
    need_ai: !isOwner,
    paper: {
      id: row.id,
      status: record.status,
      ai_status: record.ai_status,
      ai_feedback: record.ai_feedback || ""
    }
  });
};
