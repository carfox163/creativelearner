// Netlify 服务端代理（serverless function）
// 浏览器 → 本站 /api/ai-proxy → 智谱大模型
// API Key 只存放在 Netlify 环境变量 ZHIPU_API_KEY，不进入前端代码、不暴露给访客。

const ZHIPU_URL = "https://open.bigmodel.cn/api/paas/v4/chat/completions";

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: JSON.stringify({ error: "仅支持 POST 请求" }) };
  }

  const key = process.env.ZHIPU_API_KEY;
  if (!key) {
    return { statusCode: 500, body: JSON.stringify({ error: "服务端尚未配置 ZHIPU_API_KEY 环境变量" }) };
  }

  let payload = {};
  try {
    payload = JSON.parse(event.body || "{}");
  } catch (e) {
    return { statusCode: 400, body: JSON.stringify({ error: "请求体不是合法 JSON" }) };
  }

  const upstream = await fetch(ZHIPU_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + key
    },
    body: JSON.stringify({
      model: payload.model || "glm-4-plus",
      messages: payload.messages || [],
      temperature: 0.4,
      max_tokens: payload.maxTokens || 4000,
      ...(payload.forceJson === false ? {} : { response_format: { type: "json_object" } })
    })
  });

  const data = await upstream.json().catch(() => ({}));
  return { statusCode: upstream.status, body: JSON.stringify(data) };
};
