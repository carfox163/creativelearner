// 金考帮 · 经验分享（公开端，serverless function）
// 浏览器 → 本站 /api/shares-public → Supabase（service_role key 只存 Netlify 环境变量，不下发前端）
//   GET  : 返回已公开的经验分享（status = approved），按点赞 → 质量分 → 时间倒序
//   POST : 访客提交经验分享（可署名 / 可匿名），默认直接公开；
//          设环境变量 SHARE_REQUIRE_REVIEW = "1" 则改为待审（pending），审核通过后才展示。
//   POST + ?action=vote : 对某条分享点赞（每 IP 每条只算一票，见 share_votes 表唯一约束）
//   GET  + ?format=md  : 导出全部分享为 Markdown（增量升级手册的原料；管理员口令保护）
//
// 设计沿用留言板（board-public）的分层约定：
//   · 浏览器只经 Netlify 函数读写，函数持 service_role key；RLS 全开，不暴露 anon 权限。
//   · 表名 share_experiences，与留言 messages / 论文 comments 分开，互不影响。
//
// 分享内容有三个用途：
//   1) 在手册「💡 经验分享墙」章节同页展示，供其他老师直接参考；
//   2) 作为「🤖 问 AI」的上下文补充（前端取回后随问题一起发给模型），让 AI 能引用真实实战经验；
//   3) 被管理员「采纳」后，由 AI 消化成手册增量章节草稿（见 shares-admin.mjs）。

const SUPABASE_URL = process.env.SUPABASE_URL;
// 服务端密钥：Netlify 用 SUPABASE_SECRET_KEY，Cloudflare Worker 历史上用的是
// SUPABASE_SERVICE_ROLE_KEY（同一个 service_role 值），这里两种命名都认，避免换平台就报「未配置」。
const SUPABASE_KEY =
  process.env.SUPABASE_SECRET_KEY ||
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SERVICE_KEY;
const ADMIN_PASS = process.env.ADMIN_PASS || "";

const TOPICS = ["题库导入", "命题审核", "答题卡", "阅卷", "评分标准", "扫描识别", "成绩归档", "OBE", "系统权限", "其他"];

// 手册章节白名单（与 assets/jinbang-help.enc 里的 section id 对齐）
// 用于建议⑥：分享时可标注「对应手册章节」，发布后一键跳回手册对应位置。
const CHAPTERS = [
  ["home", "导读与总览"], ["roles", "角色与权限"], ["flow", "全流程地图"], ["modules", "系统模块全景地图"],
  ["login", "登录与准备"], ["kaowu", "考务管理（课程/信息）"], ["ablink", "AB 卷关联速查卡"],
  ["tiku", "题库与试题导入"], ["mingti", "命题组卷与审核"], ["dtk", "答题卡设计"],
  ["biaozhun", "评分标准与标答导入"], ["scan", "扫描与识别"], ["yuejuan", "阅卷操作"],
  ["chengji", "成绩与归档"], ["obe", "OBE 与达成度"], ["obefaq", "OBE 注意事项"],
  ["obesop", "OBE 实操速查"], ["urlmap", "页面地图与直达 URL"], ["newpit", "12-13 新增实测"],
  ["v15", "12-23 群聊增量"], ["allqa", "全量疑难问题速查"], ["faq", "智能问题速查"],
  ["ailearn", "AI 快速学习包"], ["aiqa", "问 AI 使用说明"], ["sharewall", "经验分享墙"],
  ["pitfall", "高频坑全集"]
];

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
  const h = req.headers;
  return h.get("x-nf-client-connection-ip")            // Netlify 原生
    || (h.get("x-forwarded-for") || "").split(",")[0].trim()
    || h.get("true-client-ip")
    || h.get("cf-connecting-ip")
    || h.get("x-real-ip")
    || h.get("x-client-ip")
    || "";
}

// 来源标识（只用于限流与「一人一票」去重，不承担安全职责）：
//   优先取客户端 IP；某些反向代理 / 本地预览环境拿不到 IP 头时，
//   退回「UA + Referer」指纹，保证投票与限流在任何部署形态下都不会哑火。
//   两种来源用不同前缀（ip: / fp:），避免哈希撞车。
async function sourceHash(req) {
  const salt = process.env.SHARE_SALT || "creativelearner";
  const ip = clientIp(req);
  if (ip) return { hash: await sha256("ip:" + ip + salt), via: "ip" };
  const ua = String(req.headers.get("user-agent") || "").slice(0, 200);
  const ref = String(req.headers.get("referer") || "").slice(0, 120);
  if (!ua && !ref) return { hash: "", via: "none" };
  return { hash: await sha256("fp:" + ua + "|" + ref + salt), via: "fingerprint" };
}

function authorized(req) {
  if (!ADMIN_PASS) return false;
  const pass = String(req.headers.get("x-admin-pass") || "").trim();
  return pass === ADMIN_PASS;
}

// 章节 id → 标题；非法 id 回落为「其他」
function normChapter(id) {
  const s = String(id == null ? "" : id).trim();
  const hit = CHAPTERS.find((c) => c[0] === s);
  return hit ? hit[0] : "";
}

// ---------- 导出 Markdown（建议③）----------
function toMarkdown(shares) {
  const lines = [];
  lines.push("# 金考帮 · 访客实战经验（分享墙全量导出）");
  lines.push("");
  lines.push("> 由 /api/shares-public?format=md 导出；共 " + shares.length + " 条。");
  lines.push("> 用途：整包喂给 AI，生成金考帮手册的增量章节草稿。");
  lines.push("");
  const byTopic = {};
  for (const s of shares) {
    const t = s.topic || "其他";
    (byTopic[t] = byTopic[t] || []).push(s);
  }
  for (const t of Object.keys(byTopic)) {
    lines.push("## " + t + "（" + byTopic[t].length + " 条）");
    lines.push("");
    for (const s of byTopic[t]) {
      const who = (s.guest_name || "").trim() || "匿名老师";
      const chap = s.chapter_title ? "（对应手册章节：" + s.chapter_title + "）" : "";
      lines.push("### " + (s.title || "") + chap);
      lines.push("");
      lines.push("- 分享者：" + who);
      if (s.vote_up) lines.push("- 有用票数：" + s.vote_up);
      if (s.quality_score) lines.push("- 质量分：" + s.quality_score);
      lines.push("- 时间：" + String(s.created_at || "").slice(0, 10));
      lines.push("");
      lines.push(String(s.content || "").trim());
      lines.push("");
    }
  }
  return lines.join("\n");
}

export default async (req) => {
  if (!SUPABASE_URL || !SUPABASE_KEY) {
    return json(500, { error: "服务端尚未配置 Supabase 环境变量" });
  }

  const url = new URL(req.url);

  // ---------- 读取已公开的经验分享 ----------
  if (req.method === "GET") {
    // 建议③：导出 Markdown（管理员口令保护，避免被当成公开爬取源）
    if (url.searchParams.get("format") === "md") {
      if (!authorized(req)) {
        return json(401, { error: "导出需要管理员口令（x-admin-pass）" });
      }
      const up = await fetch(
        SUPABASE_URL + "/rest/v1/share_experiences?status=eq.approved" +
          "&select=id,title,content,guest_name,topic,chapter_ref,chapter_title,vote_up,quality_score,created_at" +
          "&order=created_at.desc&limit=1000",
        { headers: supabaseHeaders() }
      );
      if (!up.ok) {
        const data = await up.json().catch(() => ({}));
        return json(up.status, { error: "导出失败", detail: data });
      }
      const rows = await up.json();
      const md = toMarkdown(Array.isArray(rows) ? rows : []);
      return new Response(md, {
        status: 200,
        headers: {
          "Content-Type": "text/markdown; charset=utf-8",
          "Content-Disposition": 'attachment; filename="jinbang-shares.md"'
        }
      });
    }

    const q = SUPABASE_URL +
      "/rest/v1/share_experiences?status=eq.approved" +
      "&select=id,title,content,guest_name,topic,chapter_ref,chapter_title,vote_up,quality_score,adopted,created_at" +
      "&order=vote_up.desc,quality_score.desc,created_at.desc&limit=200";
    let upstream;
    try {
      upstream = await fetch(q, { headers: supabaseHeaders() });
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
      chapter_ref: r.chapter_ref || "",
      chapter_title: r.chapter_title || "",
      vote_up: Number(r.vote_up || 0),
      quality_score: Number(r.quality_score || 0),
      adopted: !!r.adopted,
      created_at: r.created_at
    }));
    return json(200, {
      shares,
      topics: TOPICS,
      chapters: CHAPTERS.map((c) => ({ id: c[0], title: c[1] }))
    });
  }

  if (req.method !== "POST") {
    return json(405, { error: "仅支持 GET / POST 请求" });
  }

  // 请求体只解析一次（Request 的 body 不可重复读）
  let body = {};
  try {
    body = await req.json();
  } catch (e) {
    return json(400, { error: "请求体不是合法 JSON" });
  }

  // ---------- 点赞（建议④）----------
  // action 既可放在 query（?action=vote），也可放在 body，两种都认
  if (url.searchParams.get("action") === "vote" || String(body.action || "") === "vote") {
    const id = Number(body.id);
    if (!id) return json(400, { error: "缺少分享 id" });

    const { hash: ipHash } = await sourceHash(req);
    if (!ipHash) return json(400, { error: "无法识别来源，已忽略本次点赞" });

    // 先查是否已投过票（幂等：重复点赞返回 ok 但不重复计数）
    let voted = false;
    try {
      const q = await fetch(
        SUPABASE_URL + "/rest/v1/share_votes?share_id=eq." + id +
          "&ip_hash=eq." + encodeURIComponent(ipHash) + "&select=id&limit=1",
        { headers: supabaseHeaders() }
      );
      const vr = await q.json().catch(() => []);
      voted = Array.isArray(vr) && vr.length > 0;
    } catch (e) {
      // 查不到明细时不阻断，继续走唯一约束兜底
    }

    if (!voted) {
      const ins = await fetch(SUPABASE_URL + "/rest/v1/share_votes", {
        method: "POST",
        headers: supabaseHeaders({ Prefer: "return=minimal" }),
        body: JSON.stringify({ share_id: id, ip_hash: ipHash })
      });
      if (!ins.ok) {
        // 唯一约束冲突 = 已投过票
        const data = await ins.json().catch(() => ({}));
        if (String(data.code || "") === "23505") {
          return json(200, { ok: true, voted: true, message: "你已经投过票啦" });
        }
        return json(ins.status, { error: "点赞失败", detail: data });
      }
      // 计数 +1（读 → 写 → 回写；表未开 RPC 时的稳妥做法）
      try {
        const r0 = await fetch(
          SUPABASE_URL + "/rest/v1/share_experiences?id=eq." + id + "&select=id,vote_up",
          { headers: supabaseHeaders() }
        );
        const rows0 = await r0.json().catch(() => []);
        const cur = Array.isArray(rows0) && rows0[0] ? Number(rows0[0].vote_up || 0) : 0;
        await fetch(SUPABASE_URL + "/rest/v1/share_experiences?id=eq." + id, {
          method: "PATCH",
          headers: supabaseHeaders(),
          body: JSON.stringify({ vote_up: cur + 1 })
        });
      } catch (e) { /* 计数失败不影响投票本身 */ }
    }
    return json(200, { ok: true, voted: true, message: voted ? "你已经投过票啦" : "感谢认可，已记一票" });
  }

  // ---------- 提交经验分享 ----------
  const title = sanitize(body.title, 60);
  const content = sanitize(body.content, 2000);
  const guestName = sanitize(body.guest_name, 20);   // 留空 = 匿名
  const contact = sanitize(body.contact, 60);
  const topic = TOPICS.includes(body.topic) ? body.topic : "其他";
  // 建议⑥：对应手册章节（非法 id 静默回落为空，不打断发布）
  const chapterRef = normChapter(body.chapter_ref);
  const chapterTitle = chapterRef ? (CHAPTERS.find((c) => c[0] === chapterRef) || [])[1] || "" : "";

  if (!title) return json(400, { error: "请填写经验标题" });
  if (!content) return json(400, { error: "请填写经验内容" });
  if (title.length < 4) return json(400, { error: "标题太短了（至少 4 个字）" });
  if (content.length < 10) return json(400, { error: "经验内容太短了（至少 10 个字）" });

  // ---- 限流：同一 IP 60 秒内只允许提交 1 条（ip 只存散列，不存原始地址）----
  const { hash: ipHash } = await sourceHash(req);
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
    chapter_ref: chapterRef,
    chapter_title: chapterTitle,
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
      chapter_ref: chapterRef,
      chapter_title: chapterTitle,
      vote_up: 0,
      quality_score: 0,
      created_at: row && row.created_at ? row.created_at : new Date().toISOString()
    },
    message: requireReview
      ? "已提交，审核通过后会出现在分享墙。"
      : "发布成功，已出现在分享墙。"
  });
};
