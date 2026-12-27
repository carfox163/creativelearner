// =============================================================
// 账号注册 · serverless function（service_role key 只存 Netlify 环境变量）
// 浏览器 → 本站 /api/users-signup → Supabase Auth + profiles
//
// 职责：
//   1. 校验注册资料（账号 / 实名 / 手机 / 邮箱必填，昵称 / QQ / 班级选填）；
//   2. 查重：账号、手机号、邮箱唯一，已占用则 409；
//   3. 经 Auth admin 接口创建用户，元数据写入 profiles 建档（trigger 完成）。
// 登录仍由前端 cl-auth.js 凭账号 + 密码走 signInWithPassword。
// =============================================================

const SUPABASE_URL = process.env.SUPABASE_URL;
// 服务端密钥：Netlify 用 SUPABASE_SECRET_KEY，Cloudflare Worker 历史上用的是
// SUPABASE_SERVICE_ROLE_KEY（同一个 service_role 值），这里两种命名都认，避免换平台就报「未配置」。
const SUPABASE_KEY =
  process.env.SUPABASE_SECRET_KEY ||
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SERVICE_KEY;

function json(status, obj) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" }
  });
}

function sbHeaders(extra) {
  return Object.assign({
    "Content-Type": "application/json",
    apikey: SUPABASE_KEY,
    Authorization: "Bearer " + SUPABASE_KEY
  }, extra || {});
}

const clean = (v, max) => String(v == null ? "" : v).trim().slice(0, max);
const normLower = (v) => clean(v, 200).toLowerCase();

// 账号 slug：用于内部伪邮箱映射，字符集与注册校验一致（字母数字 . _ -）
function slugAccount(account) {
  return String(account).trim().toLowerCase().replace(/[^a-z0-9._-]/g, "_");
}

const RE_ACCOUNT = /^[a-zA-Z0-9._-]{3,30}$/;
const RE_PHONE = /^1[3-9]\d{9}$/;
const RE_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RE_QQ = /^\d{5,12}$/;

export default async (req) => {
  if (!SUPABASE_URL || !SUPABASE_KEY) {
    return json(500, { error: "服务端尚未配置 Supabase 环境变量" });
  }
  if (req.method !== "POST") return json(405, { error: "仅支持 POST 请求" });

  let body = {};
  try { body = await req.json(); } catch (e) { return json(400, { error: "请求体不是合法 JSON" }); }

  const account  = clean(body.account, 30);
  const realName = clean(body.real_name, 30);
  const nickname = clean(body.nickname, 20);
  const className = clean(body.class_name, 30);
  const studentCode = clean(body.student_code, 30);
  const phone    = clean(body.phone, 20);
  const email    = clean(body.email, 100);
  const qq       = clean(body.qq, 12);
  const password = String(body.password == null ? "" : body.password);

  // ---------- 校验 ----------
  if (!RE_ACCOUNT.test(account)) {
    return json(400, { error: "账号需为 3–30 位字母、数字或 . _ -，可填学号 / 工号 / 手机号 / 邮箱" });
  }
  if (!realName) return json(400, { error: "请填写实名姓名" });
  if (!RE_PHONE.test(phone)) return json(400, { error: "请填写正确的 11 位手机号" });
  if (!RE_EMAIL.test(email)) return json(400, { error: "请填写正确的邮箱地址" });
  if (qq && !RE_QQ.test(qq)) return json(400, { error: "QQ 号应为 5–12 位数字" });
  if (password.length < 6) return json(400, { error: "密码至少 6 位" });

  const accountKey = account.toLowerCase();
  const emailKey = email.toLowerCase();

  // ---------- 查重：账号 / 手机 / 邮箱 ----------
  const probe = await fetch(
    SUPABASE_URL + "/rest/v1/profiles?select=student_no,phone,email",
    { headers: sbHeaders() }
  );
  if (!probe.ok) {
    const d = await probe.json().catch(() => ({}));
    return json(502, { error: "查重服务暂不可用", detail: d });
  }
  const exist = await probe.json().catch(() => []);
  if (Array.isArray(exist) && exist.some(function (hit) {
    return String(hit.student_no || "").toLowerCase() === accountKey ||
      String(hit.phone || "") === phone ||
      String(hit.email || "").toLowerCase() === emailKey;
  })) {
    const hit = exist.find(function (h) {
      return String(h.student_no || "").toLowerCase() === accountKey ||
        String(h.phone || "") === phone ||
        String(h.email || "").toLowerCase() === emailKey;
    });
    if (String(hit.student_no || "").toLowerCase() === accountKey) return json(409, { error: "该账号已被注册，请更换" });
    if (String(hit.phone || "") === phone) return json(409, { error: "该手机号已被注册，请更换" });
    return json(409, { error: "该邮箱已被注册，请更换" });
  }

  // ---------- 创建 Auth 用户 ----------
  const authEmail = slugAccount(account) + "@student.local";
  const meta = {
    student_no: accountKey,
    real_name: realName,
    nickname: nickname || null,
    class_name: className || null,
    student_code: studentCode || null,
    phone: phone,
    email: emailKey,
    qq: qq || ""
  };
  const createUp = await fetch(SUPABASE_URL + "/auth/v1/admin/users", {
    method: "POST",
    headers: sbHeaders(),
    body: JSON.stringify({
      email: authEmail,
      password: password,
      email_confirm: true,
      user_metadata: meta
    })
  });

  if (!createUp.ok) {
    const d = await createUp.json().catch(() => ({}));
    const msg = d && d.error && d.error.message ? d.error.message : "创建账号失败";
    if (/already|exists|duplicate/i.test(msg)) return json(409, { error: "该账号已被注册，请更换" });
    return json(createUp.status, { error: msg, detail: d });
  }
  const created = await createUp.json().catch(() => ({}));

  return json(200, { ok: true, user: { id: created.id || null, email: authEmail } });
};
