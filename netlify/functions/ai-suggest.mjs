// POST /api/ai-suggest —— 主观题「规则速评」服务端入口（零成本、不调大模型）
// 用途：写作/翻译自评页在大模型不可用（额度用完、限流、未配置 Key）时降级到本地规则，
//       学生仍能拿到维度参考分 + 可验证的本地检查项；接入大模型后前端优先走 /api/ai-proxy。
// 入参：{ type, lang, text, rubric:[{dim,name,max}], ref, wordsMin, wordsMax }
// 出参：{ dims, level, summary, issues, highlights, next, source:"rule", score, got, full, metrics }
import { ruleReview } from "./_ai-suggest.mjs";

function json(status, obj) {
  return new Response(JSON.stringify(obj), {
    status: status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
  });
}

export default async (req) => {
  if (req.method !== "POST") return json(405, { error: "只接受 POST" });
  let body;
  try { body = await req.json(); } catch (e) { return json(400, { error: "请求体不是合法 JSON" }); }
  const text = String((body && body.text) || "");
  if (text.length > 8000) return json(413, { error: "作答过长（上限 8000 字），请截取主体部分" });
  try {
    const out = ruleReview({
      type: body.type, lang: body.lang, text: text,
      rubric: body.rubric, ref: body.ref,
      wordsMin: body.wordsMin, wordsMax: body.wordsMax
    });
    return json(200, out);
  } catch (e) {
    return json(500, { error: "规则速评失败：" + (e && e.message ? e.message : String(e)) });
  }
};
