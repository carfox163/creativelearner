/* =============================================================
 * CreativeLearner · 全站右上角账号条（cl-account-bar.js）
 * 依赖：/assets/cl-auth.js（CLAuth）
 *
 * 行为（对照常见高校/论文平台账号体系）：
 *   · 未登录 → 显示「游客」标识 + 「登录」「注册」两个入口，并带上 next 回跳地址
 *   · 已登录 → 显示头像首字 + 姓名 + 角色徽标，点开为下拉菜单
 *       - 我的账号
 *       - 用户管理后台（管理员 / 教师账户）
 *       - 论文审核（仅管理员）
 *       - 退出登录
 *   · 挂载点优先级：#cl-account-slot → header.hero 的 .brand-row → 页面 .top 行末
 *   · 找不到挂载点则不渲染，绝不改动页面原有布局
 * ============================================================= */
(function () {
  "use strict";
  if (window.CLAccountBar) return;

  var CSS = [
    "#cl-account-slot{margin-left:auto;display:flex;align-items:center;justify-content:flex-end}",
    ".clab{display:inline-flex;align-items:center;gap:6px;font-size:12.5px;font-weight:700;line-height:1;position:relative;margin-left:auto}",
    ".clab-guest-label{font-size:11.5px;font-weight:600;opacity:.85;padding:4px 8px;border-radius:999px;border:1px dashed currentColor;white-space:nowrap}",
    ".clab-btn{display:inline-flex;align-items:center;justify-content:center;gap:4px;text-decoration:none;border-radius:999px;padding:6px 11px;font-size:12.5px;font-weight:800;border:1px solid transparent;cursor:pointer;transition:.15s;white-space:nowrap}",
    ".clab-dark .clab-btn{border-color:rgba(255,255,255,.55);color:#fff;background:rgba(255,255,255,.10)}",
    ".clab-dark .clab-btn:hover{background:rgba(255,255,255,.22)}",
    ".clab-dark .clab-btn.clab-primary{background:#fff;color:#155866;border-color:#fff}",
    ".clab-light .clab-btn{border-color:#d4e2e7;color:#155866;background:#fff}",
    ".clab-light .clab-btn:hover{background:#eef3f5}",
    ".clab-light .clab-btn.clab-primary{background:#1f7a8c;color:#fff;border-color:#1f7a8c}",
    ".clab-user{display:inline-flex;align-items:center;gap:6px;border-radius:999px;padding:4px 10px 4px 4px;cursor:pointer;border:1px solid transparent;background:none;font:inherit}",
    ".clab-dark .clab-user{border-color:rgba(255,255,255,.5);color:#fff;background:rgba(255,255,255,.12)}",
    ".clab-light .clab-user{border-color:#d4e2e7;color:#1d2b34;background:#fff}",
    ".clab-avatar{width:22px;height:22px;border-radius:0;display:inline-flex;align-items:center;justify-content:center;font-size:15px;background:none;flex:none}",
    ".clab-name{max-width:92px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    ".clab-float-host{position:fixed;top:8px;right:10px;z-index:60;margin-left:0}",
    ".clab-float-host .clab{background:rgba(255,255,255,.96);border:1px solid #e3ecef;border-radius:999px;padding:2px 5px;box-shadow:0 2px 8px rgba(20,60,70,.10)}",
    "@media(max-width:720px){.clab-float-host{top:6px;right:6px}.clab-float-host .clab-name{max-width:64px}}",
    ".clab-float-host.clab-low{top:58px}",
    "@media(max-width:720px){.clab-float-host.clab-low{top:52px}}",
    ".clab-role{font-size:10.5px;font-weight:800;border-radius:999px;padding:2px 7px;background:#e6f1f3;color:#155866}",
    ".clab-dark .clab-role{background:rgba(255,255,255,.22);color:#fff}",
    ".clab-caret{font-size:9px;opacity:.8}",
    ".clab-menu{position:absolute;top:calc(100% + 8px);right:0;min-width:196px;background:#fff;border:1px solid #e3ecef;border-radius:14px;box-shadow:0 10px 26px rgba(20,60,70,.18);padding:6px;z-index:9999;display:none}",
    ".clab-menu.open{display:block}",
    ".clab-menu .clab-mi{display:flex;align-items:center;gap:8px;padding:9px 12px;border-radius:10px;font-size:13px;font-weight:700;color:#1d2b34;text-decoration:none;cursor:pointer;background:none;border:none;width:100%;text-align:left;font-family:inherit}",
    ".clab-menu .clab-mi:hover{background:#eef3f5}",
    ".clab-menu .clab-mi.clab-danger{color:#c0392b}",
    ".clab-menu .clab-sep{height:1px;background:#eef3f5;margin:5px 4px}",
    ".clab-menu .clab-meta{padding:8px 12px 4px;font-size:11.5px;color:#5b707c;font-weight:600}",
    ".clab-dot{display:inline-block;min-width:16px;height:16px;padding:0 4px;border-radius:999px;background:#c0392b;color:#fff;font-size:10px;font-weight:900;line-height:16px;text-align:center;margin-left:6px}",
    "@media(max-width:600px){.clab-name{max-width:72px}.clab-role{display:none}.clab-guest-label{display:none}}",
    /* 2027-01-01 第四十一轮：体验身份（教师/学生测试账号）提示条 */
    "#clab-asbar{position:fixed;left:12px;bottom:12px;z-index:99999;display:flex;align-items:center;gap:10px;background:#fff7e6;border:1px solid #e9c46a;color:#7a4b00;border-radius:999px;padding:7px 10px 7px 14px;font-size:12.5px;font-weight:700;box-shadow:0 6px 18px rgba(120,80,0,.18);max-width:92vw}",
    "#clab-asbar button{border:none;background:#1f7a8c;color:#fff;border-radius:999px;padding:5px 11px;font-size:12px;font-weight:800;cursor:pointer;font-family:inherit;white-space:nowrap}",
    "#clab-asbar button:hover{background:#155866}",
    "@media(max-width:600px){#clab-asbar{font-size:11.5px;padding:6px 8px 6px 11px;gap:6px}}"
  ].join("");

  function injectCss() {
    if (document.getElementById("clab-css")) return;
    var st = document.createElement("style");
    st.id = "clab-css";
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function nextParam() {
    var here = location.pathname + location.search;
    if (/\/app\/login(\/|$|\?)/.test(here)) return "";
    return "?next=" + encodeURIComponent(here);
  }

  function loginHref(tab) {
    var n = nextParam();
    if (!n) return "/app/login/?tab=" + tab;
    return "/app/login/" + n + "&tab=" + tab;
  }

  function findHost() {
    var slot = document.getElementById("cl-account-slot");
    if (slot) {
      // 槽位落在登录后才显示 / 会被页面脚本重写的容器（学习台、管理台的 #main/#gate/.hidden）内时，
      // 账号条会随之被隐藏或清空，改走右上角浮动宿主
      var fragile = slot.closest("#main, #gate, .gate, .hidden");
      if (!fragile) return { el: slot, dark: !!slot.closest("header.hero,.hero,.dark") };
    }
    // 深色头图页：header.hero / header.top 里的 .brand-row（题库页用的是 header.top）
    var brand = document.querySelector("header.hero .brand-row, header.top .brand-row");
    if (brand) return { el: brand, dark: !!brand.closest("header.hero,.hero,.dark,header.top") };
    // 学习台 / 管理台 / 作业等导航条：账号条内联进 nav.clu-nav 或 .clu-top，随文档流排列，不悬浮
    var nav = document.querySelector("nav.clu-nav");
    if (nav) return { el: nav, dark: false, floating: false };
    var cluTop = document.querySelector(".clu-top");
    if (cluTop) return { el: cluTop, dark: false };
    var top = document.querySelector(".top");
    if (top) return { el: top, dark: false };
    var topbar = document.querySelector(".topbar");
    if (topbar) return { el: topbar, dark: false };
    // 兜底：无头部容器的页面（学习台 / 管理控制台 / 名册等 .wrap 结构）用右上角浮动容器，
    // 不插入任何页面结构，避免影响原有布局；小屏自动收窄，不遮挡主内容
    var host = document.getElementById("clab-float");
    if (!host) {
      host = document.createElement("div");
      host.id = "clab-float";
      host.className = "clab-float-host";
      // 挂到 documentElement 而非 body：页面脚本重写 body.innerHTML 时不会被连带清掉
      (document.documentElement || document.body).appendChild(host);
    }
    return { el: host, dark: false, floating: true };
  }

  var current = { profile: null, session: null };
  var menus = [];

  function buildGuest(host, dark) {
    var box = document.createElement("div");
    box.className = "clab " + (dark ? "clab-dark" : "clab-light");
    box.innerHTML =
      '<span class="clab-guest-label">游客浏览</span>' +
      '<a class="clab-btn" href="' + loginHref("login") + '">登录</a>' +
      '<a class="clab-btn clab-primary" href="' + loginHref("reg") + '">注册</a>';
    return box;
  }

  function buildUser(host, dark, profile) {
    var role = profile.role === "owner" ? "owner" : (profile.role === "teacher" ? "teacher" : "student");
    var roleText = role === "owner" ? "管理员" : (role === "teacher" ? "老师" : "学生");
    if (profile.real_role === "owner" && profile.view_role) roleText += "视角";
    var name = profile.real_name || profile.nickname || profile.student_no || "我的账号";
    // 头像只放角色图标：避免「李 李测试」这种姓氏与全名重复、读起来像两个名字
    var initial = role === "owner" ? "🛡" : (role === "teacher" ? "👤" : "🎓");

    // 多班归属：主班 class_name + 附加班 class_names（profile.classes 已由 cl-auth 规整）
    var clsArr = Array.isArray(profile.classes) ? profile.classes.filter(function (x) { return x && String(x).trim(); }) : [];
    if (!clsArr.length && profile.class_name) clsArr = [profile.class_name];
    var clsText = clsArr.join("、");
    var items = ['<div class="clab-meta">' + esc(profile.student_no || "") + " · " + roleText +
      (clsText ? " · " + esc(clsText) : "") + "</div>"];
    // 2027-01-01 第四十二轮：管理员「切换视角」= 本人账号本地视角（账户名不变、不换测试账号）
    // 当前处于教师/学生视角时，最上方给「切回管理员」
    var swInfo = (window.CLAuth && window.CLAuth.switchInfo) ? window.CLAuth.switchInfo() : null;
    var asView = (role !== "owner" && profile.real_role === "owner" && swInfo && swInfo.local) ? swInfo : null;
    if (asView) {
      items.push('<button class="clab-mi" type="button" data-clab-restore>🛡 切回管理员（' + esc(profile.student_no || "本人账号") + '）</button>');
      items.push('<div class="clab-sep"></div>');
    }
    if (role === "owner" || role === "teacher") {
      items.push('<a class="clab-mi" href="/app/admin/">🛠 管理控制台</a>');
      items.push('<a class="clab-mi" href="/app/admin/users">👥 用户与账号</a>');
      items.push('<a class="clab-mi" href="/app/admin/scores/">📊 成绩汇总</a>');
      items.push('<a class="clab-mi" href="/app/admin/homework/">📝 作业与考试</a>');
    } else {
      items.push('<a class="clab-mi" href="/app/student/">🎒 学习台</a>');
      items.push('<a class="clab-mi" href="/app/homework/">📝 我的作业与考试</a>');
      items.push('<a class="clab-mi" href="/app/class-board/">🏫 班级空间</a>');
    }
    items.push('<a class="clab-mi" href="/app/account/">👤 我的账号</a>');
    items.push('<a class="clab-mi" href="/app/messages/">✉️ 站内私信<span class="clab-dot" data-clab-unread hidden></span></a>');
    if (role === "owner") {
      items.push('<a class="clab-mi" href="/app/papers/admin.html">📄 论文审核后台</a>');
      items.push('<div class="clab-sep"></div>');
      items.push('<div class="clab-meta">🧪 切换视角（本人账号，账户名不变；仅切换看到的界面）</div>');
      items.push('<button class="clab-mi" type="button" data-clab-as="teacher">👩‍🏫 切为教师视角（本人账号）</button>');
      items.push('<button class="clab-mi" type="button" data-clab-as="student">🎓 切为学生视角（本人账号）</button>');
    }
    items.push('<a class="clab-mi" href="/app/papers/index.html">✍️ 科研成果论文</a>');
    // 2027-01-01 第三十六轮：审核结果站内通知入口（红点 = 未读审核通知数，由 fillPaperUnread 填充）
    items.push('<a class="clab-mi" href="/app/papers/index.html#mine">📋 我的投稿与通知<span class="clab-dot" data-clab-paperdot hidden></span></a>');
    items.push('<div class="clab-sep"></div>');
    items.push('<a class="clab-mi" href="/index.html">🏠 返回主页</a>');
    items.push('<button class="clab-mi clab-danger" type="button" data-clab-logout>退出登录</button>');

    var box = document.createElement("div");
    box.className = "clab " + (dark ? "clab-dark" : "clab-light");
    box.innerHTML =
      '<button class="clab-user" type="button" aria-haspopup="true" aria-expanded="false">' +
        '<span class="clab-avatar">' + esc(initial) + "</span>" +
        '<span class="clab-name">' + esc(name) + "</span>" +
        (name === roleText ? "" : '<span class="clab-role">' + roleText + "</span>") +
        '<span class="clab-caret">▼</span>' +
      "</button>" +
      '<div class="clab-menu">' + items.join("") + "</div>";

    var btn = box.querySelector(".clab-user");
    var menu = box.querySelector(".clab-menu");
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      var open = menu.classList.toggle("open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
    box.querySelector("[data-clab-logout]").addEventListener("click", async function () {
      if (window.CLAuth) await window.CLAuth.signOut();
      location.reload();
    });
    var restoreBtn = box.querySelector("[data-clab-restore]");
    if (restoreBtn) restoreBtn.addEventListener("click", function () { doRestoreOwner(restoreBtn); });
    box.querySelectorAll("[data-clab-as]").forEach(function (b) {
      b.addEventListener("click", async function () {
        var target = b.getAttribute("data-clab-as");
        var label = target === "teacher" ? "教师" : "学生";
        if (!window.confirm("将把页面视角切为「" + label + "」：仍使用当前管理员账号 " + (profile.student_no || "") + "（账户名不变），只是看到对应角色的界面与入口；站内任意页面左下角都可一键「切回管理员」。\n（如需测试真实的教师/学生权限，请退出后用 teachertest / studenttest 单独登录。）继续？")) return;
        if (!window.CLAuth || !window.CLAuth.switchIdentity) return;
        b.disabled = true; b.textContent = "正在切换…";
        var r = await window.CLAuth.switchIdentity(target);
        if (!r || !r.ok) { alert((r && r.error) || "切换失败"); b.disabled = false; render(); return; }
        location.href = r.home || "/app/admin/";
      });
    });
    menus.push(box);
    fillUnread(box);
    return box;
  }

  // 论文板块审核通知红点（2027-01-01 第三十六轮）：只拉一个未读数，轻量
  function setPaperDots(n) {
    var dots = document.querySelectorAll("[data-clab-paperdot]");
    for (var i = 0; i < dots.length; i++) {
      var dot = dots[i];
      if (n > 0) { dot.textContent = n > 99 ? "99+" : String(n); dot.hidden = false; }
      else dot.hidden = true;
    }
  }
  window.CLUpdatePaperDot = setPaperDots;
  async function fillPaperUnread(tk) {
    try {
      var r = await fetch("/api/papers-submit?action=notif-unread", { headers: { Authorization: "Bearer " + tk } });
      if (!r.ok) return;
      var d = await r.json().catch(function () { return {}; });
      setPaperDots(Number(d && d.unread) || 0);
    } catch (e) {}
  }

  async function fillUnread(box) {
    try {
      var tk = await window.CLAuth.getAccessToken();
      if (!tk) return;
      fillPaperUnread(tk);
      var r = await fetch("/api/messages?action=unread", { headers: { Authorization: "Bearer " + tk } });
      if (!r.ok) return;
      var d = await r.json().catch(function () { return {}; });
      var n = Number(d && (d.unread != null ? d.unread : d.count)) || 0;
      var dot = box.querySelector("[data-clab-unread]");
      if (!dot) return;
      if (n > 0) { dot.textContent = n > 99 ? "99+" : String(n); dot.hidden = false; }
      else dot.hidden = true;
    } catch (e) {}
  }

  // 从本地会话缓存里同步取一份用户信息：首屏立即画出账号条，不必等 Supabase 两次网络往返
  function cachedProfile() {
    try {
      var keys = [];
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (/^sb-.*-auth-token$/.test(k)) keys.push(k);
      }
      for (var j = 0; j < keys.length; j++) {
        var v = JSON.parse(localStorage.getItem(keys[j]) || "null");
        if (Array.isArray(v)) v = v[0];
        var uu = v && (v.user || (v.currentSession && v.currentSession.user));
        if (!uu) continue;
        var um = uu.user_metadata || {};
        var cRole = um.role || "student";
        var cObj = {
          id: uu.id || "",
          real_name: um.real_name || um.nickname || String(uu.email || "").split("@")[0],
          role: cRole,
          student_no: um.student_no || um.student_code || "",
          _cached: true
        };
        var cView = (cRole === "owner" && window.CLAuth && window.CLAuth.viewRole) ? window.CLAuth.viewRole() : "";
        if (cView) { cObj.real_role = "owner"; cObj.view_role = cView; cObj.role = cView; }
        return cObj;
      }
    } catch (e) {}
    return null;
  }

  var lastPaintKey = "";

  // 浮动账号条若压住页面右上角按钮，自动下移一档，避免挡住工具栏
  function avoidOverlap(host) {
    if (!host || host.className.indexOf("clab-float-host") < 0) return;
    host.classList.remove("clab-low");
    var bar = host.querySelector(".clab");
    if (!bar) return;
    var r = bar.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) return;
    var hit = false;
    var nodes = document.querySelectorAll("a,button,[role=button],input[type=button]");
    for (var i = 0; i < nodes.length && !hit; i++) {
      var e = nodes[i];
      if (bar.contains(e)) continue;
      var q = e.getBoundingClientRect();
      if (q.width < 2 || q.height < 2) continue;
      if (q.bottom < 0 || q.top > window.innerHeight) continue;
      var ox = Math.max(0, Math.min(r.right, q.right) - Math.max(r.left, q.left));
      var oy = Math.max(0, Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top));
      if (ox * oy > 0.35 * Math.min(r.width * r.height, q.width * q.height)) hit = true;
    }
    if (hit) host.classList.add("clab-low");
  }

  // 2027-01-01 第四十二轮：从教师/学生视角切回管理员（清掉本地视角即可，账号始终是管理员本人）
  async function doRestoreOwner(btn) {
    if (!window.CLAuth || !window.CLAuth.restoreOwner) return;
    var old = btn ? btn.textContent : "";
    if (btn) { btn.disabled = true; btn.textContent = "正在切回…"; }
    var r = await window.CLAuth.restoreOwner();
    if (r && r.ok) { location.href = r.home || "/app/admin/"; return; }
    alert((r && r.error) || "切回管理员失败，请刷新页面重试");
    if (btn) { btn.disabled = false; btn.textContent = old; }
  }

  var asBar = null;
  // 非管理员角色且存在暂存的管理员会话 → 左下角常驻提示条（任意页面可见、一键切回）
  function syncSwitchBar(profile) {
    var info = (window.CLAuth && window.CLAuth.switchInfo) ? window.CLAuth.switchInfo() : null;
    var active = !!(info && info.local && profile && profile.role !== "owner" && profile.real_role === "owner");
    if (!active) { if (asBar) { asBar.remove(); asBar = null; } return; }
    if (asBar && asBar.isConnected && asBar.getAttribute("data-view") === info.target) return;
    if (asBar) { asBar.remove(); asBar = null; }
    injectCss();
    asBar = document.createElement("div");
    asBar.id = "clab-asbar";
    asBar.setAttribute("data-view", info.target);
    asBar.innerHTML = '<span>🧪 当前视角：<b>' + (info.target === "student" ? "学生" : "教师") + '（' + esc((profile && profile.student_no) || "本人账号") + '）</b></span><button type="button" id="clab-asback">切回管理员</button>';
    (document.body || document.documentElement).appendChild(asBar);
    asBar.querySelector("#clab-asback").addEventListener("click", function () { doRestoreOwner(this); });
  }

  function paint(host, hostInfo, profile) {
    // key 用稳定的身份字段（id 本地缓存帧可能缺失，故不把 id 作为主依据），
    // 避免缓存帧与在线帧两次 key 不同导致整条账号条被重建、抹掉刚展开的菜单
    var key = (profile && (profile.id || profile.real_name || profile.student_no) || "guest") + "|" + (profile && profile.role ? profile.role : "") + (hostInfo.dark ? "|d" : "|l");
    var existing = host.querySelector(":scope > .clab");
    if (existing && key === lastPaintKey) return;
    lastPaintKey = key;
    // 重建前记下菜单是否处于展开态，重建后恢复，避免异步二次绘制把点开的菜单收回
    var wasOpen = existing && existing.classList.contains("open");
    var next = profile ? buildUser(host, hostInfo.dark, profile) : buildGuest(host, hostInfo.dark);
    if (existing) existing.replaceWith(next); else host.appendChild(next);
    if (wasOpen) next.classList.add("open");
    avoidOverlap(host);
  }

  async function render() {
    var hostInfo = findHost();
    if (!hostInfo) return;
    var host = hostInfo.el;
    injectCss();

    // 第一帧：本地缓存秒开（token 过期时下一帧再改成游客）
    var quick = cachedProfile();
    if (quick) paint(host, hostInfo, quick);

    // 不再单独 await getSession：getProfile 内部已先读本地 token 再拉档案，
    // profile 为空即未登录；合并成一次往返，账号条更早出完整菜单。
    var profile = null;
    if (window.CLAuth) {
      try { profile = await window.CLAuth.getProfile(); } catch (e) { profile = null; }
    }
    current = { session: null, profile: profile };
    paint(host, hostInfo, profile || null);
    try { syncSwitchBar(profile || null); } catch (e) {}
  }

  document.addEventListener("click", function () {
    document.querySelectorAll(".clab-menu.open").forEach(function (m) {
      m.classList.remove("open");
      var b = m.parentElement && m.parentElement.querySelector(".clab-user");
      if (b) b.setAttribute("aria-expanded", "false");
    });
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      document.querySelectorAll(".clab-menu.open").forEach(function (m) { m.classList.remove("open"); });
    }
  });

  window.CLAccountBar = {
    render: render,
    refresh: render
  };

  // 登录时若密码被自动修正（全角→半角 / 去首尾空白）才通过，落地页给一条一次性提示
  function showPwdFixNote() {
    var note = "";
    try { note = sessionStorage.getItem("cl_pwd_fix_note") || ""; sessionStorage.removeItem("cl_pwd_fix_note"); } catch (e) { return; }
    if (!note) return;
    var d = document.createElement("div");
    d.textContent = note;
    d.style.cssText = "position:fixed;left:50%;transform:translateX(-50%);top:12px;z-index:9999;max-width:92vw;" +
      "background:#fdf9ef;border:1px solid #e6cf9a;color:#8c6113;border-radius:10px;padding:9px 14px;font-size:13px;" +
      "line-height:1.5;box-shadow:0 4px 16px rgba(0,0,0,.12)";
    document.body.appendChild(d);
    setTimeout(function () { d.remove(); }, 12000);
  }

  // 浮动宿主保活：部分页面（学习台 / 管理台）登录后会重写主容器，可能连带移除浮动宿主，
  // 这里用 MutationObserver 检测并在下一帧自动重建，保证账号条始终可见
  function keepAlive() {
    if (!window.MutationObserver || !document.body) return;
    var scheduled = false;
    var mo = new MutationObserver(function () {
      if (scheduled) return;
      scheduled = true;
      setTimeout(function () {
        scheduled = false;
        if (document.getElementById("clab-float")) return;
        var anySlot = document.querySelector("#cl-account-slot, header.hero .brand-row, header.top .brand-row, nav.clu-nav, .top, .topbar");
        if (anySlot && anySlot.querySelector(".clab")) return;
        render();
      }, 220);
    });
    mo.observe(document.body, { childList: true, subtree: true });
  }

  function boot() {
    // 账号登录页自带「登录 / 注册」与返回主页入口，不再挂载账号条，避免重复
    if (/\/app\/login(\/|$|\?)/.test(location.pathname)) return;
    render();
    keepAlive();
    showPwdFixNote();
    if (window.CLAuth && window.CLAuth.onChange) {
      window.CLAuth.onChange(function () { render(); });
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
