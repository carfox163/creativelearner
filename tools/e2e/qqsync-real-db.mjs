// 真实链路验证：qq-sync.mjs 原封不动直连真实 Postgres（经 pgrest-lite 兼容层）
// 用法：
//   1) 起兼容层：python3 tools/e2e/pgrest-lite.py 8891
//   2) 跑本脚本：node tools/e2e/qqsync-real-db.mjs
//
// 目的：验证 ingest / digest / 状态机 / 检索 在真实 SQL 与真实约束下的行为，
//       而不是只在 mock 上成立。
//
// 为什么需要它：mock 只按脚本预期返回数据，不会暴露「字段不存在」「占位符错位」
//       「唯一约束真实冲突」这类问题。2026-12-24 就是靠它发现了 qq_digests 缺 via 列
//       （线上首次消化必然 400）与批量插入占位符错位两个真实缺陷。

import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const PORT = Number(process.env.JB_REALDB_PORT || 8891);
const BASE_URL = "http://127.0.0.1:" + PORT;

process.env.SUPABASE_URL = BASE_URL;   // 裸地址，函数内部拼 /rest/v1/
process.env.SUPABASE_SECRET_KEY = "local-test-key";
process.env.ADMIN_PASS = "localpass";
process.env.JB_TOKEN_SECRET = "local-token-secret";
process.env.JB_ALLOWED_GROUPS = "";
process.env.JB_INGEST_KEY = "local-ingest-key";
process.env.SITE_URL = BASE_URL;

const mod = await import(pathToFileURL(path.join(REPO, "netlify/functions/qq-sync.mjs")).href + "?t=" + Date.now());
const handler = mod.default;

const BASE = BASE_URL + "/api/qq-sync";
const ADM = { "x-admin-pass": "localpass" };

function req(url, opts = {}) {
  const o = opts || {};
  return new Request(url, {
    method: o.method || "GET",
    headers: Object.assign({ "Content-Type": "application/json" }, o.headers || {}),
    body: o.body ? JSON.stringify(o.body) : undefined,
  });
}

async function call(url, opts) {
  const r = await handler(req(url, opts), {});
  const raw = await r.text();
  let parsed = null;
  try { parsed = JSON.parse(raw); } catch { parsed = raw; }
  return { status: r.status, body: parsed };
}

function show(label, r, max = 2500) {
  console.log(`\n── ${label} → ${r.status}`);
  const s = typeof r.body === "string" ? r.body : JSON.stringify(r.body, null, 2);
  console.log(s.length > max ? s.slice(0, max) + "\n…(截断)" : s);
}

const csvPath = process.env.JB_REALDB_CSV || path.join(REPO, "tools/e2e/samples/教务处-期末成绩录入通知.csv");
const csv = fs.readFileSync(csvPath, "utf8");

console.log("══ 真实链路：ingest → digest → 检索 ══\n");

// 0) 清空消息池与候选池
await call(BASE + "?action=reset", { method: "POST", headers: ADM, body: {} });
console.log("✔ 已清空消息池");

// 1) 摄入教务处通知（真实 CSV 解析）
let r = await call(BASE + "?action=ingest", {
  method: "POST", headers: ADM,
  body: { text: csv, source: "manual", group_id: "492019411", posted_at: "2026-12-24T09:12:05+08:00" },
});
show("INGEST 摄入 CSV", r);

// 2) 重复摄入（验证真实唯一约束下的幂等）
r = await call(BASE + "?action=ingest", {
  method: "POST", headers: ADM,
  body: { text: csv, source: "manual", group_id: "492019411", posted_at: "2026-12-24T09:12:05+08:00" },
});
show("INGEST 重复摄入（幂等）", r);

// 3) 看消息池真实落库结果
r = await call(BASE + "?action=messages&limit=20", { headers: ADM });
show("MESSAGES 消息池", r, 3000);

// 4) AI 消化（无 AI 时降级本地启发式）
r = await call(BASE + "?action=digest", { method: "POST", headers: ADM, body: { limit: 50 } });
show("DIGEST 消化", r, 3000);

// 5) 候选列表
r = await call(BASE + "?action=digests&status=pending", { headers: ADM });
show("DIGESTS 待审候选", r, 6000);

// 6) 语料检索
r = await call(BASE + "?action=search&q=" + encodeURIComponent("送审"), { headers: ADM });
show("SEARCH 检索『送审』", r, 1200);

// 7) 统计
r = await call(BASE + "?action=stats", { headers: ADM });
show("STATS 统计", r, 1500);

console.log("\n══ 真实链路跑完 ══");
process.exit(0);
