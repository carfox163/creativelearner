// 接口登记自检：新增一个 netlify/functions/<name>.mjs 后，必须在两处登记，否则线上 404
//   1) netlify.toml      → [[redirects]] from="/api/<name>" to="/.netlify/functions/<name>"
//   2) workers/index.mjs → LOADERS 里的 "<name>": () => import("../netlify/functions/<name>.mjs")
// 本地 devsrv 按文件名自动映射，看不出来，所以线上必然踩坑 —— 这个脚本就是防这个。
// 用法：node tools/check-api-map.mjs   （退出码 1 表示有漏登记）
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const fdir = join(root, "netlify", "functions");
const names = readdirSync(fdir)
  .filter((f) => f.endsWith(".mjs") && !f.startsWith("_"))
  .map((f) => f.replace(/\.mjs$/, ""))
  .sort();

const toml = readFileSync(join(root, "netlify.toml"), "utf8");
const worker = readFileSync(join(root, "workers", "index.mjs"), "utf8");

const missToml = names.filter((n) => !toml.includes('from = "/api/' + n + '"'));
const missWorker = names.filter((n) => !new RegExp('"' + n + '"\\s*:\\s*\\(\\)\\s*=>\\s*import\\(').test(worker));

console.log("函数总数：" + names.length);
console.log("netlify.toml 缺重写：" + (missToml.length ? missToml.join(", ") : "无"));
console.log("workers LOADERS 缺登记：" + (missWorker.length ? missWorker.join(", ") : "无"));
if (missToml.length || missWorker.length) {
  console.log("\n补法：");
  missToml.forEach((n) => console.log('  [[redirects]]\n    from = "/api/' + n + '"\n    to = "/.netlify/functions/' + n + '"\n    status = 200'));
  missWorker.forEach((n) => console.log('  "' + n + '": () => import("../netlify/functions/' + n + '.mjs"),'));
  process.exit(1);
}
console.log("✅ 全部已登记，两站都能映射到");
