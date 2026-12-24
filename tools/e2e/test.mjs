// 金考帮 · 经验分享墙 —— 函数级端到端测试（mock PostgREST + mock ai-proxy）
// 用法：node tools/e2e/test.mjs
import { pathToFileURL } from "node:url";
import path from "node:path";
import { start, state } from "./mock.mjs";

const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const PORT = 8877;
const BASE = "http://127.0.0.1:" + PORT;

process.env.SUPABASE_URL = BASE;
process.env.SUPABASE_SECRET_KEY = "sb_test_secret_key";
process.env.ADMIN_PASS = "s3cr3t";
process.env.SITE_URL = BASE;
process.env.SHARE_SALT = "test-salt";

const server = await start(PORT);

const pub = (await import(pathToFileURL(REPO + "/netlify/functions/shares-public.mjs").href)).default;
const adm = (await import(pathToFileURL(REPO + "/netlify/functions/shares-admin.mjs").href)).default;

let pass = 0, fail = 0;
const failures = [];
function ok(name, cond, extra) {
  if (cond) { pass++; console.log("  ✅ " + name); }
  else { fail++; failures.push(name + (extra ? " → " + extra : "")); console.log("  ❌ " + name + (extra ? " → " + extra : "")); }
}
function section(t) { console.log("\n▶ " + t); }

function req(url, opts) {
  const o = opts || {};
  const headers = Object.assign({}, o.headers || {});
  if (o.body !== undefined) headers["Content-Type"] = "application/json";
  return new Request(url, {
    method: o.method || "GET",
    headers,
    body: o.body === undefined ? undefined : JSON.stringify(o.body)
  });
}
const adminH = { "x-admin-pass": "s3cr3t" };

// ═══════════════ 公开端 ═══════════════
section("【公开端 shares-public】");

// 1) 空表读取
let r = await pub(req(BASE + "/api/shares-public"));
let j = await r.json();
ok("GET 列表返回 200", r.status === 200, "status=" + r.status);
ok("GET 列表返回 shares 数组", Array.isArray(j.shares));
ok("GET 列表返回 topics（10 个环节）", Array.isArray(j.topics) && j.topics.length === 10, "len=" + (j.topics || []).length);
ok("GET 列表返回 chapters（26 个手册章节）", Array.isArray(j.chapters) && j.chapters.length === 26, "len=" + (j.chapters || []).length);

// 2) 提交校验
r = await pub(req(BASE + "/api/shares-public", { method: "POST", body: { title: "短", content: "太短了" } }));
j = await r.json();
ok("提交：标题太短 → 400", r.status === 400 && /标题太短/.test(j.error || ""), j.error);

r = await pub(req(BASE + "/api/shares-public", { method: "POST", body: { title: "扫描分辨率怎么定才不漏字", content: "太短" } }));
j = await r.json();
ok("提交：内容太短 → 400", r.status === 400 && /内容太短/.test(j.error || ""), j.error);

// 3) 正常提交（含章节引用 + 非法章节回落）
r = await pub(req(BASE + "/api/shares-public", {
  method: "POST",
  body: {
    title: "扫描分辨率实测：300dpi 才不漏小字",
    content: "我们学校用 300dpi 扫描，200dpi 会漏掉脚注。步骤：① 扫描仪设 300dpi；② 选 JPEG 保存；③ 导入时勾『匹配原始尺寸』。实测有效。",
    guest_name: "李老师", topic: "扫描识别", chapter_ref: "scan", contact: "li@school.edu"
  }
}));
j = await r.json();
ok("提交成功 → 200", r.status === 200, JSON.stringify(j).slice(0, 120));
ok("提交返回 share.id", !!j.share && j.share.id > 0);
ok("提交写入 chapter_ref=scan", j.share.chapter_ref === "scan");
ok("提交自动带出 chapter_title", j.share.chapter_title === "扫描与识别", j.share.chapter_title);
ok("提交 status 默认 approved（直接公开）", state.tables.share_experiences[0].status === "approved");
const shareId = j.share.id;

r = await pub(req(BASE + "/api/shares-public", {
  method: "POST",
  body: { title: "一个非法章节的测试用例", content: "这里故意传一个不存在的章节 id 看看会不会被打回。", chapter_ref: "not_exist" }
}));
j = await r.json();
ok("非法 chapter_ref 静默回落为空（不打断发布）", r.status === 200 && j.share.chapter_ref === "", JSON.stringify(j.share && j.share.chapter_ref));

// 4) 投票（建议④）
r = await pub(req(BASE + "/api/shares-public?action=vote", {
  method: "POST", headers: { "x-nf-client-connection-ip": "1.2.3.4" },
  body: { id: shareId }
}));
j = await r.json();
ok("投票 → 200 且提示感谢", r.status === 200 && /感谢认可/.test(j.message || ""), j.message);
ok("投票后 vote_up=1", state.tables.share_experiences.find((s) => s.id === shareId).vote_up === 1);
ok("share_votes 落了明细", state.tables.share_votes.length === 1);

// 同 IP 重复投票 → 幂等
r = await pub(req(BASE + "/api/shares-public?action=vote", {
  method: "POST", headers: { "x-nf-client-connection-ip": "1.2.3.4" },
  body: { id: shareId }
}));
j = await r.json();
ok("同 IP 重复投票 → 提示已投过", r.status === 200 && /投过票/.test(j.message || ""), j.message);
ok("同 IP 重复投票不重复计数", state.tables.share_experiences.find((s) => s.id === shareId).vote_up === 1,
   "vote_up=" + state.tables.share_experiences.find((s) => s.id === shareId).vote_up);

// 不同 IP 可再投
r = await pub(req(BASE + "/api/shares-public?action=vote", {
  method: "POST", headers: { "x-nf-client-connection-ip": "5.6.7.8" },
  body: { id: shareId }
}));
j = await r.json();
ok("不同 IP 再投 → 计数=2", state.tables.share_experiences.find((s) => s.id === shareId).vote_up === 2,
   "vote_up=" + state.tables.share_experiences.find((s) => s.id === shareId).vote_up);

// 无来源 IP → 拒绝
r = await pub(req(BASE + "/api/shares-public?action=vote", { method: "POST", body: { id: shareId } }));
j = await r.json();
ok("无来源 IP 投票 → 400", r.status === 400 && /来源/.test(j.error || ""), "status=" + r.status + " " + j.error);

// action 写在 body 里（不带 query）也要认
r = await pub(req(BASE + "/api/shares-public", {
  method: "POST", headers: { "x-nf-client-connection-ip": "9.9.9.9" },
  body: { action: "vote", id: shareId }
}));
j = await r.json();
ok("action 写在 body 里也能投票（兼容写法）", r.status === 200 && /感谢认可|投过票/.test(j.message || ""), "status=" + r.status + " " + j.message);

// 5) 排序：按 vote_up desc, quality_score desc
r = await pub(req(BASE + "/api/shares-public"));
j = await r.json();
ok("列表按 vote_up 倒序返回", j.shares.length >= 2 && j.shares[0].vote_up >= j.shares[1].vote_up,
   JSON.stringify(j.shares.map((s) => s.vote_up)));

// 6) Markdown 导出（建议③）
r = await pub(req(BASE + "/api/shares-public?format=md"));
j = await r.json();
ok("未带管理员口令导出 → 401", r.status === 401, "status=" + r.status);

r = await pub(req(BASE + "/api/shares-public?format=md", { headers: adminH }));
const md = await r.text();
ok("带管理员口令导出 → 200", r.status === 200, "status=" + r.status);
ok("导出 Content-Type 是 markdown", (r.headers.get("content-type") || "").includes("text/markdown"));
ok("导出带 attachment 文件名", (r.headers.get("content-disposition") || "").includes("jinbang-shares.md"));
ok("导出含一级标题", md.startsWith("# 金考帮 · 访客实战经验"));
ok("导出按 topic 分组", md.includes("## 扫描识别"));
ok("导出含章节引用标注", md.includes("对应手册章节：扫描与识别"));
ok("导出含分享者署名", md.includes("李老师"));
ok("导出含票数", /有用票数：\d/.test(md), md.split("\n").filter((l) => l.includes("有用票数")).join(" | "));

// 7) 表不存在时的降级
state.failTable.add("share_experiences");
r = await pub(req(BASE + "/api/shares-public"));
j = await r.json();
ok("表不存在 → 透传上游错误码（前端可据此提示建表）", r.status === 404 && j.detail && j.detail.code === "PGRST205",
   "status=" + r.status + " detail=" + JSON.stringify(j.detail));
state.failTable.delete("share_experiences");

// 8) 方法限制
r = await pub(req(BASE + "/api/shares-public", { method: "DELETE" }));
ok("DELETE → 405", r.status === 405, "status=" + r.status);

// ═══════════════ 管理员端 ═══════════════
section("【管理员端 shares-admin】");

// 9) 鉴权
r = await adm(req(BASE + "/api/shares-admin?action=list"));
j = await r.json();
ok("无口令 → 401", r.status === 401, "status=" + r.status);

r = await adm(req(BASE + "/api/shares-admin?action=list", { headers: { "x-admin-pass": "wrong" } }));
ok("错误口令 → 401", r.status === 401, "status=" + r.status);

r = await adm(req(BASE + "/api/shares-admin?action=list", { headers: adminH }));
j = await r.json();
ok("正确口令 list → 200", r.status === 200, "status=" + r.status);
ok("list 返回全部分享（含待审）", Array.isArray(j.shares) && j.shares.length >= 2);
ok("list 带出 draft/conflict 字段", j.shares[0] && "draft_action" in j.shares[0] && "conflict_flag" in j.shares[0]);

// 10) AI 消化（建议①②）
r = await adm(req(BASE + "/api/shares-admin", { method: "POST", headers: adminH, body: { action: "digest", id: shareId } }));
j = await r.json();
ok("digest → 200", r.status === 200, JSON.stringify(j).slice(0, 160));
ok("digest 产出草稿", j.results && j.results[0] && !!j.results[0].html);
ok("digest 判定 action=merge", j.results && j.results[0].action === "merge", j.results && j.results[0].action);
ok("digest 给出 target=scan", j.results && j.results[0].target === "scan");
ok("digest 产出 callout 风格 HTML", j.results && /class="callout/.test(j.results[0].html || ""));
ok("digest 带出 conflicts（冲突检测）", j.results && Array.isArray(j.results[0].conflicts) && j.results[0].conflicts.length >= 1);
ok("digest 给出质量分 0-10", j.results && j.results[0].quality_score >= 0 && j.results[0].quality_score <= 10);
ok("digest 标记 ai=true", j.results && j.results[0].ai === true);
const row = state.tables.share_experiences.find((s) => s.id === shareId);
ok("digest 落库 draft_html", !!row.draft_html);
ok("digest 落库 draft_action=merge", row.draft_action === "merge", row.draft_action);
ok("digest 落库 draft_target=scan", row.draft_target === "scan");
ok("digest 落库 conflict_flag=true", row.conflict_flag === true);
ok("digest 落库 quality_score", row.quality_score > 0, "score=" + row.quality_score);

// 11) AI 不可用时的本地降级草稿
state.aiOk = false;
r = await adm(req(BASE + "/api/shares-admin", { method: "POST", headers: adminH, body: { action: "digest", id: shareId } }));
j = await r.json();
ok("AI 失败 → 仍返回草稿（不残废）", r.status === 200 && !!(j.results && j.results[0].html));
ok("AI 失败 → ai 标记为 false", j.results && j.results[0].ai === false);
ok("AI 失败 → 本地启发式仍做冲突检测", j.results && Array.isArray(j.results[0].conflicts) && j.results[0].conflicts.length >= 1,
   JSON.stringify(j.results && j.results[0].conflicts));
ok("AI 失败 → 本地质量分仍产出", j.results && j.results[0].quality_score >= 0);
state.aiOk = true;

// 12) 采纳（建议①）
r = await adm(req(BASE + "/api/shares-admin", {
  method: "POST", headers: adminH,
  body: {
    action: "adopt", id: shareId,
    draft_title: "扫描分辨率的实战取值", draft_html: '<div class="callout tip">…</div>',
    draft_action: "merge", draft_target: "scan", conflict_flag: true, conflict_note: "与手册 200dpi 不一致"
  }
}));
j = await r.json();
ok("adopt → 200", r.status === 200, JSON.stringify(j).slice(0, 120));
const row2 = state.tables.share_experiences.find((s) => s.id === shareId);
ok("adopt 置 adopted=true", row2.adopted === true);
ok("adopt 记 adopted_at", !!row2.adopted_at);
ok("adopt 存 draft_title/html", row2.draft_title === "扫描分辨率的实战取值" && row2.draft_html.indexOf("callout") >= 0);
ok("adopt 存 conflict_note", row2.conflict_note.includes("200dpi"));

// 13) 取消采纳
r = await adm(req(BASE + "/api/shares-admin", { method: "POST", headers: adminH, body: { action: "unadopt", id: shareId } }));
ok("unadopt → 200", r.status === 200);
ok("unadopt 置 adopted=false", state.tables.share_experiences.find((s) => s.id === shareId).adopted === false);

// 14) 人工评分（建议④）
r = await adm(req(BASE + "/api/shares-admin", { method: "POST", headers: adminH, body: { action: "score", id: shareId, quality_score: 99, quality_note: "手动满分" } }));
ok("score 超上限 → 夹到 10", state.tables.share_experiences.find((s) => s.id === shareId).quality_score === 10);
r = await adm(req(BASE + "/api/shares-admin", { method: "POST", headers: adminH, body: { action: "score", id: shareId, quality_score: -5 } }));
ok("score 负值 → 夹到 0", state.tables.share_experiences.find((s) => s.id === shareId).quality_score === 0);

// 15) 审核
r = await adm(req(BASE + "/api/shares-admin", { method: "POST", headers: adminH, body: { action: "reject", id: shareId } }));
ok("reject → status=rejected", state.tables.share_experiences.find((s) => s.id === shareId).status === "rejected");
r = await adm(req(BASE + "/api/shares-admin", { method: "POST", headers: adminH, body: { action: "approve", id: shareId } }));
ok("approve → status=approved", state.tables.share_experiences.find((s) => s.id === shareId).status === "approved");

// 16) 批量评分
r = await adm(req(BASE + "/api/shares-admin", { method: "POST", headers: adminH, body: { action: "rescore" } }));
j = await r.json();
ok("rescore → 200", r.status === 200);
ok("rescore 返回结果", j.results && j.results.length >= 1);

// 17) 删除
const before = state.tables.share_experiences.length;
r = await adm(req(BASE + "/api/shares-admin", { method: "POST", headers: adminH, body: { action: "delete", id: shareId } }));
ok("delete → 200", r.status === 200);
ok("delete 后行数 -1", state.tables.share_experiences.length === before - 1);

// 18) 未知操作 / 缺 id
r = await adm(req(BASE + "/api/shares-admin", { method: "POST", headers: adminH, body: { action: "zzz" } }));
ok("未知操作 → 400", r.status === 400, "status=" + r.status);
r = await adm(req(BASE + "/api/shares-admin", { method: "POST", headers: adminH, body: { action: "adopt" } }));
ok("缺 id → 400", r.status === 400, "status=" + r.status);

// 19) XSS 注入内容落库为纯文本
r = await pub(req(BASE + "/api/shares-public", {
  method: "POST",
  body: { title: "带尖括号<script>的标题测试", content: "正文里也有 <script>alert(1)</script> 这样的标签。" }
}));
j = await r.json();
ok("标题剥掉尖括号", j.share.title.indexOf("<") < 0 && j.share.title.indexOf(">") < 0, j.share.title);
ok("正文剥掉尖括号", j.share.content.indexOf("<") < 0 && j.share.content.indexOf(">") < 0, j.share.content);

// ═══════════════ 汇总 ═══════════════
console.log("\n════════════════════════════");
console.log("通过 " + pass + " 项，失败 " + fail + " 项");
if (fail) { console.log("\n失败明细："); failures.forEach((f) => console.log("  · " + f)); }
console.log("════════════════════════════");

server.close();
process.exit(fail ? 1 : 0);
