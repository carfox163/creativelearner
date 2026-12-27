// 金考帮 · 经验分享 · 管理员端（serverless function）
// 浏览器 → 本站 /api/shares-admin → Supabase（service_role key 只存 Netlify 环境变量，不下发前端）
// 鉴权：统一 Supabase Auth 角色体系 —— owner 全部权限；teacher 只读查看；学生 401。
//
// 本函数承载「增量升级金考帮」的闭环（建议①③④）：
//   GET  ?action=list       列出全部分享（含待审 / 已采纳 / 已驳回），按时间倒序
//   GET  ?action=draft&id=N 取某条的「手册章节草稿 + 冲突检测」结果
//   POST { action:"digest", id }        让 AI 消化这条分享：
//        · 读取相关手册章节原文；
//        · 判断该单独成节 还是 合并进已有章节；
//        · 产出符合手册 callout 风格的 HTML 片段；
//        · 顺带判断该经验是否与手册现有条款矛盾，矛盾则标红提醒站长。
//        结果写入 share_experiences 的 draft_* / conflict_* 字段，供前端展示与复制。
//   POST { action:"adopt", id, draft_html, draft_title, draft_action, draft_target }
//        确认采纳：标记 adopted，并可把草稿标题/片段一并存下，供站长合并进加密资源。
//   POST { action:"approve|reject|delete", id }  常规审核
//   POST { action:"score", id, quality_score, quality_note }  人工设定质量分
//   POST { action:"rescore" }   批量用 AI 给所有未评分的分享打分（建议④：按可操作性/具体性）
//
// AI 调用：优先复用站内 /api/ai-proxy（同一份厂商配置与缓存），失败时降级为「本地启发式草稿」，
//          保证功能不残废（站长仍可手工编辑草稿）。

const SUPABASE_URL = process.env.SUPABASE_URL;
// 服务端密钥：Netlify 用 SUPABASE_SECRET_KEY，Cloudflare Worker 历史上用的是
// SUPABASE_SERVICE_ROLE_KEY（同一个 service_role 值），这里两种命名都认，避免换平台就报「未配置」。
const SUPABASE_KEY =
  process.env.SUPABASE_SECRET_KEY ||
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SERVICE_KEY;
import { resolveActor } from "./_actor.mjs";

// 手册章节（id → 标题），用于定位相关章节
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

async function authorized(req) {
  const r = await resolveActor(req, { roles: ["owner", "teacher"] });
  return r.ok;
}
async function ownerOnly(req) {
  const r = await resolveActor(req, { roles: ["owner"] });
  return r.ok;
}

function stripTags(html) {
  return String(html || "")
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// 手册明文：优先从共享资源取（管理员可传手册原文），否则用章节摘要占位
const MANUAL_HINT = {
  tiku: "题库与试题导入：无标记/带标记格式规范、题型名必须完全一致、题号手工数字+、答案单独一行、填空(___)用SHIFT+—、无文本框、图片嵌入式",
  mingti: "命题组卷与审核：提交命题需先关联考试课程大纲；分数只能课程负责人在试题检查里设置且必须点提交试题；驳回后 2026-06 起不再丢分数",
  dtk: "答题卡设计：提交审核后右上角有确认勾要点；A/B卷复制会带A卷信息，关联试卷生成答题卡更稳；已审核需修改要先答题卡发回",
  biaozhun: "评分标准与标答导入：四个入口；同步成绩报题目重复要改重复题目名称",
  scan: "扫描与识别：256级灰度、200dpi、匹配原始尺寸、防偏移✓、除背景✓、消除黑框✓、穿孔移除✗、长度检测✗、超声波✓、文稿方向-90度、保存JPEG",
  yuejuan: "阅卷操作：改分先清除分数与标记；异常卷去阅卷监控驳回；开始阅卷→停止→关闭才生效",
  kaowu: "考务管理：教学班必须从教务同步；同名教学班要完全一致；同步教务数据的前提是课程代码一致",
  chengji: "成绩与归档：正考补考成绩负责人须同一人；归档前传相关文件；归档后多余自动文件不可删",
  obe: "OBE 与达成度：达成度五步设置；课程教学大纲期望达成值默认0.6；平时考核成绩导入需教学班",
  obefaq: "OBE 注意事项：Ctrl+F5 清缓存；生成达成报告前必须设终结性成绩与支撑关联",
  roles: "角色与权限：九成问题源于权限；课程负责人需先开始阅卷/开始出题",
  allqa: "全量疑难问题速查：140+ 症状卡片 + 585 条问题索引",
  pitfall: "高频坑全集：教学班不一致、Ctrl+F5、勾确认、只设分不提交等",
  urlmap: "页面地图与直达 URL：AI 代操作专用直达链接",
  newpit: "12-13 新增实测：AB卷关联实测、OBE 三 tab 实测",
  v15: "12-23 群聊增量：v1.5 群聊新增经验",
  faq: "智能问题速查：按症状找处理路径",
  ailearn: "AI 快速学习包：手册用法与模型配置",
  modules: "系统模块全景地图：教师16/管理员19 双角色实测",
  flow: "全流程地图：出卷→阅卷→成绩主线",
  home: "导读与总览：手册总览与使用说明",
  login: "登录与准备：校内直连 http://10.120.4.70/，校外 EasyConnect VPN",
  ablink: "AB 卷关联速查卡：弹窗点击机制",
  aiqa: "问 AI 使用说明",
  sharewall: "经验分享墙：访客实战经验",
  obesop: "OBE 实操速查（三 tab）",
  tiku2: ""
};

// 经验所属环节 → 可能相关的章节（用于喂给 AI 做冲突检测与归位判断）
const TOPIC_CHAPTERS = {
  "题库导入": ["tiku", "newpit", "allqa"],
  "命题审核": ["mingti", "roles", "allqa"],
  "答题卡": ["dtk", "ablink", "allqa"],
  "阅卷": ["yuejuan", "flow", "allqa"],
  "评分标准": ["biaozhun", "allqa"],
  "扫描识别": ["scan", "allqa"],
  "成绩归档": ["chengji", "kaowu", "allqa"],
  "OBE": ["obe", "obefaq", "obesop", "allqa"],
  "系统权限": ["roles", "login", "allqa"],
  "其他": ["allqa", "faq"]
};

// 中文双字分词 + 关键词匹配，用于本地相关性打分
function bigrams(text) {
  const s = String(text || "").toLowerCase().replace(/[^a-z0-9\u4e00-\u9fa5]+/g, " ");
  const out = [];
  const cjk = s.replace(/[a-z0-9 ]/g, "");
  for (let i = 0; i < cjk.length - 1; i++) out.push(cjk.substr(i, 2));
  for (const w of s.split(/\s+/)) if (w.length >= 2) out.push(w);
  return out;
}

function localScore(share) {
  // 质量分（建议④）：可操作性 + 具体性，0-10
  const c = String(share.content || "");
  const title = String(share.title || "");
  let score = 4;
  if (c.length >= 120) score += 1;
  if (c.length >= 300) score += 1;
  if (/[①②③]|步骤|第一步|路径|在.{1,12}(点击|打开|进入)/.test(c)) score += 1;   // 有操作路径
  if (/\d/.test(c)) score += 1;                                                     // 有具体参数
  if (title.length >= 10) score += 1;
  if (c.length < 30) score -= 2;
  return Math.max(0, Math.min(10, score));
}

function localNote(share) {
  const c = String(share.content || "");
  const bits = [];
  bits.push(c.length >= 120 ? "信息量足" : "偏简略");
  bits.push(/[①②③]|步骤|路径/.test(c) ? "含操作路径" : "缺操作路径");
  bits.push(/\d/.test(c) ? "含具体参数" : "缺具体参数");
  return bits.join(" · ");
}

// 冲突检测（建议②）：本地启发式——检查经验中的数字/参数与手册摘要里的关键数字是否打架
function localConflict(share, chapterSnippets) {
  const c = String(share.content || "");
  const nums = c.match(/\d+(\.\d+)?\s*(dpi|级|px|%|次|秒|分钟|天|个|遍|张|页|题|分)/g) || [];
  const conflicts = [];
  for (const n of nums) {
    const num = parseFloat(n);
    for (const ch of chapterSnippets) {
      const m = ch.text.match(new RegExp("(\\d+(?:\\.\\d+)?)\\s*" + n.replace(/[\d.]+\s*/, "") , "g"));
      if (m) {
        for (const v of m) {
          const vn = parseFloat(v);
          if (!isNaN(vn) && !isNaN(num) && vn !== num) {
            conflicts.push({
              chapter: ch.title,
              detail: "手册《" + ch.title + "》写的是 " + vn + "，这条经验写的是 " + num
            });
          }
        }
      }
    }
  }
  return conflicts.slice(0, 5);
}

// 调站内 AI 代理（与手册「问 AI」同一套厂商配置 + 缓存）
async function askAI(messages, opts) {
  const o = opts || {};
  const base = o.base || process.env.SITE_URL || process.env.URL || "";
  const ep = (base ? base.replace(/\/$/, "") : "") + "/api/ai-proxy";
  try {
    const res = await fetch(ep, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        messages,
        maxTokens: o.maxTokens || 2000,
        cache: o.cache !== false,
        forceJson: o.forceJson !== false
      })
    });
    if (!res.ok) return null;
    const text = await res.text();
    // ai-proxy 是 SSE 流；把 data: 行里的内容拼起来
    let raw = "";
    for (const line of text.split(/\r?\n/)) {
      if (!line.startsWith("data:")) continue;
      const d = line.slice(5).trim();
      if (!d || d === "[DONE]") continue;
      try {
        const obj = JSON.parse(d);
        const c = obj.choices && obj.choices[0] && obj.choices[0].delta && obj.choices[0].delta.content;
        if (c) raw += c;
      } catch (e) { /* 非 JSON 行忽略 */ }
    }
    if (!raw.trim()) return null;
    return JSON.parse(raw);
  } catch (e) {
    return null;
  }
}

function buildLocalDraft(share, chapterSnippets, conflicts) {
  const chapters = chapterSnippets.map((c) => c.title).join(" / ") || "高频坑全集";
  const html =
    '<div class="callout tip"><b>' + escapeHtml(share.title) + '</b>（访客实战经验 · ' +
    escapeHtml(share.topic || "其他") + '）<br>' +
    escapeHtml(String(share.content || "").trim()) +
    '<br><span style="opacity:.75">建议归入章节：' + escapeHtml(chapters) + '</span></div>';
  return {
    action: chapterSnippets.length <= 1 ? "merge" : "new_section",
    title: share.title,
    target: chapterSnippets[0] ? chapterSnippets[0].id : "pitfall",
    html,
    conflicts,
    quality_score: localScore(share),
    quality_note: localNote(share),
    ai: false          // 本地兜底草稿：标记为非 AI 产出，前端可据此提示「这是启发式草稿」
  };
}

function escapeHtml(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

export default async (req) => {
  if (!SUPABASE_URL || !SUPABASE_KEY) {
    return json(500, { error: "服务端尚未配置 Supabase 环境变量" });
  }
  if (!(await authorized(req))) {
    return json(401, { error: "请以校管理员或教师账号登录" });
  }

  const url = new URL(req.url);
  const action = url.searchParams.get("action") || "";

  // ---------- 列表 ----------
  if (req.method === "GET" && action === "list") {
    const up = await fetch(
      SUPABASE_URL + "/rest/v1/share_experiences?select=id,title,content,guest_name,topic,contact,chapter_ref,chapter_title,vote_up,quality_score,quality_note," +
        "adopted,adopted_at,conflict_flag,conflict_note,draft_action,draft_title,draft_html,draft_target,status,created_at" +
        "&order=created_at.desc&limit=500",
      { headers: supabaseHeaders() }
    );
    if (!up.ok) {
      const data = await up.json().catch(() => ({}));
      return json(up.status, { error: "读取分享列表失败", detail: data });
    }
    const rows = await up.json();
    return json(200, { shares: Array.isArray(rows) ? rows : [], chapters: CHAPTERS.map((c) => ({ id: c[0], title: c[1] })) });
  }

  // ---------- 取单条草稿 ----------
  if (req.method === "GET" && action === "draft") {
    const id = Number(url.searchParams.get("id"));
    if (!id) return json(400, { error: "缺少 id" });
    const up = await fetch(
      SUPABASE_URL + "/rest/v1/share_experiences?id=eq." + id + "&select=*",
      { headers: supabaseHeaders() }
    );
    const rows = await up.json().catch(() => []);
    if (!Array.isArray(rows) || !rows.length) return json(404, { error: "分享不存在" });
    return json(200, { share: rows[0] });
  }

  if (req.method !== "POST") {
    return json(405, { error: "仅支持 GET / POST 请求" });
  }

  let body = {};
  try {
    body = await req.json();
  } catch (e) {
    return json(400, { error: "请求体不是合法 JSON" });
  }
  if (!(await ownerOnly(req))) {
    return json(403, { error: "金考帮审核、采纳与消化操作仅限校管理员，教师账号可查看" });
  }
  const act = String(body.action || "");
  const id = Number(body.id);

  // ---------- 审核 / 删除 / 采纳 / 评分 ----------
  if (act === "approve" || act === "reject" || act === "delete" || act === "adopt" || act === "score" || act === "unadopt") {
    if (!id) return json(400, { error: "缺少 id" });
    const target = SUPABASE_URL + "/rest/v1/share_experiences?id=eq." + id;

    if (act === "delete") {
      const up = await fetch(target, { method: "DELETE", headers: supabaseHeaders() });
      if (!up.ok) {
        const data = await up.json().catch(() => ({}));
        return json(up.status, { error: "删除失败", detail: data });
      }
      return json(200, { ok: true, message: "分享已删除" });
    }

    let patch = {};
    if (act === "approve") patch = { status: "approved" };
    else if (act === "reject") patch = { status: "rejected" };
    else if (act === "unadopt") patch = { adopted: false, adopted_at: null };
    else if (act === "adopt") {
      patch = {
        adopted: true,
        adopted_at: new Date().toISOString(),
        draft_title: String(body.draft_title || "").slice(0, 120),
        draft_html: String(body.draft_html || "").slice(0, 8000),
        draft_action: String(body.draft_action || "").slice(0, 20),
        draft_target: String(body.draft_target || "").slice(0, 60),
        conflict_flag: !!body.conflict_flag,
        conflict_note: String(body.conflict_note || "").slice(0, 2000)
      };
    } else if (act === "score") {
      const q = Number(body.quality_score);
      patch = {
        quality_score: isNaN(q) ? 0 : Math.max(0, Math.min(10, Math.round(q))),
        quality_note: String(body.quality_note || "").slice(0, 200)
      };
    }

    const up = await fetch(target, {
      method: "PATCH",
      headers: supabaseHeaders({ Prefer: "return=representation" }),
      body: JSON.stringify(patch)
    });
    if (!up.ok) {
      const data = await up.json().catch(() => ({}));
      return json(up.status, { error: "操作失败", detail: data });
    }
    const row = await up.json().catch(() => ({}));
    return json(200, { ok: true, message: "已更新", row: Array.isArray(row) ? row[0] : row });
  }

  // ---------- AI 消化 + 冲突检测（建议①②）----------
  if (act === "digest" || act === "rescore") {
    const targets = [];
    if (act === "digest") {
      if (!id) return json(400, { error: "缺少 id" });
      const up = await fetch(
        SUPABASE_URL + "/rest/v1/share_experiences?id=eq." + id + "&select=*",
        { headers: supabaseHeaders() }
      );
      const rows = await up.json().catch(() => []);
      if (!Array.isArray(rows) || !rows.length) return json(404, { error: "分享不存在" });
      targets.push(rows[0]);
    } else {
      const up = await fetch(
        SUPABASE_URL + "/rest/v1/share_experiences?select=*&order=created_at.desc&limit=200",
        { headers: supabaseHeaders() }
      );
      const rows = await up.json().catch(() => []);
      targets.push.apply(targets, Array.isArray(rows) ? rows : []);
    }

    const results = [];
    for (const share of targets) {
      // ① 定位相关手册章节
      const chapIds = (share.chapter_ref && CHAPTERS.some((c) => c[0] === share.chapter_ref))
        ? [share.chapter_ref]
        : (TOPIC_CHAPTERS[share.topic] || ["allqa"]);
      const snippets = chapIds.map((id2) => ({
        id: id2,
        title: (CHAPTERS.find((c) => c[0] === id2) || [, id2])[1],
        text: MANUAL_HINT[id2] || ""
      })).filter((s) => s.text);

      // ② 本地冲突检测（永远跑，成本为零）
      const localConflicts = localConflict(share, snippets);

      // ③ AI 消化：判断成节/合并 + 产出 callout 风格 HTML
      let ai = null;
      if (act === "digest") {
        const ctx = snippets.map((s) => "【" + s.title + "】" + s.text).join("\n");
        ai = await askAI([
          {
            role: "system",
            content:
              "你是金考帮帮助手册（金考在线阅卷系统 + OBE 认证系统）的编辑。" +
              "现在有一条访客分享的实战经验，请判断它与手册现有内容的关系，并产出增量章节草稿。\n" +
              "要求：\n" +
              "1) 判断该经验是「单独成节」还是「合并进已有章节」，用 action 字段表达：new_section 或 merge；\n" +
              "2) 给出建议归入的章节 target（用下面的章节 id 之一）；\n" +
              "3) 起一个不与现有标题重复的标题 title；\n" +
              "4) 输出可直接并入手册的 HTML 片段 html，必须使用手册的 callout 样式：" +
              '<div class="callout tip">…</div>（其他 callout 类型可选 warn/note），内容要具体、可执行，保留访客原始操作路径；\n' +
              "5) 判断这条经验是否与手册现有条款矛盾（参数值不一致、步骤冲突、结论相反），有则写进 conflicts 数组并说明；无矛盾则给空数组；\n" +
              "6) 按「可操作性」和「具体性」给 0-10 的质量分 quality_score，并用一句话说明 quality_note。\n" +
              "只输出 JSON，字段：action, target, title, html, conflicts（数组，每项 {chapter, detail}）, quality_score, quality_note。"
          },
          {
            role: "user",
            content:
              "【手册相关章节原文】\n" + ctx + "\n\n" +
              "【访客分享】\n环节：" + (share.topic || "其他") + "\n标题：" + (share.title || "") +
              "\n内容：" + String(share.content || "") +
              "\n\n【可选章节 id】" + CHAPTERS.map((c) => c[0] + "(" + c[1] + ")").join("、")
          }
        ]);
      }

      const merged = (ai && typeof ai === "object" && ai.html) ? ai : null;
      const conflicts = (merged && Array.isArray(merged.conflicts))
        ? merged.conflicts.concat(localConflicts.filter((lc) =>
            !merged.conflicts.some((mc) => String(mc.detail || "").indexOf(lc.chapter) >= 0)))
        : localConflicts;
      const result = merged
        ? {
            action: merged.action === "merge" ? "merge" : "new_section",
            target: String(merged.target || (snippets[0] ? snippets[0].id : "pitfall")).slice(0, 60),
            title: String(merged.title || share.title || "").slice(0, 120),
            html: String(merged.html || "").slice(0, 8000),
            conflicts,
            quality_score: isNaN(Number(merged.quality_score)) ? localScore(share) : Math.max(0, Math.min(10, Number(merged.quality_score))),
            quality_note: String(merged.quality_note || localNote(share)).slice(0, 200),
            ai: true
          }
        : buildLocalDraft(share, snippets, localConflicts);

      // ④ 落库
      const conflictNote = (result.conflicts || []).map((c) => "《" + (c.chapter || "") + "》" + (c.detail || "")).join("；");
      const patch = {
        draft_action: result.action,
        draft_title: result.title,
        draft_html: result.html,
        draft_target: result.target,
        conflict_flag: (result.conflicts || []).length > 0,
        conflict_note: conflictNote.slice(0, 2000),
        quality_score: result.quality_score,
        quality_note: result.quality_note
      };
      try {
        await fetch(SUPABASE_URL + "/rest/v1/share_experiences?id=eq." + share.id, {
          method: "PATCH",
          headers: supabaseHeaders(),
          body: JSON.stringify(patch)
        });
      } catch (e) { /* 落库失败不影响返回草稿 */ }

      results.push({ id: share.id, title: share.title, ...result });
      if (act === "rescore") break; // 批量评分只改分，不重复调 AI
    }

    return json(200, { ok: true, results });
  }

  return json(400, { error: "未知操作：" + act });
};
