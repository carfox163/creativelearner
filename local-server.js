// 本地开发服务器（零依赖 Node）：静态托管本站 + 同源 AI 代理 /api/ai-proxy
// 用途：在本机 http://localhost 下跑通 12 阅读页的 AI 解析/对照/出题，避免 file:// 跨域与代理缺失问题。
// 启动：node local-server.js   （默认端口 8000，可用环境变量 PORT 覆盖）
// 厂商选择：环境变量 AI_PROVIDER = "siliconflow"（默认） | "zhipu"，与 Netlify 代理保持一致。
// Key 读取顺序：对应环境变量 → 同目录 local.env（已在 .gitignore 忽略，不入库）。

const http = require("http");
const fs = require("fs");
const path = require("path");
const { Readable } = require("stream");

const ROOT = process.env.SITE_ROOT ? path.resolve(process.env.SITE_ROOT) : __dirname;
const PORT = process.env.PORT || 8000;
const DEFAULT_PROVIDER = "siliconflow";

const PROVIDERS = {
  zhipu: {
    url: "https://open.bigmodel.cn/api/paas/v4/chat/completions",
    envKey: "ZHIPU_API_KEY",
    defaultModel: "glm-4-plus",
    modelPrefix: "glm-"
  },
  siliconflow: {
    url: "https://api.siliconflow.cn/v1/chat/completions",
    envKey: "SILICONFLOW_API_KEY",
    // 实测：GLM-4-9B-0414 英文出题最对口（5/6）；备选 Qwen/Qwen2.5-7B-Instruct（6/7）。
    // 已排除（>30s 超时）：Qwen3-8B、Qwen3.5-4B、GLM-Z1-9B-0414、Xing4.1-Preview。
    defaultModel: "THUDM/GLM-4-9B-0414",
    modelPrefix: "/"
  },
  volcengine: {
    // 火山方舟（字节·豆包），OpenAI 兼容接口；免费额度走协作奖励计划资源包抵扣。
    url: "https://ark.cn-beijing.volces.com/api/v3/chat/completions",
    envKey: "ARK_API_KEY",
    defaultModel: "doubao-seed-2-1-lite-260915",
    modelPrefix: "doubao-"
  }
};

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

function loadKey(envName) {
  const name = envName || "ZHIPU_API_KEY";
  if (process.env[name]) return process.env[name];
  try {
    const txt = fs.readFileSync(path.join(ROOT, "local.env"), "utf8");
    const m = txt.match(new RegExp(name + "\\s*=\\s*[\"']?([^\"'\r\n]+)[\"']?"));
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
    const explicitProvider = payload.provider || process.env.AI_PROVIDER;
    const providerName = explicitProvider || DEFAULT_PROVIDER;
    let provider = PROVIDERS[providerName] || PROVIDERS[DEFAULT_PROVIDER];
    let key = loadKey(provider.envKey);
    // 容错：未显式指定厂商时，当前厂商密钥缺失则回退智谱兜底。
    if (!key && !explicitProvider && loadKey(PROVIDERS.zhipu.envKey)) {
      provider = PROVIDERS.zhipu;
      key = loadKey(PROVIDERS.zhipu.envKey);
    }
    if (!key) return sendJSON(res, 500, { error: `本地未配置 ${provider.envKey}（环境变量或 local.env）` });

    try {
      const incomingModel = payload.model || "";
      const model = incomingModel && incomingModel.includes(provider.modelPrefix)
        ? incomingModel
        : provider.defaultModel;
      const upstream = await fetch(provider.url, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + key },
        body: JSON.stringify({
          model,
          messages: payload.messages || [],
          temperature: 0.4,
          max_tokens: payload.maxTokens || 4000,
          stream: true,
          ...(payload.forceJson === false ? {} : { response_format: { type: "json_object" } })
        })
      });
      if (!upstream.ok) {
        const data = await upstream.json().catch(() => ({}));
        return sendJSON(res, upstream.status, data);
      }
      // 流式透传上游 SSE，逐块下发，避免缓冲等待触发空闲超时
      res.writeHead(200, {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        "X-Accel-Buffering": "no",
        "Access-Control-Allow-Origin": "*"
      });
      Readable.fromWeb(upstream.body).pipe(res);
    } catch (e) {
      sendJSON(res, 502, { error: "转发到上游模型失败：" + e.message });
    }
  });
}

function sendFile(filePath, res) {
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream", "Cache-Control": "no-cache" });
  fs.createReadStream(filePath).pipe(res);
}

function serveStatic(req, res) {
  let urlPath = decodeURIComponent(req.url.split("?")[0]);
  if (urlPath === "/") urlPath = "/index.html";
  let filePath = path.join(ROOT, path.normalize(urlPath));
  if (!filePath.startsWith(ROOT)) { res.writeHead(403); return res.end("Forbidden"); }

  fs.stat(filePath, (err, stat) => {
    // 目录索引：/app/aalts-qb/ 这类以目录结尾的地址回退到目录内 index.html
    if (!err && stat.isDirectory()) {
      const idx = path.join(filePath, "index.html");
      if (fs.existsSync(idx)) return sendFile(idx, res);
    }
    if (err || !stat.isFile()) { res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }); return res.end("404 Not Found"); }
    sendFile(filePath, res);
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
  const provider = PROVIDERS[process.env.AI_PROVIDER || DEFAULT_PROVIDER] || PROVIDERS[DEFAULT_PROVIDER];
  console.log("CreativeLearner 本地服务已启动： http://localhost:" + PORT + "/");
  console.log("AARTS 阅读训练页： http://localhost:" + PORT + "/app/AARTS/index.html");
  console.log("当前 AI 厂商：" + (process.env.AI_PROVIDER || DEFAULT_PROVIDER) + "（默认模型 " + provider.defaultModel + "）");
  if (!loadKey(provider.envKey)) console.warn(`⚠ 未检测到 ${provider.envKey}，请在 local.env 中配置后重启。`);
});
