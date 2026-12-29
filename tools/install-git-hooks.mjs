// 安装仓库级 git 钩子（一次装好，全仓所有 worktree 都生效）
// 用法：node tools/install-git-hooks.mjs
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";

const common = execSync("git rev-parse --git-common-dir", { encoding: "utf8" }).trim();
const hooksDir = path.join(common, "hooks");
fs.mkdirSync(hooksDir, { recursive: true });

const preCommit = `#!/bin/sh
# CreativeLearner · 提交前自检（两道）
#   ① 接口登记完整性：新增 /api/<name> 必须同时在 netlify.toml 与 workers/index.mjs 的 LOADERS 登记
#   ② UI 冒烟：核心页 × 桌面/手机，查横向溢出、JS 报错、首页首屏是否有可点入口
# 紧急绕过：git commit --no-verify；跳过单项：SKIP_UI=1 / SKIP_QB=1 git commit ...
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

# ② 半：题库档位格式抽检（每档每型 2 套，几秒）
if [ "$SKIP_QB" = "1" ]; then
  echo "（已按 SKIP_QB=1 跳过题库抽检）"
else
  python3 tools/spot_check_levels.py --per-type 2 >/tmp/cl_spot.log 2>&1 || {
    echo ""
    echo "❌ 提交中断：题库档位格式抽检未通过"
    tail -20 /tmp/cl_spot.log
    exit 1
  }
  echo "✅ 题库抽检通过（三库全档位，每档 2 套）"
fi

if [ "$SKIP_UI" = "1" ]; then
  echo "（已按 SKIP_UI=1 跳过 UI 冒烟）"
else
  python3 tools/ui_smoke.py || {
    echo ""
    echo "❌ 提交中断：UI 冒烟未通过（见上面提示）。"
    echo "   修好再提交；本次赶时间可用 SKIP_UI=1 git commit ... 或 git commit --no-verify。"
    exit 1
  }
fi
`;

const file = path.join(hooksDir, "pre-commit");
fs.writeFileSync(file, preCommit, { mode: 0o755 });
console.log("已安装 pre-commit → " + file);
console.log("自检内容：node tools/check-api-map.mjs（接口登记完整性）");
