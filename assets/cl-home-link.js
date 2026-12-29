/* =============================================================
 * CreativeLearner · 返回主页兜底入口（cl-home-link.js）
 * 作用：页面自身没有「返回主页 / 回首页」入口时，在左上角补一个固定小胶囊，
 *      避免用户进入工具页后只能靠浏览器后退；已有入口的页面不显示（不重复）。
 * 用法：<script src="/assets/cl-home-link.js" defer></script>
 * ============================================================= */
(function () {
  "use strict";

  var CSS =
    ".clhl{position:fixed;left:10px;top:10px;z-index:8999;display:inline-flex;align-items:center;gap:4px;" +
    "min-height:32px;padding:6px 11px;border-radius:999px;background:rgba(255,255,255,.94);" +
    "border:1px solid #e3ecef;color:#155866;font:600 12.5px/1 'Noto Sans SC','Microsoft YaHei',system-ui,sans-serif;" +
    "text-decoration:none;box-shadow:0 3px 12px rgba(20,60,70,.13);backdrop-filter:blur(4px)}" +
    ".clhl:hover{background:#eef3f5}" +
    ".clhl:focus-visible{outline:2px solid #1f7a8c;outline-offset:2px}" +
    "@media(max-width:720px){.clhl{left:6px;top:6px;min-height:34px;padding:7px 10px;font-size:12px}}";

  // 页面是否已经自带回主页入口
  function hasHomeEntry() {
    var as = document.querySelectorAll("a[href]");
    for (var i = 0; i < as.length; i++) {
      var a = as[i];
      if (a.classList && (a.classList.contains("clhl") || a.classList.contains("home-link") || a.classList.contains("clu-home-link"))) return true;
      var href = a.getAttribute("href") || "";
      if (!href || href.charAt(0) === "#" || /^(javascript:|mailto:|tel:)/i.test(href)) continue;
      var u = null, t = "";
      try { u = new URL(href, location.href); t = u.pathname; } catch (e) { continue; }
      // 只认同站入口：外站首页（资源站、镜像站等）不算「返回本平台主页」
      if (u.origin !== location.origin) continue;
      if (t === "/" || t === "/index.html") return true;
      var txt = (a.textContent || "").replace(/\s+/g, "");
      if (t.indexOf("/index.html") >= 0 && /返回主页|回到首页|首页|主页/.test(txt)) return true;
    }
    return false;
  }

  function render() {
    if (document.querySelector(".clhl")) return;
    if (hasHomeEntry()) return;
    if (!document.getElementById("clhl-css")) {
      var st = document.createElement("style");
      st.id = "clhl-css";
      st.textContent = CSS;
      document.head.appendChild(st);
    }
    var a = document.createElement("a");
    a.className = "clhl";
    a.href = "/index.html";
    a.setAttribute("aria-label", "返回 CreativeLearner 主页");
    a.textContent = "← 主页";
    (document.documentElement || document.body).appendChild(a);
  }

  function boot() {
    // 页面脚本常在加载后再渲染头部，这里延迟一拍再判断，避免误判「已有入口」
    setTimeout(render, 120);
    setTimeout(render, 1600);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
