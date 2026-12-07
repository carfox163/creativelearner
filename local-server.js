// 本地开发服务器（零依赖 Node）：静态托管本站 + 同源 AI 代理 /api/ai-proxy
// 用途：在本机 http://localhost 下跑通 12 阅读页的 AI 解析/对照/出题，避免 file:// 跨域与代理缺失问题。
// 启动：node local-server.js   （默认端口 8000，可用环境变量 PORT 覆盖）
// Key 读取顺序：环境变量 ZHIPU_API_KEY → 同目录 local.env（ZHIPU_API_KEY=...，已在 .gitignore 忽略，不入库）。

const http = require("http");
const fs = require("fs");
const path = require("path");

const ROOT = __dirname;
const PORT = process.env.PORT || 8000;
const ZHIPU_URL = "https://open.bigmodel.cn/api/paas/v4/chat/completions";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".ttf": "font/ttf",
  ".woff": "font/woff",
  ".woff2": "font/woff2"
};

function loadKey() {
  if (process.env.ZHIPU_API_KEY) return process.env.ZHIPU_API_KEY;
  try {
    const txt = fs.readFileSync(path.join(ROOT, "local.env"), "utf8");
    const m = txt.match(/ZHIPU_API_KEY\s*=\s*["']?([^"'\r\n]+)["']?/);
    return m ? m[1].trim() : "";
  } catch (e) {
    return "";
  }
}

function sendJSON(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Access-Control-Allow-Origin": "*" });
  res.end(body);
}

async function proxyAI(req, res) {
  let chunks = [];
  req.on("data", c => chunks.push(c));
  req.on("end", async () => {
    let payload = {};
    try {
      payload = JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
    } catch (e) {
      return sendJSON(res, 400, { error: "请求体不是合法 JSON" });
    }
    const key = loadKey();
    if (!key) return sendJSON(res, 500, { error: "本地未配置 ZHIPU_API_KEY（环境变量或 local.env）" });

    try {
      const upstream = await fetch(ZHIPU_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + key },
        body: JSON.stringify({
          model: payload.model || "glm-4-plus",
          messages: payload.messages || [],
          temperature: 0.4,
          max_tokens: payload.maxTokens || 4000,
          ...(payload.forceJson === false ? {} : { response_format: { type: "json_object" } })
        })
      });
      const data = await upstream.json().catch(() => ({}));
      sendJSON(res, upstream.status, data);
    } catch (e) {
      sendJSON(res, 502, { error: "转发到智谱失败：" + e.message });
    }
  });
}

function serveStatic(req, res) {
  let urlPath = decodeURIComponent(req.url.split("?")[0]);
  if (urlPath === "/") urlPath = "/index.html";
  let filePath = path.join(ROOT, path.normalize(urlPath));
  if (!filePath.startsWith(ROOT)) { res.writeHead(403); return res.end("Forbidden"); }

  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) { res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }); return res.end("404 Not Found"); }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
    fs.createReadStream(filePath).pipe(res);
  });
}

const server = http.createServer((req, res) => {
  if (req.url.split("?")[0] === "/api/ai-proxy") {
    if (req.method !== "POST") return sendJSON(res, 405, { error: "仅支持 POST 请求" });
    return proxyAI(req, res);
  }
  if (req.method !== "GET") { res.writeHead(405); return res.end("Method Not Allowed"); }
  serveStatic(req, res);
});

server.listen(PORT, () => {
  console.log("CreativeLearner 本地服务已启动： http://localhost:" + PORT + "/");
  console.log("12 阅读页： http://localhost:" + PORT + "/app/12-阅读速度训练/index.html");
  if (!loadKey()) console.warn("⚠ 未检测到 ZHIPU_API_KEY，请在 local.env 中配置后重启。");
});
