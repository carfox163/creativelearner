// =============================================================
// 学生复盘状态 · 服务端同步（2026-12-29）
//   为什么要做：篇幅偏短记录、补回错题档案、周计划打勾原本只在本机 localStorage，
//   换电脑/换浏览器/清缓存就丢。这些是学生自己的学习轨迹，应当跟账号走。
//   策略：服务端优先、本机兜底——读取时服务端有就用服务端的，写时先写本机再同步，
//         同步失败不影响本地使用（离线也能记）。
//   GET  /api/review-state            ：返回本人的全部状态 { items: { key: value } }
//   POST /api/review-state  {key,value}：按 key 覆盖写（upsert）
//   只允许三个 key：thin（篇幅偏短）/ fixed（补回档案）/ week（周计划打勾）
// =============================================================
import { resolveActor, json, supabaseConfigured } from "./_actor.mjs";

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY =
  process.env.SUPABASE_SECRET_KEY ||
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SERVICE_KEY;

const sbHeaders = (extra) => ({
  "Content-Type": "application/json",
  apikey: SUPABASE_KEY,
  Authorization: "Bearer " + SUPABASE_KEY,
  ...(extra || {})
});

const ALLOWED = { thin: 1, fixed: 1, week: 1 };
const MAX_LEN = 60000; // 单 key JSON 体积上限，防止误传大对象

export default async (req) => {
  if (!supabaseConfigured()) return json(500, { error: "服务端尚未配置 Supabase 环境变量" });
  const au = await resolveActor(req, { roles: ["student", "teacher", "owner"] });
  if (!au.ok) return json(au.status, { error: au.error, needLogin: !!au.needLogin });
  const actor = au.actor;

  if (req.method === "GET") {
    const up = await fetch(
      SUPABASE_URL + "/rest/v1/student_review_state?student_id=eq." + encodeURIComponent(actor.id) +
        "&select=key,value,updated_at&limit=20",
      { headers: sbHeaders() }
    );
    if (!up.ok) {
      const d = await up.json().catch(() => ({}));
      return json(up.status, { error: "读取失败", detail: d });
    }
    const rows = await up.json().catch(() => []);
    const items = {};
    (Array.isArray(rows) ? rows : []).forEach((r) => { if (r && r.key) items[r.key] = r.value; });
    return json(200, { ok: true, items });
  }

  if (req.method !== "POST") return json(405, { error: "仅支持 GET / POST" });
  let body = {};
  try { body = await req.json(); } catch (e) { return json(400, { error: "请求体不是合法 JSON" }); }
  const key = String(body.key || "").trim();
  if (!ALLOWED[key]) return json(400, { error: "不支持的状态类型：" + key });
  if (body.value === undefined) return json(400, { error: "缺少 value" });

  const raw = JSON.stringify(body.value);
  if (raw.length > MAX_LEN) return json(413, { error: "状态体积过大（上限 " + MAX_LEN + " 字符）" });

  const up = await fetch(SUPABASE_URL + "/rest/v1/student_review_state?on_conflict=student_id,key", {
    method: "POST",
    headers: sbHeaders({ Prefer: "resolution=merge-duplicates,return=minimal" }),
    body: JSON.stringify([{
      student_id: actor.id,
      key: key,
      value: body.value,
      updated_at: new Date().toISOString()
    }])
  });
  if (!up.ok) {
    const d = await up.json().catch(() => ({}));
    return json(up.status, { error: "保存失败", detail: d });
  }
  return json(200, { ok: true, key: key, saved_at: new Date().toISOString() });
};
