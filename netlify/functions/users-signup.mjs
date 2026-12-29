// =============================================================
// 账号注册 · serverless function（service_role key 只存 Netlify 环境变量）
// 浏览器 → 本站 /api/users-signup → Supabase Auth + profiles
//
// 职责：
//   1. 校验注册资料（账号 / 实名 / 手机 / 邮箱必填，昵称 / QQ / 学号选填）；
//      班级不再由注册者自填，只能凭「班级码」入班（教师或管理员在后台建班后发放）；
//   2. 查重：账号、手机号、邮箱、学号唯一，已占用则 409；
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

// 账号 → 无碰撞的内部伪邮箱前缀（逐字节 hex，避免 a.b 与 a_b 这类 slug 碰撞）
function hexAccount(account) {
  const bytes = new TextEncoder().encode(String(account).trim().toLowerCase());
  let out = "";
  for (let i = 0; i < bytes.length; i++) out += bytes[i].toString(16).padStart(2, "0");
  return out;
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
  const classCode = clean(body.class_code, 20).toUpperCase();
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

  // ---------- 班级码 → 班级（注册不能自选班级）----------
  let cls = null;
  if (classCode) {
    const cr = await fetch(
      SUPABASE_URL + "/rest/v1/classes?code=eq." + encodeURIComponent(classCode) +
        "&disabled=eq.false&select=id,name&limit=1",
      { headers: sbHeaders() }
    );
    const cRows = cr.ok ? await cr.json().catch(() => []) : [];
    cls = Array.isArray(cRows) && cRows[0] ? cRows[0] : null;
    if (!cls) return json(400, { error: "班级码无效，请向任课老师确认后重试" });
  }

  // ---------- 查重：账号 / 手机 / 邮箱 / 学号（精确过滤，避免全表拉取超过 PostgREST 1000 行上限） ----------
  const checks = [
    { q: "student_no=eq." + encodeURIComponent(accountKey), msg: "该账号已被注册，请更换" },
    { q: "phone=eq." + encodeURIComponent(phone), msg: "该手机号已被注册，请更换" },
    { q: "email=eq." + encodeURIComponent(emailKey), msg: "该邮箱已被注册，请更换" }
  ];
  if (studentCode) checks.push({ q: "student_code=eq." + encodeURIComponent(studentCode), msg: "该学号已被其他账号使用，请核对（学号全站唯一）" });
  for (const c of checks) {
    const q = c.q;
    const probe = await fetch(
      SUPABASE_URL + "/rest/v1/profiles?select=id&" + q + "&limit=1",
      { headers: sbHeaders() }
    );
    if (!probe.ok) {
      const d = await probe.json().catch(() => ({}));
      return json(502, { error: "查重服务暂不可用", detail: d });
    }
    const hit = await probe.json().catch(() => []);
    if (Array.isArray(hit) && hit.length) return json(409, { error: c.msg });
  }

  // ---------- 创建 Auth 用户 ----------
  const authEmail = hexAccount(account) + "@student.local";
  const meta = {
    student_no: accountKey,
    real_name: realName,
    nickname: nickname || null,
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

  // ---------- 凭班级码入班：写 class_id + 冗余 class_name（服务端写，学生不可自改） ----------
  if (cls && created && created.id) {
    await fetch(SUPABASE_URL + "/rest/v1/profiles?id=eq." + encodeURIComponent(created.id), {
      method: "PATCH",
      headers: sbHeaders({ Prefer: "return=minimal" }),
      body: JSON.stringify({ class_id: cls.id, class_name: cls.name, class_names: [cls.name] })
    }).catch(() => {});
  }

  // ---------- 学号匹配教师导入名单：注册后自动入班（仅当本人尚无班级） ----------
  let rosterClass = "";
  if (!cls && studentCode && created && created.id) {
    const rr = await fetch(SUPABASE_URL + "/rest/v1/class_roster?student_no=eq." + encodeURIComponent(studentCode) +
      "&select=id,class_name&limit=1", { headers: sbHeaders() });
    const rRows = rr.ok ? await rr.json().catch(function () { return []; }) : [];
    const row = Array.isArray(rRows) ? rRows[0] : null;
    if (row && row.class_name) {
      const cr = await fetch(SUPABASE_URL + "/rest/v1/classes?name=eq." + encodeURIComponent(row.class_name) +
        "&select=id,name,disabled&limit=1", { headers: sbHeaders() });
      const cRows = cr.ok ? await cr.json().catch(function () { return []; }) : [];
      const cRow = Array.isArray(cRows) ? cRows[0] : null;
      if (cRow && !cRow.disabled) {
        const up = await fetch(SUPABASE_URL + "/rest/v1/profiles?id=eq." + encodeURIComponent(created.id), {
          method: "PATCH", headers: sbHeaders({ Prefer: "return=minimal" }),
          body: JSON.stringify({ class_id: cRow.id, class_name: cRow.name, class_names: [cRow.name] })
        });
        if (up.ok) {
          rosterClass = cRow.name;
          await fetch(SUPABASE_URL + "/rest/v1/class_roster?id=eq." + encodeURIComponent(row.id), {
            method: "PATCH", headers: sbHeaders({ Prefer: "return=minimal" }),
            body: JSON.stringify({ profile_id: created.id, joined_at: new Date().toISOString() })
          }).catch(function () {});
        }
      }
    }
  }

  const finalClass = cls ? cls.name : rosterClass;
  return json(200, {
    ok: true,
    user: { id: created.id || null, email: authEmail },
    class_name: finalClass,
    message: finalClass ? ("注册成功，已加入班级「" + finalClass + "」")
      : "注册成功，尚未加入班级（可用老师发的班级码入班，或等老师按学号把你拉进班）"
  });
};
