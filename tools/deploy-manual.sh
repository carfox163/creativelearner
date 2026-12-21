#!/usr/bin/env bash
# 手动部署到 Netlify 生产环境（应急通道；同样消耗 1 次生产部署额度）
# 用法：
#   export NETLIFY_AUTH_TOKEN=xxx
#   export NETLIFY_SITE_ID=xxx
#   ./tools/deploy-manual.sh
set -euo pipefail
REPO_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$REPO_ROOT"
: "${NETLIFY_AUTH_TOKEN:?请先导出 NETLIFY_AUTH_TOKEN}"
: "${NETLIFY_SITE_ID:?请先导出 NETLIFY_SITE_ID}"
echo "即将把当前目录（纯静态，无需构建）发布到 Netlify 生产环境…"
npx --yes netlify-cli@latest deploy --prod --dir=. --site "$NETLIFY_SITE_ID" --message "manual deploy $(git rev-parse --short HEAD)"
