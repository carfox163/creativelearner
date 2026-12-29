// 安装仓库级 git 钩子（一次装好，全仓所有 worktree 都生效）
// 用法：node tools/install-git-hooks.mjs
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";

const common = execSync("git rev-parse --git-common-dir", { encoding: "utf8" }).trim();
const hooksDir = path.join(common, "hooks");
fs.mkdirSync(hooksDir, { recursive: true });

const preCommit = `#!/bin/sh
# CreativeLearner · 提交前自检：接口登记完整性
# 新增 /api/<name> 函数必须同时在 netlify.toml 与 workers/index.mjs 的 LOADERS 登记，
# 否则线上 404（本地 devsrv 按文件名自动映射，看不到问题）。
# 紧急绕过：git commit --no-verify
node tools/check-api-map.mjs || {
  echo ""
  echo "❌ 提交中断：接口登记不完整（见上面提示）。"
  echo "   补完 netlify.toml 的 [[redirects]] 与 workers/index.mjs 的 LOADERS 后重试；"
  echo "   确需跳过请用 git commit --no-verify。"
  exit 1
}
`;

const file = path.join(hooksDir, "pre-commit");
fs.writeFileSync(file, preCommit, { mode: 0o755 });
console.log("已安装 pre-commit → " + file);
console.log("自检内容：node tools/check-api-map.mjs（接口登记完整性）");
