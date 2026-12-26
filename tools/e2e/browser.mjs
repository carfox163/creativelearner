// 浏览器冒烟测试：本地静态服务 + 真实函数派发 + Playwright 走一遍两个新页面
// 用法：xvfb-run -a node tools/e2e/browser.mjs
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { createRequire } from "node:module";
import { state, start as startMock } from "./mock.mjs";

const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const PORT = 8878;
const MOCK_PORT = 8879;
const BASE = "http://127.0.0.1:" + PORT;

process.env.SUPABASE_URL = BASE;
process.env.SUPABASE_SECRET_KEY = "sb_test_secret_key";
process.env.ADMIN_PASS = "s3cr3t";
process.env.SITE_URL = BASE;

const pub = (await import(pathToFileURL(REPO + "/netlify/functions/shares-public.mjs").href)).default;
const adm = (await import(pathToFileURL(REPO + "/netlify/functions/shares-admin.mjs").href)).default;

const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".enc": "text/plain", ".png": "image/png", ".svg": "image/svg+xml" };

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, BASE);
  let p = url.pathname;

  // ---- mock 的 PostgREST / ai-proxy：转发到 mock server ----
  if (p.startsWith("/rest/v1/") || p === "/api/ai-proxy") {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const body = chunks.length ? Buffer.concat(chunks) : undefined;
    const headers = { ...req.headers, host: "127.0.0.1:" + MOCK_PORT };
    const r = await fetch("http://127.0.0.1:" + MOCK_PORT + req.url, { method: req.method, headers, body: req.method === "GET" ? undefined : body });
    const out = {};
    r.headers.forEach((v, k) => { out[k] = v; });
    res.writeHead(r.status, out);
    res.end(Buffer.from(await r.arrayBuffer()));
    return;
  }

  // ---- API 派发（真实 Netlify Function）----
  if (p === "/api/shares-public" || p === "/api/shares-admin") {
    const handler = p.endsWith("admin") ? adm : pub;
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const body = chunks.length ? Buffer.concat(chunks) : undefined;
    const headers = {};
    for (const [k, v] of Object.entries(req.headers)) if (k !== "host" && k !== "content-length") headers[k] = v;
    const r = await handler(new Request(BASE + req.url, {
      method: req.method, headers,
      body: (req.method === "GET" || req.method === "HEAD") ? undefined : body
    }));
    const out = {};
    r.headers.forEach((v, k) => { out[k] = v; });
    res.writeHead(r.status, out);
    res.end(Buffer.from(await r.arrayBuffer()));
    return;
  }

  // ---- 静态文件 ----
  if (p === "/") p = "/app/jinbang-shares/index.html";
  const file = path.join(REPO, decodeURIComponent(p));
  if (!file.startsWith(REPO) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404); res.end("404"); return;
  }
  res.writeHead(200, { "Content-Type": MIME[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});

const mockServer = await startMock(MOCK_PORT);
await new Promise((r) => server.listen(PORT, "127.0.0.1", r));

// 预置数据
state.tables.share_experiences.push(
  { id: 1, title: "扫描分辨率实测：300dpi 才不漏小字", content: "我们学校用 300dpi 扫描，200dpi 会漏掉脚注。步骤：① 扫描仪设 300dpi；② 选 JPEG 保存。", guest_name: "李老师", topic: "扫描识别", chapter_ref: "scan", chapter_title: "扫描与识别", vote_up: 2, quality_score: 8, quality_note: "含具体参数", adopted: false, adopted_at: null, conflict_flag: false, conflict_note: "", draft_action: "", draft_title: "", draft_html: "", draft_target: "", status: "approved", ip_hash: "h1", created_at: "2026-12-20T03:00:00Z" },
  { id: 2, title: "判重误判的规避办法", content: "把被判重的题拆成单独文件分批上传，可以绕过系统的重复判定。", guest_name: "", topic: "题库导入", chapter_ref: "tiku", chapter_title: "题库与试题导入", vote_up: 5, quality_score: 9, quality_note: "路径清晰", adopted: true, adopted_at: "2026-12-21T03:00:00Z", conflict_flag: false, conflict_note: "", draft_action: "merge", draft_title: "判重误判", draft_html: '<div class="callout tip">…</div>', draft_target: "tiku", status: "approved", ip_hash: "h2", created_at: "2026-12-21T03:00:00Z" }
);

const require2 = createRequire("/root/.nvm/versions/node/v22.22.3/lib/node_modules/");
const { chromium } = require2("playwright");

let pass = 0, fail = 0; const failures = [];
const ok = (n, c, e) => { if (c) { pass++; console.log("  ✅ " + n); } else { fail++; failures.push(n + (e ? " → " + e : "")); console.log("  ❌ " + n + (e ? " → " + e : "")); } };

const browser = await chromium.launch({ headless: true, args: ["--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await ctx.newPage();
const consoleErrs = [];
page.on("pageerror", (e) => consoleErrs.push(String(e)));
page.on("console", (m) => { if (m.type() === "error") consoleErrs.push(m.text()); });
const badReqs = [];
page.on("response", async (r) => {
  if (r.status() >= 400) {
    let body = "";
    try { body = (await r.text()).slice(0, 200); } catch (e) {}
    badReqs.push(r.status() + " " + r.request().method() + " " + r.url() + " → " + body);
  }
});

console.log("\n▶ 【公开页 /app/jinbang-shares/】");
await page.goto(BASE + "/app/jinbang-shares/index.html", { waitUntil: "networkidle" });
await page.waitForTimeout(400);

ok("页面标题正确", (await page.title()).includes("经验分享墙"), await page.title());
ok("渲染出 2 张卡片", (await page.locator("#list .sc").count()) === 2, "count=" + (await page.locator("#list .sc").count()));
ok("计数文案正确", (await page.locator("#count").textContent()).includes("共 2 条"), await page.locator("#count").textContent());
ok("章节下拉 27 项（含「不指定」）", (await page.locator("#chapter option").count()) === 27, "opt=" + (await page.locator("#chapter option").count()));
ok("下拉含「扫描与识别」", (await page.locator("#chapter").textContent()).includes("扫描与识别"));
ok("卡片显示对应章节链接", (await page.locator("#list .sc .chap a").count()) === 2, "n=" + (await page.locator("#list .sc .chap a").count()));
const chapHrefs = await page.locator("#list .sc .chap a").evaluateAll((els) => els.map((e) => e.getAttribute("href")));
ok("章节链接指向手册锚点（#scan 与 #tiku 都在）", chapHrefs.some((h) => (h || "").includes("../jinbang/index.html#scan")) && chapHrefs.some((h) => (h || "").includes("../jinbang/index.html#tiku")), JSON.stringify(chapHrefs));
ok("匿名显示为「匿名老师」", (await page.locator("#list").textContent()).includes("匿名老师"));
ok("已采纳徽标显示", (await page.locator("#list .adopted").count()) === 1);
ok("质量分显示", (await page.locator("#list .qscore").count()) === 2);
ok("投票按钮显示票数（按票数倒序，首位是 5 票）", (await page.locator("#list .vote").first().textContent()).includes("有用 5"), await page.locator("#list .vote").first().textContent());

await page.locator("#list .vote").first().click();
await page.waitForTimeout(700);
ok("投票后按钮变 done 态", ((await page.locator("#list .vote").first().getAttribute("class")) || "").includes("done"));
ok("投票后票数 +1", (await page.locator("#list .vote").first().textContent()).includes("有用 6"), await page.locator("#list .vote").first().textContent());
ok("投票写入 share_votes", state.tables.share_votes.length === 1, "n=" + state.tables.share_votes.length);

await page.fill("#search", "判重");
await page.waitForTimeout(250);
ok("搜索过滤生效（剩 1 条）", (await page.locator("#list .sc").count()) === 1, "n=" + (await page.locator("#list .sc").count()));
await page.fill("#search", "");
await page.waitForTimeout(200);

await page.fill("#title", "浏览器冒烟测试提交的一条经验");
await page.fill("#content", "这是浏览器端到端测试写入的一条分享内容，用于验证发布链路。");
await page.selectOption("#topic", "阅卷");
await page.selectOption("#chapter", "yuejuan");
await page.fill("#name", "冒烟测试");
await page.click("#submitBtn");
await page.waitForTimeout(800);
ok("发布成功提示", (await page.locator("#formMsg").textContent()).includes("发布成功"), await page.locator("#formMsg").textContent());
ok("新分享已置顶显示", (await page.locator("#list .sc").first().textContent()).includes("浏览器冒烟测试"));
ok("新分享带章节跳转", ((await page.locator("#list .sc").first().locator(".chap a").getAttribute("href")) || "").includes("#yuejuan"));
ok("数据库确实落库 3 条", state.tables.share_experiences.length === 3, "n=" + state.tables.share_experiences.length);
await page.screenshot({ path: "/tmp/e2e/shot-public.png", fullPage: true });

console.log("\n▶ 【管理员页 /app/jinbang-admin/】");
await page.goto(BASE + "/app/jinbang-admin/index.html", { waitUntil: "networkidle" });
await page.waitForTimeout(300);
await page.fill("#pass", "s3cr3t");
await page.click("#loginBtn");
await page.waitForTimeout(900);
ok("登录后列表出现条目", (await page.locator("#list .item").count()) === 3, "n=" + (await page.locator("#list .item").count()));
const adminText = await page.locator("body").textContent();
ok("列表显示 AI 消化按钮", adminText.includes("AI 消化"));
ok("列表显示采纳按钮", adminText.includes("采纳"));
ok("列表显示质量分按钮", adminText.includes("质量分"));
ok("顶部有导出 Markdown 按钮", adminText.includes("导出 Markdown"));
ok("顶部有批量质量评分", adminText.includes("批量质量评分"));

// AI 消化（点第一条的 🤖 AI 消化）
await page.locator('[data-digest]').first().click();
await page.waitForTimeout(1200);
const digestMsg = await page.locator("#listMsg").textContent();
ok("AI 消化返回结论提示", /消化完成/.test(digestMsg || ""), digestMsg);
ok("消化结论含冲突检测", /矛盾|未发现与手册条款的矛盾/.test(digestMsg || ""), digestMsg);
ok("消化后草稿落库", state.tables.share_experiences.some((s) => s.draft_html && s.draft_html.indexOf("callout") >= 0));
ok("草稿区显示「复制草稿 HTML」", (await page.locator("[data-copy]").count()) >= 1);
await page.screenshot({ path: "/tmp/e2e/shot-admin.png", fullPage: true });

console.log("\n▶ 【控制台错误】");
const realErrs = consoleErrs.filter((e) => !/favicon/i.test(e));
ok("无 JS 运行时错误", realErrs.length === 0, realErrs.slice(0, 3).join(" | "));
console.log("\n--- 失败请求清单 ---");
badReqs.forEach((b) => console.log("  " + b));
if (!badReqs.length) console.log("  （无）");

console.log("\n════════════════════════════");
console.log("通过 " + pass + " 项，失败 " + fail + " 项");
if (fail) { console.log("失败明细："); failures.forEach((f) => console.log("  · " + f)); }
console.log("════════════════════════════");

await browser.close();
server.close();
mockServer.close();
process.exit(fail ? 1 : 0);
