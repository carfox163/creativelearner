// AWTS AI 出题池（2026-12-28）
// 用途：学生/教师在「写作 · 翻译工作台」用 AI 即席命题时，生成结果按内容指纹去重后入库，
//      后续随机抽题可从池中抽取，避免同一道题反复生成、逐步积累成可用题库。
// 接口：
//   GET  /api/awts-ai-bank?action=draw&level=cet6&type=writing  → 随机返回池中 1 套（匿名可用，只回 1 条，便于防批量抓取）
//   GET  /api/awts-ai-bank?action=stat                          → 各档各型数量（只回数字）
//   POST /api/awts-ai-bank  {action:"save", set:{...}}          → 登录后入库（去重）
//   POST /api/awts-ai-bank  {action:"list", level, type}        → 教师/管理员查看池清单
//   POST /api/awts-ai-bank  {action:"gen", level, type, n}      → 【管理员】调大模型批量出题并入库（n≤2，前端循环灌满）
import crypto from "node:crypto";
import { json, resolveActor, supabaseHeaders, supabaseConfigured } from "./_actor.mjs";

const SUPABASE_URL = process.env.SUPABASE_URL;
const TABLE = "/rest/v1/awts_ai_sets";

function normStem(s) {
  return String(s || "")
    .toLowerCase()
    .replace(/[\s\r\n\t]/g, " ")
    .replace(/[，。；：、！？“”‘’（）《》]/g, "")
    .trim();
}
function fingerprint(level, type, stem) {
  return crypto.createHash("sha1").update(String(level) + "|" + String(type) + "|" + normStem(stem)).digest("hex");
}
// 批量出题用的级别参数表
const LEVEL_CN = { cet4: "英语四级", cet6: "英语六级", kaoyan: "考研英语", kaoyan_en: "考研英语", zhongkao: "中考英语", zhongkao_en: "中考英语", gaokao: "高考英语", gaokao_en: "高考英语", tem4: "英语专业四级", tem8: "英语专业八级", zh: "中文" };
const WORDS = { cet4: [120, 180], cet6: [150, 200], kaoyan: [160, 200], zhongkao: [80, 120], gaokao: [80, 120], tem4: [200, 250], tem8: [300, 350] };
const TWORD = { cet4: [55, 130], cet6: [80, 150], kaoyan: [80, 150], zhongkao: [60, 110], gaokao: [60, 110] };
const TIME = { cet4: 30, cet6: 30, kaoyan: 25, zhongkao: 25, gaokao: 25 };
const RUBRIC = {
  writing: [
    { dim: "content", name: "内容切题", max: 5, desc: "切题、要点完整、有细节支撑，不跑题" },
    { dim: "structure", name: "结构连贯", max: 4, desc: "分段合理、逻辑清楚、衔接自然" },
    { dim: "language", name: "语言表达", max: 4, desc: "句式多样、用词准确、语法错误少" },
    { dim: "accuracy", name: "准确得体", max: 2, desc: "语域与文体得体，格式正确" }
  ],
  translation: [
    { dim: "accuracy", name: "信息完整", max: 6, desc: "要点不漏译、不错译，数字与专名准确" },
    { dim: "language", name: "语言质量", max: 6, desc: "语法正确、用词地道、无中式表达" },
    { dim: "structure", name: "衔接流畅", max: 3, desc: "句间衔接自然、语篇连贯" }
  ]
};
function slim(row) {
  return {
    id: row.id, hash: row.hash, level: row.level, type: row.type, title: row.title,
    direction: row.direction, stem: row.stem, model: row.model,
    requirements: row.requirements || [], notes: row.notes || [], rubric: row.rubric || [],
    tags: row.tags || [], words_min: row.words_min, words_max: row.words_max,
    time_min: row.time_min, total: row.total || 15, source: row.source || "ai",
    creator_name: row.creator_name || "", created_at: row.created_at
  };
}

export default async function handler(req) {
  const url = new URL(req.url);
  const action = url.searchParams.get("action") || "";
  if (!supabaseConfigured()) return json(500, { error: "服务端尚未配置 Supabase 环境变量" });

  // ---- 随机抽一套（匿名可用，单次只回一条）----
  if (req.method === "GET" && action === "draw") {
    const level = String(url.searchParams.get("level") || "").trim();
    const type = String(url.searchParams.get("type") || "").trim();
    let q = SUPABASE_URL + TABLE + "?select=*&status=eq.published";
    if (level) q += "&level=eq." + encodeURIComponent(level);
    if (type) q += "&type=eq." + encodeURIComponent(type);
    q += "&order=created_at.desc&limit=40";
    const r = await fetch(q, { headers: supabaseHeaders() });
    if (!r.ok) return json(502, { error: "读取 AI 题池失败 HTTP " + r.status });
    const rows = await r.json().catch(() => []);
    if (!Array.isArray(rows) || !rows.length) return json(200, { item: null, pool: 0 });
    const pick = rows[Math.floor(Math.random() * rows.length)];
    return json(200, { item: slim(pick), pool: rows.length });
  }

  // ---- 统计（只回数字，供一览页显示 AI 池规模）----
  if (req.method === "GET" && action === "stat") {
    const r = await fetch(SUPABASE_URL + TABLE + "?select=level,type,status&limit=5000", { headers: supabaseHeaders() });
    if (!r.ok) return json(502, { error: "读取 AI 题池失败 HTTP " + r.status });
    const rows = await r.json().catch(() => []);
    const by = {}, total = { all: rows.length, published: 0 };
    rows.forEach(function (x) {
      const k = (x.level || "") + "|" + (x.type || "");
      by[k] = (by[k] || 0) + 1;
      if (x.status === "published") total.published++;
    });
    return json(200, { total: total, by: by });
  }

  // ---- 以下操作需登录 ----
  let body = {};
  if (req.method === "POST") {
    try { body = await req.json(); } catch (e) { body = {}; }
  }
  const act = body.action || action;

  // ---- 【管理员】一键批量出题：调大模型原创命题 → 自动入库 ----
  if (act === "gen") {
    const who = await resolveActor(req, { roles: ["owner"], denyText: "AI 池批量出题仅限管理员" });
    if (!who.ok) return json(who.status, { error: who.error, needLogin: who.needLogin });
    const level = String(body.level || "cet4").slice(0, 20);
    const type = String(body.type || "writing") === "translation" ? "translation" : "writing";
    const n = Math.max(1, Math.min(2, Number(body.n) || 1));
    const key = process.env.SILICONFLOW_API_KEY || "";
    if (!key) return json(503, { error: "服务端尚未配置大模型密钥（SILICONFLOW_API_KEY）" });
    const lvName = LEVEL_CN[level] || level;
    // 取已有标题做避让，减少同质题
    const haveRes = await fetch(SUPABASE_URL + TABLE + "?select=title&level=eq." + encodeURIComponent(level) + "&type=eq." + encodeURIComponent(type) + "&limit=200", { headers: supabaseHeaders() });
    const haveRows = haveRes.ok ? await haveRes.json().catch(() => []) : [];
    const haveTitles = (Array.isArray(haveRows) ? haveRows : []).map(function (x) { return String(x.title || "").replace(/^.*·\s*/, ""); }).filter(Boolean).slice(0, 60);
    const plan = type === "writing"
      ? "请原创 " + n + " 套" + lvName + "英语写作题。每套：direction 用该级别常见的英文指导语（如 For this part, you are allowed 30 minutes to write…），stem 是具体的英文题目/情景（2-3 句，点明话题与要求），model 是 " + (WORDS[level] || [120, 180])[0] + "–" + (WORDS[level] || [120, 180])[1] + " 词的英文范文（自然、有细节、含 2-3 个地道搭配），notes 给 3 条「英文搭配 — 中文释义」，tags 给 3 个中文标签。"
      : "请原创 " + n + " 套" + lvName + "英语翻译题（中译英）。每套：direction 写「将下面这段中文译成英文…」类指导语，stem 是一段 120-160 字的中文段落（题材贴近中国文化、社会、校园、科技），model 是 100-140 词的英文参考译文（地道、非逐字直译），notes 给 3 条「英文表达 — 中文释义」，tags 给 3 个中文标签。";
    const userMsg = plan + "\n要求：题材互不重复，也不要与这些已有题目重复：" + (haveTitles.length ? haveTitles.join("；") : "（暂无）") +
      "\n严禁照抄四级/六级真题原文，必须原创。" +
      '\n只输出 JSON：{"items":[{"title":"中文短标题，如 ' + lvName + (type === "writing" ? "写作 · 校园兼职" : "翻译 · 高铁") + '","direction":"...","stem":"...","model":"...","notes":["英文表达 — 中文释义"],"tags":["' + lvName + '","' + (type === "writing" ? "写作" : "翻译") + '","xx"]}]}';
    // 2026-12-29：免费模型按账号限流（RPM），单模型 429 后原样重试几乎必失败。
    // 改为「模型链 + 递增退避」：429 时先同模型等 6s，再换备用模型，最长等 40s，最多 4 轮。
    const modelChain = [process.env.AI_MODEL || "THUDM/GLM-4-9B-0414", "Qwen/Qwen2.5-7B-Instruct", "Qwen/Qwen2.5-14B-Instruct"].filter(Boolean);
    // Netlify 同步函数超时只有 10s，服务端不能长时间等待重试：
    // 这里对模型链做快速轮询（每次间隔 800ms），全被限流就立刻回 429 + retryAfter，由前端按间隔重试。
    let txt = "", lastErr = "", usedModel = "";
    for (let att = 0; att < modelChain.length && !txt; att++) {
      const model = modelChain[att];
      try {
        const r = await fetch("https://api.siliconflow.cn/v1/chat/completions", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: "Bearer " + key },
          body: JSON.stringify({
            model: model,
            messages: [
              { role: "system", content: "你是英语命题专家，负责原创命制写作与翻译题，题目具体可写、贴近真实考试风格。严格只输出 JSON，不要解释。" },
              { role: "user", content: userMsg }
            ],
            temperature: 0.95, max_tokens: n > 1 ? 4600 : 2800
          })
        });
        const d0 = await r.json().catch(function () { return {}; });
        if (!r.ok) {
          lastErr = (d0 && (d0.message || d0.error)) || ("HTTP " + r.status);
          if (att < modelChain.length - 1) { await new Promise(function (rs) { setTimeout(rs, 800); }); }
          continue;
        }
        txt = (d0 && d0.choices && d0.choices[0] && d0.choices[0].message && d0.choices[0].message.content) || "";
        if (txt) usedModel = model;
      } catch (e) { lastErr = (e && e.message) || String(e); }
    }
    if (!txt) {
      const rate = /429|RPM|rate|limit/i.test(String(lastErr));
      return json(429, {
        error: rate
          ? "上游大模型限流（免费账号按分钟计额度）：请隔 1-2 分钟再点一次，已入库的题会保留"
          : ("大模型没有返回内容" + (lastErr ? "：" + String(lastErr).slice(0, 140) : "")),
        code: rate ? "AI_BUSY" : "AI_EMPTY",
        retryAfter: rate ? 25 : 5,
        tried: modelChain
      });
    }
    const m = txt.match(/\{[\s\S]*\}/);
    let obj = null;
    if (m) { try { obj = JSON.parse(m[0]); } catch (e) { obj = null; } }
    if (!obj && Array.isArray(txt)) obj = { items: txt };
    let items = obj && Array.isArray(obj.items) ? obj.items : (obj && obj.stem ? [obj] : []);
    if (!items.length) return json(502, { error: "大模型返回格式无法解析", raw: String(txt).slice(0, 300) });
    let made = 0, dup = 0, bad = 0;
    const saved = [];
    for (const it of items.slice(0, n)) {
      const stem = String(it.stem || "").trim();
      const model = String(it.model || "").trim();
      if (!stem || !model) { bad++; continue; }
      const row = {
        hash: fingerprint(level, type, stem), level: level, type: type,
        title: String(it.title || (lvName + (type === "writing" ? "写作" : "翻译"))).slice(0, 200),
        direction: String(it.direction || "").slice(0, 1500),
        stem: stem.slice(0, 4000), model: model.slice(0, 8000),
        requirements: [], notes: Array.isArray(it.notes) ? it.notes.slice(0, 6).map(function (x) { return String(x).slice(0, 200); }) : [],
        rubric: RUBRIC[type], tags: Array.isArray(it.tags) ? it.tags.slice(0, 8).map(function (x) { return String(x).slice(0, 20); }) : [lvName, type === "writing" ? "写作" : "翻译"],
        words_min: type === "writing" ? (WORDS[level] || [120, 180])[0] : (TWORD[level] || [60, 140])[0],
        words_max: type === "writing" ? (WORDS[level] || [120, 180])[1] : (TWORD[level] || [60, 140])[1],
        time_min: TIME[level] || 30, total: 15,
        source: "ai", creator_id: who.actor.id, creator_name: who.actor.name, status: "published"
      };
      const dupChk = await fetch(SUPABASE_URL + TABLE + "?select=id&hash=eq." + row.hash + "&limit=1", { headers: supabaseHeaders() });
      const dupRows = dupChk.ok ? await dupChk.json().catch(() => []) : [];
      if (Array.isArray(dupRows) && dupRows.length) { dup++; continue; }
      const ins = await fetch(SUPABASE_URL + TABLE, {
        method: "POST",
        headers: supabaseHeaders({ Prefer: "return=representation" }),
        body: JSON.stringify(row)
      });
      if (!ins.ok) { if (ins.status === 409) { dup++; } else { bad++; } continue; }
      const out = await ins.json().catch(() => []);
      made++;
      saved.push({ id: out && out[0] && out[0].id, title: row.title });
    }
    return json(200, { ok: true, made: made, duplicate: dup, bad: bad, items: saved, level: level, type: type, model: usedModel });
  }

  if (act === "save") {
    const who = await resolveActor(req, { roles: ["owner", "teacher", "student"], denyText: "请先登录后再让 AI 出题入库" });
    if (!who.ok) return json(who.status, { error: who.error, needLogin: who.needLogin });
    const s = body.set || {};
    const level = String(s.level || "").slice(0, 20);
    const type = String(s.type || "writing").slice(0, 20);
    const stem = String(s.stem || "").trim();
    if (!stem) return json(400, { error: "缺少题干，无法入库" });
    if (stem.length > 4000) return json(400, { error: "题干过长" });
    const hash = fingerprint(level, type, stem);
    // 先查重
    const dup = await fetch(SUPABASE_URL + TABLE + "?select=id,created_at&hash=eq." + hash + "&limit=1", { headers: supabaseHeaders() });
    const dupRows = dup.ok ? await dup.json().catch(() => []) : [];
    if (Array.isArray(dupRows) && dupRows.length) {
      return json(200, { ok: true, duplicate: true, id: dupRows[0].id });
    }
    const row = {
      hash: hash, level: level, type: type,
      title: String(s.title || "").slice(0, 200),
      direction: String(s.direction || "").slice(0, 1500),
      stem: stem.slice(0, 4000),
      model: String(s.model || "").slice(0, 8000),
      requirements: Array.isArray(s.requirements) ? s.requirements.slice(0, 10) : [],
      notes: Array.isArray(s.notes) ? s.notes.slice(0, 10) : [],
      rubric: Array.isArray(s.rubric) ? s.rubric.slice(0, 8) : [],
      tags: Array.isArray(s.tags) ? s.tags.slice(0, 12) : [],
      words_min: Number(s.words_min) || null,
      words_max: Number(s.words_max) || null,
      time_min: Number(s.time_min) || null,
      total: Number(s.total) || 15,
      source: "ai",
      creator_id: who.actor.id,
      creator_name: who.actor.name,
      status: "published"
    };
    const ins = await fetch(SUPABASE_URL + TABLE, {
      method: "POST",
      headers: supabaseHeaders({ Prefer: "return=representation" }),
      body: JSON.stringify(row)
    });
    if (!ins.ok) {
      const tx = await ins.text().catch(() => "");
      // 并发下唯一约束冲突也视为已存在
      if (ins.status === 409) return json(200, { ok: true, duplicate: true });
      return json(502, { error: "入库失败 HTTP " + ins.status + " " + tx.slice(0, 160) });
    }
    const out = await ins.json().catch(() => []);
    return json(200, { ok: true, duplicate: false, id: out && out[0] && out[0].id });
  }

  if (act === "list") {
    const who = await resolveActor(req, { roles: ["owner", "teacher"], denyText: "题目池清单仅限教师与管理员查看" });
    if (!who.ok) return json(who.status, { error: who.error, needLogin: who.needLogin });
    let q = SUPABASE_URL + TABLE + "?select=*&order=created_at.desc&limit=300";
    if (body.level) q += "&level=eq." + encodeURIComponent(body.level);
    if (body.type) q += "&type=eq." + encodeURIComponent(body.type);
    const r = await fetch(q, { headers: supabaseHeaders() });
    if (!r.ok) return json(502, { error: "读取失败 HTTP " + r.status });
    const rows = await r.json().catch(() => []);
    return json(200, { items: (Array.isArray(rows) ? rows : []).map(slim) });
  }

  return json(400, { error: "未知操作" });
}
