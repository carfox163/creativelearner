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

  // 旧版（口令门时期）曾把明文口令写进本地存储，这里统一清理
  try {
    localStorage.removeItem("cl_teacher");
    localStorage.removeItem("cl_admin_pass");
    sessionStorage.removeItem("cl_admin_pass_v1");
  } catch (e) { /* 忽略 */ }

  var client = null;
  var profileCache = null;
  var sdkPromise = null;
  var listeners = [];
  var tokenWarmed = false;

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

  // 单例化：并发调用时只创建一次 GoTrueClient
  //（此前多个模块同时首次调用会各自 createClient，出现 Multiple GoTrueClient instances，
  //  并偶发 getSession() 拿到 null 导致页面误判未登录）
  var clientPromise = null;
  function ensureClient() {
    if (client) return Promise.resolve(client);
    if (clientPromise) return clientPromise;
    clientPromise = (async function () {
      var ok = await loadSdk();
      if (!ok || !window.supabase) { clientPromise = null; return null; }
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
        clientPromise = null;
      }
      return client;
    })();
    return clientPromise;
  }

  // 账号 → 内部伪邮箱 slug（早期后台建号使用的映射，保留用于兼容存量账号）
  function slugAccount(account) {
    return String(account == null ? "" : account).trim().toLowerCase().replace(/[^a-z0-9._-]/g, "_");
  }

  // 账号 → 无碰撞内部伪邮箱前缀（逐字节 hex，与 users-signup / users-admin 一致）
  function hexAccount(account) {
    var text = String(account == null ? "" : account).trim().toLowerCase();
    var out = "";
    try {
      var bytes = new TextEncoder().encode(text);
      for (var i = 0; i < bytes.length; i++) out += bytes[i].toString(16).padStart(2, "0");
    } catch (e) {
      for (var j = 0; j < text.length; j++) {
        var code = text.charCodeAt(j);
        out += ("00" + code.toString(16)).slice(code > 255 ? -4 : -2);
      }
    }
    return out;
  }

  // 展示称呼：昵称优先，留空则用实名
  function displayName(profile) {
    if (!profile) return "";
    return profile.real_name || profile.nickname || profile.student_no || "未命名";
  }

  // 读取当前会话；未登录 / SDK 不可用时返回 null
  async function getSession() {
    var c = await ensureClient();
    if (!c) return null;
    var res = await c.auth.getSession();
    return (res && res.data && res.data.session) || null;
  }

  // 读取本人档案（profiles），带缓存
  // 直连 PostgREST 读档案：不依赖 supabase-js（省掉 SDK 下载），拿到就返回
  async function fetchProfileRest(session) {
    try {
      var uid = session && session.user && session.user.id;
      if (!uid) return null;
      var q = SUPABASE_URL + "/rest/v1/profiles?select=id,student_no,real_name,nickname,class_name,class_names,class_id,student_code,phone,email,qq,role,scope_classes,banned,banned_reason,created_at,last_login_at&id=eq." + encodeURIComponent(uid) + "&limit=1";
      var r = await fetch(q, {
        headers: {
          apikey: SUPABASE_ANON_KEY,
          Authorization: "Bearer " + (session.access_token || SUPABASE_ANON_KEY)
        }
      });
      if (!r.ok) return null;
      var rows = await r.json().catch(function () { return null; });
      var row = (Array.isArray(rows) && rows[0]) ? rows[0] : null;
      if (row) row.classes = (function () {
        var a = Array.isArray(row.class_names) ? row.class_names.filter(function (x) { return x && String(x).trim(); }) : [];
        if (a.length) return a;
        return row.class_name ? [row.class_name] : [];
      })();
      return row;
    } catch (e) { return null; }
  }

  async function getProfile(force) {
    if (profileCache && !force) return profileCache;
    var session = await peekToken() || await getSession();
    if (!session) return null;
    var rest = await fetchProfileRest(session);
    if (rest) { profileCache = rest; return profileCache; }
    // 回落 supabase-js（RLS 或网络异常时）
    var c = await ensureClient();
    if (!c) return null;
    var s2 = await getSession();
    if (!s2) return null;
    var res = await c.from("profiles").select("id,student_no,real_name,nickname,class_name,class_names,class_id,student_code,phone,email,qq,role,scope_classes,banned,banned_reason,created_at,last_login_at").eq("id", s2.user.id).single();
    if (res && res.data) {
      var d0 = res.data;
      d0.classes = (function () {
        var a = Array.isArray(d0.class_names) ? d0.class_names.filter(function (x) { return x && String(x).trim(); }) : [];
        if (a.length) return a;
        return d0.class_name ? [d0.class_name] : [];
      })();
      profileCache = d0; return profileCache;
    }
    return null;
  }

  // 注册：账号 + 实名(必填) + 手机(必填) + 邮箱(必填) + 昵称/QQ/学号(选填) + 班级码(选填) + 密码。
  // 班级不能自填：只能凭老师发放的班级码入班，查重与建档由服务端 /api/users-signup 完成。
  // fields: { account, real_name, nickname, class_code, student_code, phone, email, qq, password }
  async function signUp(fields) {
    var f = fields || {};
    var account = String(f.account == null ? "" : f.account).trim();
    var pwd = String(f.password == null ? "" : f.password);

    if (!account) return { ok: false, error: "请填写账号" };
    if (!String(f.real_name || "").trim()) return { ok: false, error: "请填写实名姓名" };
    if (!String(f.phone || "").trim()) return { ok: false, error: "请填写手机号" };
    if (!String(f.email || "").trim()) return { ok: false, error: "请填写邮箱" };
    if (pwd.length < 6) return { ok: false, error: "密码至少 6 位" };

    var up;
    try {
      up = await fetch("/api/users-signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          account: account,
          real_name: f.real_name,
          nickname: f.nickname,
          class_code: f.class_code,
          student_code: f.student_code,
          phone: f.phone,
          email: f.email,
          qq: f.qq,
          password: pwd
        })
      });
    } catch (e) {
      return { ok: false, error: "注册服务暂不可用，请检查网络后重试" };
    }
    var data = await up.json().catch(() => ({}));
    if (!up.ok) return { ok: false, error: data.error || "注册失败", user: null };

    // 建档完成，直接登录
    var signed = await signIn(account, pwd);
    if (signed && signed.ok) {
      signed.class_name = data.class_name || "";
      // 一个学生可加入多个班级：class_names 为准（老账号回落主班）
      signed.classes = (function () {
        var arr = Array.isArray(data.class_names) ? data.class_names.filter(function (x) { return x && String(x).trim(); }) : [];
        if (arr.length) return arr;
        return data.class_name ? [data.class_name] : [];
      })();
      signed.message = data.message || "";
    }
    return signed;
  }

  // 密码常见误输入的兜底归一：中文输入法打出的全角字符、复制粘贴/手机输入法带入的首尾空白。
  // 账号是标识 → 直接归一；密码按「原样优先、再试归一版」的顺序尝试，绝不改写真正写入的密码。
  function toHalfText(s) {
    return String(s == null ? "" : s)
      .replace(/[\uFF01-\uFF5E]/g, function (ch) { return String.fromCharCode(ch.charCodeAt(0) - 0xFEE0); })
      .replace(/\u3000/g, " ");
  }
  function pwdVariants(pwd) {
    var raw = String(pwd == null ? "" : pwd);
    var list = [{ v: raw, fix: "" }];
    var half = toHalfText(raw);
    if (half !== raw) list.push({ v: half, fix: "已把全角字符按半角处理" });
    var cut = raw.trim();
    if (cut !== raw && !list.some(function (x) { return x.v === cut; })) list.push({ v: cut, fix: "已去掉密码首尾空白" });
    var both = toHalfText(raw).trim();
    if (!list.some(function (x) { return x.v === both; })) list.push({ v: both, fix: "已把全角字符按半角处理并去掉首尾空白" });
    return list.slice(0, 4);
  }

  // 登录：账号 + 密码。
  // 账号历史上存在两种伪邮箱（hex 新口径 / slug 旧口径），未必都存在 → 逐个形态试；
  // 密码先原样，再试全角→半角、去首尾空白的归一版，命中即记住「修过什么」告知用户。
  // 遇到限流/网络类错误立刻停手（越试越锁），并明确说明「不是密码错误」。
  async function signIn(account, password) {
    var acc = toHalfText(String(account == null ? "" : account).trim()).trim();
    var pwd = String(password == null ? "" : password);
    if (!acc) return { ok: false, error: "请填写账号" };
    if (!pwd) return { ok: false, error: "请填写密码" };

    var c = await ensureClient();
    if (!c) return { ok: false, error: "登录服务暂不可用，请检查网络后重试" };

    var forms = [hexAccount(acc) + "@student.local"];
    var slugMail = slugAccount(acc) + "@student.local";
    if (slugMail !== forms[0]) forms.push(slugMail);

    var vars = pwdVariants(pwd);
    var res = null, usedFix = "", lastMsg = "";
    for (var vi = 0; vi < vars.length && !res; vi++) {
      for (var fi = 0; fi < forms.length && !res; fi++) {
        var r = await c.auth.signInWithPassword({ email: forms[fi], password: vars[vi].v });
        if (!r.error) { res = r; usedFix = vars[vi].fix; break; }
        lastMsg = String((r.error && r.error.message) || "");
        if (/rate limit|too many|security purposes|failed to fetch|network|fetch failed/i.test(lastMsg)) {
          return { ok: false, error: "登录请求过于频繁或网络异常，请等 1 分钟再试（这不是密码错误）", user: null };
        }
      }
    }
    if (!res) {
      return {
        ok: false, user: null,
        error: "账号或密码不正确。请核对：① 账号填的是登录账号（不是姓名）；② 密码区分大小写；③ 用中文输入法时没有打出全角字母、末尾没带空格。仍不行请按登录页提示联系老师，在后台重置密码。"
      };
    }
    profileCache = null;
    // 禁用账号拦截：拉取档案，若已被禁用则立即登出并提示
    var profile = await getProfile(true);
    if (profile && profile.banned) {
      await c.auth.signOut();
      profileCache = null;
      return { ok: false, error: "该账号已被禁用，请联系老师或管理员", user: null };
    }
    // 记录最近登录时间（后台「最近登录」列数据来源，失败不影响登录）
    try {
      var tk = res.data && res.data.session ? res.data.session.access_token : "";
      if (tk) {
        fetch("/api/users-admin", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: "Bearer " + tk },
          body: JSON.stringify({ action: "touch-login" })
        }).catch(function () {});
      }
    } catch (e) {}
    return { ok: true, error: "", user: res.data.user, fixed: usedFix };
  }

  async function signOut() {
    clearSwitchStash();   // 退出登录时一并清掉「切回管理员」的暂存会话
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

  /* ---------------- 管理员「体验身份」切换（2027-01-01 第四十一轮） ----------------
   * 管理员登录后可一键切到测试账号 teachertest（教师）/ studenttest（学生）：真实登录，权限与真实角色一致；
   * 切换前把管理员会话（access/refresh token）暂存 localStorage，站内任意页面均可一键「切回管理员」。 */
  var SWITCH_KEY = "cl_owner_switch_v1";
  var SWITCH_ACCOUNTS = {
    teacher: { account: "teachertest", password: "teachertest", label: "教师（teachertest）", short: "教师 teachertest", home: "/app/admin/" },
    student: { account: "studenttest", password: "studenttest", label: "学生（studenttest）", short: "学生 studenttest", home: "/app/student/" }
  };
  function switchInfo() {
    try { var raw = localStorage.getItem(SWITCH_KEY); return raw ? JSON.parse(raw) : null; } catch (e) { return null; }
  }
  function clearSwitchStash() { try { localStorage.removeItem(SWITCH_KEY); } catch (e) {} }
  async function switchIdentity(role) {
    var target = SWITCH_ACCOUNTS[role];
    if (!target) return { ok: false, error: "未知的切换目标" };
    var me = null;
    try { me = await getProfile(true); } catch (e) {}
    if (!me || me.role !== "owner") return { ok: false, error: "只有管理员账号可以切换体验身份" };
    var c = await ensureClient();
    if (!c) return { ok: false, error: "登录服务暂不可用，请检查网络后重试" };
    var ses = await c.auth.getSession().catch(function () { return null; });
    var cur = ses && ses.data && ses.data.session;
    if (!cur || !cur.refresh_token) return { ok: false, error: "当前管理员会话读取失败，请重新登录后再试" };
    try {
      localStorage.setItem(SWITCH_KEY, JSON.stringify({
        access_token: cur.access_token, refresh_token: cur.refresh_token,
        owner: me.student_no || me.real_name || "owner", target: role, at: Date.now()
      }));
    } catch (e) {}
    var r = await signIn(target.account, target.password);
    if (!r.ok) { clearSwitchStash(); return { ok: false, error: r.error || "切换失败" }; }
    return { ok: true, role: role, home: target.home };
  }
  async function restoreOwner() {
    var info = switchInfo();
    if (!info || !info.refresh_token) return { ok: false, error: "没有可恢复的管理员会话" };
    var c = await ensureClient();
    if (!c) return { ok: false, error: "登录服务暂不可用，请检查网络后重试" };
    var ok = false;
    try {
      var r = await c.auth.setSession({ access_token: info.access_token, refresh_token: info.refresh_token });
      ok = !(r && r.error);
    } catch (e) { ok = false; }
    if (!ok) {
      try {
        var r2 = await c.auth.refreshSession({ refresh_token: info.refresh_token });
        ok = !(r2 && r2.error);
      } catch (e2) { ok = false; }
    }
    if (!ok) return { ok: false, error: "管理员会话已过期，请到登录页重新登录管理员账号" };
    profileCache = null;
    var me = null;
    try { me = await getProfile(true); } catch (e3) {}
    if (!me || me.role !== "owner") return { ok: false, error: "恢复后的账号不是管理员，请重新登录" };
    clearSwitchStash();
    return { ok: true, home: "/app/admin/" };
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

  // 后台接口用：取当前 access_token（短效 JWT，supabase-js 会自动刷新）
  // 优先同步读本地缓存（不下载 SDK、不发网络），命中后空闲时再用 SDK 校正一次
  async function getAccessToken() {
    var quick = peekToken();
    if (quick && quick.access_token) {
      if (!tokenWarmed) {
        tokenWarmed = true;
        setTimeout(function () { try { getSession().catch(function () {}); } catch (e) { /* 忽略 */ } }, 900);
      }
      return quick.access_token;
    }
    var session = await getSession();
    return (session && session.access_token) || "";
  }

  // 同步取本地缓存的 access_token（不加载 SDK、不发网络）：用于首屏秒发请求，快过期时返回 null 交给 SDK 刷新
  function peekToken() {
    try {
      var key = null;
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && k.indexOf("sb-") === 0 && k.indexOf("-auth-token") > 0 && k.indexOf("-code-verifier") < 0) { key = k; break; }
      }
      if (!key) return null;
      var raw = localStorage.getItem(key);
      if (!raw) return null;
      var o = JSON.parse(raw);
      if (!o) return null;
      var s = o.access_token ? o : (o.currentSession || o.session || null);
      if (!s || !s.access_token) return null;
      if (s.expires_at && (s.expires_at * 1000) < (Date.now() + 60000)) return null;
      return s;
    } catch (e) { return null; }
  }

  // 自助修改密码：先校验原密码，再用当前会话更新
  async function changePassword(oldPwd, newPwd) {
    var session = await getSession();
    if (!session) return { ok: false, error: "请先登录" };
    var pwd = String(newPwd || "");
    if (pwd.length < 6) return { ok: false, error: "新密码至少 6 位" };
    if (pwd === String(oldPwd || "")) return { ok: false, error: "新密码不能与原密码相同" };
    var profile = await getProfile();
    var acc = (profile && profile.student_no) || "";
    if (!acc) return { ok: false, error: "读取账号信息失败，请刷新页面重试" };
    var check = await signIn(acc, oldPwd);
    if (!check.ok) return { ok: false, error: "原密码不正确" };
    var c = await ensureClient();
    if (!c) return { ok: false, error: "网络异常，请稍后重试" };
    var res = await c.auth.updateUser({ password: pwd });
    if (res.error) return { ok: false, error: friendlyError(res.error) };
    return { ok: true };
  }

  // 工具标识 → 中文名（练习明细/成绩单统一口径）
  var TOOL_LABELS = {
    aalts: "听力自主训练",
    aarts: "阅读自主训练",
    "writing-selfcheck": "写作 / 翻译自评",
    awts: "写作 / 翻译题库（AWTS）",
    jinbang: "金考帮",
    homework: "作业 / 考试"
  };
  function toolLabel(t) {
    var k = String(t || "");
    return TOOL_LABELS[k] || k || "—";
  }

  function roleLabel(role) {
    if (role === "owner") return "管理员";
    if (role === "teacher") return "教师账户";
    return "学生";
  }

  function friendlyError(err) {
    if (!err) return "操作失败";
    var msg = err.message || String(err);
    if (/invalid login credentials/i.test(msg)) return "账号或密码不正确";
    if (/already registered|already exists|duplicate/i.test(msg)) return "该账号已被注册";
    if (/email/i.test(msg) && /confirmed|confirm/i.test(msg)) return "账号需邮箱确认后登录";
    return msg;
  }

  // 自动加载全站右上角账号条（页面若已手动引入则不重复）
  (function () {
    function loadBar() {
      try {
        if (document.querySelector('script[src*="cl-account-bar.js"]')) return;
        var s = document.createElement("script");
        s.src = "/assets/cl-account-bar.js?v=20270104";
        s.async = true;
        s.setAttribute("data-clab-loader", "1");
        document.head.appendChild(s);
      } catch (e) { /* 忽略 */ }
    }
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", loadBar);
    else loadBar();
  })();

  window.CLAuth = {
    ensureClient: ensureClient,
    getSession: getSession,
    getProfile: getProfile,
    displayName: displayName,
    signUp: signUp,
    signIn: signIn,
    signOut: signOut,
    onChange: onChange,
    uploadRecord: uploadRecord,
    fetchRecords: fetchRecords,
    getAccessToken: getAccessToken,
    peekToken: peekToken,
    changePassword: changePassword,
    roleLabel: roleLabel,
    switchIdentity: switchIdentity,
    restoreOwner: restoreOwner,
    switchInfo: switchInfo,
    clearSwitchStash: clearSwitchStash,
    switchAccounts: SWITCH_ACCOUNTS,
    toolLabel: toolLabel,
    slugAccount: slugAccount,
    hexAccount: hexAccount,
    toHalfText: toHalfText
  };

  // 首帧门禁防误伤：本地有未过期令牌时，先把「需要登录」改成「正在校验登录状态…」，
  // 3 秒后若门禁仍可见（说明确实没登录/令牌失效），再恢复原文案。
  (function primeGate() {
    function run() {
      try {
        var pk = peekToken();
        if (!pk) return;
        var gates = document.querySelectorAll("#gate");
        if (!gates.length) return;
        Array.prototype.forEach.call(gates, function (g) {
          var h = g.querySelector("h2");
          if (!h || h.getAttribute("data-ph")) return;
          h.setAttribute("data-ph", h.textContent);
          h.textContent = "正在校验登录状态…";
        });
        setTimeout(function () {
          Array.prototype.forEach.call(document.querySelectorAll("#gate"), function (g) {
            if (g.offsetParent === null) return;   // 已经切到正文了
            var h = g.querySelector("h2");
            if (h && h.getAttribute("data-ph")) {
              h.textContent = h.getAttribute("data-ph");
              h.removeAttribute("data-ph");
            }
          });
        }, 3000);
      } catch (e) { /* 忽略 */ }
    }
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run);
    else run();
  })();
})();
