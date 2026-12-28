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

// ───────────── 写作/翻译「规则速评」：给维度分 + 可验证的本地检查项 ─────────────
// 定位：零成本兜底。**不做语法/拼写精判**（规则看不出来），只报能在本地量出来的问题，
// 并明确告知「按语言质量自行微调」。接入大模型后前端仍走 ai-proxy，本函数只作降级。
const LINK_EN = ["however", "therefore", "moreover", "furthermore", "besides", "first", "firstly", "second", "secondly", "finally", "although", "whereas", "thus", "consequently", "in addition", "for example", "for instance", "as a result", "on the other hand", "in conclusion"];
const LINK_ZH = ["首先", "其次", "然后", "接着", "最后", "因此", "所以", "然而", "但是", "此外", "另外", "例如", "比如", "总之", "综上", "一方面", "另一方面", "由此可见"];

export function ruleReview(opt) {
  const o = opt || {};
  const text = String(o.text || "").trim();
  const type = String(o.type || "writing").toLowerCase();
  const lang = o.lang === "zh" ? "zh" : "en";
  const rub = (Array.isArray(o.rubric) && o.rubric.length) ? o.rubric
    : [{ dim: "content", name: "内容", max: 40 }, { dim: "lang", name: "语言", max: 40 }, { dim: "org", name: "结构", max: 20 }];
  const ref = String(o.ref || "");
  // 给定了参考答案时，以参考答案长度为准（翻译题尤其如此：要求 100 词但原句只有 10 词）
  let exp = Math.max(20, Number(o.wordsMin || 0) || expectLen(type, lang));
  if (ref) {
    const rn = countUnits(ref, lang);
    if (rn >= 5) exp = Math.max(20, Math.min(exp, Math.round(rn * (type === "translation" ? 1.3 : 1.0))));
  }
  const cap = type === "translation" ? 0.9 : 0.85;
  const full = rub.reduce(function (a, x) { return a + (Number(x.max) || 0); }, 0) || 100;
  if (!text) {
    return { dims: {}, level: "待提高", summary: "未作答（系统按 0 分计）。", issues: [], highlights: [], next: ["先按题目要求写满建议篇幅"], source: "rule", score: 0, got: 0, full: full };
  }
  const n = countUnits(text, lang);
  const lenRate = Math.max(0, Math.min(1, n / exp));
  const kws = keywords(ref, lang);
  let hit = 0;
  const low = text.toLowerCase();
  kws.forEach(function (k) { if (low.indexOf(k) >= 0) hit += 1; });
  const kwRate = kws.length ? hit / kws.length : 0;
  // 写作/翻译按篇幅主导：篇幅 55% + 参考要点 30% + 底线 15%；
  // 没有参考答案时改成「篇幅 60% + 底线 25%」，避免无要点可算时直接给高分。
  let ratio;
  if (kws.length) ratio = 0.55 * lenRate + 0.30 * kwRate + 0.15;
  else ratio = 0.60 * lenRate + 0.25;
  ratio = Math.max(0.15, Math.min(cap, ratio));

  // 本地可验证检查
  const issues = [];
  const links = (lang === "zh" ? LINK_ZH : LINK_EN).filter(function (w) { return low.indexOf(w) >= 0; });
  if (n < exp * 0.8) issues.push({ tag: type === "translation" ? "漏译" : "结构", severity: n < exp * 0.5 ? "high" : "mid", quote: "", fix: "篇幅偏短（" + n + " " + (lang === "zh" ? "字" : "词") + "，建议不少于 " + exp + "），先补足主要信息再润色。", why: "篇幅不足通常意味着要点或细节没写全" });
  const sents = text.split(lang === "zh" ? /[。！？!?]/ : /[.!?]+/).map(function (s) { return s.trim(); }).filter(Boolean);
  const avg = sents.length ? n / sents.length : n;
  if (sents.length >= 2 && avg > (lang === "zh" ? 55 : 32)) issues.push({ tag: "结构", severity: "mid", quote: "", fix: "平均每句约 " + Math.round(avg) + (lang === "zh" ? " 字" : " 词") + "，长句偏多；拆成 2–3 句更清楚。", why: "长句容易失控，读者理解成本高" });
  if (sents.length >= 2 && !links.length) issues.push({ tag: "结构", severity: "mid", quote: "", fix: "没看到衔接词，试着加 " + (lang === "zh" ? "首先 / 其次 / 因此 / 最后" : "first / however / therefore / finally") + " 之类。", why: "缺少显性衔接，段落之间的逻辑读者要自己猜" });
  if (lang === "en" && /[\u4e00-\u9fff]/.test(text) && type !== "translation") issues.push({ tag: "中式表达", severity: "high", quote: (text.match(/[\u4e00-\u9fff]{2,}/) || [""])[0], fix: "写作里混入了中文，把这些词换成英文表达。", why: "考试与作业场景下中文会扣分" });
  if (lang === "en") {
    const bad = sents.filter(function (s) { return /^[a-z]/.test(s); });
    if (bad.length) issues.push({ tag: "标点", severity: "high", quote: bad[0].slice(0, 40), fix: "句首字母要大写（共 " + bad.length + " 处）。", why: "基础书写规范，属高频扣分点" });
  }
  const freq = {};
  text.toLowerCase().replace(/[^a-z\u4e00-\u9fff\s]/g, " ").split(/\s+/).forEach(function (w) {
    if (w.length > 2 || /[\u4e00-\u9fff]/.test(w)) freq[w] = (freq[w] || 0) + 1;
  });
  const rep = Object.keys(freq).filter(function (w) { return freq[w] >= 5 && !STOP.has(w); }).sort(function (a, b) { return freq[b] - freq[a]; })[0];
  if (rep) issues.push({ tag: "用词", severity: "low", quote: rep + "（" + freq[rep] + " 次）", fix: "「" + rep + "」出现 " + freq[rep] + " 次，换同义词避免单调。", why: "重复用词会拉低语言分" });
  if (kws.length && kwRate < 0.4) issues.push({ tag: type === "translation" ? "漏译" : "结构", severity: "mid", quote: "", fix: "参考答案要点只覆盖 " + hit + "/" + kws.length + "，对照范文补上缺的部分。", why: "要点覆盖率低，内容分吃亏" });
  if (type === "translation" && lang === "zh" && /[a-zA-Z]{4,}/.test(text)) {
    const w = (text.match(/[a-zA-Z]{4,}/g) || []).slice(0, 3).join(", ");
    issues.push({ tag: "误译", severity: "mid", quote: w, fix: "译文里保留了英文原词（" + w + "），确认是否需要译出。", why: "英译汉应以中文表达为主" });
  }
  const order = { high: 0, mid: 1, low: 2 };
  issues.sort(function (a, b) { return order[a.severity] - order[b.severity]; });

  const highlights = [];
  if (n >= exp) highlights.push("篇幅达标：" + n + " " + (lang === "zh" ? "字" : "词") + "（建议下限 " + exp + "）");
  if (kws.length && kwRate >= 0.6) highlights.push("覆盖了参考答案的主要要点：" + hit + "/" + kws.length);
  if (links.length) highlights.push("用了衔接词：" + links.slice(0, 5).join(" / "));
  if (text.split(/\n+/).filter(function (s) { return s.trim(); }).length >= 2) highlights.push("分段清晰，不是一整块");
  if (!issues.length) highlights.push("本地规则检查没查出明显问题（仍需人工看语言质量）");

  const next = [];
  if (n < exp) next.push("先把内容补到 " + exp + " " + (lang === "zh" ? "字" : "词") + " 左右");
  if (kws.length && kwRate < 0.6) next.push("对照范文补齐缺失要点后再写一遍");
  if (!links.length) next.push("练习用衔接词把段落串起来");
  if (sents.length >= 2 && avg > (lang === "zh" ? 55 : 32)) next.push("练长句拆分：一句只讲一件事");
  next.push("规则只量篇幅与要点，语法和用词仍需教师复核");
  if (!next.length) next.push("保持这个篇幅，下一步练同题限时重写");

  const dims = {};
  rub.forEach(function (x) { dims[x.dim] = Math.round((Number(x.max) || 0) * ratio * 10) / 10; });
  const got = Math.round(ratio * full * 10) / 10;         // 卷面原始得分
  const pct = Math.round(ratio * 1000) / 10;              // 百分制（与前端「折合分」一致）
  // 规则分最高只到「良好」：本地算不出语言质量，不给「优秀」
  const level = pct >= 86 ? "优秀" : pct >= 75 ? "良好" : pct >= 60 ? "合格" : "待提高";
  const summary = "规则速评（未接入大模型）：折合 " + pct + " / 100（卷面 " + got + " / " + full + "），" + level +
    "。判定依据是篇幅完成度 " + Math.round(lenRate * 100) + "%" +
    (kws.length ? ("、参考要点覆盖 " + hit + "/" + kws.length) : "") + "；各维按同一比率折算，未做语法与拼写精判，请在此基础上下调或上调。";
  return {
    dims: dims, level: level, summary: summary,
    issues: issues.slice(0, 6), highlights: highlights, next: next.slice(0, 4),
    rewrite: "", source: "rule", score: pct, got: got, full: full,
    metrics: { units: n, expect: exp, lenRate: Math.round(lenRate * 100), kwHit: hit, kwTotal: kws.length, avgSent: Math.round(avg) }
  };
}
