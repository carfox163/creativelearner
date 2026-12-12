// Netlify 服务端代理（serverless function，ESM 流式）
// 浏览器 → 本站 /api/ai-proxy → 大模型厂商
// API Key 只存放在 Netlify 环境变量，不进入前端代码、不暴露给访客。
//
// 厂商选择（一键切换，无需改前端/重新发版）：
//   环境变量 AI_PROVIDER = "siliconflow"（默认） | "zhipu" | "volcengine"
//   - siliconflow 硅基流动，Key 环境变量 SILICONFLOW_API_KEY，默认 GLM-4-9B-0414（免费档）
//   - zhipu      智谱，Key 环境变量 ZHIPU_API_KEY，默认 glm-4-plus（备选；后台设 AI_PROVIDER=zhipu 即切回）
//   - volcengine 火山方舟（豆包），Key 环境变量 ARK_API_KEY，默认 doubao-seed-2-1-lite（免费额度）
//
// 流式说明：上游以 stream:true 返回 SSE（text/event-stream），本函数把上游 ReadableStream
// 直接透传给浏览器，逐 token 下发，避免缓冲式等待期间边缘收不到字节而触发 Inactivity Timeout。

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

function json(status, obj) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" }
  });
}

export default async (req) => {
  if (req.method !== "POST") {
    return json(405, { error: "仅支持 POST 请求" });
  }

  let payload = {};
  try {
    payload = await req.json();
  } catch (e) {
    return json(400, { error: "请求体不是合法 JSON" });
  }

  const explicitProvider = payload.provider || process.env.AI_PROVIDER;
  const providerName = explicitProvider || DEFAULT_PROVIDER;
  let provider = PROVIDERS[providerName] || PROVIDERS[DEFAULT_PROVIDER];
  let key = process.env[provider.envKey];
  // 容错：未显式指定厂商时，若当前厂商密钥缺失，自动回退到智谱兜底，避免部署空窗 500。
  if (!key && !explicitProvider && process.env[PROVIDERS.zhipu.envKey]) {
    provider = PROVIDERS.zhipu;
    key = process.env[PROVIDERS.zhipu.envKey];
  }
  if (!key) {
    return json(500, { error: `服务端尚未配置 ${provider.envKey} 环境变量` });
  }

  // 前端传来的 model 若不属于当前厂商（例如切到硅基后仍带智谱模型名），回退到当前厂商默认模型。
  const incomingModel = payload.model || "";
  const model = incomingModel && incomingModel.includes(provider.modelPrefix)
    ? incomingModel
    : provider.defaultModel;

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 50000);

  let upstream;
  try {
    upstream = await fetch(provider.url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + key
      },
      signal: ctrl.signal,
      body: JSON.stringify({
        model,
        messages: payload.messages || [],
        temperature: 0.4,
        max_tokens: payload.maxTokens || 4000,
        stream: true,
        ...(payload.forceJson === false ? {} : { response_format: { type: "json_object" } })
      })
    });
  } catch (e) {
    clearTimeout(timer);
    return json(502, { error: "转发到上游模型失败：" + e.message });
  }

  // 上游错误：读取错误 JSON 并透传状态码（非流式）。
  if (!upstream.ok) {
    const data = await upstream.json().catch(() => ({}));
    clearTimeout(timer);
    return new Response(JSON.stringify(data), {
      status: upstream.status,
      headers: { "Content-Type": "application/json; charset=utf-8" }
    });
  }

  // 正常：逐字节流式透传上游 SSE。
  return new Response(upstream.body, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no"
    }
  });
};
