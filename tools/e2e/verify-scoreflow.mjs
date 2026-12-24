// 金考帮手册页：新「④ 期末成绩录入与审核」章节渲染验证
// 用法：node tools/e2e/verify-scoreflow.mjs
//
// 校验：解密 assets/jinbang-help.enc → 渲染手册页 → 断言新小节存在、
//       表格/提示框渲染正常、旧流程描述已被替换、官方链接可点。

import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const PORT = Number(process.env.JB_MANUAL_TEST_PORT || 8931);

let pass = 0, fail = 0;
const failures = [];
function ok(name, cond, extra) {
  if (cond) { pass++; console.log("  ✓ " + name); }
  else { fail++; failures.push(name + (extra ? " → " + extra : "")); console.log("  ✗ " + name + (extra ? " → " + extra : "")); }
}
function section(t) { console.log("\n── " + t + " ──"); }

const STATIC = {
  "/": "app/jinbang/index.html",
  "/app/jinbang/index.html": "app/jinbang/index.html",
  "/assets/jinbang-help.enc": "assets/jinbang-help.enc",
};
const MIME = { ".html": "text/html; charset=utf-8", ".enc": "application/octet-stream" };

const server = http.createServer((req, res) => {
  const url = new URL(req.url, "http://x");
  const rel = STATIC[url.pathname];
  if (!rel) { res.writeHead(404); res.end("not found"); return; }
  const buf = fs.readFileSync(path.join(REPO, rel));
  res.writeHead(200, { "Content-Type": MIME[path.extname(rel)] || "application/octet-stream" });
  res.end(buf);
});
await new Promise((r) => server.listen(PORT, r));

// Playwright 从全局 npm 解析
const { createRequire } = await import("node:module");
let chromium = null;
for (const dir of [process.env.NPM_GLOBAL_ROOT, "/root/.nvm/versions/node/v22.22.3/lib/node_modules", "/usr/lib/node_modules"]) {
  if (!dir) continue;
  try { const req = createRequire(dir + "/"); ({ chromium } = req("playwright")); break; } catch (e) {}
}
if (!chromium) { console.error("❌ 找不到 playwright"); process.exit(1); }

const browser = await chromium.launch({ args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1400, height: 1000 } });
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));

const PASS = "CreativeLearner I love you";
await page.goto("http://127.0.0.1:" + PORT + "/app/jinbang/index.html", { waitUntil: "domcontentloaded" });

section("1. 解锁手册");
await page.fill("#jpPwd", PASS);
await page.click("#jpOk");
await page.waitForTimeout(2500);
ok("口令框消失（已解锁）", await page.locator("#jpPwd").isVisible().catch(() => false) === false);
ok("iframe 已挂载", await page.locator("#helpFrame").count() === 1);

// 取 iframe 内容
const frame = page.frames().find((f) => f !== page.mainFrame());
ok("找到手册 iframe", !!frame);
if (!frame) { await browser.close(); server.close(); process.exit(1); }

const body = await frame.locator("body").innerHTML();
const text = await frame.locator("body").innerText();

section("2. 新增小节存在");
ok("含「④ 期末成绩录入与审核（2026-2027-1 新规）」", text.includes("④ 期末成绩录入与审核"));
ok("含「今年成绩录入方式有变化」", text.includes("今年成绩录入方式有变化"));
ok("含 OBE 认证系统录入要求", text.includes("OBE 认证系统"));
ok("含官方通知链接", body.includes("cdtujwc.cdtu.edu.cn/info/1887/8965.htm"));
ok("链接在新窗口打开且带 noopener",
  /href="https:\/\/cdtujwc\.cdtu\.edu\.cn\/info\/1887\/8965\.htm"[^>]*rel="noopener"/.test(body) ||
  /rel="noopener"[^>]*href="https:\/\/cdtujwc\.cdtu\.edu\.cn\/info\/1887\/8965\.htm"/.test(body));

section("3. 四类例外课程");
for (const t of ["通识公共选修课", "微专业课程", "往届学生重修课程", "临班"]) {
  ok("含例外课程：" + t, text.includes(t));
}

section("4. 五步流程表");
for (const t of ["建立专业人才培养方案", "新建课程大纲与教学班", "录入教学班各项成绩",
                 "同步成绩", "审核课程成绩", "专业负责人", "课程负责人", "课程成绩录入人", "成绩审核人"]) {
  ok("含流程要素：" + t, text.includes(t));
}

section("5. 录入前提与卡点");
ok("含录入前提说明", text.includes("课程负责人") && text.includes("教学班信息"));
ok("含卡点排查", text.includes("卡点排查"));
ok("含同步后空白的排查", text.includes("教务系统成绩录入页面是空的") || text.includes("仍是空"));

section("6. 旧流程描述已被替换");
const idxOld = body.indexOf("教务系统》学生成绩录入（成绩比例按大纲");
ok("ailearn 旧速查已被替换", idxOld === -1);
ok("ailearn 新速查存在", body.includes("期末成绩先在金考 OBE 认证系统录入教学班各项成绩"));
ok("v15 已补充新规", body.includes("2026-12-24 教务处通知：期末成绩录入方式变了"));
ok("AI 指令已加第 6 条", body.includes("涉及期末成绩录入时，先确认课程类型"));

section("7. 结构完整性");
const secCount = (body.match(/<section id=/g) || []).length;
ok("章节数仍为 26", secCount === 26, "实际 " + secCount);
const sfCount = (body.match(/④ 期末成绩录入与审核/g) || []).length;
ok("新小节只出现一次", sfCount === 1, "实际 " + sfCount);
ok("新小节位于 chengji 章节内", await frame.locator('section#chengji h2#jb-sf-2026-1').count() === 1);

section("8. 视觉截图");
await frame.locator('section#chengji h2#jb-sf-2026-1').scrollIntoViewIfNeeded();
await page.waitForTimeout(400);
await frame.locator('section#chengji').screenshot({ path: "/tmp/e2e/shot-scoreflow.png" });
ok("已截取新小节", fs.existsSync("/tmp/e2e/shot-scoreflow.png"));

section("9. 无 JS 错误");
ok("手册页无 JS 运行时错误", errors.length === 0, errors.join(" | "));

console.log("\n══════════════════════════════════════════════════════════════");
console.log(`通过 ${pass} / ${pass + fail}`);
if (fail) { console.log("失败：" + failures.join("; ")); }
await browser.close();
server.close();
process.exit(fail ? 1 : 0);
