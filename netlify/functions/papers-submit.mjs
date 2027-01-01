
// =============================================================
// 科研成果论文板块 · 在线投稿 / 我的投稿 / 作者修改稿（serverless function）
// 浏览器 → 本站 /api/papers-submit → Supabase（service_role key 只存 Netlify/Worker 环境变量）
//
// 鉴权：请求头 Authorization: Bearer <Supabase access_token>，服务端调 /auth/v1/user 验签；
//   未登录 / 令牌失效一律 401。投稿人身份取自登录态，昵称兜底取 profiles。
//
// 接口：
//   GET  : 返回本人（author_id = 当前用户）投稿列表（含审核状态、AI 反馈、最新修改稿状态）
//          + 审核结果站内通知 notifications / unread_notifications（最近 50 条）；不返回他人稿件。
//          GET ?action=notif-unread → { unread } 轻量未读数（账号条红点用）
//   POST : body { action?, ... }
//     默认            : 投稿 → 写库 → 立即返回（不内联跑 AI 初审）
//                       管理员（owner）投稿 → status='approved' 免审直接公开，published_at=now
//                       教师 / 学生投稿   → status='pending' 待人工复核，ai_status 先置空
//     draft:true      : 存 / 改草稿（不查重、不计配额、不跑 AI）
//     action:"delete-draft" : 删除自己的草稿
//     action:"revise" : 修改自己的稿件（2027-01-01 新增）
//                       管理员（owner）→ 直接改原条目并保持公开（免审）
//                       待审 / 已驳回 → 直接改原条目并重新排队（status=pending）
//                       已上线       → 写入 paper_revisions（status=pending）待审；
//                                      审核期间旧版照常公开，管理员通过后覆盖旧版上线
//     action:"ai-review" : 独立 AI 初审（前端在投稿成功后再发一次）
//     action:"revision-ai-review" : 修改稿 AI 预审（2027-01-01 第三十六轮；只给管理员出建议，不代替审核）
//     action:"notif-read"          : 通知标为已读（body.id 单条；body.all=true 全部）
//
// 结构化字段（2027-01-01 起）：题目 title、摘要 summary、关键字 keywords、正文 content、
//   参考文献 refs、备注 remarks、项目说明 project_desc；链接 url 仍为选填。
//   投稿（非草稿）必填：题目、摘要、正文。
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
// 多行字段：保留换行，统一 CRLF → LF
function txt(s, max) {
  return String(s == null ? "" : s).replace(/\r\n?/g, "\n").trim().slice(0, max);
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

  // 取档案（昵称 / 禁止状态）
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
//   ③ 8 秒超时、失败重试 1 次、兼容 ```json 代码块包裹。
function pickAiText(content, summary, title, keywords) {
  const body = String(content || "").replace(/\s+/g, " ").trim();
  const head = body.slice(0, 1600);
  return "标题：" + String(title || "") + "\n摘要：" + String(summary || "") +
    (keywords ? ("\n关键词：" + String(keywords)) : "") + "\n正文（前 1600 字）：" + head;
}

// 当前 AI 厂商的 key（未配置 → 返回空，调用方转人工）
function aiKey() {
  const prov = PROVIDERS[process.env.AI_PROVIDER || "siliconflow"] || PROVIDERS.siliconflow;
  return process.env[prov.envKey] || "";
}

// 通用：调模型并按 { pass, score, reason } 解析（返回 null = 不可用 / 超时 / 格式坏）
async function chatJson(system, userMsg, opts) {
  const timeoutMs = (opts && opts.timeoutMs) || 8000;
  const allowRetry = !!(opts && opts.retry);
  const name = process.env.AI_PROVIDER || "siliconflow";
  const prov = PROVIDERS[name] || PROVIDERS.siliconflow;
  const key = process.env[prov.envKey];
  if (!key) return null;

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
      const txt2 = String(content2).replace(/^```(?:json)?/i, "").replace(/```$/,'').trim();
      const brace = txt2.indexOf("{");
      const last = txt2.lastIndexOf("}");
      const body = brace >= 0 && last > brace ? txt2.slice(brace, last + 1) : txt2;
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

async function aiReview({ title, url, summary, category, content, keywords }, opts) {
  if (!aiKey()) return null;
  const system = [
    "你是外语教育网站的稿件收录编辑。判断投稿是否适合收录到「AI 赋能语言教育 / 外语教学 / 学习方法 / 讲座讲义 / 学习心得」栏目。",
    "只有三种情况才判 pass=false：①明显广告或引流（卖课、卖资料、拉群）；②违法违规或人身攻击；③与外语教育完全无关（如纯产品说明书、娱乐八卦）。",
    "正文偏短、只有链接、只有摘要、表述一般都不算不合格：这类一律 pass=true，给 60-75 分，并在 reason 里写一句改进建议。",
    "严格只输出 JSON：{\"pass\": true 或 false, \"score\": 0到100的整数, \"reason\": \"不超过60字的中文理由\"}。不要输出任何其他文字。"
  ].join("");
  const userMsg = pickAiText(content, summary, title, keywords) + "\n分类：" + category + (url ? ("\n链接：" + url) : "");
  return chatJson(system, userMsg, opts);
}

// 【2027-01-01 第三十六轮】作者修改稿 AI 预审（遗留事项 1）
// 只给管理员看的「编辑建议」，不自动通过、不自动驳回；pass=false 表示「建议先修改再通过」。
async function aiRevisionReview({ title, url, summary, category, content, keywords }, opts) {
  if (!aiKey()) return null;
  const system = [
    "你是外语教育网站的论文编辑。作者对一篇已上线稿件提交了修改稿，请从编辑角度给出「是否建议通过并覆盖上线」的预审意见。",
    "只有三种情况才判 pass=false：①明显广告或引流（卖课、卖资料、拉群）；②违法违规或人身攻击；③与外语教育 / 语言学习 / 讲座讲义 / 学习心得栏目完全无关。",
    "其余（表述可再润色、格式需微调、篇幅偏短等）一律 pass=true，给 60-90 分，并在 reason 里写一句可直接执行的修改建议（不超过80字）。",
    "严格只输出 JSON：{\"pass\": true 或 false, \"score\": 0到100的整数, \"reason\": \"不超过80字的中文编辑意见\"}。不要输出任何其他文字。"
  ].join("");
  const userMsg = "【修改稿】" + pickAiText(content, summary, title, keywords) + "\n分类：" + category + (url ? ("\n链接：" + url) : "");
  return chatJson(system, userMsg, opts);
}

// 站内通知写入（审核结果 → 作者红点）；失败不影响主流程
async function pushNotification(n) {
  try {
    const rec = {
      user_id: n.user_id,
      paper_id: n.paper_id == null ? null : Number(n.paper_id),
      revision_id: n.revision_id == null ? null : Number(n.revision_id),
      kind: clean(n.kind, 30) || "info",
      title: clean(n.title, 120),
      body: clean(n.body, 500)
    };
    if (!rec.user_id) return false;
    const up = await fetch(SUPABASE_URL + "/rest/v1/paper_notifications", {
      method: "POST", headers: sbHeaders(), body: JSON.stringify(rec)
    });
    return !!up.ok;
  } catch (e) { return false; }
}

// ---------- 结构化字段统一清洗 ----------
function parseFields(body, profile) {
  return {
    title: clean(body.title, 120),
    url: clean(body.url, 500),
    summary: clean(body.summary, 1000),
    keywords: clean(body.keywords, 300),
    category: CATEGORIES.includes(body.category) ? body.category : "论文",
    org: clean(body.org, 60),
    contact: clean(body.contact, 60),
    authorName: clean(body.author_name, 30) || (profile && (profile.real_name || profile.nickname)) || "匿名作者",
    content: txt(body.content, 120000),
    refs: txt(body.refs, 20000),
    remarks: txt(body.remarks, 2000),
    project_desc: txt(body.project_desc, 2000)
  };
}

const REVISION_COLS = "id,paper_id,title,summary,keywords,content,refs,remarks,project_desc,category,url,author_name,status,feedback,created_at,reviewed_at";

export default async (req) => {
  if (!SUPABASE_URL || !SUPABASE_KEY) {
    return json(500, { error: "服务端尚未配置 Supabase 环境变量" });
  }

  const auth = await authenticate(req);
  if (!auth.ok) return json(auth.status, { error: auth.error });
  const { user, profile } = auth;

  // ---------- GET：本人投稿列表（附带各自的修改稿记录，最新在前）+ 审核结果站内通知 ----------
  if (req.method === "GET") {
    const reqUrl = new URL(req.url, "http://localhost");
    // 轻量接口：只取未读通知条数（账号条红点用，不拉整张投稿列表）
    if (reqUrl.searchParams.get("action") === "notif-unread") {
      const nUp = await fetch(
        SUPABASE_URL + "/rest/v1/paper_notifications?user_id=eq." + user.id + "&read_at=is.null&select=id",
        { headers: sbHeaders() }
      );
      const nRows = nUp.ok ? await nUp.json().catch(() => []) : [];
      return json(200, { ok: true, unread: Array.isArray(nRows) ? nRows.length : 0 });
    }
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
    let revisions = [];
    const ids = (Array.isArray(papers) ? papers : []).map((p) => p.id).filter((x) => x != null);
    if (ids.length) {
      const rvUp = await fetch(
        SUPABASE_URL + "/rest/v1/paper_revisions?paper_id=in.(" + ids.join(",") + ")" +
        "&select=" + REVISION_COLS + "&order=created_at.desc",
        { headers: sbHeaders() }
      );
      if (rvUp.ok) {
        const rv = await rvUp.json().catch(() => []);
        if (Array.isArray(rv)) revisions = rv;
      }
    }
    const byPaper = {};
    revisions.forEach((r) => {
      if (!byPaper[r.paper_id]) byPaper[r.paper_id] = [];
      byPaper[r.paper_id].push(r);
    });
    const withRev = (Array.isArray(papers) ? papers : []).map((p) => {
      const list = byPaper[p.id] || [];
      const pending = list.find((r) => r.status === "pending") || null;
      const latest = list[0] || null;
      return { ...p, latest_revision: latest, pending_revision: pending };
    });
    // 审核结果站内通知（最近 50 条；未读数按这 50 条里未读的计）
    let notifications = [];
    const notifUp = await fetch(
      SUPABASE_URL + "/rest/v1/paper_notifications?user_id=eq." + user.id +
      "&select=id,paper_id,revision_id,kind,title,body,read_at,created_at&order=created_at.desc&limit=50",
      { headers: sbHeaders() }
    );
    if (notifUp.ok) {
      const nr = await notifUp.json().catch(() => []);
      if (Array.isArray(nr)) notifications = nr;
    }
    const unread = notifications.filter((n) => !n.read_at).length;
    return json(200, {
      papers: withRev, notifications: notifications, unread_notifications: unread,
      me: { id: user.id, nickname: (profile && (profile.real_name || profile.nickname)) || "" }
    });
  }

  // ---------- POST ----------
  if (req.method !== "POST") return json(405, { error: "仅支持 GET / POST 请求" });

  let body = {};
  try { body = await req.json(); } catch (e) { return json(400, { error: "请求体不是合法 JSON" }); }

  // 管理员（owner）：投稿免审、直接发布；查重与当日配额一并对管理员放开
  const isOwner = !!(profile && profile.role === "owner");

  // ---------- 独立 AI 初审：投稿成功后再发一次（短请求，超时也只影响这一步） ----------
  if (body.action === "ai-review") {
    const pid = Number(body.id) || 0;
    if (!pid) return json(400, { error: "缺少稿件编号" });
    const q = SUPABASE_URL + "/rest/v1/papers?id=eq." + pid +
      "&select=id,title,url,summary,category,content,keywords,status,ai_status" +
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
      { title: paper.title, url: paper.url, summary: paper.summary, category: paper.category, content: paper.content, keywords: paper.keywords },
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

  // ---------- 作者修改稿 AI 预审（2027-01-01 第三十六轮）：只给管理员出「建议通过 / 建议先改」 ----------
  if (body.action === "revision-ai-review") {
    const rvid = Number(body.revision_id || body.id) || 0;
    if (!rvid) return json(400, { error: "缺少修改稿标识" });
    const rvUp = await fetch(
      SUPABASE_URL + "/rest/v1/paper_revisions?id=eq." + rvid +
      "&select=id,paper_id,title,url,summary,category,content,keywords,status,ai_status,ai_score,ai_feedback",
      { headers: sbHeaders() }
    );
    const rvRows = rvUp.ok ? await rvUp.json().catch(() => []) : [];
    const rev = Array.isArray(rvRows) ? rvRows[0] : null;
    if (!rev) return json(404, { error: "修改稿不存在" });
    // 归属校验：修改稿所属稿件必须是当前用户自己的（管理员也放行）
    if (!isOwner) {
      const ownUp = await fetch(
        SUPABASE_URL + "/rest/v1/papers?id=eq." + rev.paper_id + "&author_id=eq." + user.id + "&select=id",
        { headers: sbHeaders() }
      );
      const ownRows = ownUp.ok ? await ownUp.json().catch(() => []) : [];
      if (!Array.isArray(ownRows) || !ownRows.length) return json(404, { error: "修改稿不存在或不属于当前账号" });
    }
    if (rev.status !== "pending") return json(400, { error: "该修改稿已审核处理，无需预审" });

    await fetch(SUPABASE_URL + "/rest/v1/paper_revisions?id=eq." + rvid, {
      method: "PATCH", headers: sbHeaders(),
      body: JSON.stringify({ ai_status: "reviewing" })
    });
    const review = await aiRevisionReview(
      { title: rev.title, url: rev.url, summary: rev.summary, category: rev.category, content: rev.content, keywords: rev.keywords },
      { timeoutMs: 7000 }
    );
    let patch;
    if (review) {
      patch = review.pass
        ? { ai_status: "approved", ai_score: review.score, ai_feedback: review.reason || "" }
        : { ai_status: "rejected", ai_score: review.score, ai_feedback: review.reason || "" };
    } else {
      patch = { ai_status: "skipped", ai_feedback: "AI 预审未完成（超时或暂不可用），请管理员人工审读" };
    }
    const patched = await fetch(SUPABASE_URL + "/rest/v1/paper_revisions?id=eq." + rvid, {
      method: "PATCH", headers: sbHeaders(), body: JSON.stringify(patch)
    });
    if (!patched.ok) {
      const data = await patched.json().catch(() => ({}));
      return json(patched.status, { error: "AI 预审结论回写失败", detail: data });
    }
    return json(200, {
      ok: true, message: review ? "AI 预审已完成" : "AI 预审未完成，已转人工", ai: patch,
      recommend: review ? (review.pass ? "pass" : "revise") : "manual"
    });
  }

  // ---------- 站内通知：标记已读（单条 / 全部） ----------
  if (body.action === "notif-read") {
    const nid = Number(body.id) || 0;
    const nowIso = new Date().toISOString();
    let q = SUPABASE_URL + "/rest/v1/paper_notifications?user_id=eq." + user.id + "&read_at=is.null";
    if (!body.all) {
      if (!nid) return json(400, { error: "缺少通知标识" });
      q += "&id=eq." + nid;
    }
    const up = await fetch(q, {
      method: "PATCH", headers: sbHeaders({ Prefer: "return=representation" }),
      body: JSON.stringify({ read_at: nowIso })
    });
    if (!up.ok) {
      const data = await up.json().catch(() => ({}));
      return json(up.status, { error: "标记已读失败", detail: data });
    }
    const rows = await up.json().catch(() => []);
    return json(200, { ok: true, updated: Array.isArray(rows) ? rows.length : 0, message: body.all ? "已全部标为已读" : "已标为已读" });
  }

  const F = parseFields(body, profile);
  let title = F.title, url = F.url;
  const summary = F.summary, category = F.category, org = F.org, contact = F.contact;
  const authorName = F.authorName, keywords = F.keywords, refs = F.refs, remarks = F.remarks, project_desc = F.project_desc;
  let fullText = F.content;

  const draftIdIn = Number(body.draft_id) || 0;
  const wantDraft = !!body.draft && !body.publish;

  // ---------- 草稿：删除 ----------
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

  // ---------- 草稿：保存 / 更新（不查重、不计配额、不跑 AI 初审） ----------
  if (wantDraft) {
    if (url && !/^https?:\/\//i.test(url)) return json(400, { error: "链接需以 http(s):// 开头" });
    if (!fullText && !url) return json(400, { error: "草稿至少要有正文或链接" });
    const dTitle = title || inferTitle(fullText) || (url ? ("链接草稿：" + url.replace(/^https?:\/\//, "").slice(0, 50)) : "（未命名草稿）");
    const rec = {
      title: dTitle, url, summary, category, org, contact, keywords, refs, remarks, project_desc,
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

  // ---------- 作者修改自己的稿件（action: revise） ----------
  if (body.action === "revise") {
    const id = Number(body.id) || 0;
    if (!id) return json(400, { error: "缺少稿件编号" });
    const own = await fetch(
      SUPABASE_URL + "/rest/v1/papers?id=eq." + id + "&author_id=eq." + user.id + "&select=id,status",
      { headers: sbHeaders() }
    );
    const ownRows = own.ok ? await own.json().catch(() => []) : [];
    const cur = Array.isArray(ownRows) ? ownRows[0] : null;
    if (!cur) return json(404, { error: "稿件不存在或不属于当前账号" });
    if (cur.status === "draft") return json(400, { error: "草稿请用「继续编辑」保存，不走修改稿" });
    if (url && !/^https?:\/\//i.test(url)) return json(400, { error: "链接需以 http(s):// 开头（也可留空）" });
    if (!title) return json(400, { error: "请填写题目" });
    if (!summary) return json(400, { error: "请填写摘要" });
    if (!fullText) return json(400, { error: "请填写正文" });

    const now = new Date().toISOString();
    const fields = { title, url, category, summary, keywords, content: fullText.slice(0, 120000), refs, remarks, project_desc, author_name: authorName };

    // 管理员（owner）：直接改原条目，免审
    if (isOwner) {
      const upd = await fetch(SUPABASE_URL + "/rest/v1/papers?id=eq." + id, {
        method: "PATCH", headers: sbHeaders({ Prefer: "return=representation" }),
        body: JSON.stringify({ ...fields, updated_at: now })
      });
      if (!upd.ok) {
        const data = await upd.json().catch(() => ({}));
        return json(upd.status, { error: "保存修改失败", detail: data });
      }
      return json(200, { ok: true, direct: true, message: "已保存并直接上线（管理员免审）。", paper: { id, status: cur.status } });
    }

    // 尚未上线过（待审 / 已驳回）：直接改原条目并重新排队
    if (cur.status !== "approved") {
      const upd = await fetch(SUPABASE_URL + "/rest/v1/papers?id=eq." + id, {
        method: "PATCH", headers: sbHeaders({ Prefer: "return=representation" }),
        body: JSON.stringify({ ...fields, status: "pending", ai_status: null, ai_feedback: "", reviewer: null, reviewed_at: null, updated_at: now })
      });
      if (!upd.ok) {
        const data = await upd.json().catch(() => ({}));
        return json(upd.status, { error: "保存修改失败", detail: data });
      }
      return json(200, { ok: true, need_ai: true, message: "已更新并重新提交审核，审核通过后公开。", paper: { id, status: "pending" } });
    }

    // 已上线：写入修改稿审核队列（旧版继续公开，管理员通过后覆盖上线）
    const revRec = { paper_id: id, ...fields, status: "pending", feedback: "", reviewer: null, reviewed_at: null, created_at: now, ai_status: null, ai_score: null, ai_feedback: "" };
    const exUp = await fetch(
      SUPABASE_URL + "/rest/v1/paper_revisions?paper_id=eq." + id + "&status=eq.pending&select=id&order=created_at.desc",
      { headers: sbHeaders() }
    );
    const exRows = exUp.ok ? await exUp.json().catch(() => []) : [];
    let saved;
    if (Array.isArray(exRows) && exRows.length) {
      // 已有一份待审修改稿：直接用本次提交覆盖它（保持「同一稿件同时只有一份待审修改稿」）
      saved = await fetch(SUPABASE_URL + "/rest/v1/paper_revisions?id=eq." + exRows[0].id, {
        method: "PATCH", headers: sbHeaders({ Prefer: "return=representation" }), body: JSON.stringify(revRec)
      });
    } else {
      saved = await fetch(SUPABASE_URL + "/rest/v1/paper_revisions", {
        method: "POST", headers: sbHeaders({ Prefer: "return=representation" }), body: JSON.stringify(revRec)
      });
    }
    if (!saved.ok) {
      const data = await saved.json().catch(() => ({}));
      return json(saved.status, { error: "修改稿提交失败", detail: data });
    }
    const sdata = await saved.json().catch(() => []);
    const srow = Array.isArray(sdata) ? sdata[0] : sdata;
    const revisionId = (srow && srow.id) || (Array.isArray(exRows) && exRows[0] && exRows[0].id) || 0;
    return json(200, {
      ok: true, revision: true, revision_id: revisionId, need_revision_ai: !!revisionId,
      message: "修改稿已提交审稿；管理员审核通过后覆盖旧版上线（审核期间旧版照常显示）。AI 预审正在给出编辑建议。",
      paper: { id, status: "approved" }
    });
  }

  // ---------- 新投稿 ----------
  if (url && !/^https?:\/\//i.test(url)) return json(400, { error: "链接需以 http(s):// 开头" });
  if (url) {
    try { if (!new URL(url).hostname) throw new Error("bad"); } catch (e) { return json(400, { error: "链接格式不正确" }); }
  }
  if (!fullText && url) {
    const grabbed = await grabArticle(url);
    if (grabbed && grabbed.text) { fullText = grabbed.text; if (!title && grabbed.title) title = grabbed.title; }
  }
  if (!fullText) return json(400, { error: "请填写正文：可整篇粘贴 / 导入 txt，或填链接后点「读取正文」" });
  if (!title) title = inferTitle(fullText);
  if (!title) return json(400, { error: "请填写题目" });
  if (!summary) return json(400, { error: "请填写摘要" });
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

  // 写库：管理员免审直接公开（带发布时间）；教师 / 学生写入待人工复核
  const now = new Date().toISOString();
  const record = {
    title, url, summary, category, org, contact, keywords, refs, remarks, project_desc,
    content: fullText.slice(0, 120000),
    author_id: user.id,
    author_name: authorName,
    status: isOwner ? "approved" : "pending",
    ai_status: isOwner ? "approved" : null,
    sort: 0,
    published_at: isOwner ? now : null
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
