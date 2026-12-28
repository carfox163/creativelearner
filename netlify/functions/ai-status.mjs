// GET /api/ai-status —— 智能批阅通道状态（给前端的可见提示用，不消耗额度）
// 用途：教师/学生看到「这次给分是谁算的」——大模型可用，还是本地规则兜底。
import { aiChannel } from "./_ai-suggest.mjs";

const json = (code, obj) =>
  new Response(JSON.stringify(obj), {
    status: code,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

export default async (req) => {
  if (req.method !== "GET") return json(405, { error: "仅支持 GET" });
  const ch = aiChannel();
  const llm = ch.source === "model";
  return json(200, {
    ok: true,
    channel: llm ? "llm" : "rule",
    model: ch.model || "",
    label: llm ? "大模型通道可用" : "本地规则（免费）",
    note: llm
      ? "主观题建议分与评语由大模型生成，教师可一键采纳或改分；额度用尽时会自动退到本地规则。"
      : "当前走本地规则：只按篇幅完成度、参考要点覆盖、底线项折算建议分，不做语法/拼写精判；教师可一键采纳或改分。",
    dims: ["篇幅完成度 55%", "参考要点覆盖 30%", "底线 15%"],
    cap: "规则最高只到「良好」，不给「优秀」",
  });
};
