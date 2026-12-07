// Netlify 服务端代理（serverless function）
// 浏览器 → 本站 /api/ai-proxy → 大模型厂商
// API Key 只存放在 Netlify 环境变量，不进入前端代码、不暴露给访客。
//
// 厂商选择（一键切换，无需改前端/重新发版）：
//   环境变量 AI_PROVIDER = "zhipu"（默认） | "siliconflow"
//   - zhipu        智谱，Key 环境变量 ZHIPU_API_KEY，默认模型 glm-4-plus
//   - siliconflow 硅基流动，Key 环境变量 SILICONFLOW_API_KEY，默认模型见下表
// 硅基流动为预留接入位：默认仍走智谱；待免费候选模型实名后实测 JSON 稳定性与耗时达标，
// 再在 Netlify 后台把 AI_PROVIDER 改为 siliconflow 并配置 SILICONFLOW_API_KEY。

const PROVIDERS = {
  zhipu: {
    url: "https://open.bigmodel.cn/api/paas/v4/chat/completions",
    envKey: "ZHIPU_API_KEY",
    defaultModel: "glm-4-plus",
    // 前端模型名属于本厂商的判定前缀（用于切厂商后自动回退默认模型）
    modelPrefix: "glm-"
  },
  siliconflow: {
    url: "https://api.siliconflow.cn/v1/chat/completions",
    envKey: "SILICONFLOW_API_KEY",
    // 免费候选实测（2026-12-08）：
    //   THUDM/GLM-4-9B-0414        英文出题最对口，5/6 成功，10–13s（预留默认）
    //   Qwen/Qwen2.5-7B-Instruct   6/7 成功，7.8–20.7s，备选
    //   已排除（>30s 超时）：Qwen/Qwen3-8B、Qwen/Qwen3.5-4B、THUDM/GLM-Z1-9B-0414、XingChenAGI/Xing4.1-Preview
    defaultModel: "THUDM/GLM-4-9B-0414",
    // 硅基流动模型 ID 形如 "厂商/模型名"，含斜杠
    modelPrefix: "/"
  }
};

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: JSON.stringify({ error: "仅支持 POST 请求" }) };
  }

  let payload = {};
  try {
    payload = JSON.parse(event.body || "{}");
  } catch (e) {
    return { statusCode: 400, body: JSON.stringify({ error: "请求体不是合法 JSON" }) };
  }

  const providerName = payload.provider || process.env.AI_PROVIDER || "zhipu";
  const provider = PROVIDERS[providerName] || PROVIDERS.zhipu;
  const key = process.env[provider.envKey];
  if (!key) {
    return { statusCode: 500, body: JSON.stringify({ error: `服务端尚未配置 ${provider.envKey} 环境变量` }) };
  }

  // 前端传来的 model 若不属于当前厂商（例如切到硅基后仍带智谱模型名），回退到当前厂商默认模型。
  const incomingModel = payload.model || "";
  const model = incomingModel && incomingModel.includes(provider.modelPrefix)
    ? incomingModel
    : provider.defaultModel;

  try {
    const upstream = await fetch(provider.url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + key
      },
      body: JSON.stringify({
        model,
        messages: payload.messages || [],
        temperature: 0.4,
        max_tokens: payload.maxTokens || 4000,
        ...(payload.forceJson === false ? {} : { response_format: { type: "json_object" } })
      })
    });

    const data = await upstream.json().catch(() => ({}));
    return { statusCode: upstream.status, body: JSON.stringify(data) };
  } catch (e) {
    return { statusCode: 502, body: JSON.stringify({ error: "转发到上游模型失败：" + e.message }) };
  }
};
