#!/usr/bin/env bash
# CreativeLearner 便携版打包脚本（在云主机 Linux 上跑）
# 产出：/tmp/CreativeLearner-Portable-<版本>.zip，打印 sha256 与体积，供写入 release.json
set -euo pipefail
REPO_ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
TOOLS="$REPO_ROOT/tools/portable"
VER="${1:?用法: build-release.sh <版本号，如 1.62.0>}"
COMMIT="$(git -C "$REPO_ROOT" rev-parse --short HEAD)"
STAGE="/tmp/cl-stage/CreativeLearner-Portable"
NODE_ZIP="${NODE_ZIP:-/tmp/node-win.zip}"

rm -rf /tmp/cl-stage && mkdir -p "$STAGE/node" "$STAGE/site"

# 1) 站点：仓库内容，排除非站点文件
rsync -a --exclude '.git' --exclude 'tools' --exclude 'release.json' --exclude 'local-server.js' \
      --exclude 'local.env' --exclude 'node_modules' --exclude '.github' \
      "$REPO_ROOT"/ "$STAGE/site"/

# 2) 便携运行时与启动脚本
if [ ! -f "$NODE_ZIP" ]; then
  curl -L --fail -o "$NODE_ZIP" "https://registry.npmmirror.com/-/binary/node/v20.18.0/node-v20.18.0-win-x64.zip"
fi
unzip -o -j "$NODE_ZIP" 'node-v20.18.0-win-x64/node.exe' -d "$STAGE/node" >/dev/null
cp "$REPO_ROOT/local-server.js" "$STAGE/local-server.js"
cp "$TOOLS"/*.bat "$TOOLS"/*.ps1 "$TOOLS/使用说明.txt" "$STAGE/"

# 3) 版本标记
python3 - "$STAGE/version.json" "$VER" "$COMMIT" << 'PY'
import json,sys,datetime
path,ver,commit=sys.argv[1],sys.argv[2],sys.argv[3]
json.dump({"product":"CreativeLearner","version":ver,"commit":commit,
           "builtAt":datetime.datetime.utcnow().replace(microsecond=0).isoformat()+"Z"},
          open(path,'w',encoding='utf-8'),ensure_ascii=False,indent=1)
PY

OUT="/tmp/CreativeLearner-Portable-$VER.zip"
rm -f "$OUT"
cd /tmp/cl-stage && zip -qr "$OUT" CreativeLearner-Portable
SHA=$(sha256sum "$OUT" | awk '{print $1}')
SIZE=$(stat -c%s "$OUT")
echo "ZIP=$OUT"
echo "VERSION=$VER"
echo "COMMIT=$COMMIT"
echo "SHA256=$SHA"
echo "SIZE=$SIZE"
