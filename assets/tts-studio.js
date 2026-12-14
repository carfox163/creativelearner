/* =============================================================
 * CreativeLearner · TTS Studio 跳转公共层（tts-studio.js）
 *
 * 从在线静态页一键打开 AALTS-TTS-Studio 控制台，并把当前朗读文稿
 * 通过 URL 参数带过去自动导入。
 *
 * 双通道（云端优先，本地兜底）：
 *   - 云端：https://aalts-tts-studio.app.workbuddy.host（在线即用，Edge 神经语音）
 *           云端网关要求每个请求带 sharecode，跳转链接与控制台内部接口都附带。
 *   - 本地：http://127.0.0.1:8765（本机起了 server.py 时兜底；无 SAPI 云端不可用）
 *
 * 暴露：window.clTtsStudio = { base, ping, open, warm, toast }
 *   ping()           探测云端 /health，不通再探本地；返回 Promise<对象|null>
 *   open(text,title) 带文稿打开控制台；文稿过长则降级复制剪贴板
 *   warm()           唤醒沙箱：调用本站 /api/tts-warm?wait=1 服务端轮询，
 *                    期间显示「正在唤醒配音坊…」提示，返回 Promise<布尔>
 *   toast(msg,type)  轻量浮层提示（info / ok / err）
 * ============================================================= */
(function () {
  "use strict";

  var CLOUD_BASE = "https://aalts-tts-studio.app.workbuddy.host";
  var SHARE_CODE = "XMLV46MOHT";
  var LOCAL_BASE = "http://127.0.0.1:8765";
  var URL_LIMIT = 7000; // 编码后超过该长度则不再走 URL，改剪贴板粘贴
  var WARM_API = "/api/tts-warm"; // 本站 Netlify 函数，负责服务端轮询等待

  // ---------- 轻量浮层提示 ----------
  var toastBox = null;
  function toast(msg, type) {
    if (!msg) return;
    if (!toastBox) {
      toastBox = document.createElement("div");
      toastBox.setAttribute("data-cl-tts-toast", "1");
      toastBox.style.cssText = [
        "position:fixed", "left:50%", "top:22px", "transform:translateX(-50%)",
        "z-index:99999", "max-width:min(88vw,520px)", "padding:11px 18px",
        "border-radius:12px", "font:14px/1.6 -apple-system,BlinkMacSystemFont,'Segoe UI','Microsoft YaHei',sans-serif",
        "box-shadow:0 8px 30px rgba(0,0,0,.18)", "pointer-events:none",
        "transition:opacity .25s ease", "white-space:pre-wrap", "text-align:center"
      ].join(";");
      document.body.appendChild(toastBox);
    }
    var colors = {
      info: ["rgba(30,32,40,.92)", "#fff"],
      ok: ["rgba(22,120,80,.94)", "#fff"],
      err: ["rgba(178,48,48,.94)", "#fff"]
    };
    var c = colors[type] || colors.info;
    toastBox.style.background = c[0];
    toastBox.style.color = c[1];
    toastBox.textContent = msg;
    toastBox.style.opacity = "1";
    clearTimeout(toast._t);
    toast._t = setTimeout(function () {
      toastBox.style.opacity = "0";
    }, type === "info" ? 2600 : 3600);
  }

  // ---------- 探测 ----------
  function healthUrl(base) {
    return base === CLOUD_BASE
      ? base + "/health?sharecode=" + encodeURIComponent(SHARE_CODE)
      : base + "/health";
  }

  function probe(base, cloud) {
    return fetch(healthUrl(base), { method: "GET", cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : Promise.reject(new Error("bad")); })
      .then(function (health) { return { base: base, cloud: cloud, ok: true, health: health }; });
  }

  function ping() {
    // 先云端，云端不通再本地；都不通返回 null
    return probe(CLOUD_BASE, true)
      .catch(function () { return probe(LOCAL_BASE, false); })
      .catch(function () { return null; });
  }

  // ---------- 唤醒等待（核心：把「白屏 + 手动刷新」变成自动等待） ----------
  // 说明：服务端函数受 Netlify 执行时长上限约束（免费版约 10 秒），
  // 因此每次请求只短等一会儿，没醒就由前端继续轮询，最长约 90 秒。
  var WARM_TOTAL_MS = 90_000;
  var WARM_ROUND_MAX = 12_000; // 单次请求最多等待时长（与服务端上限对齐）

  function warmRound() {
    return fetch(WARM_API + "?wait=1", { cache: "no-store" })
      .then(function (r) { return r.json(); })
      .then(function (d) { return !!(d && d.ok); })
      .catch(function () { return false; });
  }

  function warm() {
    // 本站没有部署唤醒函数时（例如本地预览），退化为直接探测一次
    if (!/^https?:/.test(location.protocol) || !location.host) {
      return ping().then(function (info) { return !!(info && info.cloud); });
    }
    toast("正在唤醒配音坊，请稍候…（首次约需十几秒）", "info");
    var t0 = Date.now();

    function attempt() {
      var elapsed = Date.now() - t0;
      if (elapsed > WARM_TOTAL_MS) {
        toast("配音坊启动超时（" + Math.round(elapsed / 1000) + "s），请稍后再点一次。", "err");
        return Promise.resolve(false);
      }
      return warmRound().then(function (ok) {
        if (ok) {
          toast("配音坊已就绪，正在打开…", "ok");
          return true;
        }
        return new Promise(function (resolve) {
          setTimeout(resolve, 2500);
        }).then(attempt);
      });
    }
    return attempt();
  }

  function buildUrl(base, text, title) {
    var q = new URLSearchParams();
    q.set("text", text);
    if (title) q.set("title", title);
    q.set("src", location.host);
    if (base === CLOUD_BASE) q.set("sharecode", SHARE_CODE);
    return base + "/?" + q.toString();
  }

  // 打开一个可后续导航的窗口句柄。
  // 注意：不能用 noopener —— 带上它时 window.open 返回 null（部分浏览器），
  // 就拿不到句柄了；改用 open 后手动把 opener 置空，兼顾安全与可控。
  function openHandle(name) {
    var win = null;
    try {
      win = window.open("about:blank", name || ("clTts_" + Date.now()));
      if (win) { try { win.opener = null; } catch (e) { /* 跨域限制 */ } }
    } catch (e) { win = null; }
    return win;
  }

  // 跳转已开好的窗口；开不了（被拦截）就退化为直接打开
  function goto(win, url) {
    if (win && win.location) {
      try { win.location.replace(url); return; } catch (e) { /* 跨域限制则忽略 */ }
    }
    var w = window.open(url, "_blank");
    if (w) { try { w.opener = null; } catch (e) {} }
  }

  function open(text, title) {
    text = String(text || "").trim();
    if (!text) {
      alert("当前还没有可朗读的文稿，请先生成阅读材料后再发送。");
      return;
    }
    // 关键：必须在用户点击的同步调用栈里先开一个空窗口，
    // 否则等唤醒完成后再 window.open 会被浏览器的弹窗拦截器拦掉。
    var win = openHandle();

    // 先唤醒沙箱，等就绪后再跳转；唤醒失败也照常打开（用户可在页内看到提示）
    warm().then(function () {
      return ping();
    }).then(function (info) {
      // 都不通时默认走云端（打开页自身会提示连接失败）
      var base = (info && info.base) || CLOUD_BASE;
      var url = buildUrl(base, text, title);

      if (url.length > URL_LIMIT) {
        // 文稿过长：URL 可能被截断，降级为复制剪贴板，由用户在控制台粘贴
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).catch(function () {});
        }
        alert("文稿较长，已复制到剪贴板。\n请在 TTS Studio 控制台按 Ctrl+V 粘贴；若云端/本地服务未启动，页面会提示无法访问。");
        goto(win, base + "/");
        return;
      }
      goto(win, url);
    });
  }

  // 打开配音坊控制台（不带文稿）：先唤醒，等就绪后再开新窗口
  function openConsole() {
    var win = openHandle("creativelearner-tts-studio");
    warm().then(function (ok) {
      if (!ok && !win) return; // 唤醒失败且窗口也被拦，就不重复打扰
      goto(win, CLOUD_BASE + "/?sharecode=" + encodeURIComponent(SHARE_CODE));
    });
  }

  window.clTtsStudio = {
    base: CLOUD_BASE,
    shareCode: SHARE_CODE,
    ping: ping,
    open: open,
    openConsole: openConsole,
    warm: warm,
    toast: toast
  };
})();
