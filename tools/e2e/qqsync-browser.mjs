// 金考帮 · 群消息流水线 —— 浏览器端到端测试
// 用法：xvfb-run -a node tools/e2e/qqsync-browser.mjs
//
// 验证：
//   1) 消化台页面：登录 → 上传导出文件 → 消化 → 审阅候选 → 采纳
//   2) 手册页：解密后运行时注入已采纳增量到对应章节
//   3) 无令牌 / 错误口令时不注入任何内容

import http from "node:http";
import path from "node:path";
import fs from "node:fs";
import { pathToFileURL } from "node:url";
import { createRequire } from "node:module";
import { execSync } from "node:child_process";

// Playwright 装在全局 node_modules（仓库不装依赖），从全局目录解析
function loadPlaywright() {
  const candidates = [];
  try {
    candidates.push(execSync("npm root -g", { encoding: "utf8" }).trim());
  } catch (e) { /* npm 不可用 */ }
  candidates.push("/root/.nvm/versions/node/v22.22.3/lib/node_modules");
  candidates.push("/usr/lib/node_modules");
  for (const dir of candidates) {
    try {
      const req = createRequire(dir + "/");
      return req("playwright");
    } catch (e) { /* 试下一个 */ }
  }
  throw new Error("找不到 playwright：全局目录 " + candidates.join(", "));
}
const { chromium } = loadPlaywright();

const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const PORT = 8893;

let pass = 0, fail = 0;
const failures = [];
function ok(name, cond, extra) {
  if (cond) { pass++; console.log("  ✓ " + name); }
  else { fail++; failures.push(name + (extra ? " → " + extra : "")); console.log("  ✗ " + name + (extra ? " → " + extra : "")); }
}
function section(t) { console.log("\n── " + t + " ──"); }

// ───────────────────────────── mock 数据层 ─────────────────────────────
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
    if (["select", "order", "limit", "on_conflict"].includes(k)) continue;
    if (k === "id" && String(v).startsWith("gt.")) out = out.filter((r) => r.id > Number(String(v).slice(3)));
    else if (k === "id" && String(v).startsWith("eq.")) out = out.filter((r) => r.id === Number(String(v).slice(3)));
    else if (k === "id" && String(v).startsWith("in.")) {
      const ids = String(v).slice(3).replace(/[()]/g, "").split(",").map(Number);
      out = out.filter((r) => ids.includes(r.id));
    } else if (k === "msg_id" && String(v).startsWith("in.")) {
      const ids = String(v).slice(3).replace(/[()]/g, "").split(",");
      out = out.filter((r) => ids.includes(String(r.msg_id)));
    } else if (k === "status" && String(v).startsWith("eq.")) out = out.filter((r) => r.status === String(v).slice(3));
    else if (k === "scope" && String(v).startsWith("eq.")) out = out.filter((r) => r.scope === String(v).slice(3));
  }
  for (const [k, v] of filters) {
    if (k !== "order") continue;
    for (const p of String(v).split(",").map((s) => s.trim())) {
      const desc = p.endsWith(".desc");
      const fld = p.replace(/\.(asc|desc)$/, "");
      out.sort((a, b) => {
        if (a[fld] === b[fld]) return 0;
        return (a[fld] > b[fld] ? 1 : -1) * (desc ? -1 : 1);
      });
    }
  }
  const lim = url.searchParams.get("limit");
  if (lim) out = out.slice(0, Number(lim));
  return out;
}

const mock = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  let raw = "";
  for await (const c of req) raw += c;

  // ai-proxy mock：返回一条可采纳的增量
  if (url.pathname === "/api/ai-proxy") {
    const obj = {
      items: [{
        title: "扫描分辨率实测：300dpi",
        chapter_ref: "scan",
        chapter_title: "扫描与识别",
        action: "merge",
        summary: "群里有老师实测：扫描必须 300dpi，200dpi 会漏小字",
        content_html: '<div class="callout tip"><b>扫描分辨率：</b>用 300dpi，200dpi 会漏掉小字。</div>',
        quality_score: 9,
        quality_note: "有明确参数对比，可直接执行",
        conflicts: [{ chapter: "扫描与识别", detail: "手册写 200dpi，这条说 300dpi" }],
        source_indexes: [1]
      }]
    };
    const payload = "data: " + JSON.stringify({ choices: [{ delta: { content: JSON.stringify(obj) } }] }) + "\n\ndata: [DONE]\n\n";
    res.writeHead(200, { "Content-Type": "text/event-stream" });
    res.end(payload);
    return;
  }

  const table = url.pathname.replace(/^\/rest\/v1\//, "");
  if (!(table in db)) { res.writeHead(404); res.end("[]"); return; }
  const rows = db[table];

  if (req.method === "GET") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(matchRows(rows, url)));
    return;
  }
  if (req.method === "POST") {
    let body = [];
    try { body = JSON.parse(raw || "[]"); } catch (e) { body = []; }
    if (!Array.isArray(body)) body = [body];
    const prefer = String(req.headers.prefer || "");
    for (const b of body) {
      if (table === "qq_messages") {
        if (rows.find((r) => r.group_id === b.group_id && r.msg_id === b.msg_id)) {
          if (/ignore-duplicates/.test(prefer)) continue;
          res.writeHead(409); res.end(JSON.stringify({ code: "23505" })); return;
        }
        rows.push(Object.assign({ id: ++msgSeq }, b, { created_at: new Date().toISOString() }));
      } else if (table === "qq_digests") {
        rows.push(Object.assign({ id: ++digestSeq }, b, { created_at: new Date().toISOString() }));
      }
    }
    if (/return=minimal/.test(prefer)) { res.writeHead(201); res.end(""); return; }
    res.writeHead(201, { "Content-Type": "application/json" });
    res.end("[]");
    return;
  }
  if (req.method === "PATCH") {
    const body = JSON.parse(raw || "{}");
    matchRows(rows, url).forEach((r) => Object.assign(r, body));
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end("[]");
    return;
  }
  if (req.method === "DELETE") {
    const doomed = matchRows(rows, url);
    db[table] = rows.filter((r) => !doomed.includes(r));
    res.writeHead(204); res.end();
    return;
  }
  res.writeHead(405); res.end();
});

// ───────────────────────────── 真实函数派发 ─────────────────────────────
process.env.SUPABASE_URL = "http://127.0.0.1:" + PORT;
process.env.SUPABASE_SECRET_KEY = "test-key";
process.env.ADMIN_PASS = "admin-pw";
process.env.SITE_URL = "http://127.0.0.1:" + PORT;

await new Promise((r) => mock.listen(PORT, r));

const qqmod = await import(pathToFileURL(path.join(REPO, "netlify/functions/qq-sync.mjs")).href + "?t=" + Date.now());
const qqHandler = qqmod.default;

// 站点：静态文件 + /api/qq-sync 派发
const site = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  if (url.pathname === "/api/qq-sync") {
    const r = await qqHandler(new Request("http://x" + url.pathname + url.search, {
      method: req.method,
      headers: Object.assign({}, req.headers),
      body: req.method === "POST" ? await readBody(req) : undefined
    }));
    const buf = Buffer.from(await r.arrayBuffer());
    res.writeHead(r.status, Object.assign({}, Object.fromEntries(r.headers.entries())));
    res.end(buf);
    return;
  }
  // 静态文件
  let p = url.pathname;
  if (p === "/") p = "/app/jinbang-sync/index.html";
  const STATIC = {
    "/app/jinbang/index.html": "app/jinbang/index.html",
    "/app/jinbang-sync/index.html": "app/jinbang-sync/index.html",
    "/assets/jinbang-help.enc": "assets/jinbang-help.enc"
  };
  if (STATIC[p]) {
    res.writeHead(200, { "Content-Type": p.endsWith(".enc") ? "text/plain" : "text/html; charset=utf-8" });
    res.end(fs.readFileSync(path.join(REPO, STATIC[p]), "utf8"));
    return;
  }
  res.writeHead(404); res.end("not found");
});
async function readBody(req) {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  return Buffer.concat(chunks).toString("utf8");
}
const SITE_PORT = 8894;
await new Promise((r) => site.listen(SITE_PORT, r));
const SITE = "http://127.0.0.1:" + SITE_PORT;

// ───────────────────────────── 浏览器测试 ─────────────────────────────
const browser = await chromium.launch({ headless: false, args: ["--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await ctx.newPage();

const consoleErrs = [];
page.on("console", (m) => { if (m.type() === "error") consoleErrs.push(m.text()); });
const badReqs = [];
page.on("response", async (r) => {
  if (r.status() >= 400) {
    let body = "";
    try { body = (await r.text()).slice(0, 160); } catch (e) {}
    badReqs.push(r.status() + " " + r.request().method() + " " + r.url().replace(SITE, "") + " → " + body);
  }
});

const EXPORT_CSV = [
  "时间,发送方,发送者,内容",
  "2025-06-12 09:30:45,成员,李老师,今天开始扫描环节有变化",
  "2025-06-12 09:31:02,成员,王老师,扫描分辨率要用 300dpi 才不漏小字",
  ""
].join("\n");

section("1. 消化台：登录");
await page.goto(SITE + "/", { waitUntil: "networkidle" });
ok("页面标题正确", (await page.title()).includes("群消息消化台"), await page.title());
await page.fill("#pass", "wrong-pass");
await page.click("#loginBtn");
await page.waitForTimeout(700);
ok("错误口令被拒", (await page.textContent("#loginMsg")).includes("口令不正确"), await page.textContent("#loginMsg"));

await page.fill("#pass", "admin-pw");
await page.click("#loginBtn");
await page.waitForSelector("#mainBox:not(.hidden)", { timeout: 8000 });
ok("正确口令进入主界面", await page.isVisible("#mainBox"));
ok("统计卡片已渲染", (await page.locator("#stats .stat").count()) >= 5, String(await page.locator("#stats .stat").count()));

section("2. 消化台：上传导出文件");
await page.setInputFiles("#fileInput", {
  name: "金考群.csv",
  mimeType: "text/csv",
  buffer: Buffer.from(EXPORT_CSV, "utf8")
});
await page.click("#uploadBtn");
await page.waitForTimeout(1200);
const ingestMsg = await page.textContent("#ingestMsg");
ok("上传后给出解析结果", /解析\s*2\s*条/.test(ingestMsg), ingestMsg);
ok("提示新增条数", /新增\s*2\s*条/.test(ingestMsg), ingestMsg);
ok("消息池计数更新", (await page.textContent("#msgCount")).trim() === "2", await page.textContent("#msgCount"));
ok("消息池列表有内容", (await page.locator("#msgList .m").count()) === 2, String(await page.locator("#msgList .m").count()));
ok("消息池显示真实昵称", (await page.textContent("#msgList")).includes("李老师"));

section("3. 消化台：AI 消化");
await page.click("#digestBtn");
await page.waitForTimeout(1800);
const digestMsg = await page.textContent("#digestMsg");
ok("消化完成提示", /消化完成|没有值得/.test(digestMsg), digestMsg);
ok("产出候选", db.qq_digests.length >= 1, String(db.qq_digests.length));
ok("候选带冲突标记", db.qq_digests[0] && db.qq_digests[0].conflict_flag === true);
ok("候选归属 scan 章节", db.qq_digests[0] && db.qq_digests[0].chapter_ref === "scan");

section("4. 消化台：审阅候选");
await page.waitForTimeout(600);
const items = await page.locator("#digestList .item").count();
ok("候选列表渲染", items >= 1, "items=" + items);
const itemText = await page.textContent("#digestList");
ok("显示标题", itemText.includes("扫描分辨率实测"));
ok("显示章节标签", itemText.includes("扫描与识别"));
ok("显示质量分", itemText.includes("质量分 9/10"));
ok("显示冲突警示", itemText.includes("与手册现有条款可能矛盾"));
ok("显示群聊出处", itemText.includes("群聊出处"));
ok("显示可并入的 HTML 片段", itemText.includes("300dpi"));

section("5. 消化台：采纳");
await page.click('#digestList button[data-act="adopt"]');
await page.waitForTimeout(1200);
ok("采纳后状态变为已采纳", db.qq_digests[0] && db.qq_digests[0].status === "adopted", db.qq_digests[0] && db.qq_digests[0].status);
ok("已采纳提示", (await page.textContent("#digestMsg")).includes("手册页会立即显示"), await page.textContent("#digestMsg"));
await page.click('#tabs .tab[data-st="adopted"]');
await page.waitForTimeout(700);
ok("切到已采纳标签能看到条目", (await page.locator('#digestList .item.adopted').count()) === 1);

section("6. 手册页：运行时注入");
const page2 = await ctx.newPage();
const errs2 = [];
page2.on("console", (m) => { if (m.type() === "error") errs2.push(m.text()); });
await page2.goto(SITE + "/app/jinbang/index.html", { waitUntil: "networkidle" });
await page2.fill("#jpPwd", "CreativeLearner I love you");
await page2.click("#jpOk");
await page2.waitForTimeout(3500);

const frame = page2.frameLocator("#helpFrame");
const injected = await frame.locator(".jb-incr").count();
ok("增量已注入到手册页", injected >= 1, "注入数=" + injected);
if (injected >= 1) {
  const injText = await frame.locator(".jb-incr").first().textContent();
  ok("增量内容正确", injText.includes("300dpi"), injText.slice(0, 120));
  ok("增量显示标题", injText.includes("扫描分辨率实测"));
  ok("增量显示冲突提示", injText.includes("可能与手册旧条款矛盾") || injText.includes("200dpi"));
  // 确认落在 scan 章节里
  const inScan = await frame.locator("section#scan .jb-incr").count();
  ok("增量落在「扫描与识别」章节内", inScan >= 1, "scan 内=" + inScan);
  const badge = await page2.locator("#jbBadge").textContent();
  ok("顶栏显示增量徽标", badge && badge.includes("增量"), badge);
}
const realErrs2 = errs2.filter((e) => !/favicon|net::ERR_|Failed to load resource/.test(e));
ok("手册页无 JS 运行时错误", realErrs2.length === 0, realErrs2.slice(0, 2).join(" | "));

section("7. 未授权时不注入");
// 用全新上下文（无 sessionStorage）：未解锁状态下错误口令必须被拒
const ctx2 = await browser.newContext();
const page3 = await ctx2.newPage();
await page3.goto(SITE + "/app/jinbang/index.html", { waitUntil: "networkidle" });
await page3.waitForTimeout(500);
const initiallyLocked = await page3.evaluate(function(){ return getComputedStyle(document.getElementById("gate")).display !== "none"; });
ok("新会话首次访问处于锁定状态", initiallyLocked);
await page3.fill("#jpPwd", "wrong wrong");
await page3.click("#jpOk");
await page3.waitForTimeout(1500);
const dbg = await page3.evaluate(function(){
  var g=document.getElementById("gate"), e=document.getElementById("jpErr"), t=document.getElementById("topbar");
  return { gateDisplay:g?g.style.display:"(无)", gateComputed:g?getComputedStyle(g).display:"(无)",
           err:e?e.textContent:"", topbarDisplay:t?t.style.display:"(无)",
           frameVisible: document.getElementById("helpFrame").style.display };
});
const gateShown = await page3.evaluate(function(){ return getComputedStyle(document.getElementById("gate")).display !== "none"; });
ok("错误口令不解锁", gateShown, JSON.stringify(dbg));
const gatedInject = await page3.frameLocator("#helpFrame").locator(".jb-incr").count().catch(() => 0);
ok("错误口令下没有注入任何增量", gatedInject === 0, "注入数=" + gatedInject);
await ctx2.close();

// 无令牌直接请求 published → 401
const noTok = await fetch(SITE + "/api/qq-sync?action=published");
ok("无令牌请求 published → 401", noTok.status === 401, "status=" + noTok.status);
const badTok = await fetch(SITE + "/api/qq-sync?action=published", { headers: { "x-jb-token": "deadbeef" } });
ok("伪造令牌 → 401", badTok.status === 401, "status=" + badTok.status);
const tokRes = await fetch(SITE + "/api/qq-sync?action=token&pass=CreativeLearner%20I%20love%20you");
ok("正确口令换令牌成功", tokRes.status === 200, "status=" + tokRes.status);
const tokJson = await tokRes.json();
ok("令牌非空", tokJson.token && tokJson.token.length === 64, String(tokJson.token || "").length);
const withTok = await fetch(SITE + "/api/qq-sync?action=published", { headers: { "x-jb-token": tokJson.token } });
ok("带有效令牌可取增量", withTok.status === 200, "status=" + withTok.status);
const wtJson = await withTok.json();
ok("带令牌返回已采纳增量", wtJson.items && wtJson.items.length === 1, "items=" + (wtJson.items || []).length);
const badPass = await fetch(SITE + "/api/qq-sync?action=token&pass=wrong");
ok("错误口令换令牌 → 401", badPass.status === 401, "status=" + badPass.status);

section("8. 合并后不再重复注入");
await page.click('#tabs .tab[data-st="adopted"]');
await page.waitForTimeout(800);
const mergedBtn = await page.locator('#digestList button[data-act="merged"]').count();
if (mergedBtn) {
  await page.click('#digestList button[data-act="merged"]');
  await page.waitForTimeout(1200);
  ok("标记并入手册成功", db.qq_digests[0].status === "merged", db.qq_digests[0].status);
  const withTok2 = await fetch(SITE + "/api/qq-sync?action=published", { headers: { "x-jb-token": tokJson.token } });
  const wt2 = await withTok2.json();
  ok("merged 后不再返回该增量（避免与正文重复）", (wt2.items || []).length === 0, "items=" + (wt2.items || []).length);
} else {
  ok("标记并入手册成功", false, "找不到 merged 按钮");
}

section("9. 整体健康检查");
const realErrs = consoleErrs.filter((e) => !/favicon|net::ERR_|Failed to load resource/.test(e));
ok("消化台无 JS 运行时错误", realErrs.length === 0, realErrs.slice(0, 3).join(" | "));
// 预期内的失败：登录探测的 401（故意用错口令）、favicon/静态资源 404
const realBad = badReqs.filter((b) => !/favicon/.test(b) && !/401 GET \/api\/qq-sync\?action=stats/.test(b));
ok("无意外失败请求", realBad.length === 0, realBad.slice(0, 3).join(" | "));

await page.screenshot({ path: "/tmp/e2e/shot-sync.png", fullPage: true });
await page2.screenshot({ path: "/tmp/e2e/shot-inject.png", fullPage: false });

// 滚到 scan 章节，拍下增量注入的实际效果
try {
  // 直接对增量元素本身截图（不受 iframe 滚动位置影响）
  const inj = page2.frameLocator("#helpFrame").locator(".jb-incr").first();
  await inj.scrollIntoViewIfNeeded();
  await page2.waitForTimeout(600);
  await inj.screenshot({ path: "/tmp/e2e/shot-inject-section.png" });
  console.log("  📸 已拍摄增量元素");
} catch (e) {
  console.log("  ⚠️ 章节截图失败：" + (e && e.message));
}

console.log("\n" + "═".repeat(56));
console.log("通过 " + pass + " / " + (pass + fail));
if (fail) {
  console.log("\n失败项：");
  failures.forEach((f) => console.log("  · " + f));
}
await browser.close();
mock.close();
site.close();
process.exit(fail ? 1 : 0);
