/* CreativeLearner 统一 UI 层 v1（2026-12-27）
   能力：导航当前页高亮、表格手机端卡片化 + "更多操作"折叠、统一确认弹层、轻提示、角色落地页。
   用法：每页在页面脚本之前引入 <script src="/assets/cl-ui.js"></script>，表格渲染后可调 CLUI.refresh()。 */
(function () {
  "use strict";

  var LABEL_SKIP = { "": 1 };

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  /* ---------------- 导航 ---------------- */
  function navCurrent() {
    var here = location.pathname.replace(/\/index\.html$/, "/").replace(/([^/])$/, "$1");
    document.querySelectorAll("nav.clu-nav a").forEach(function (a) {
      try {
        var u = new URL(a.getAttribute("href"), location.href);
        var target = u.pathname.replace(/\/index\.html$/, "/");
        var same = target === here || (target !== "/" && here.indexOf(target) === 0 && target.length > 1);
        if (same) a.setAttribute("aria-current", "page");
      } catch (e) {}
    });
  }

  /* ---------------- 导航链接预取（空闲 / 悬停） ----------------
     纯静态多页站点击仍整页跳转，这里在空闲时把导航内其他面板 HTML 预取进缓存，
     悬停时立即补取，减少点击后的下载等待；不做页内切换、不改动路由。 */
  var prefetched = {};
  function prefetchHref(href) {
    if (!href || prefetched[href]) return;
    var u;
    try { u = new URL(href, location.href); } catch (e) { return; }
    if (u.origin !== location.origin) return;
    if (u.pathname === location.pathname) return;
    if (/[#?]/.test(href) === false && /\.(pdf|docx?|xlsx?|zip|png|jpe?g|gif|webp|svg|css|js)(\?|$)/i.test(u.pathname)) return;
    prefetched[href] = 1;
    var link = document.createElement("link");
    link.rel = "prefetch";
    link.as = "document";
    link.type = "text/html";
    link.href = u.pathname + (u.search || "");
    document.head.appendChild(link);
  }
  function prefetchNav() {
    var links = Array.prototype.slice.call(document.querySelectorAll("nav.clu-nav a[href]"));
    links.forEach(function (a) {
      a.addEventListener("mouseenter", function () { prefetchHref(a.getAttribute("href")); });
    });
    var idle = window.requestIdleCallback || function (fn) { setTimeout(fn, 1800); };
    var run = function () { links.forEach(function (a) { prefetchHref(a.getAttribute("href")); }); };
    if (window.requestIdleCallback) requestIdleCallback(run, { timeout: 2500 }); else setTimeout(run, 1800);
  }

  /* ---------------- 表格卡片化 ---------------- */
  function cellLabel(th) {
    if (!th) return "";
    var t = (th.innerText || th.textContent || "").replace(/\s+/g, "");
    var custom = th.getAttribute("data-label");
    if (custom != null && custom !== "") return custom;
    if (th.querySelector("input[type=checkbox]")) return "选择";
    return t;
  }

  function prepTable(tbl) {
    if (tbl.classList.contains("clu-plain")) return;
    var head = tbl.querySelector("thead tr");
    if (!head) return;
    var labels = Array.prototype.map.call(head.children, cellLabel);
    Array.prototype.forEach.call(tbl.querySelectorAll("tbody tr"), function (tr) {
      // 幂等：同一行只预处理一次（tableCards 会被多次调用，否则会把注入的“详情”按钮误判成操作列）
      if (tr.getAttribute("data-clu-prep") === "1") return;
      tr.setAttribute("data-clu-prep", "1");
      var cells = Array.prototype.filter.call(tr.children, function (n) { return n.tagName === "TD"; });
      if (!cells.length) return;
      if (cells.length === 1 && cells[0].hasAttribute("colspan")) { tr.classList.add("empty-row"); return; }
      cells.forEach(function (td, i) {
        if (!td.hasAttribute("data-label")) td.setAttribute("data-label", labels[i] == null ? "" : labels[i]);
        // 单元格里有按钮/链接 → 视为操作列
        var acts = td.querySelectorAll("button,a.btn");
        if (acts.length && !td.classList.contains("clu-acts")) {
          td.classList.add("clu-acts");
          var prim = null;
          Array.prototype.forEach.call(acts, function (el) {
            if (!prim) { prim = el; return; }               // 第一个保留
            if (el.textContent.indexOf("删除") >= 0 || el.className.indexOf("btn-bad") >= 0) return; // 危险动作不进折叠
            el.classList.add("clu-act", "clu-act-secondary");
          });
          if (acts.length > 1) {
            var more = document.createElement("button");
            more.type = "button";
            more.className = "clu-more btn btn-ghost";
            more.textContent = "更多操作";
            var secs = Array.prototype.filter.call(td.querySelectorAll(".clu-act-secondary"), function (x) { return x !== more; });
            var anchors = [];
            more.addEventListener("click", function (e) {
              if (e && e.stopPropagation) e.stopPropagation();
              var open = tr.classList.toggle("clu-acts-open");
              var ex = tr.nextElementSibling && tr.nextElementSibling.classList && tr.nextElementSibling.classList.contains("clu-extra") ? tr.nextElementSibling : null;
              if (!open) {                       // 收起：按钮按原位放回，删掉附加行
                if (ex) {
                  var box = ex.querySelector(".clu-extra-box");
                  if (box) anchors.forEach(function (a) { if (a.node && a.node.parentNode) a.node.parentNode.replaceChild(a.el, a.node); });
                  ex.parentNode.removeChild(ex);
                }
                return;
              }
              if (ex) return;
              anchors = [];
              Array.prototype.forEach.call(secs, function (el, k) {
                var mark = document.createComment("act-" + k);
                el.parentNode.insertBefore(mark, el);
                anchors.push({ el: el, node: mark });
              });
              var tr2 = document.createElement("tr");
              tr2.className = "clu-extra";
              var td2 = document.createElement("td");
              td2.colSpan = cells.length;
              var box = document.createElement("div");
              box.className = "clu-extra-box";
              secs.forEach(function (el) { box.appendChild(el); });
              td2.appendChild(box); tr2.appendChild(td2);
              tr.parentNode.insertBefore(tr2, tr.nextSibling);
            });
            if (prim && prim.parentNode) prim.parentNode.insertBefore(more, prim.nextSibling);
            else td.insertBefore(more, td.firstChild);
          }
        }
      });

      // ---- 手机端紧凑列表：默认只露「勾选 + 主信息 + 详情」，点“详情”展开全部字段与操作 ----
      // 页面若已指定主列（td.clu-main，例如“姓名”“标题”），就尊重页面选择，不再自动取第一个有文字的格子
      var pickTd = null, mainTd = null, presetMain = null;
      cells.forEach(function (td) { if (td.classList.contains("clu-main")) presetMain = td; });
      cells.forEach(function (td) {
        var hasBox = !!td.querySelector('input[type=checkbox]');
        var hasAct = !!td.querySelector('button,a.btn');
        var txt = String(td.textContent || "").trim();
        if (!pickTd && hasBox && !hasAct && !txt) { pickTd = td; return; }
        if (!mainTd && !td.classList.contains("ops") && !td.classList.contains("clu-acts") && txt) mainTd = td;
      });
      if (presetMain) mainTd = presetMain;
      if (pickTd) pickTd.classList.add("clu-pick");
      if (mainTd && mainTd.querySelectorAll("td").length === 0) {
        mainTd.classList.add("clu-main");
        var tog = document.createElement("button");
        tog.type = "button";
        tog.className = "clu-rowtog btn btn-ghost";
        tog.textContent = "详情";
        tog.addEventListener("click", function (e) {
          e.stopPropagation();
          var open = tr.classList.toggle("clu-open");
          tog.textContent = open ? "收起" : "详情";
        });
        mainTd.appendChild(tog);
      }
    });
  }

  function tableCards(root) {
    (root || document).querySelectorAll("table").forEach(prepTable);
  }

  var pending = null;
  function refresh() {
    if (pending) return;
    pending = setTimeout(function () {
      pending = null;
      tableCards(document);
      roleVisibility();
    }, 60);
  }

  /* 角色可见性：标签上写 data-owner-only / data-staff-only（owner+teacher）/ data-student-only，
     页面拿到身份后调 CLUI.refresh() 即自动生效；不靠各页重复写 if。 */
  function currentRole() {
    var r = document.body.getAttribute("data-role");
    if (r) return r;
    try {
      if (window.CLAuth && CLAuth._profile && CLAuth._profile.role) return CLAuth._profile.role;
    } catch (e) { /* 忽略 */ }
    return "";
  }
  function applyRole(role) {
    if (!role) return;
    document.body.setAttribute("data-role", role);
    roleVisibility();
  }
  function roleVisibility() {
    var role = currentRole();
    if (!role) return;
    var staff = role === "owner" || role === "teacher";
    Array.prototype.forEach.call(document.querySelectorAll("[data-owner-only]"), function (el) {
      el.style.display = role === "owner" ? "" : "none";
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-staff-only]"), function (el) {
      el.style.display = staff ? "" : "none";
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-student-only]"), function (el) {
      el.style.display = role === "student" ? "" : "none";
    });
  }

  /* ---------------- 确认弹层 ---------------- */
  function confirmBox(opts) {
    var o = opts || {};
    return new Promise(function (resolve) {
      var mask = document.createElement("div");
      mask.setAttribute("role", "dialog");
      mask.setAttribute("aria-modal", "true");
      mask.style.cssText = "position:fixed;inset:0;background:rgba(16,36,42,.5);display:flex;align-items:center;justify-content:center;padding:18px;z-index:9999";
      var box = document.createElement("div");
      box.style.cssText = "background:#fff;border-radius:16px;max-width:420px;width:100%;padding:20px;box-shadow:0 12px 40px rgba(0,0,0,.22)";
      box.innerHTML =
        '<div style="font-size:16px;font-weight:900;color:#155866;margin-bottom:8px">' + esc(o.title || "请确认") + "</div>" +
        '<div style="font-size:13.5px;line-height:1.75;color:#41555f;white-space:pre-wrap;margin-bottom:16px">' + esc(o.text || "") + "</div>" +
        '<div style="display:flex;gap:10px;justify-content:flex-end">' +
        '<button type="button" data-no style="min-height:40px;padding:8px 16px;border-radius:10px;border:none;background:#eef3f5;color:#1d2b34;font-size:13.5px;font-weight:700;cursor:pointer">' + esc(o.cancelText || "取消") + "</button>" +
        '<button type="button" data-yes style="min-height:40px;padding:8px 16px;border-radius:10px;border:none;background:' + (o.danger === false ? "#1f7a8c" : "#c0392b") + ';color:#fff;font-size:13.5px;font-weight:700;cursor:pointer">' + esc(o.confirmText || "确认") + "</button>" +
        "</div>";
      mask.appendChild(box);
      document.body.appendChild(mask);
      // 提示型对话框（cancelText 显式传空）只留一个确认按钮，别让用户对着「取消 / 知道了」发懵
      if (o.cancelText === "") { var _nb = box.querySelector("[data-no]"); if (_nb) _nb.style.display = "none"; }
      function done(v) { mask.remove(); document.removeEventListener("keydown", onKey); resolve(v); }
      function onKey(e) { if (e.key === "Escape") done(false); }
      box.querySelector("[data-yes]").addEventListener("click", function () { done(true); });
      box.querySelector("[data-no]").addEventListener("click", function () { done(false); });
      mask.addEventListener("click", function (e) { if (e.target === mask) done(false); });
      document.addEventListener("keydown", onKey);
      box.querySelector("[data-yes]").focus();
    });
  }

  /* ---------------- 轻提示 ---------------- */
  var toastTimer = null;
  function toast(msg, type) {
    var el = document.getElementById("clu-toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "clu-toast";
      el.style.cssText = "position:fixed;left:50%;transform:translateX(-50%);bottom:24px;max-width:88vw;padding:11px 16px;border-radius:12px;font-size:13.5px;font-weight:700;color:#fff;background:#155866;box-shadow:0 8px 24px rgba(0,0,0,.22);z-index:9998;opacity:0;transition:opacity .18s";
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.style.background = type === "bad" ? "#c0392b" : (type === "good" ? "#2e9e6b" : "#155866");
    el.style.opacity = "1";
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.style.opacity = "0"; }, 2400);
  }

  /* ---------------- 主题化输入框 / 提示框（替代原生 prompt / alert） ---------------- */
  function promptBox(opts) {
    var o = opts || {};
    return new Promise(function (resolve) {
      var mask = document.createElement("div");
      mask.setAttribute("role", "dialog");
      mask.setAttribute("aria-modal", "true");
      mask.style.cssText = "position:fixed;inset:0;background:rgba(16,36,42,.5);display:flex;align-items:center;justify-content:center;padding:18px;z-index:9999";
      var box = document.createElement("div");
      box.style.cssText = "background:#fff;border-radius:16px;max-width:440px;width:100%;padding:20px;box-shadow:0 12px 40px rgba(0,0,0,.22)";
      box.innerHTML =
        '<div style="font-size:16px;font-weight:900;color:#155866;margin-bottom:8px">' + esc(o.title || "请输入") + "</div>" +
        (o.text ? '<div style="font-size:13px;line-height:1.7;color:#5b707a;margin-bottom:10px;white-space:pre-wrap">' + esc(o.text) + "</div>" : "") +
        '<input data-input type="text" value="' + esc(o.value == null ? "" : String(o.value)) + '" ' +
        'style="width:100%;box-sizing:border-box;min-height:44px;padding:10px 12px;border:1.5px solid #d3dfe4;border-radius:10px;font-size:15px;outline:none" ' +
        'placeholder="' + esc(o.placeholder || "") + '" ' + (o.inputmode ? 'inputmode="' + esc(o.inputmode) + '"' : "") + ' autocomplete="off">' +
        '<div style="display:flex;gap:10px;justify-content:flex-end;margin-top:16px">' +
        '<button type="button" data-no style="min-height:40px;padding:8px 16px;border-radius:10px;border:none;background:#eef3f5;color:#1d2b34;font-size:13.5px;font-weight:700;cursor:pointer">' + esc(o.cancelText || "取消") + "</button>" +
        '<button type="button" data-yes style="min-height:40px;padding:8px 16px;border-radius:10px;border:none;background:#1f7a8c;color:#fff;font-size:13.5px;font-weight:700;cursor:pointer">' + esc(o.confirmText || "确定") + "</button>" +
        "</div>";
      mask.appendChild(box);
      document.body.appendChild(mask);
      var input = box.querySelector("[data-input]");
      input.focus();
      if (String(o.value || "")) input.select();
      function done(v) { mask.remove(); document.removeEventListener("keydown", onKey); resolve(v); }
      function onKey(e) {
        if (e.key === "Escape") done(null);
        if (e.key === "Enter" && document.activeElement === input) { e.preventDefault(); done(input.value); }
      }
      box.querySelector("[data-yes]").addEventListener("click", function () { done(input.value); });
      box.querySelector("[data-no]").addEventListener("click", function () { done(null); });
      document.addEventListener("keydown", onKey);
    });
  }

  function alertBox(opts) {
    var o = typeof opts === "string" ? { text: opts } : (opts || {});
    return confirmBox({ title: o.title || "提示", text: o.text || "", confirmText: "知道了", cancelText: "", danger: false });
  }

  /* ---------------- 显示名规则（全局统一） ----------------
     1) 任何人对「管理员」一律显示"管理员"，不显示姓名/账号；
     2) 学生看教师只显示"X老师"（取真名首字），不显示姓名/账号；
     3) 教师可见学生与其他教师的完整姓名；
     4) 管理员可见全部真实姓名。 */
  function surnameOf(name) {
    var t = String(name == null ? "" : name).trim();
    if (!t) return "";
    // 中文姓名取首字；英文名取第一个单词首字母大写
    if (/[\u4e00-\u9fa5]/.test(t)) return t.charAt(0);
    return t.charAt(0).toUpperCase();
  }
  function viewerRole() {
    try {
      if (window.CLAuth && CLAuth._profile && CLAuth._profile.role) return CLAuth._profile.role;
    } catch (e) { /* 忽略 */ }
    return document.body.getAttribute("data-role") || "";
  }
  function nameOf(target, opts) {
    var o = opts || {};
    var t = target || {};
    var role = t.role || o.role || "student";
    var real = t.real_name || o.real_name || "";
    var nick = t.nickname || o.nickname || "";
    var acc = t.account || t.student_no || "";
    var full = real || nick || acc || "用户";
    if (role === "owner") return "管理员";
    var viewer = o.viewer || viewerRole();
    if (viewer === "student" && role === "teacher") {
      var ch = surnameOf(real || nick);
      return ch ? (ch + "老师") : "老师";
    }
    return o.preferNick && nick ? nick : full;
  }

  /* ---------------- 角色落地页 ---------------- */
  function homeFor(role) {
    if (role === "owner") return "/app/admin/";
    if (role === "teacher") return "/app/admin/";
    return "/app/student/";
  }

  function roleLabel(role) {
    return role === "owner" ? "管理员" : (role === "teacher" ? "教师账户" : "学生");
  }

  /* ---------------- 账号条挂载点 ---------------- */
  // cl-account-bar.js 只认 #cl-account-slot / .top / header.hero；新页面统一由这里兜底创建
  function ensureSlot() {
    if (document.getElementById("cl-account-slot")) return;
    var slot = document.createElement("div");
    slot.id = "cl-account-slot";
    slot.className = "clu-acc-slot";
    var host = document.querySelector(".clu-top") || document.querySelector(".top");
    if (host) { host.appendChild(slot); return; }
    var wrap = document.querySelector(".wrap") || document.body;
    var bar = document.createElement("div");
    bar.className = "clu-top";
    bar.appendChild(slot);
    wrap.insertBefore(bar, wrap.firstChild);
  }

  /* ---------------- 启动 ---------------- */
  function boot() {
    ensureSlot();
    navCurrent();
    prefetchNav();
    tableCards(document);
    try {
      new MutationObserver(refresh).observe(document.body, { childList: true, subtree: true });
    } catch (e) {}
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();

  // 通用 CSV 导出：rows 为二维数组（第一行当表头），带 BOM 便于 Excel 直接打开
  function csvDownload(rows, filename) {
    if (!rows || !rows.length) return false;
    var cell = function (v) {
      var t = (v == null ? "" : String(v));
      return /[",\n\r]/.test(t) ? ('"' + t.replace(/"/g, '""') + '"') : t;
    };
    var csv = "\ufeff" + rows.map(function (r) { return r.map(cell).join(","); }).join("\r\n");
    var d = new Date(), pad = function (n) { return String(n).length < 2 ? ("0" + n) : String(n); };
    var name = filename || ("导出-" + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + ".csv");
    try {
      var blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = name;
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { try { URL.revokeObjectURL(a.href); a.remove(); } catch (e) {} }, 1500);
      return name;
    } catch (e) { return false; }
  }

  window.CLUI = {
    esc: esc,
    csv: csvDownload,
    navCurrent: navCurrent,
    tableCards: tableCards,
    refresh: refresh,
    applyRole: applyRole,
    nameOf: nameOf,
    surnameOf: surnameOf,
    viewerRole: viewerRole,
    roleVisibility: roleVisibility,
    confirm: confirmBox,
    prompt: promptBox,
    alert: alertBox,
    toast: toast,
    homeFor: homeFor,
    roleLabel: roleLabel
  };
})();
