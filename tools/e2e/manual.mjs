// 手册内嵌分享墙的渲染验证
// 用法：node tools/e2e/manual.mjs
// 做法：就地解密 assets/jinbang-help.enc（与应用端同一套 PBKDF2 + AES-GCM 参数），
//       起一个静态服务把解密后的明文喂给浏览器，检查分享墙相关的补丁是否生效。
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { createRequire } from "node:module";

const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const PORT = 8880;

// ---------- 就地解密手册 ----------
const PHRASE = Buffer.from("Q3JlYXRpdmVMZWFybmVyIEkgbG92ZSB5b3U=", "base64").toString("utf8");
const SALT = Buffer.from("Q3JlYXRpdmVMZWFybmVyOjpqaW5iYW5nOjp2MTo6c2FsdA==", "base64").toString("utf8");
const key = crypto.pbkdf2Sync(PHRASE, SALT, 100000, 32, "sha256");
const [ivS, tagS, dataS] = fs.readFileSync(path.join(REPO, "assets/jinbang-help.enc"), "utf8").trim().split(":");
const dec = crypto.createDecipheriv("aes-256-gcm", key, Buffer.from(ivS, "base64"));
dec.setAuthTag(Buffer.from(tagS, "base64"));
const PLAIN = Buffer.concat([dec.update(Buffer.from(dataS, "base64")), dec.final()]);
const PLAIN_PATH = "/tmp/jb-plain-e2e.html";
fs.writeFileSync(PLAIN_PATH, PLAIN);
console.log("手册解密成功：" + PLAIN.length + " 字节");

const server = http.createServer((req, res) => {
  const p = req.url.split("?")[0];
  const f = p === "/" ? PLAIN_PATH : p;
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("404"); return; }
  res.writeHead(200, { "Content-Type": f.endsWith(".html") ? "text/html; charset=utf-8" : "application/octet-stream" });
  fs.createReadStream(f).pipe(res);
});
await new Promise((r) => server.listen(PORT, "127.0.0.1", r));

const require2 = createRequire("/root/.nvm/versions/node/v22.22.3/lib/node_modules/");
const { chromium } = require2("playwright");

let pass = 0, fail = 0; const failures = [];
const ok = (n, c, e) => { if (c) { pass++; console.log("  ✅ " + n); } else { fail++; failures.push(n + (e ? " → " + e : "")); console.log("  ❌ " + n + (e ? " → " + e : "")); } };

const browser = await chromium.launch({ headless: true, args: ["--no-sandbox"] });
const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
const errs = [];
page.on("pageerror", (e) => errs.push(String(e)));

await page.goto("http://127.0.0.1:" + PORT + "/", { waitUntil: "load" });
await page.waitForTimeout(800);

console.log("\n▶ 【手册内嵌分享墙】");
const chapN = await page.evaluate(() => (window.__JB_SHARE_CHAPTERS__ || []).length);
ok("章节常量已注入（26 项）", chapN === 26, String(chapN));
ok("章节常量含 home/sharewall/aiqa", await page.evaluate(() => {
  const ids = (window.__JB_SHARE_CHAPTERS__ || []).map((c) => c.id);
  return ids.includes("home") && ids.includes("sharewall") && ids.includes("aiqa");
}));

const secIds = await page.evaluate(() => Array.from(document.querySelectorAll("section[id]")).map((s) => s.id));
ok("章节常量与真实 section id 完全一致", await page.evaluate(() => {
  const ids = (window.__JB_SHARE_CHAPTERS__ || []).map((c) => c.id);
  const secs = Array.from(document.querySelectorAll("section[id]")).map((s) => s.id);
  return ids.length === secs.length && ids.every((x) => secs.indexOf(x) >= 0);
}), secIds.length + " 个 section");

ok("分享面板有「对应手册章节」下拉", (await page.locator("#shChapter").count()) === 1);
ok("免口令公开页入口存在", (await page.locator("#swOpenPublic").count()) === 1);
ok("入口指向免口令公开页", ((await page.locator("#swOpenPublic").getAttribute("href")) || "").includes("jinbang-shares"),
   await page.locator("#swOpenPublic").getAttribute("href"));

await page.evaluate(() => { const btn = document.getElementById("swAsk"); if (btn) btn.click(); });
await page.waitForTimeout(600);
const optCount = await page.locator("#shChapter option").count();
ok("面板打开后章节下拉已填充（26 + 不指定 = 27）", optCount === 27, "opt=" + optCount);

const bodyTxt = await page.locator("body").textContent();
ok("手册内含投票按钮文案", bodyTxt.includes("有用") || bodyTxt.includes("👍"));
ok("手册内含「免口令公开页」", bodyTxt.includes("免口令公开页"));
ok("手册版本号已到 v1.8", /v1\.8/.test(bodyTxt), (bodyTxt.match(/v1\.\d/g) || []).slice(0, 3).join(","));

await page.screenshot({ path: "/tmp/e2e/shot-manual.png", fullPage: false });
ok("无 JS 运行时错误", errs.length === 0, errs.slice(0, 2).join(" | "));

console.log("\n通过 " + pass + " 项，失败 " + fail + " 项");
if (fail) { console.log("失败明细："); failures.forEach((f) => console.log("  · " + f)); }

await browser.close();
server.close();
process.exit(fail ? 1 : 0);
