// 金考帮 · 群消息自动跟进（serverless function）
//
// 目的：把「每天人工导出 QQ 群记录 → 手工提炼 → 重新加密发布」这条链路，变成
//       「消息自动入池 → AI 批量消化 → 人工只审阅增量候选 → 运行时注入手册」。
//
// 三条通道共用一套数据：
//   ① 人工导出：把 QQ 导出的聊天记录文本 POST 到 ?action=ingest（source=manual）
//   ② 机器人推送：OneBot 11 兼容协议事件直接 POST 到 ?action=ingest（source=onebot）
//   ③ AI 消化：POST ?action=digest —— 读消息池 + 读手册章节，产出增量候选
//
// 接口：
//   GET  ?action=stats     消息池 / 候选池统计
//   GET  ?action=messages  消息池（分页，供前端预览）
//   GET  ?action=digests   增量候选列表（可按 status 过滤）
//   GET  ?action=export    导出 Markdown（增量候选 + 原始消息，站长老留底）
//   POST ?action=ingest    摄入消息（人工导出文本 或 OneBot 事件）
//   POST ?action=digest    AI 消化：消息池 → 增量候选（可指定 msg_ids）
//   POST ?action=adopt     采纳候选
//   POST ?action=reject    驳回候选
//   POST ?action=reset     清空消息池（重新导出时用）
//
// 鉴权：
//   · 统一角色鉴权：owner 全权限；teacher 只读查看；采集通道另用 x-ingest-key
//   · 但 ingest 允许 ingest_key 环境变量替代（给机器人推送用，避免把管理员口令写进机器人配置）
//   · 手册运行时注入走另一条独立通道 GET ?action=published（口令保护，见手册页）
//
// AI 调用：复用站内 /api/ai-proxy（同一份厂商配置 + 结果缓存），失败时降级为本地启发式，
//          保证流水线不因模型不可用而中断。

import crypto from "node:crypto";
import { resolveActor } from "./_actor.mjs";

const SUPABASE_URL = process.env.SUPABASE_URL;
// 服务端密钥：Netlify 用 SUPABASE_SECRET_KEY，Cloudflare Worker 历史上用的是
// SUPABASE_SERVICE_ROLE_KEY（同一个 service_role 值），这里两种命名都认，避免换平台就报「未配置」。
const SUPABASE_KEY =
  process.env.SUPABASE_SECRET_KEY ||
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SERVICE_KEY;
const INGEST_KEY = process.env.JB_INGEST_KEY || "";
// 令牌签名密钥独立配置；未配置时回退服务端 service_role 密钥，绝不再复用后台口令 ADMIN_PASS
const JB_SECRET = process.env.JB_TOKEN_SECRET || SUPABASE_KEY || "";

// 允许采集的群（逗号分隔）。留空 = 不限制。
const ALLOWED_GROUPS = (process.env.JB_ALLOWED_GROUPS || "")
  .split(",").map((s) => s.trim()).filter(Boolean);

// 手册章节（id → 标题），与 assets/jinbang-help.enc 里的 section id 对齐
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
const CHAPTER_MAP = Object.fromEntries(CHAPTERS);
const CHAPTER_IDS = CHAPTERS.map((c) => c[0]);

// 各章节关键条款摘要：供 AI 判断「新消息是否与现有条款矛盾」，也用于本地兜底比对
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
  obesop: "OBE 实操速查（三 tab）"
};

function json(status, obj) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" }
  });
}

function supabaseHeaders(extra) {
  return Object.assign({
    apikey: SUPABASE_KEY,
    Authorization: "Bearer " + SUPABASE_KEY,
    "Content-Type": "application/json",
    Prefer: "return=representation"
  }, extra || {});
}

function esc(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function normChapter(id) {
  const v = String(id || "").trim();
  return CHAPTER_IDS.indexOf(v) >= 0 ? v : "";
}

// ───────────────────────────── 鉴权 ─────────────────────────────
// 手册页的 passCheck 规则：去掉非字母后小写，含 "ilove" 且含 "creativelearner"
function toHalfPass(s) {
  return String(s == null ? "" : s)
    .replace(/[\uFF01-\uFF5E]/g, function (ch) { return String.fromCharCode(ch.charCodeAt(0) - 0xFEE0); })
    .replace(/\u3000/g, " ");
}
function normalizePass(s) {
  return toHalfPass(s).toLowerCase().replace(/[^a-z]/g, "");
}
function passLooksRight(s) {
  const n = normalizePass(s);
  return n.indexOf("ilove") >= 0 && n.indexOf("creativelearner") >= 0;
}

// 统一角色鉴权：owner 全权限，teacher 只读查看（与 GET ?action=targets 口径一致）
async function isAdmin(req) {
  const r = await resolveActor(req, { roles: ["owner", "teacher"] });
  return r.ok;
}
async function isOwner(req) {
  const r = await resolveActor(req, { roles: ["owner"] });
  return r.ok;
}
function hasIngestKey(req) {
  if (!INGEST_KEY) return false;
  return (req.headers.get("x-ingest-key") || "") === INGEST_KEY;
}
async function isIngestor(req) {
  return (await isAdmin(req)) || hasIngestKey(req);
}

// 手册令牌：用「服务端密钥」签发的无状态令牌。
//   token = HMAC(secret, "jb-increment|" + 时间档)
// 服务端只凭 secret 就能重算并验证，不需要保存口令，也不需要口令参与。
// 签发前提是口令校验通过（issueToken 内部先校验），因此拿到令牌即代表曾通过口令。
// 时间档 30 分钟一档，验证时容忍前后各一档，避免边界抖动。
function verifyToken(req) {
  const tok = req.headers.get("x-jb-token") || urlParam(req, "token");
  if (!tok) return false;
  const secret = JB_SECRET;
  if (!secret) return false;
  const now = Math.floor(Date.now() / 1000 / 1800);
  for (const d of [-1, 0, 1]) {
    const stamp = now + d;
    const cand = crypto.createHmac("sha256", secret).update("jb-increment|" + stamp).digest("hex");
    if (cand.length === tok.length &&
        crypto.timingSafeEqual(Buffer.from(cand), Buffer.from(tok))) return true;
  }
  return false;
}
function issueToken() {
  const secret = JB_SECRET;
  const stamp = Math.floor(Date.now() / 1000 / 1800);
  return crypto.createHmac("sha256", secret).update("jb-increment|" + stamp).digest("hex");
}
function urlParam(req, k) {
  try { return new URL(req.url).searchParams.get(k) || ""; } catch (e) { return ""; }
}

// ───────────────────────────── Supabase 访问 ─────────────────────────────
async function sb(path, opts) {
  const o = opts || {};
  const res = await fetch(SUPABASE_URL + "/rest/v1/" + path, {
    method: o.method || "GET",
    headers: supabaseHeaders(o.headers),
    body: o.body ? JSON.stringify(o.body) : undefined
  });
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch (e) { data = null; }
  return { status: res.status, ok: res.ok, data, text };
}

// ───────────────────────────── AI 调用 ─────────────────────────────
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
        maxTokens: o.maxTokens || 4000,
        cache: o.cache !== false,
        forceJson: o.forceJson !== false
      })
    });
    if (!res.ok) return null;
    const text = await res.text();
    let raw = "";
    for (const line of text.split(/\r?\n/)) {
      if (!line.startsWith("data:")) continue;
      const d = line.slice(5).trim();
      if (!d || d === "[DONE]") continue;
      try {
        const obj = JSON.parse(d);
        const c = obj.choices && obj.choices[0] && obj.choices[0].delta && obj.choices[0].delta.content;
        if (c) raw += c;
      } catch (e) { /* 忽略非 JSON 行 */ }
    }
    if (!raw.trim()) return null;
    return JSON.parse(raw);
  } catch (e) {
    return null;
  }
}

// ───────────────────────────── 消息解析：QQ Chat Exporter 导出文件 ─────────────────────────────
//
// 适配「QQ 聊天记录导出器」（Yosooiiii/qq-chat-exporter）导出的三种格式：
//   CSV（首选）：表头「时间,发送方,发送者,内容」。发送方=我/成员，发送者=群成员真实昵称。
//   TXT        ：每行「[YYYY-MM-DD HH:MM:SS] 发送人: 内容」。发送人只有 我/成员/TA，无昵称。
//   HTML       ：每条消息一个 <div class="m">，内含 .nm(昵称) / .bub(正文) / <time>(时间)。
//
// 三种格式的消息类型标记统一为：[图片] [视频] [文件 x] [表情 x] [回复: x] [语音] [无文本内容]
// 解析时把标记剥离（回复正文单独提取到 reply_to），避免把噪声喂给模型。

const MARK_RE = /\[(?:图片|视频|文件[^\]]*|表情[^\]]*|回复:[^\]]*|回复消息|语音|无文本内容|消息类型\d+)\]/g;

// 剥离类型标记，返回 {clean, marks, reply, kind}
function extractMarks(text) {
  const s = String(text || "");
  const marks = [];
  let reply = "";
  const rm = s.match(/\[回复:\s*([^\]]*)\]/);
  if (rm) reply = rm[1].trim();
  const stripped = s.replace(MARK_RE, (all) => { marks.push(all); return ""; });
  const clean = stripped.replace(/\s{2,}/g, " ").trim();
  let kind = "text";
  for (const mk of marks) {
    if (/^\[图片\]/.test(mk)) { kind = "image"; break; }
    if (/^\[文件/.test(mk)) { kind = "file"; break; }
    if (/^\[语音\]/.test(mk)) { kind = "file"; break; }
    if (/^\[回复/.test(mk)) { kind = "reply"; break; }
  }
  return { clean, marks, reply, kind };
}

// CSV 解析：标准引号规则，字段内可含换行（Python csv 模块写出方式）
function parseCsvRows(text) {
  const s = String(text || "").replace(/^\uFEFF/, "");
  const rows = [];
  let row = [], field = "", inQ = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (inQ) {
      if (c === '"') {
        if (s[i + 1] === '"') { field += '"'; i++; }
        else inQ = false;
      } else field += c;
    } else {
      if (c === '"') inQ = true;
      else if (c === ",") { row.push(field); field = ""; }
      else if (c === "\n") { row.push(field); rows.push(row); row = []; field = ""; }
      else if (c === "\r") { /* 忽略 */ }
      else field += c;
    }
  }
  if (field.length || row.length) { row.push(field); rows.push(row); }
  return rows;
}

function decodeEntities(s) {
  return String(s || "")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, String.fromCharCode(34))
    .replace(/&#39;/g, "'").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");
}

// 统一出口：把 {ts, who, whoLong, content} 规整成消息对象
function makeMessage(o, opts) {
  const op = opts || {};
  const ex = extractMarks(o.content);
  let content = ex.clean;
  // 纯标记消息（如「[回复: xxx]」）→ 用回复正文兜底
  if (!content && ex.reply) content = ex.reply;
  if (!content) return null;
  const ts = String(o.ts || "").trim();
  if (!ts || ts === "?") return null;
  const name = (o.whoLong || o.who || "").trim();
  const sender = name === "我" ? "站长" : (name === "TA" ? "对方" : (name === "成员" ? "群成员" : name));
  return {
    group_id: String(op.group_id || "492019411"),
    msg_id: "",
    sender: "",
    sender_name: sender,
    content,
    msg_type: ex.kind,
    reply_to: ex.reply || "",
    posted_at: ts.replace(" ", "T") + "+08:00",
    source: String(op.source || "manual"),
    raw: ""
  };
}

function finalizeMessages(list, opts) {
  const op = opts || {};
  const out = [];
  for (const m of list) {
    if (!m) continue;
    // msg_id：群 + 时间 + 发送人 + 内容，跨多次导出保持稳定 → 重复导入自动去重
    m.msg_id = "ex-" + crypto.createHash("sha1")
      .update([m.group_id, m.posted_at, m.sender_name, m.content].join("|"))
      .digest("hex").slice(0, 20);
    m.raw = String(m.content).slice(0, 400);
    out.push(m);
  }
  return out;
}

// ── CSV ──
function parseExporterCsv(text, opts) {
  const rows = parseCsvRows(text);
  if (!rows.length) return [];
  const head = rows[0].map((h) => String(h || "").trim());
  const idx = {
    ts: head.findIndex((h) => /时间|time/i.test(h)),
    who: head.findIndex((h) => /发送方|发送者|sender/i.test(h)),
    whoLong: head.findIndex((h) => /^发送者$/.test(h) || /昵称|nick/i.test(h)),
    content: head.findIndex((h) => /内容|content|消息/i.test(h))
  };
  // 表头完全不认识 → 退回按位置猜（时间,发送方,发送者,内容）
  if (idx.ts < 0 || idx.content < 0) {
    idx.ts = 0; idx.who = 1; idx.whoLong = 2; idx.content = 3;
  }
  const list = [];
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (!r || r.length === 0) continue;
    const ts = (r[idx.ts] || "").trim();
    const content = r[idx.content] != null ? r[idx.content] : "";
    if (!ts || ts === "?") continue;
    list.push(makeMessage({
      ts,
      who: idx.who >= 0 ? (r[idx.who] || "") : "",
      whoLong: idx.whoLong >= 0 ? (r[idx.whoLong] || "") : (idx.who >= 0 ? (r[idx.who] || "") : ""),
      content
    }, opts));
  }
  return finalizeMessages(list, opts);
}

// ── TXT ──
// 头部（会话名 / 账号 / 导出时间 / ==== 分隔线）要跳过
// 正文每行：[2024-05-20 13:25:41] 发送人: 内容
function parseExporterTxt(text, opts) {
  const lines = String(text || "").replace(/^\uFEFF/, "").split(/\r?\n/);
  const list = [];
  let inBody = false;
  for (const raw of lines) {
    const line = raw.replace(/\s+$/, "");
    if (!line.trim()) continue;
    if (/^=+$/.test(line.trim())) { inBody = true; continue; }
    if (!inBody) continue;                       // 头部：会话名 / 账号 / 导出时间
    const m = line.match(/^\[(\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2})\]\s*([^:：]{1,40})\s*[:：]\s*(.*)$/);
    if (!m) continue;
    list.push(makeMessage({
      ts: m[1],
      who: m[2].trim(),
      whoLong: m[2].trim(),
      content: m[3]
    }, opts));
  }
  // 没有 "====" 分隔线的兜底：全文扫
  if (!list.length) {
    for (const raw of lines) {
      const m = raw.match(/^\[(\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2})\]\s*([^:：]{1,40})\s*[:：]\s*(.*)$/);
      if (m) list.push(makeMessage({ ts: m[1], who: m[2].trim(), whoLong: m[2].trim(), content: m[3] }, opts));
    }
  }
  return finalizeMessages(list, opts);
}

// ── HTML ──
function parseExporterHtml(text, opts) {
  const s = String(text || "");
  const list = [];
  const re = /<div class="m[^"]*">([\s\S]*?)<time>([\s\S]*?)<\/time>/g;
  let m;
  while ((m = re.exec(s)) !== null) {
    const inner = m[1];
    const ts = decodeEntities(m[2]).trim();
    const nmM = inner.match(/<div class="nm">([\s\S]*?)<\/div>/);
    const bubM = inner.match(/<div class="bub">([\s\S]*?)<\/div>/);
    const avM = inner.match(/<div class="av">([\s\S]*?)<\/div>/);
    const whoLong = nmM ? decodeEntities(nmM[1].replace(/<[^>]+>/g, "")).trim()
                        : (avM ? decodeEntities(avM[1].replace(/<[^>]+>/g, "")).trim() : "");
    const bub = bubM ? bubM[1].replace(/<span class="mk">([\s\S]*?)<\/span>/g, "$1")
                          .replace(/<[^>]+>/g, "") : "";
    list.push(makeMessage({ ts, who: whoLong, whoLong, content: decodeEntities(bub) }, opts));
  }
  return finalizeMessages(list, opts);
}

// 自动识别格式
function detectFormat(text) {
  const s = String(text || "").replace(/^\uFEFF/, "").trimStart();
  if (/^<(!doctype|html)/i.test(s)) return "html";
  if (/时间\s*,\s*发送方\s*,\s*发送者\s*,\s*内容/.test(s)) return "csv";
  if (/^\[?\d{4}-\d{2}-\d{2}[ T]/.test(s)) return "txt";
  if (/,/.test(s) && /发送/.test(s.slice(0, 200))) return "csv";
  return "txt";
}

function parseExportFile(text, opts) {
  const op = opts || {};
  const fmt = op.format && op.format !== "auto" ? op.format : detectFormat(text);
  if (fmt === "csv") return parseExporterCsv(text, op);
  if (fmt === "html") return parseExporterHtml(text, op);
  return parseExporterTxt(text, op);
}

// 兼容通用 QQ 导出文本（非 Exporter 格式）：无方括号时间戳的旧格式
function parseLegacyText(text, opts) {
  const lines = String(text || "").split(/\r?\n/);
  const list = [];
  let cur = null;
  const flush = () => {
    if (!cur) return;
    const content = cur.content.join("\n").trim();
    if (content) { cur.content = content; list.push(makeMessage(cur, opts)); }
    cur = null;
  };
  for (const raw of lines) {
    const line = raw.replace(/\s+$/, "");
    if (!line.trim()) continue;
    if (/^消息分组[:：]/.test(line) || /^={3,}$/.test(line)) { flush(); continue; }
    let m = line.match(/^(\d{4})[-/年](\d{1,2})[-/月](\d{1,2})日?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s+(.*)$/);
    if (m) {
      flush();
      const ts = m[1] + "-" + String(m[2]).padStart(2, "0") + "-" + String(m[3]).padStart(2, "0")
        + " " + String(m[4]).padStart(2, "0") + ":" + m[5] + ":" + (m[6] || "00");
      const rest = m[7];
      const mm = rest.match(/^([^:：\s]{1,40})\s*[:：]\s*(.*)$/);
      cur = {
        ts,
        who: mm ? mm[1].replace(/\(\d+\)$/, "").trim() : "",
        whoLong: mm ? mm[1].replace(/\(\d+\)$/, "").trim() : "",
        content: [mm ? mm[2] : rest]
      };
      continue;
    }
    if (cur) cur.content.push(line);
  }
  flush();
  return finalizeMessages(list, opts);
}

// ───────────────────────────── 消息解析：OneBot 11 事件 ─────────────────────────────
// 兼容 NapCat / Lagrange 等 OneBot 11 实现的 group message 事件。
// 只收群消息；机器人自己发出的 message_sent 一律忽略，避免回环。
function parseOneBotEvents(events) {
  const out = [];
  for (const ev of (Array.isArray(events) ? events : [events])) {
    if (!ev || typeof ev !== "object") continue;
    if (ev.post_type !== "message") continue;            // message_sent / meta_event / notice 全忽略
    if (ev.message_type && ev.message_type !== "group") continue;

    const seg = ev.message;
    let content = "";
    let msgType = "text";
    let replyTo = "";
    if (Array.isArray(seg)) {
      const parts = [];
      for (const s of seg) {
        if (!s || !s.type) continue;
        if (s.type === "text") parts.push(s.data && s.data.text ? s.data.text : "");
        else if (s.type === "reply") { replyTo = (s.data && s.data.id) || ""; }
        else if (s.type === "image") { parts.push("[图片]"); msgType = "image"; }
        else if (s.type === "file") { parts.push("[文件]"); msgType = "file"; }
        else if (s.type === "record") { parts.push("[语音]"); msgType = "file"; }
        else if (s.type === "face") { parts.push("[表情]"); }
      }
      content = parts.join(" ").trim();
    } else {
      content = String(ev.raw_message || ev.message || "").trim();
    }
    if (!content) continue;

    const groupId = String(ev.group_id || "");
    const msgId = String(ev.message_id || "");
    out.push({
      group_id: groupId,
      msg_id: msgId ? ("ob-" + crypto.createHash("sha1").update(groupId + "|" + msgId).digest("hex").slice(0, 20))
                    : ("ob-" + crypto.createHash("sha1").update(JSON.stringify(ev)).digest("hex").slice(0, 20)),
      sender: String(ev.user_id || ""),
      sender_name: String((ev.sender && (ev.sender.card || ev.sender.nickname)) || ""),
      content,
      msg_type: msgType,
      reply_to: replyTo,
      posted_at: new Date((ev.time || Date.now() / 1000) * 1000).toISOString(),
      source: "onebot",
      raw: String(content).slice(0, 400)
    });
  }
  return out;
}

// ───────────────────────────── 本地启发式：归章 + 评分 + 冲突 ─────────────────────────────
const TOPIC_CHAPTERS = [
  [/扫描|识别|灰度|拍照|拍照仪|分辨率|dpi/i, "scan"],
  [/题库|试题导入|导入题|excel|Excel/i, "tiku"],
  // 「成绩录入 / 送审 / 录入教学班」是强特征词，必须排在「命题/审核」之前——
  // 否则教务处这类含「审核」二字的通知会被误判进命题组卷章节。
  [/期末成绩|成绩录入|录入成绩|录入教学班|送审|审核课程成绩|成绩汇总|成绩与归档|正考|补考/i, "chengji"],
  [/OBE.*成绩|达成度|达成率|支撑矩阵/i, "obe"],
  [/命题|出题|组卷|试卷审核|驳回试卷/i, "mingti"],
  [/答题卡|答题卡设计|卡号/i, "dtk"],
  [/评分标准|标答|标准答案/i, "biaozhun"],
  [/阅卷|改分|阅卷监控|异常卷/i, "yuejuan"],
  [/OBE|达成度|达成率|支撑/i, "obe"],
  [/权限|角色|负责人|管理员|看不到/i, "roles"],
  [/教学班|课程|考务|教务同步/i, "kaowu"]
];

function guessChapter(text) {
  for (const [re, id] of TOPIC_CHAPTERS) {
    if (re.test(text)) return id;
  }
  return "";
}

function localScore(text) {
  let s = 4;
  if (text.length >= 60) s += 1;
  if (text.length >= 180) s += 1;
  if (/[①②③④]|步骤|第一步|先.{0,10}再|点击|打开|进入|选择/.test(text)) s += 1;
  if (/\d/.test(text)) s += 1;
  if (/报错|失败|不能|无法|不显示|没反应|卡/.test(text)) s += 1;
  if (text.length < 25) s -= 2;
  return Math.max(0, Math.min(10, s));
}

function localConflict(text) {
  const conflicts = [];
  const nums = text.match(/\d+(\.\d+)?\s*(dpi|级|px|%|次|秒|分钟|天|个|遍|张|页|题|分)/g) || [];
  for (const n of nums) {
    const unit = n.replace(/[\d.\s]+/, "");
    const val = parseFloat(n);
    if (isNaN(val)) continue;
    for (const [id, hint] of Object.entries(MANUAL_HINT)) {
      if (!hint) continue;
      const re = new RegExp("(\\d+(?:\\.\\d+)?)\\s*" + unit, "g");
      let m;
      while ((m = re.exec(hint)) !== null) {
        const hv = parseFloat(m[1]);
        if (!isNaN(hv) && hv !== val) {
          conflicts.push({
            chapter: CHAPTER_MAP[id] || id,
            detail: "手册《" + (CHAPTER_MAP[id] || id) + "》写的是 " + hv + unit + "，群消息里说的是 " + val + unit
          });
        }
      }
    }
  }
  return conflicts.slice(0, 4);
}

// ───────────────────────────── AI 消化 ─────────────────────────────
function buildDigestPrompt(messages) {
  const now = new Date().toISOString().slice(0, 10);
  const chLines = Object.entries(MANUAL_HINT)
    .map(([id, hint]) => "- " + id + "（" + (CHAPTER_MAP[id] || id) + "）：" + hint)
    .join("\n");

  const msgText = messages.map((m, i) => {
    const t = (m.posted_at || "").slice(5, 16).replace("T", " ");
    return "[" + (i + 1) + "] " + t + " " + (m.sender_name || m.sender || "匿名") + "：" + m.content;
  }).join("\n");

  const sys = [
    "你是「金考帮」手册的维护编辑。这是一个高校教师用的金考系统（考务/题库/命题/答题卡/扫描/阅卷/成绩/OBE）操作手册。",
    "你的任务：从 QQ 群聊记录里，挑出**对操作手册有增量价值**的内容，产出可并入手册的条目。",
    "",
    "判断标准（严格）：",
    "1. 只收「可复用的操作结论」：具体步骤、参数值、错误原因与解法、系统规则变化。",
    "2. 排除：闲聊、表情、纯提问且无人回答、纯抱怨、与金考系统无关的内容、重复内容。",
    "3. 提问但后面有答案的，合并成一条「问题→解法」。",
    "4. 流程/参数有变化（与手册旧值不同）的，必须标注，且若与手册现有条款冲突，填 conflicts。",
    "5. 如果一条内容有明确的系统环节归属，给出 chapter_ref（只能是下面清单里的 id）；没有明确归属填空字符串。",
    "",
    "可用 chapter_ref 清单：",
    chLines,
    "",
    "输出严格 JSON：",
    '{"items":[{"title":"简短标题（<=20字）","chapter_ref":"scan","chapter_title":"扫描与识别",',
    '"action":"merge","summary":"一句话人话摘要",',
    '"content_html":"<div class=\\"callout tip\\"><b>要点：</b>…</div>",',
    '"quality_score":8,"quality_note":"为什么这个值得写进手册",',
    '"conflicts":[{"chapter":"扫描与识别","detail":"手册写 200dpi，这条说 300dpi"}],"source_indexes":[3,7]}]}',
    "",
    "约束：",
    "· action 取 new_section（值得独立成节）或 merge（并入已有章节）",
    "· content_html 必须是 callout 风格 HTML 片段：<div class=\"callout tip|warn|ok|note\">…</div>，内容具体可执行",
    "· quality_score 0-10：8+ = 直接可写入手册；5-7 = 有价值需润色；<5 = 建议不收（这类不要输出）",
    "· source_indexes 是对应的消息序号（从 1 开始）",
    "· 不要臆造群里没说的参数值",
    "· 今天日期：" + now
  ].join("\n");

  const user = "以下是 QQ 群聊记录：\n\n" + msgText;
  return { sys, user };
}

function localDigest(messages) {
  // AI 不可用时的兜底：按关键词粗分主题，每组出一份草稿
  const items = [];
  const byChap = new Map();
  for (const m of messages) {
    const c = guessChapter(m.content);
    if (!c) continue;
    if (!byChap.has(c)) byChap.set(c, []);
    byChap.get(c).push(m);
  }
  for (const [chap, list] of byChap) {
    const text = list.map((m) => m.content).join("；").slice(0, 600);
    const conflicts = localConflict(text);
    items.push({
      title: (CHAPTER_MAP[chap] || chap) + "·群聊新增",
      chapter_ref: chap,
      chapter_title: CHAPTER_MAP[chap] || chap,
      action: "merge",
      summary: text.slice(0, 120),
      content_html: '<div class="callout note"><b>群聊新增：</b>' + esc(text) + "</div>",
      quality_score: localScore(text),
      quality_note: "本地启发式生成（AI 不可用），请人工润色后采纳",
      conflicts: conflicts,
      source_indexes: []
    });
  }
  return { items };
}

async function runDigest(messages, opts) {
  const o = opts || {};
  const { sys, user } = buildDigestPrompt(messages);
  let ai = null;
  try {
    ai = await askAI(
      [{ role: "system", content: sys }, { role: "user", content: user }],
      { maxTokens: 6000, base: o.base }
    );
  } catch (e) { ai = null; }

  let items = [];
  let via = "ai";
  if (ai && Array.isArray(ai.items)) {
    items = ai.items;
  } else if (ai && Array.isArray(ai) ) {
    items = ai;
  } else {
    via = "local";
    items = localDigest(messages).items;
  }

  // 归一化 + 本地兜底（补冲突、兜评分）
  const out = [];
  for (const it of items) {
    if (!it || !it.title) continue;
    const chapRaw = String(it.chapter_ref || "").trim();
    const chapterRef = normChapter(chapRaw);
    const contentHtml = String(it.content_html || "").trim();
    const summary = String(it.summary || "").trim();
    if (!contentHtml && !summary) continue;

    // 质量分：AI 给的优先，本地算的兜底
    let qs = Number(it.quality_score);
    if (isNaN(qs) || qs <= 0) qs = localScore(summary + " " + contentHtml.replace(/<[^>]+>/g, ""));
    qs = Math.max(0, Math.min(10, qs));

    // 冲突：AI 给的优先，本地数字比对补漏
    let conflicts = Array.isArray(it.conflicts) ? it.conflicts.filter((c) => c && c.detail) : [];
    if (!conflicts.length) {
      const plain = summary + " " + contentHtml.replace(/<[^>]+>/g, "");
      const lc = localConflict(plain);
      conflicts = lc.map((c) => ({ chapter: c.chapter, detail: c.detail }));
    }

    // 来源消息 id
    const idxs = Array.isArray(it.source_indexes) ? it.source_indexes : [];
    const srcIds = [];
    for (const i of idxs) {
      const n = Number(i);
      if (messages[n - 1] && messages[n - 1].id != null) srcIds.push(String(messages[n - 1].id));
    }

    out.push({
      title: String(it.title).slice(0, 60),
      chapter_ref: chapterRef,
      chapter_title: chapterRef ? (CHAPTER_MAP[chapterRef] || chapterRef) : String(it.chapter_title || "").slice(0, 40),
      action: it.action === "new_section" ? "new_section" : "merge",
      content_html: contentHtml.slice(0, 8000),
      summary: summary.slice(0, 500),
      source_msg_ids: srcIds.join(","),
      source_quote: srcIds.length
        ? messages.filter((m) => srcIds.includes(String(m.id))).slice(0, 6)
            .map((m) => (m.sender_name || "匿名") + "：" + m.content).join("\n").slice(0, 1500)
        : "",
      quality_score: qs,
      quality_note: String(it.quality_note || "").slice(0, 300),
      conflict_flag: conflicts.length > 0,
      conflict_note: conflicts.map((c) => "【" + (c.chapter || "") + "】" + c.detail).join("；").slice(0, 1000),
      via
    });
  }
  return out;
}

// ───────────────────────────── 主处理 ─────────────────────────────
export default async (req, context) => {
  const url = new URL(req.url);
  const action = url.searchParams.get("action") || "";
  const isGet = req.method === "GET";

  try {
    // ── 手册口令换取增量读取令牌
    // 手册正文受口令保护，已采纳的增量也是手册内容的一部分，同样不能公开。
    // 手册页解密成功后用口令换一枚短期令牌，再带着令牌取增量。
    // 令牌由服务端密钥签发（无状态、30 分钟一档），签发前先校验口令合法性。
    if (isGet && action === "token") {
      const secret = JB_SECRET;
      const given = url.searchParams.get("pass") || "";
      if (!secret) return json(500, { error: "服务端未配置令牌密钥" });
      // 2027-01-01 第四十一轮：管理员（owner）凭登录态免二次口令直接换令牌；教师仍需独立口令
      let byOk = "";
      try { if (await isOwner(req)) byOk = "owner"; } catch (e) { byOk = ""; }
      if (!byOk) {
        if (!given) return json(401, { error: "口令未提供" });
        if (!passLooksRight(given)) return json(401, { error: "口令不正确" });
      }
      return json(200, { ok: true, token: issueToken(), expires_in: 1800, by: byOk || "pass" });
    }

    // ── 公开读取：已采纳的增量（手册运行时注入用，令牌保护）
    //
    // 状态语义：
    //   pending  待审阅
    //   adopted  站长已采纳 → 运行时注入手册页面显示（尚未并入加密正文）
    //   merged   已并入加密手册正文并重新发布 → 不再运行时注入，避免与正文重复
    //   rejected 已驳回
    if (isGet && action === "published") {
      if (!(await isAdmin(req)) && !verifyToken(req)) return json(401, { error: "需要管理员/教师账号或有效令牌" });
      const st = await sb("qq_sync_state?scope=eq.manual&select=last_digest_id,last_merged_at");
      const lastId = (st.data && st.data[0] && st.data[0].last_digest_id) || 0;
      const r = await sb(
        "qq_digests?status=eq.adopted" +
        "&select=id,title,chapter_ref,chapter_title,action,content_html,summary,quality_score,conflict_flag,conflict_note,adopted_at" +
        "&order=id.asc&limit=200"
      );
      return json(200, { ok: true, last_digest_id: lastId, items: r.data || [] });
    }

    // ── 其余全部需要鉴权（owner / teacher 角色令牌，或采集密钥）
    if (!(await isIngestor(req))) {
      return json(401, { error: "需要管理员/教师账号或采集密钥", needLogin: true });
    }

    // ================= GET =================
    if (isGet) {
      // 群消息语料检索：解决「群里已经有人问过并解答了，但手册还没收录」
      if (action === "search") {
        const q = (url.searchParams.get("q") || "").trim();
        if (!q) return json(200, { ok: true, items: [], q: q });
        // 转义 PostgREST like 通配符，避免用户输入的特殊字符破坏查询
        const safe = q.replace(/[%,()]/g, (c) => "\\" + c);
        const r = await sb(
          "qq_messages?content=ilike.*" + encodeURIComponent(safe) + "*" +
          "&select=id,sender_name,content,posted_at,msg_type&order=posted_at.desc&limit=60"
        );
        const items = (r.data || []).map((m) => ({
          id: m.id,
          sender_name: m.sender_name,
          content: m.content,
          posted_at: m.posted_at,
          msg_type: m.msg_type
        }));
        return json(200, { ok: true, q: q, count: items.length, items: items });
      }

      if (action === "stats") {
        const m = await sb("qq_messages?select=id");
        const d = await sb("qq_digests?select=id,status,conflict_flag,quality_score");
        const items = d.data || [];
        return json(200, {
          ok: true,
          messages: (m.data || []).length,
          pending: items.filter((x) => x.status === "pending").length,
          adopted: items.filter((x) => x.status === "adopted").length,
          merged: items.filter((x) => x.status === "merged").length,
          rejected: items.filter((x) => x.status === "rejected").length,
          conflicts: items.filter((x) => x.conflict_flag).length,
          avg_quality: items.length
            ? Math.round(items.reduce((a, x) => a + (x.quality_score || 0), 0) / items.length * 10) / 10
            : 0,
          chapters: CHAPTERS.map((c) => ({ id: c[0], title: c[1] }))
        });
      }

      if (action === "messages") {
        const limit = Math.min(500, Number(url.searchParams.get("limit") || 100));
        const r = await sb("qq_messages?select=id,group_id,msg_id,sender,sender_name,content,msg_type,posted_at,source&order=posted_at.desc&limit=" + limit);
        return json(200, { ok: true, items: r.data || [] });
      }

      if (action === "digests") {
        const status = url.searchParams.get("status");
        const q = "qq_digests?select=*&order=created_at.desc&limit=300";
        const r = await sb(status && status !== "all" ? q + "&status=eq." + status : q);
        return json(200, { ok: true, items: r.data || [] });
      }

      if (action === "export") {
        const r = await sb("qq_digests?select=*&order=created_at.desc&limit=500");
        const m = await sb("qq_messages?select=id,sender_name,content,posted_at,source&order=posted_at.desc&limit=1000");
        const md = renderMarkdown(r.data || [], m.data || []);
        return new Response(md, {
          status: 200,
          headers: {
            "Content-Type": "text/markdown; charset=utf-8",
            "Content-Disposition": "attachment; filename=\"jinbang-qq-sync.md\""
          }
        });
      }

      return json(400, { error: "未知 action：" + action });
    }

    // ================= POST =================
    if (req.method !== "POST") {
      return json(405, { error: "仅支持 GET / POST" });
    }
    if (!(await isOwner(req)) && !hasIngestKey(req)) {
      return json(403, { error: "写入仅限管理员或采集密钥，教师账号可查看" });
    }

    let body = {};
    try { body = await req.json(); } catch (e) { body = {}; }

    // ── 摄入消息
    // 三条通道：
    //   ① events[]   OneBot 11 事件（机器人实时推送）
    //   ② messages[] 已结构化的消息数组
    //   ③ text       QQ Chat Exporter 导出的文件内容（CSV / TXT / HTML，自动识别）
    if (action === "ingest") {
      let msgs = [];
      let fmt = "onebot";
      if (Array.isArray(body.events)) {
        msgs = parseOneBotEvents(body.events);
      } else if (Array.isArray(body.messages)) {
        fmt = "structured";
        msgs = body.messages.map((m) => ({
          group_id: String(m.group_id || body.group_id || "492019411"),
          msg_id: String(m.msg_id || ("m-" + crypto.createHash("sha1").update(JSON.stringify(m)).digest("hex").slice(0, 20))),
          sender: String(m.sender || ""),
          sender_name: String(m.sender_name || ""),
          content: String(m.content || ""),
          msg_type: String(m.msg_type || "text"),
          reply_to: String(m.reply_to || ""),
          posted_at: m.posted_at || new Date().toISOString(),
          source: String(body.source || m.source || "manual"),
          raw: String(m.raw || "")
        }));
      } else if (typeof body.text === "string" && body.text.trim()) {
        fmt = body.format && body.format !== "auto" ? body.format : detectFormat(body.text);
        const popt = {
          group_id: String(body.group_id || "492019411"),
          source: String(body.source || "manual")
        };
        // auto 识别失败时，退回通用旧格式解析，两种都试，取能解析出消息的那一路
        msgs = parseExportFile(body.text, popt);
        if (!msgs.length && fmt === "txt") {
          msgs = parseLegacyText(body.text, popt);
        }
        if (!msgs.length) {
          msgs = parseLegacyText(body.text, popt);
        }
      } else {
        return json(400, { error: "需要 events[]、messages[] 或 text（导出文件内容）之一" });
      }

      // 群白名单
      if (ALLOWED_GROUPS.length) {
        msgs = msgs.filter((m) => ALLOWED_GROUPS.indexOf(m.group_id) >= 0);
      }
      // 去空白
      msgs = msgs.filter((m) => m.content && m.content.trim());
      if (!msgs.length) {
        return json(200, {
          ok: true, inserted: 0, skipped: 0, parsed: 0, format: fmt,
          note: "没有可摄入的消息（可能是群不在白名单、内容为空，或格式无法识别）"
        });
      }

      // 幂等摄入：先查这批 msg_id 里哪些已存在，再只插新的。
      // （不用 on_conflict=ignore 盲插：那样无法区分「插入成功」与「冲突跳过」，计数不可信。）
      const ids = msgs.map((m) => m.msg_id);
      const existing = new Set();
      for (let i = 0; i < ids.length; i += 100) {
        const chunk = ids.slice(i, i + 100);
        const r = await sb("qq_messages?select=msg_id&msg_id=in.(" + chunk.join(",") + ")");
        for (const row of (r.data || [])) existing.add(row.msg_id);
      }
      const fresh = msgs.filter((m) => !existing.has(m.msg_id));
      const skipped = msgs.length - fresh.length;

      let inserted = 0;
      if (fresh.length) {
        // 分批插入，单批失败不影响其它批
        for (let i = 0; i < fresh.length; i += 200) {
          const chunk = fresh.slice(i, i + 200);
          const r = await sb("qq_messages?on_conflict=ignore", {
            method: "POST",
            headers: { Prefer: "resolution=ignore-duplicates,return=minimal" },
            body: chunk
          });
          if (r.ok) inserted += chunk.length;
        }
      }
      return json(200, {
        ok: true, inserted, skipped, parsed: msgs.length, format: fmt,
        note: skipped > 0 ? ("新消息 " + inserted + " 条，重复跳过 " + skipped + " 条") : ("新增 " + inserted + " 条")
      });
    }

    // ── AI 消化
    if (action === "digest") {
      const ids = Array.isArray(body.msg_ids) ? body.msg_ids.map(Number).filter((n) => !isNaN(n)) : null;
      let q = "qq_messages?select=id,sender,sender_name,content,msg_type,posted_at&order=posted_at.asc";
      if (ids && ids.length) {
        q = "qq_messages?id=in.(" + ids.join(",") + ")&select=id,sender,sender_name,content,msg_type,posted_at&order=posted_at.asc";
      } else {
        const limit = Math.min(200, Number(body.limit || 60));
        q += "&limit=" + limit;
      }
      const mr = await sb(q);
      const messages = mr.data || [];
      if (!messages.length) return json(400, { error: "消息池为空，先 ingest 摄入消息" });

      const items = await runDigest(messages, { base: body.base });
      if (!items.length) return json(200, { ok: true, created: 0, note: "AI 认为这批消息没有值得写入手册的增量" });

      const batchId = "b-" + Date.now().toString(36);
      // 注意：via（ai / local）只放进表里的 via 列，不要混进其它字段。
      // 这里显式挑出列，避免把模型返回的临时字段（source_indexes 等）写进库里。
      const COLS = ["batch_id", "title", "chapter_ref", "chapter_title", "action",
        "content_html", "summary", "source_msg_ids", "source_quote",
        "quality_score", "quality_note", "conflict_flag", "conflict_note",
        "via", "status", "created_at", "updated_at"];
      const rows = items.map((it) => {
        const row = { batch_id: batchId, status: "pending" };
        for (const c of COLS) if (c in row) continue; else if (c in it) row[c] = it[c];
        row.created_at = row.created_at || new Date().toISOString();
        row.updated_at = row.updated_at || new Date().toISOString();
        return row;
      });
      const ins = await sb("qq_digests", { method: "POST", headers: { Prefer: "return=minimal" }, body: rows });
      if (!ins.ok) {
        return json(500, { ok: false, error: "候选落库失败：" + (ins.text || ins.status), hint: "请确认已执行 migration-20261224-qq-sync.sql（含 via 列）" });
      }
      return json(200, {
        ok: true,
        created: rows.length,
        batch_id: batchId,
        conflicts: rows.filter((r) => r.conflict_flag).length,
        via: rows[0].via || "ai"
      });
    }

    // ── 采纳 / 驳回
    if (action === "adopt" || action === "reject") {
      const id = Number(body.id);
      if (!id) return json(400, { error: "缺少 id" });
      const status = action === "adopt" ? "adopted" : "rejected";
      const r = await sb("qq_digests?id=eq." + id, {
        method: "PATCH",
        body: { status, adopted_at: action === "adopt" ? new Date().toISOString() : null, updated_at: new Date().toISOString() }
      });
      return json(r.ok ? 200 : 500, r.ok
        ? { ok: true, id, status }
        : { error: "更新失败：" + (r.text || r.status) });
    }

    // ── 标记为「已并入手册」（推进水位，运行时注入生效）
    if (action === "merged") {
      const id = Number(body.id);
      if (!id) return json(400, { error: "缺少 id" });
      const r = await sb("qq_digests?id=eq." + id, {
        method: "PATCH",
        body: { status: "merged", merged_at: new Date().toISOString(), updated_at: new Date().toISOString() }
      });
      if (!r.ok) return json(500, { error: "更新失败：" + (r.text || r.status) });
      // 水位只前进不回退：取 max
      const st = await sb("qq_sync_state?scope=eq.manual&select=last_digest_id");
      const cur = (st.data && st.data[0] && st.data[0].last_digest_id) || 0;
      if (id > cur) {
        await sb("qq_sync_state?scope=eq.manual", {
          method: "PATCH",
          body: { last_digest_id: id, last_merged_at: new Date().toISOString(), updated_at: new Date().toISOString() }
        });
      }
      return json(200, { ok: true, id, status: "merged", last_digest_id: Math.max(cur, id) });
    }

    // ── 清空消息池
    if (action === "reset") {
      const r = await sb("qq_messages?id=gt.0", { method: "DELETE", headers: { Prefer: "return=minimal" } });
      return json(r.ok ? 200 : 500, { ok: r.ok, note: r.ok ? "消息池已清空" : "清空失败" });
    }

    return json(400, { error: "未知 action：" + action });
  } catch (e) {
    return json(500, { error: "服务异常：" + (e && e.message ? e.message : String(e)) });
  }
};

// ───────────────────────────── Markdown 导出 ─────────────────────────────
function renderMarkdown(digests, messages) {
  const lines = [];
  lines.push("# 金考帮 · 群消息增量同步导出");
  lines.push("");
  lines.push("> 导出时间：" + new Date().toISOString());
  lines.push("");

  const order = { pending: 0, adopted: 1, merged: 2, rejected: 3 };
  const sorted = digests.slice().sort((a, b) => (order[a.status] ?? 9) - (order[b.status] ?? 9));

  lines.push("## 一、增量候选（" + sorted.length + " 条）");
  lines.push("");
  if (!sorted.length) {
    lines.push("（暂无）");
    lines.push("");
  }
  for (const d of sorted) {
    lines.push("### " + (d.title || "（无标题）"));
    lines.push("");
    lines.push("- 状态：" + statusCn(d.status));
    lines.push("- 归属章节：" + (d.chapter_title || d.chapter_ref || "未归位"));
    lines.push("- 处理方式：" + (d.action === "new_section" ? "独立成节" : "合并进已有章节"));
    lines.push("- 质量分：" + (d.quality_score || 0) + "/10" + (d.quality_note ? "（" + d.quality_note + "）" : ""));
    if (d.conflict_flag) lines.push("- ⚠️ **可能与手册现有条款矛盾**：" + (d.conflict_note || ""));
    lines.push("");
    if (d.summary) { lines.push("**摘要：** " + d.summary); lines.push(""); }
    if (d.content_html) { lines.push("**HTML 片段：**"); lines.push(""); lines.push("```html"); lines.push(d.content_html); lines.push("```"); lines.push(""); }
    if (d.source_quote) { lines.push("**群聊出处：**"); lines.push(""); lines.push("> " + String(d.source_quote).split("\n").join("\n> ")); lines.push(""); }
  }

  lines.push("## 二、原始消息（" + messages.length + " 条）");
  lines.push("");
  for (const m of messages) {
    lines.push("- `" + String(m.posted_at || "").slice(0, 16).replace("T", " ") + "` **" + (m.sender_name || m.sender || "匿名") + "**："
      + String(m.content || "").replace(/\r?\n/g, " "));
  }
  return lines.join("\n");
}

function statusCn(s) {
  return { pending: "待审阅", adopted: "已采纳", merged: "已并入手册", rejected: "已驳回" }[s] || s || "";
}
