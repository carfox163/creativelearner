// AWTS AI 出题池（2026-12-28）
// 用途：学生/教师在「写作 · 翻译工作台」用 AI 即席命题时，生成结果按内容指纹去重后入库，
//      后续随机抽题可从池中抽取，避免同一道题反复生成、逐步积累成可用题库。
// 接口：
//   GET  /api/awts-ai-bank?action=draw&level=cet6&type=writing  → 随机返回池中 1 套（匿名可用，只回 1 条，便于防批量抓取）
//   GET  /api/awts-ai-bank?action=stat                          → 各档各型数量（只回数字）
//   POST /api/awts-ai-bank  {action:"save", set:{...}}          → 登录后入库（去重）
//   POST /api/awts-ai-bank  {action:"list", level, type}        → 教师/管理员查看池清单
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
