// 题库一览专用接口（2026-12-28）
// 门禁与「金考帮」完全对齐：①必须账号登录且角色为 管理员 / 教师账户；②再输入独立模糊口令换一枚 30 分钟令牌。
// 目的：题库一览的清单与统计不再裸奔（原来页面里写死 aaaaaa，且清单可由静态 index.json 直接抓）。
// 说明：学生训练页仍读各自的 data/index.json（那是训练所需），本题库一览接口只服务教研侧的总览与统计。
import crypto from "node:crypto";
import { json, resolveActor } from "./_actor.mjs";

const SECRET =
  process.env.JB_SECRET ||
  process.env.SUPABASE_SECRET_KEY ||
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SERVICE_KEY ||
  "";

const BANK_DIR = { AALTS: "AALTS-QB", AARTS: "AARTS-QB", AWTS: "AWTS-QB" };

// 全角→半角 + 去分隔符：中文输入法打出的全角字母（ｉｌｏｖｅ）、全角空格、中文标点都能通过
function toHalf(s) {
  return String(s == null ? "" : s)
    .replace(/[\uFF01-\uFF5E]/g, function (ch) { return String.fromCharCode(ch.charCodeAt(0) - 0xFEE0); })
    .replace(/\u3000/g, " ");
}
function norm(s) {
  return toHalf(s).toLowerCase().replace(/[\s_\-·.,，。:：*、;；!！?？()（）\[\]【】"'“”‘’]/g, "");
}
// 与金考帮同一口令口径：同时含 ilove 与 creativelearner，不做明文比对
function passLooksRight(s) {
  const n = norm(s);
  return n.indexOf("ilove") >= 0 && n.indexOf("creativelearner") >= 0;
}

function issueToken() {
  const stamp = Math.floor(Date.now() / 1000 / 1800);
  return crypto.createHmac("sha256", SECRET).update("qb-overview|" + stamp).digest("hex");
}
function verifyToken(req) {
  const tok = req.headers.get("x-qb-token") || "";
  if (!tok || !SECRET) return false;
  const now = Math.floor(Date.now() / 1000 / 1800);
  for (const d of [-1, 0, 1]) {
    const cand = crypto.createHmac("sha256", SECRET).update("qb-overview|" + (now + d)).digest("hex");
    if (cand.length === tok.length &&
        crypto.timingSafeEqual(Buffer.from(cand), Buffer.from(tok))) return true;
  }
  return false;
}

async function loadIndex(req, bank, ctx) {
  const dir = BANK_DIR[bank];
  if (!dir) throw new Error("未知题库");
  const host = req.headers.get("host") || "creativelearner.dpdns.org";
  const fwd = (req.headers.get("x-forwarded-proto") || "").split(",")[0];
  // 本地联调（127.0.0.1 / localhost）走 http，线上走 https
  const proto = fwd || (/^(127\.0\.0\.1|localhost|\[::1\])/.test(host) ? "http" : "https");
  const url = proto + "://" + host + "/app/" + dir + "/data/index.json";
  const env = ctx && ctx.env;
  const r = (env && env.ASSETS && typeof env.ASSETS.fetch === "function")
    ? await env.ASSETS.fetch(new Request(url, { headers: { "Cache-Control": "no-cache" } }))
    : await fetch(url, { headers: { "Cache-Control": "no-cache" } });
  if (!r.ok) throw new Error("读取题库索引失败 HTTP " + r.status);
  const d = await r.json().catch(() => ({}));
  const items = Array.isArray(d.items) ? d.items : [];
  // 只下发看板需要的字段，避免把整套索引原样外发
  const slim = items.map((it) => ({
    file: it.file,
    level: it.level || "",
    type: it.type || "",
    types: Array.isArray(it.types) ? it.types : undefined,
    title: it.title || "",
    count: Number(it.count || 0),
    tags: Array.isArray(it.tags) ? it.tags.slice(0, 6) : undefined,
    source: it.source || ""
  }));
  const sets = slim.length;
  const questions = slim.reduce((n, it) => n + (Number(it.count) || 0), 0);
  const byLevel = {};
  slim.forEach((it) => {
    const k = it.level || "未标注";
    byLevel[k] = byLevel[k] || { sets: 0, questions: 0 };
    byLevel[k].sets += 1;
    byLevel[k].questions += Number(it.count) || 0;
  });
  return { bank, sets, questions, byLevel, items: slim };
}

export default async (req, ctx) => {
  const url = new URL(req.url);
  const action = url.searchParams.get("action") || "";
  const bank = String(url.searchParams.get("bank") || "AALTS").toUpperCase();

  // ── 1) 口令换令牌（同样先要求账号登录且为教师/管理员）
  if (action === "token") {
    if (!SECRET) return json(500, { error: "服务端尚未配置令牌密钥" });
    const who = await resolveActor(req, { roles: ["owner", "teacher"], denyText: "题库一览仅限 管理员 与 教师账户 查看" });
    if (!who.ok) return json(who.status, { error: who.error, needLogin: !!who.needLogin });
    // 2027-01-01 第四十一轮：管理员（owner）凭登录态免二次口令直接换令牌；教师仍需独立口令
    const isOwner = who.actor.role === "owner";
    const pass = url.searchParams.get("pass") || "";
    if (!isOwner) {
      if (!pass) return json(400, { error: "请输入独立口令" });
      if (!passLooksRight(pass)) return json(401, { error: "口令不正确，请重试" });
    }
    return json(200, { ok: true, token: issueToken(), expires_in: 1800,
      by: isOwner ? "owner" : "pass",
      actor: { name: who.actor.name, role: who.actor.role } });
  }

  // ── 2) 看板数据：令牌 + 角色双门禁
  if (action === "overview" || action === "list") {
    if (!verifyToken(req)) return json(401, { error: "口令令牌无效或已过期，请重新输入口令", code: "QB_TOKEN" });
    const who = await resolveActor(req, { roles: ["owner", "teacher"], denyText: "题库一览仅限 管理员 与 教师账户 查看" });
    if (!who.ok) return json(who.status, { error: who.error, needLogin: !!who.needLogin });
    try {
      const d = await loadIndex(req, bank, ctx);
      if (action === "list") return json(200, { ok: true, bank: d.bank, items: d.items });
      return json(200, { ok: true, bank: d.bank, sets: d.sets, questions: d.questions, byLevel: d.byLevel, items: d.items });
    } catch (e) {
      return json(502, { error: String(e.message || e) });
    }
  }

  return json(400, { error: "未知操作" });
};
