// 主观题建议分基座：未接入（或未配置）大模型时，用本地规则给出可解释的参考分；
// 接入模型后只需在这里换实现，前端与 homework.mjs 的接口形状不变。
// 返回：{ no, score, max, comment, source }
const STOP = new Set(("the a an and or but of to in on for with as is are was were be been it its this that these those you your they their he she we our not no do does did have has had can could should would may might will just very more most such than then so if because while about into over under from by at").split(" "));

function countUnits(s, lang) {
  const t = String(s || "").trim();
  if (!t) return 0;
  if (lang === "zh" || /[\u4e00-\u9fff]/.test(t)) return t.replace(/\s+/g, "").length;
  return t.split(/\s+/).filter(Boolean).length;
}
function keywords(ref, lang) {
  const t = String(ref || "").toLowerCase();
  if (lang === "zh" || /[\u4e00-\u9fff]/.test(t)) {
    // 中文按 2 字滑窗取实词，去重取前 14 个
    const out = [];
    const clean = t.replace(/[^\u4e00-\u9fff]/g, "");
    for (let i = 0; i + 2 <= clean.length && out.length < 24; i += 2) out.push(clean.slice(i, i + 2));
    return Array.from(new Set(out)).slice(0, 14);
  }
  const words = t.replace(/[^a-z\s'-]/g, " ").split(/\s+/).filter(function (w) { return w.length > 2 && !STOP.has(w); });
  const freq = {};
  words.forEach(function (w) { freq[w] = (freq[w] || 0) + 1; });
  return Object.keys(freq).sort(function (a, b) { return freq[b] - freq[a]; }).slice(0, 14);
}
// 期望长度：写作/翻译按题型给下限，其他主观题放宽
function expectLen(type, lang) {
  const t = String(type || "").toLowerCase();
  if (t === "writing") return lang === "zh" ? 300 : 120;
  if (t === "translation") return lang === "zh" ? 80 : 100;
  if (t === "summary" || t === "conclude") return lang === "zh" ? 60 : 60;
  if (t === "retelling") return lang === "zh" ? 100 : 100;
  return lang === "zh" ? 40 : 40;
}
export function ruleSuggest(opt) {
  const q = opt.q || {};
  const pts = Math.max(0, Number(opt.pts || q.score || 0));
  const given = String(opt.given == null ? "" : opt.given).trim();
  const ref = String(q.answer == null ? "" : q.answer);
  const lang = (/[\u4e00-\u9fff]/.test(String(q.stem || "") + ref + given) ? "zh" : "en");
  if (!given) {
    return { no: Number(q.no), score: 0, max: pts, comment: "未作答（系统按 0 分计）", source: "rule" };
  }
  const n = countUnits(given, lang);
  const exp = expectLen(q.type, lang);
  const lenRate = Math.max(0, Math.min(1, n / Math.max(1, exp)));
  const kws = keywords(ref, lang);
  let hit = 0;
  const low = given.toLowerCase();
  kws.forEach(function (k) { if (low.indexOf(k) >= 0) hit += 1; });
  const kwRate = kws.length ? hit / kws.length : 0;
  // 构成：完成度 50% + 长度 20% + 参考要点命中 25%，上限 90%（规则不代替教师给满分）
  let ratio = 0.5 + 0.2 * lenRate + 0.25 * kwRate;
  ratio = Math.max(0.15, Math.min(0.9, ratio));
  const score = Math.round(pts * ratio * 10) / 10;
  const bits = [];
  bits.push("作答 " + n + (lang === "zh" ? " 字" : " 词") + "（建议不少于 " + exp + "）");
  if (kws.length) bits.push("参考答案要点命中 " + hit + "/" + kws.length);
  bits.push("长度完成度 " + Math.round(lenRate * 100) + "%");
  const comment = "规则参考分（未接入大模型）：" + bits.join("，") + "。请按语言质量、结构与准确性在此基础上微调。";
  return { no: Number(q.no), score: score, max: pts, comment: comment.slice(0, 800), source: "rule" };
}
// 供后台「AI 设置」展示：当前走哪条通道
export function aiChannel() {
  const key = process.env.SILICONFLOW_API_KEY || "";
  const model = process.env.AI_MODEL || "THUDM/GLM-4-9B-0414";
  return key ? { source: "model", model: model } : { source: "rule", model: "本地规则（免费）" };
}
