/* =============================================================
 * CreativeLearner · 账号与云端记录公共层（cl-auth.js）
 * 依赖：@supabase/supabase-js v2（页面按需加载，见 loadSdk）
 *
 * 设计要点：
 *  - 前端只持有 publishable/anon key（本就公开），安全由数据库 RLS 保证；
 *  - service_role / secret key 只存在 Netlify 服务端环境变量，绝不下发前端；
 *  - 未登录或断网时退回本地模式：不强制注册，页面继续用 localStorage；
 *  - 会话持久化在浏览器本地，跨设备需重新登录后从云端取回记录。
 * ============================================================= */
(function () {
  "use strict";

  var SUPABASE_URL = "https://svjhgnjldbnxhzgarahn.supabase.co";
  var SUPABASE_ANON_KEY = "sb_publishable_-JbvgsW_mGK_npYQY2DMpQ_nqUofB69";
  var SDK_URL = "https://fastly.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js";

  var client = null;
  var profileCache = null;
  var sdkPromise = null;
  var listeners = [];

  function loadSdk() {
    if (window.supabase) return Promise.resolve(true);
    if (sdkPromise) return sdkPromise;
    sdkPromise = new Promise(function (resolve) {
      var s = document.createElement("script");
      s.src = SDK_URL;
      s.async = true;
      s.onload = function () { resolve(!!window.supabase); };
      s.onerror = function () { resolve(false); };
      document.head.appendChild(s);
    });
    return sdkPromise;
  }

  async function ensureClient() {
    if (client) return client;
    var ok = await loadSdk();
    if (!ok || !window.supabase) return null;
    try {
      client = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: false
        }
      });
      // 会话状态变更：同步缓存并通知订阅方
      client.auth.onAuthStateChange(function (_event, session) {
        profileCache = null;
        listeners.forEach(function (cb) {
          try { cb(session); } catch (e) { /* 忽略单个回调异常 */ }
        });
      });
    } catch (e) {
      client = null;
    }
    return client;
  }

  function normalizeStudentNo(no) {
    return String(no == null ? "" : no).trim().toLowerCase();
  }

  // 读取当前会话；未登录 / SDK 不可用时返回 null
  async function getSession() {
    var c = await ensureClient();
    if (!c) return null;
    var res = await c.auth.getSession();
    return (res && res.data && res.data.session) || null;
  }

  // 读取本人档案（profiles），带缓存
  async function getProfile(force) {
    var c = await ensureClient();
    if (!c) return null;
    if (profileCache && !force) return profileCache;
    var session = await getSession();
    if (!session) return null;
    var res = await c.from("profiles").select("id,student_no,nickname,class_name,role,banned,banned_reason").eq("id", session.user.id).single();
    if (res && res.data) { profileCache = res.data; return profileCache; }
    return null;
  }

  // 注册：学号 + 昵称 + 班级(可选) + 密码。伪邮箱由学号内部拼接，学生无感。
  // 返回 { ok:boolean, error:string, user:object|null }
  async function signUp(studentNo, nickname, className, password) {
    var no = normalizeStudentNo(studentNo);
    var nick = String(nickname == null ? "" : nickname).trim();
    var cls = String(className == null ? "" : className).trim() || null;
    var pwd = String(password == null ? "" : password);

    if (!no) return { ok: false, error: "请填写学号" };
    if (!nick) return { ok: false, error: "请填写昵称" };
    if (pwd.length < 6) return { ok: false, error: "密码至少 6 位" };

    var c = await ensureClient();
    if (!c) return { ok: false, error: "登录服务暂不可用，请检查网络后重试" };

    var email = no + "@student.local";
    var meta = { student_no: no, nickname: nick, class_name: cls };
    var res = await c.auth.signUp({
      email: email,
      password: pwd,
      options: { data: meta }
    });

    if (res.error) return { ok: false, error: friendlyError(res.error), user: null };
    // 关闭邮箱确认后通常直接带 session；若仍需确认，session 为 null，提示用户
    if (!res.data.session) {
      return { ok: false, error: "账号已创建，需完成邮箱确认后才能登录（如已关闭确认请重试）", user: res.data.user };
    }
    profileCache = null;
    return { ok: true, error: "", user: res.data.user };
  }

  // 登录：学号 + 密码
  async function signIn(studentNo, password) {
    var no = normalizeStudentNo(studentNo);
    var pwd = String(password == null ? "" : password);
    if (!no) return { ok: false, error: "请填写学号" };
    if (!pwd) return { ok: false, error: "请填写密码" };

    var c = await ensureClient();
    if (!c) return { ok: false, error: "登录服务暂不可用，请检查网络后重试" };

    var res = await c.auth.signInWithPassword({ email: no + "@student.local", password: pwd });
    if (res.error) return { ok: false, error: friendlyError(res.error), user: null };
    profileCache = null;
    // 禁用账号拦截：拉取档案，若已被禁用则立即登出并提示
    var profile = await getProfile(true);
    if (profile && profile.banned) {
      await c.auth.signOut();
      profileCache = null;
      return { ok: false, error: "该账号已被禁用，请联系老师或管理员", user: null };
    }
    return { ok: true, error: "", user: res.data.user };
  }

  async function signOut() {
    var c = await ensureClient();
    if (!c) return;
    await c.auth.signOut();
    profileCache = null;
  }

  function onChange(cb) {
    if (typeof cb === "function") listeners.push(cb);
    return function () {
      var i = listeners.indexOf(cb);
      if (i >= 0) listeners.splice(i, 1);
    };
  }

  /* ---------------- 学习记录上云 / 取回 ---------------- */

  // 上传一条记录到 activity_records
  // tool: 工具标识；record: 原始对象；score: 主指标(可空)；durationSec: 用时秒(可空)
  async function uploadRecord(tool, record, score, durationSec) {
    var c = await ensureClient();
    var session = await getSession();
    if (!c || !session) return { ok: false, reason: "not_signed_in" };
    var row = {
      user_id: session.user.id,
      tool: String(tool || "unknown"),
      action: "record",
      score: (score == null || score === "") ? null : Number(score),
      duration_sec: (durationSec == null || durationSec === "") ? null : Number(durationSec),
      payload: record && typeof record === "object" ? record : { value: record }
    };
    var res = await c.from("activity_records").insert(row);
    if (res.error) return { ok: false, reason: "db", error: friendlyError(res.error) };
    return { ok: true };
  }

  // 取回本人某工具的全部记录（payload 数组，按时间倒序）
  async function fetchRecords(tool) {
    var c = await ensureClient();
    var session = await getSession();
    if (!c || !session) return [];
    var res = await c.from("activity_records")
      .select("score,duration_sec,payload,created_at")
      .eq("user_id", session.user.id)
      .eq("tool", String(tool))
      .order("created_at", { ascending: false })
      .limit(500);
    if (res.error || !Array.isArray(res.data)) return [];
    return res.data;
  }

  function friendlyError(err) {
    if (!err) return "操作失败";
    var msg = err.message || String(err);
    if (/invalid login credentials/i.test(msg)) return "学号或密码不正确";
    if (/already registered|already exists|duplicate/i.test(msg)) return "该学号已被注册";
    if (/email/i.test(msg) && /confirmed|confirm/i.test(msg)) return "账号需邮箱确认后登录";
    return msg;
  }

  window.CLAuth = {
    ensureClient: ensureClient,
    getSession: getSession,
    getProfile: getProfile,
    signUp: signUp,
    signIn: signIn,
    signOut: signOut,
    onChange: onChange,
    uploadRecord: uploadRecord,
    fetchRecords: fetchRecords
  };
})();
