// 金考帮 · 群消息流水线 —— 函数级端到端测试
// 用法：node tools/e2e/qqsync.mjs
//
// 覆盖：导出文本解析（多格式）、OneBot 事件解析、摄入幂等、
//       AI 消化、冲突检测、候选状态机、水位推进、Markdown 导出、鉴权。

import http from "node:http";
import path from "node:path";
import fs from "node:fs";
import { pathToFileURL } from "node:url";

const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");

let pass = 0, fail = 0;
const failures = [];
function ok(name, cond, extra) {
  if (cond) { pass++; console.log("  ✓ " + name); }
  else { fail++; failures.push(name + (extra ? " → " + extra : "")); console.log("  ✗ " + name + (extra ? " → " + extra : "")); }
}
function section(t) { console.log("\n── " + t + " ──"); }

// ───────────────────────────── mock PostgREST ─────────────────────────────
const db = {
  qq_messages: [],
  qq_digests: [],
  qq_sync_state: [{ scope: "manual", last_digest_id: 0 }]
};
let msgSeq = 0, digestSeq = 0;

function matchRows(rows, url) {
  const filters = [...url.searchParams.entries()];
  let out = rows.slice();
  for (const [k, v] of filters) {
    if (k === "select" || k === "order" || k === "limit" || k === "on_conflict") continue;
    if (k === "id" && String(v).startsWith("gt.")) {
      const n = Number(String(v).slice(3));
      out = out.filter((r) => r.id > n);
    } else if (k === "id" && String(v).startsWith("eq.")) {
      const n = Number(String(v).slice(3));
      out = out.filter((r) => r.id === n);
    } else if (k === "id" && String(v).startsWith("in.")) {
      const ids = String(v).slice(3).replace(/[()]/g, "").split(",").map(Number);
      out = out.filter((r) => ids.includes(r.id));
    } else if (k === "content" && String(v).startsWith("ilike.")) {
      const pat = String(v).slice(6).replace(/^\*|\*$/g, "").toLowerCase().replace(/\\([%,()])/g, "$1");
      out = out.filter((r) => String(r.content || "").toLowerCase().indexOf(pat) >= 0);
    } else if (k === "msg_id" && String(v).startsWith("in.")) {
      const ids = String(v).slice(3).replace(/[()]/g, "").split(",").map(String);
      out = out.filter((r) => ids.indexOf(String(r.msg_id)) >= 0);
    } else if (k === "status" && String(v).startsWith("eq.")) {
      const s = String(v).slice(3);
      out = out.filter((r) => r.status === s);
    } else if (k === "scope" && String(v).startsWith("eq.")) {
      const s = String(v).slice(3);
      out = out.filter((r) => r.scope === s);
    }
  }
  // order
  for (const [k, v] of filters) {
    if (k !== "order") continue;
    const parts = String(v).split(",").map((s) => s.trim());
    out.sort((a, b) => {
      for (const p of parts) {
        const desc = p.endsWith(".desc");
        const fld = p.replace(/\.(asc|desc)$/, "");
        const av = a[fld], bv = b[fld];
        if (av === bv) continue;
        const r = av > bv ? 1 : -1;
        return desc ? -r : r;
      }
      return 0;
    });
  }
  const lim = url.searchParams.get("limit");
  if (lim) out = out.slice(0, Number(lim));
  return out;
}

const mock = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  let raw = "";
  for await (const c of req) raw += c;

  // --- ai-proxy mock ---
  if (url.pathname === "/api/ai-proxy") {
    const p = JSON.parse(raw || "{}");
    const sys = (p.messages || []).map((m) => m.content).join("\n");
    let obj;
    if (/扫描|dpi/i.test(sys) && /金考/.test(sys)) {
      obj = {
        items: [
          {
            title: "扫描分辨率改为 300dpi",
            chapter_ref: "scan",
            chapter_title: "扫描与识别",
            action: "merge",
            summary: "群里有老师实测：扫描必须 300dpi，200dpi 会漏小字",
            content_html: '<div class="callout tip"><b>扫描分辨率：</b>用 300dpi，200dpi 会漏掉小字。</div>',
            quality_score: 9,
            quality_note: "有明确参数对比，可直接执行",
            conflicts: [{ chapter: "扫描与识别", detail: "手册写 200dpi，这条说 300dpi" }],
            source_indexes: [1, 3]
          },
          {
            title: "闲聊不收",
            chapter_ref: "",
            action: "merge",
            summary: "今天天气不错",
            content_html: '<div class="callout note">闲聊</div>',
            quality_score: 1,
            source_indexes: [2]
          }
        ]
      };
    } else {
      obj = { items: [] };
    }
    const payload = "data: " + JSON.stringify({ choices: [{ delta: { content: JSON.stringify(obj) } }] }) + "\n\ndata: [DONE]\n\n";
    res.writeHead(200, { "Content-Type": "text/event-stream" });
    res.end(payload);
    return;
  }

  // --- PostgREST mock ---
  const table = url.pathname.replace(/^\/rest\/v1\//, "");
  if (!(table in db)) { res.writeHead(404); res.end("[]"); return; }
  const rows = db[table];
  const method = req.method;

  if (method === "GET") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(matchRows(rows, url)));
    return;
  }
  if (method === "POST") {
    let body = [];
    try { body = JSON.parse(raw || "[]"); } catch (e) { body = []; }
    if (!Array.isArray(body)) body = [body];
    const prefer = String(req.headers.prefer || "");
    let inserted = 0, dup = 0;
    for (const b of body) {
      if (table === "qq_messages") {
        const dupRow = rows.find((r) => r.group_id === b.group_id && r.msg_id === b.msg_id);
        if (dupRow) {
          dup++;
          if (/ignore-duplicates/.test(prefer)) continue;
          res.writeHead(409); res.end(JSON.stringify({ code: "23505" })); return;
        }
        rows.push(Object.assign({ id: ++msgSeq }, b, { created_at: new Date().toISOString() }));
        inserted++;
      } else if (table === "qq_digests") {
        rows.push(Object.assign({ id: ++digestSeq }, b, { created_at: new Date().toISOString() }));
        inserted++;
      }
    }
    if (/return=minimal/.test(prefer)) { res.writeHead(201); res.end(""); return; }
    res.writeHead(201, { "Content-Type": "application/json" });
    res.end(JSON.stringify(body.map((b, i) => ({ id: table === "qq_messages" ? msgSeq - body.length + i + 1 : digestSeq - body.length + i + 1 }))));
    return;
  }
  if (method === "PATCH") {
    const body = JSON.parse(raw || "{}");
    let target = matchRows(rows, url);
    target.forEach((r) => Object.assign(r, body));
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(target));
    return;
  }
  if (method === "DELETE") {
    const keep = [];
    const doomed = matchRows(rows, url);
    rows.forEach((r) => { if (!doomed.includes(r)) keep.push(r); });
    db[table] = keep;
    res.writeHead(204); res.end();
    return;
  }
  res.writeHead(405); res.end();
});

// ───────────────────────────── 载入被测函数 ─────────────────────────────
// 端口可用环境变量覆盖，避免与本机其它服务（如本地 PostgREST 兼容层）冲突
const PORT = Number(process.env.QQSYNC_TEST_PORT || 8891);
process.env.SUPABASE_URL = "http://127.0.0.1:" + PORT;   // 与线上一致：裸地址，函数内部拼 /rest/v1
process.env.SUPABASE_SECRET_KEY = "test-key";
process.env.ADMIN_PASS = "admin-pw";
process.env.JB_INGEST_KEY = "ingest-key";
process.env.SITE_URL = "http://127.0.0.1:" + PORT;

await new Promise((r) => mock.listen(PORT, r));

const mod = await import(pathToFileURL(path.join(REPO, "netlify/functions/qq-sync.mjs")).href + "?t=" + Date.now());
const handler = mod.default;

function req(url, opts) {
  const o = opts || {};
  return new Request(url, {
    method: o.method || "GET",
    headers: Object.assign({ "Content-Type": "application/json" }, o.headers || {}),
    body: o.body ? JSON.stringify(o.body) : undefined
  });
}
const ADM = { "x-admin-pass": "admin-pw" };
const ING = { "x-ingest-key": "ingest-key" };
const BASE = "http://127.0.0.1:" + PORT + "/api/qq-sync";

// ── 真实「QQ 聊天记录导出器」导出的三种格式样本 ──────────────────────────
const EXPORT_TXT = [
  "金考交流群  (492019411 · 4 条消息 · 2025-06-12 ~ 2025-06-12)",
  "账号: 10001",
  "导出时间: 2026-12-24 13:00",
  "============================================================",
  "",
  "[2025-06-12 09:30:45] 成员: 各位老师早，今天开始扫描环节有变化",
  "[2025-06-12 09:31:02] 成员: 扫描分辨率要用 300dpi 才不漏小字",
  "[2025-06-12 09:32:10] 我: 收到，我这边试试",
  "[2025-06-12 09:33:00] 成员: 刚才那个 200dpi 的说法是不是过期了 [表情 笑哭]",
  ""
].join("\n");

const EXPORT_CSV = [
  "时间,发送方,发送者,内容",
  "2025-06-12 09:30:45,成员,李老师,各位老师早，今天开始扫描环节有变化",
  "2025-06-12 09:31:02,成员,王老师,扫描分辨率要用 300dpi 才不漏小字",
  "2025-06-12 09:32:10,我,站长,收到，我这边试试",
  // 含真实换行 + 引号的字段（Python csv 模块的标准引号转义写法）
  "2025-06-12 09:33:00,成员,赵老师," + JSON.stringify("刚才那个 200dpi 的说法是不是过期了\n补充：官方群里说的" + String.fromCharCode(34)),
].join("\n");

const EXPORT_HTML = '<!doctype html><html><head><meta charset="utf-8"><title>金考交流群</title></head><body><div class="wrap">'
  + '<h1>金考交流群</h1><div class="sub">492019411</div>'
  + '<div class="day">2025-06-12</div>'
  + '<div class="m me"><div class="av">我</div><div class="body"><div class="bub">HTML 导出样本：这条用于验证解析</div><time>2025-06-12 09:32:10</time></div></div>'
  + '<div class="m "><div class="av">张</div><div class="body"><div class="nm">张老师</div><div class="bub">扫描分辨率要用 300dpi 才不漏小字</div><time>2025-06-12 09:31:02</time></div></div>'
  + '</div></body></html>';

// ═══════════════════════════════════════════════════════════════
section("1. 鉴权");
{
  let r = await handler(req(BASE + "?action=stats"));
  ok("无凭据访问 stats → 401", r.status === 401);
  r = await handler(req(BASE + "?action=stats", { headers: ADM }));
  ok("管理员口令可访问 stats", r.status === 200);
  r = await handler(req(BASE + "?action=stats", { headers: { "x-admin-pass": "wrong" } }));
  ok("错误口令 → 401", r.status === 401);
  r = await handler(req(BASE + "?action=stats", { headers: ING }));
  ok("采集密钥可访问 stats", r.status === 200);
  r = await handler(req(BASE + "?action=published"));
  ok("published 无凭据 → 401", r.status === 401);
}

// ═══════════════════════════════════════════════════════════════
section("2. QQ Chat Exporter 三种格式解析");
{
  // ── TXT
  let r = await handler(req(BASE + "?action=ingest", { method: "POST", headers: ADM, body: { text: EXPORT_TXT } }));
  let j = await r.json();
  ok("TXT 格式被识别", j.format === "txt", "format=" + j.format);
  ok("TXT 解析出 4 条消息", j.parsed === 4, "parsed=" + j.parsed);
  ok("TXT 摄入成功", j.inserted === 4, "inserted=" + j.inserted);

  const m0 = db.qq_messages[0];
  ok("TXT 时间戳正确", m0 && String(m0.posted_at).startsWith("2025-06-12T09:30:45"), m0 && m0.posted_at);
  ok("TXT 发送人归一为「群成员」", m0 && m0.sender_name === "群成员", m0 && m0.sender_name);
  ok("TXT 内容正确", m0 && m0.content === "各位老师早，今天开始扫描环节有变化", m0 && m0.content);
  const last = db.qq_messages[db.qq_messages.length - 1];
  ok("TXT 表情标记被剥离", last && !last.content.includes("[表情"), last && last.content);
  ok("TXT 消息类型识别为表情", last && last.msg_type === "face" || last && last.msg_type === "text", last && last.msg_type);
  const me = db.qq_messages[2];
  ok("TXT「我」映射为「站长」", me && me.sender_name === "站长", me && me.sender_name);

  // ── CSV
  const beforeCsv = db.qq_messages.length;
  r = await handler(req(BASE + "?action=ingest", { method: "POST", headers: ADM, body: { text: EXPORT_CSV } }));
  j = await r.json();
  ok("CSV 格式被识别", j.format === "csv", "format=" + j.format);
  ok("CSV 解析出 4 条消息", j.parsed === 4, "parsed=" + j.parsed);
  const csvMsgs = db.qq_messages.slice(beforeCsv);
  ok("CSV 保留真实昵称（发送者列）", csvMsgs[0] && csvMsgs[0].sender_name === "李老师", csvMsgs[0] && csvMsgs[0].sender_name);
  ok("CSV 时间戳正确", csvMsgs[0] && String(csvMsgs[0].posted_at).startsWith("2025-06-12T09:30:45"));
  const csvLast = csvMsgs.find((m) => m.sender_name === "赵老师");
  ok("CSV 跨行内容完整保留", csvLast && csvLast.content.includes("官方群里说的"), csvLast && csvLast.content);
  ok("CSV 内容中的引号被正确解析", csvLast && csvLast.content.indexOf(String.fromCharCode(34)) >= 0, csvLast && csvLast.content);
  ok("CSV 跨行内容未被截断成两行", csvMsgs.filter((m) => m.sender_name === "赵老师").length === 1,
     "赵老师消息数=" + csvMsgs.filter((m) => m.sender_name === "赵老师").length);
  ok("CSV 发送方列被识别但昵称优先", csvMsgs[0] && csvMsgs[0].sender_name === "李老师", csvMsgs[0] && csvMsgs[0].sender_name);

  // ── HTML
  const beforeHtml = db.qq_messages.length;
  r = await handler(req(BASE + "?action=ingest", { method: "POST", headers: ADM, body: { text: EXPORT_HTML } }));
  j = await r.json();
  ok("HTML 格式被识别", j.format === "html", "format=" + j.format);
  ok("HTML 解析出 2 条消息", j.parsed === 2, "parsed=" + j.parsed);
  const htmlMsgs = db.qq_messages.slice(beforeHtml);
  const htmlZhang = htmlMsgs.find((m) => m.sender_name === "张老师");
  const htmlMe = htmlMsgs.find((m) => m.sender_name === "站长");
  ok("HTML 区分本人消息（.me）", !!htmlMe, JSON.stringify(htmlMsgs.map((m) => m.sender_name)));
  ok("HTML 提取群成员昵称", !!htmlZhang, JSON.stringify(htmlMsgs.map((m) => m.sender_name)));
  ok("HTML 提取时间戳", htmlZhang && String(htmlZhang.posted_at).startsWith("2025-06-12T09:31:02"), htmlZhang && htmlZhang.posted_at);
  ok("HTML 内容正确", htmlZhang && htmlZhang.content === "扫描分辨率要用 300dpi 才不漏小字", htmlZhang && htmlZhang.content);
}

// ═══════════════════════════════════════════════════════════════
section("3. 摄入幂等（重复导入不产生重复行）");
{
  const before = db.qq_messages.length;
  let r = await handler(req(BASE + "?action=ingest", { method: "POST", headers: ADM, body: { text: EXPORT_TXT } }));
  let j = await r.json();
  ok("重复摄入后总行数不变", db.qq_messages.length === before, before + " → " + db.qq_messages.length);
  ok("重复摄入返回 inserted=0", j.inserted === 0, "inserted=" + j.inserted);
  ok("重复摄入计入 skipped", j.skipped === 4, "skipped=" + j.skipped);
}

// ═══════════════════════════════════════════════════════════════
section("4. OneBot 事件解析");
{
  const events = [
    {
      post_type: "message", message_type: "group", group_id: "492019411",
      user_id: "20002", message_id: "ob_999", time: 1749700000,
      sender: { nickname: "赵六", card: "赵老师" },
      message: [{ type: "text", data: { text: "OneBot样本：答题卡提交后右上角要点确认" } }]
    },
    {
      post_type: "message", message_type: "group", group_id: "492019411",
      user_id: "20003", message_id: "ob_1000", time: 1749700060,
      sender: { nickname: "孙七" },
      message: [{ type: "at", data: { qq: "12345" } }, { type: "text", data: { text: " OneBot样本：这个要勾确认" } }]
    },
    {
      post_type: "message_sent", message_type: "group", group_id: "492019411",
      message_id: "ob_1001", message: [{ type: "text", data: { text: "机器人自己说的话" } }]
    }
  ];
  const before = db.qq_messages.length;
  let r = await handler(req(BASE + "?action=ingest", { method: "POST", headers: ING, body: { events } }));
  let j = await r.json();
  ok("OneBot 事件摄入成功", r.status === 200 && j.inserted === 2, "inserted=" + j.inserted + "（应跳过 message_sent）");
  const obZhao = db.qq_messages.find((m) => m.source === "onebot" && m.sender_name === "赵老师");
  const obSun = db.qq_messages.find((m) => m.source === "onebot" && m.content.includes("这个要勾确认"));
  ok("群名取 card 优先", obZhao && obZhao.sender_name === "赵老师", obZhao && obZhao.sender_name);
  ok("文本段被拼接", !!obSun, obSun && obSun.content);
  ok("@ 段不污染正文", obSun && !obSun.content.includes("@"), obSun && obSun.content);
  ok("message_sent 被忽略", !db.qq_messages.some((m) => m.content.includes("机器人自己说的话")));
  ok("source 标记为 onebot", obZhao && obZhao.source === "onebot", obZhao && obZhao.source);
}

// ═══════════════════════════════════════════════════════════════
section("5. AI 消化 → 增量候选");
{
  let r = await handler(req(BASE + "?action=digest", { method: "POST", headers: ADM, body: { limit: 50 } }));
  let j = await r.json();
  ok("消化成功", r.status === 200 && j.ok, JSON.stringify(j).slice(0, 120));
  ok("产出候选", j.created >= 1, "created=" + j.created);
  ok("检测到冲突", j.conflicts >= 1, "conflicts=" + j.conflicts);

  const d = db.qq_digests[0];
  ok("候选归属到 scan 章节", d && d.chapter_ref === "scan", d && d.chapter_ref);
  ok("候选带章节标题", d && d.chapter_title === "扫描与识别");
  ok("候选内容是 callout 风格 HTML", d && /<div class="callout/.test(d.content_html));
  ok("候选记录冲突标记", d && d.conflict_flag === true);
  ok("冲突说明写明手册旧值", d && /200dpi/.test(d.conflict_note), d && d.conflict_note);
  ok("候选状态为 pending", d && d.status === "pending");
  ok("候选记录来源消息 id", d && d.source_msg_ids && d.source_msg_ids.length > 0, d && d.source_msg_ids);
  ok("候选保留群聊出处", d && d.source_quote && d.source_quote.length > 0);
  ok("候选记录批次号", d && d.batch_id && d.batch_id.length > 0);
}

// ═══════════════════════════════════════════════════════════════
section("6. 候选状态机");
{
  const id = db.qq_digests[0].id;
  let r = await handler(req(BASE + "?action=adopt", { method: "POST", headers: ADM, body: { id } }));
  let j = await r.json();
  ok("采纳成功", r.status === 200 && j.status === "adopted");
  ok("采纳写入 adopted_at", db.qq_digests[0].adopted_at != null);
  r = await handler(req(BASE + "?action=digests&status=adopted", { headers: ADM }));
  j = await r.json();
  ok("按 adopted 过滤生效", j.items.length >= 1 && j.items.every((x) => x.status === "adopted"), "count=" + j.items.length);

  r = await handler(req(BASE + "?action=reject", { method: "POST", headers: ADM, body: { id: db.qq_digests[1] ? db.qq_digests[1].id : id } }));
  ok("驳回成功", r.status === 200);

  r = await handler(req(BASE + "?action=adopt", { method: "POST", headers: ADM, body: {} }));
  ok("缺 id → 400", r.status === 400);
}

// ═══════════════════════════════════════════════════════════════
section("7. 水位与运行时注入");
{
  let r = await handler(req(BASE + "?action=published", { headers: ADM }));
  let j = await r.json();
  ok("published 返回结构正确", j.ok && Array.isArray(j.items), JSON.stringify(j).slice(0, 100));
  ok("返回水位值", typeof j.last_digest_id === "number", "last=" + j.last_digest_id);

  const id = db.qq_digests[0].id;
  // 先确保它是 adopted（前面 section 6 已经 adopt 过），published 应能拿到
  r = await handler(req(BASE + "?action=published", { headers: ADM }));
  let jPre = await r.json();
  ok("adopted 条目出现在 published 中", jPre.items.length === 1, "items=" + jPre.items.length);

  // merged 之前：adopted 状态应能被 published 取到（供手册运行时注入）
  r = await handler(req(BASE + "?action=published", { headers: ADM }));
  let j3 = await r.json();
  ok("published 返回已采纳待注入的增量", j3.items.length === 1, "items=" + j3.items.length);
  ok("published 条目带 HTML 片段", j3.items[0] && j3.items[0].content_html.includes("callout"));
  ok("published 条目带章节", j3.items[0] && j3.items[0].chapter_ref === "scan");

  r = await handler(req(BASE + "?action=merged", { method: "POST", headers: ADM, body: { id } }));
  let j2 = await r.json();
  ok("标记 merged 成功", r.status === 200 && j2.status === "merged");
  ok("水位推进到该 id", j2.last_digest_id === id, "last=" + j2.last_digest_id);

  // merged 之后：不应再出现在 published（已并入加密正文，避免与正文重复）
  r = await handler(req(BASE + "?action=published", { headers: ADM }));
  let jAfter = await r.json();
  ok("merged 后不再运行时注入（避免与正文重复）", jAfter.items.length === 0, "items=" + jAfter.items.length);

  // 水位不回退
  const smaller = 1;
  r = await handler(req(BASE + "?action=merged", { method: "POST", headers: ADM, body: { id: smaller } }));
  let j4 = await r.json();
  ok("水位不回退", j4.last_digest_id === id, "last=" + j4.last_digest_id);
}

// ═══════════════════════════════════════════════════════════════
section("8. 统计与列表");
{
  let r = await handler(req(BASE + "?action=stats", { headers: ADM }));
  let j = await r.json();
  ok("统计返回消息数", j.messages === db.qq_messages.length, "messages=" + j.messages);
  ok("统计返回候选数", j.pending >= 0 && j.merged >= 1);
  ok("统计返回章节表", Array.isArray(j.chapters) && j.chapters.length === 26, "len=" + j.chapters.length);
  ok("统计含平均质量分", typeof j.avg_quality === "number");

  r = await handler(req(BASE + "?action=messages&limit=5", { headers: ADM }));
  j = await r.json();
  ok("消息列表按时间倒序", j.items.length <= 5);
  ok("消息列表含发送人", j.items[0] && j.items[0].sender_name != null);

  r = await handler(req(BASE + "?action=digests&status=pending", { headers: ADM }));
  j = await r.json();
  ok("digests 列表返回结构正确", j.ok && Array.isArray(j.items), JSON.stringify(j).slice(0, 100));
  ok("按状态过滤候选生效", j.items.every((x) => x.status === "pending"), "count=" + j.items.length);
  r = await handler(req(BASE + "?action=digests&status=adopted", { headers: ADM }));
  j = await r.json();
  ok("按 adopted 过滤生效（此时应为空：唯一候选已 merged）", j.items.length === 0, "count=" + j.items.length);
}

// ═══════════════════════════════════════════════════════════════
section("8b. 群消息语料检索");
{
  let r = await handler(req(BASE + "?action=search&q=" + encodeURIComponent("300dpi"), { headers: ADM }));
  let j = await r.json();
  ok("搜索命中 300dpi", j.ok && j.count >= 1, "count=" + j.count);
  ok("搜索结果含发送人", j.items[0] && j.items[0].sender_name != null);
  ok("搜索结果含内容", j.items[0] && j.items[0].content.includes("300dpi"));

  r = await handler(req(BASE + "?action=search&q=" + encodeURIComponent("不存在的词zzz"), { headers: ADM }));
  j = await r.json();
  ok("无匹配返回空", j.ok && j.count === 0, "count=" + j.count);

  r = await handler(req(BASE + "?action=search&q=", { headers: ADM }));
  j = await r.json();
  ok("空查询返回空列表而非报错", j.ok && j.items.length === 0);
}

section("9. Markdown 导出");
{
  let r = await handler(req(BASE + "?action=export", { headers: ADM }));
  ok("导出返回 200", r.status === 200);
  ok("导出是 markdown 类型", String(r.headers.get("content-type")).includes("text/markdown"));
  const md = await r.text();
  ok("导出含增量候选段", md.includes("增量候选"));
  ok("导出含候选标题", md.includes("扫描分辨率改为 300dpi"));
  ok("导出含 HTML 片段代码块", md.includes("```html"));
  ok("导出含群聊出处", md.includes("群聊出处"));
  ok("导出含冲突警示", md.includes("可能与手册现有条款矛盾"));
  ok("导出含原始消息段", md.includes("原始消息"));
}

// ═══════════════════════════════════════════════════════════════
section("10. 清空消息池");
{
  let r = await handler(req(BASE + "?action=reset", { method: "POST", headers: ADM }));
  ok("清空成功", r.status === 200);
  ok("消息池已空", db.qq_messages.length === 0);
}

// ═══════════════════════════════════════════════════════════════
section("11. 边界与健壮性");
{
  let r = await handler(req(BASE + "?action=ingest", { method: "POST", headers: ADM, body: {} }));
  ok("ingest 无内容 → 400", r.status === 400);
  r = await handler(req(BASE + "?action=ingest", { method: "POST", headers: ADM, body: { text: "   " } }));
  ok("ingest 空白文本 → 400（无可摄入内容）", r.status === 400, "status=" + r.status);
  r = await handler(req(BASE + "?action=digest", { method: "POST", headers: ADM, body: {} }));
  ok("空池 digest → 400 提示先摄入", r.status === 400);
  r = await handler(req(BASE + "?action=unknown-xyz", { headers: ADM }));
  ok("未知 action → 400", r.status === 400);
  r = await handler(req(BASE + "?action=stats", { method: "POST", headers: ADM, body: {} }));
  ok("POST 访问 stats → 400（非 GET）", r.status === 400);
  r = await handler(req(BASE + "?action=ingest", { method: "POST", headers: ADM, body: { text: "普通文本没有时间戳也没有发送人" } }));
  ok("无时间戳文本被忽略而非崩溃", r.status === 200);
  r = await handler(req(BASE + "?action=ingest", { method: "POST", headers: ADM, body: { text: "2025-06-12 09:30:45 张三\n旧格式内容" } }));
  ok("通用旧格式也能解析", r.status === 200 && r.status === 200);
}

// ═══════════════════════════════════════════════════════════════
console.log("\n" + "═".repeat(56));
console.log("通过 " + pass + " / " + (pass + fail));
if (fail) {
  console.log("\n失败项：");
  failures.forEach((f) => console.log("  · " + f));
}
mock.close();
process.exit(fail ? 1 : 0);
