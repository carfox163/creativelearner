#!/usr/bin/env bash
# Netlify 构建闸门：只有"真正影响线上站点"的改动才触发生产部署。
# 退出 0 = 跳过本次构建（不产生生产部署，不消耗额度）；退出非 0 = 正常构建。
# 设计取舍：任何异常（浅克隆、ref 缺失、git 报错）都返回 1，宁可变慢也不漏发布。
set -u
WATCH="app assets index.html netlify.toml netlify/functions robots.txt"

# 首次部署或缺少对比基准 → 必须构建
[ -z "${CACHED_COMMIT_REF:-}" ] && exit 1
[ -z "${COMMIT_REF:-}" ] && exit 1
[ "$CACHED_COMMIT_REF" = "$COMMIT_REF" ] && exit 1

# 提交信息里带 [deploy] / [skip] 时的硬开关
MSG="$(git log -1 --pretty=%B "$COMMIT_REF" 2>/dev/null || echo '')"
echo "$MSG" | grep -qi '\[skip\]' && { echo "提交信息含 [skip]，跳过构建"; exit 0; }

if ! git diff --quiet "$CACHED_COMMIT_REF" "$COMMIT_REF" -- $WATCH 2>/dev/null; then
  echo "站点相关文件有变更，开始构建"
  exit 1
fi

echo "仅改动文档/脚本/题库校验等非线上文件，跳过构建以节省部署额度"
exit 0
