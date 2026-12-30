/* =============================================================
 * CreativeLearner · 听力/朗读公共层（cl-listen.js）
 *
 * 供「学生作业与考试」「自主训练（AALTS-QB / AARTS-QB）」共用：
 *   - 浏览器能力检测：听力朗读依赖 Microsoft Edge 的在线神经语音
 *     （Edge 的 speechSynthesis 才带 "Online / Natural" 音色）；
 *     Chrome / Firefox / Safari 上没有这些音色，听力无法正常播放。
 *   - 统一播放队列：按句切块，避免长文被浏览器截断。
 *
 * 暴露：window.CLListen = {
 *   supported()            浏览器是否支持语音合成
 *   isEdge()               UA 是否 Edge
 *   hasNatural()           voices 里是否已有在线神经语音
 *   canListen()            是否能正常播放听力（Edge 或已具备在线音色）
 *   advice()               不可用时的提示文案
 *   voices(lang)           可用音色
 *   play(texts, opts)      播放；texts 为字符串或 [{text,lang}]
 *   pause() resume() stop()
 *   rate                    语速（可读写）
 *   onstate                 fn(state) 播放状态回调 playing/paused/idle
 * }
 * ============================================================= */
(function () {
  "use strict";

  var RATE = 1;
  var queue = [], qi = 0, playing = false, paused = false, gen = 0, curUtt = null;
  var api = {};

  function supported() { return typeof window !== "undefined" && "speechSynthesis" in window; }

  function isEdge() {
    var ua = (navigator.userAgent || "");
    return /Edg\//.test(ua) || /EdgA\/|EdgiOS\//.test(ua);
  }

  function allVoices() {
    try { return supported() ? speechSynthesis.getVoices() || [] : []; } catch (e) { return []; }
  }

  function hasNatural() {
    return allVoices().some(function (v) { return /online|natural/i.test(v.name || ""); });
  }

  function canListen() { return supported() && (isEdge() || hasNatural()); }

  function advice() {
    if (!supported()) return "当前浏览器不支持语音合成，无法播放听力，请改用 Microsoft Edge 浏览器。";
    return "当前浏览器无法播放听力（缺少 Edge 的在线语音），请改用 Microsoft Edge 浏览器打开本页。";
  }

  var PREF_EN = ["andrew", "brian", "guy", "christopher", "eric", "roger", "steffan", "david", "mark", "ava", "emma", "aria", "jenny", "michelle"];
  var PREF_ZH = ["yunyang", "yunjian", "yunxi", "xiaoxiao", "云扬", "晓晓"];

  function voices(lang) {
    var lg = String(lang || "en").toLowerCase();
    var want = lg === "zh" ? "zh" : "en";
    return allVoices().filter(function (v) {
      var n = (v.name || "").toLowerCase(), l = (v.lang || "").toLowerCase();
      if (/kangkang|yaoyao|huihui|xiaomei|xiaoyi|xiaohan|康康|慧慧|瑶瑶|晓梅/i.test(n)) return false;
      return l.indexOf(want) === 0 || /multilingual/.test(n);
    });
  }

  function pick(lang) {
    var pool = voices(lang), pref = String(lang || "en").toLowerCase() === "zh" ? PREF_ZH : PREF_EN;
    if (!pool.length) return null;
    // 在线神经语音优先
    var online = pool.filter(function (v) { return /online|natural/i.test(v.name || ""); });
    var scan = online.length ? online : pool;
    for (var i = 0; i < pref.length; i++) {
      var hit = scan.filter(function (v) { return (v.name || "").toLowerCase().indexOf(pref[i]) >= 0; });
      if (hit.length) return hit[0];
    }
    return scan[0];
  }

  /* 按句切块：英文≈170 字符，中文≈80 字，避免单条过长被截断 */
  function chunks(text, lang) {
    var s = String(text == null ? "" : text).replace(/\s+/g, " ").trim();
    if (!s) return [];
    var limit = String(lang || "en").toLowerCase() === "zh" ? 80 : 170;
    var parts = s.match(/[^.!?;。！？；]+[.!?;。！？；]?/g) || [s];
    var out = [], buf = "";
    parts.forEach(function (p) {
      if ((buf + p).length > limit) {
        if (buf) out.push(buf.trim());
        buf = p;
        while (buf.length > limit * 1.6) { out.push(buf.slice(0, limit).trim()); buf = buf.slice(limit); }
      } else buf += p;
    });
    if (buf.trim()) out.push(buf.trim());
    return out;
  }

  function state(s) {
    if (typeof api.onstate === "function") { try { api.onstate(s); } catch (e) {} }
  }

  function speakNext() {
    if (!playing || paused) return;
    if (qi >= queue.length) { playing = false; qi = 0; curUtt = null; state("idle"); return; }
    var item = queue[qi++];
    var u = new SpeechSynthesisUtterance(item.text);
    var v = pick(item.lang);
    if (v) { u.voice = v; u.lang = v.lang; } else { u.lang = (String(item.lang || "en").toLowerCase() === "zh" ? "zh-CN" : "en-US"); }
    u.rate = RATE;
    var g = gen;
    u.onend = function () { if (g === gen) setTimeout(speakNext, 60); };
    u.onerror = function () { if (g === gen) setTimeout(speakNext, 60); };
    curUtt = u;
    try { speechSynthesis.speak(u); } catch (e) { playing = false; state("idle"); }
  }

  /* texts: string | string[] | [{text,lang}] */
  api.play = function (texts, opts) {
    opts = opts || {};
    if (!supported()) { return false; }
    api.stop();
    var list = Array.isArray(texts) ? texts : [texts];
    queue = [];
    list.forEach(function (t) {
      var item = (t && typeof t === "object") ? t : { text: t, lang: opts.lang };
      var lg = item.lang || opts.lang || "en";
      chunks(item.text, lg).forEach(function (c) { queue.push({ text: c, lang: lg }); });
    });
    if (!queue.length) return false;
    qi = 0; playing = true; paused = false; gen++;
    if (opts.rate) RATE = opts.rate;
    state("playing");
    speakNext();
    return true;
  };

  api.pause = function () {
    if (!supported() || !playing) return false;
    if (paused) { speechSynthesis.resume(); paused = false; state("playing"); }
    else { speechSynthesis.pause(); paused = true; state("paused"); }
    return paused;
  };

  api.stop = function () {
    gen++;
    queue = []; qi = 0; playing = false; paused = false; curUtt = null;
    try { if (supported()) speechSynthesis.cancel(); } catch (e) {}
    state("idle");
  };

  Object.defineProperty(api, "rate", {
    get: function () { return RATE; },
    set: function (v) {
      var n = Number(v);
      if (isFinite(n) && n > 0.3 && n < 2.5) {
        RATE = n;   // 已入队的句子在下一句生效，不打断当前朗读
      }
    }
  });

  api.supported = supported;
  api.isEdge = isEdge;
  api.hasNatural = hasNatural;
  api.canListen = canListen;
  api.advice = advice;
  api.voices = voices;
  api.pick = pick;
  api.onstate = null;

  /* 在指定容器顶部挂载浏览器/语音能力提示条（样式内联，不依赖页面 CSS）。
   * 三态：①浏览器不支持语音合成 → 红条；②非 Edge 且无在线神经音色 → 橙条；③可正常播放 → 不显示。
   * 在线音色可能延迟加载，voiceschanged 后自动重判。 */
  api.mountBanner = function (sel, opts) {
    opts = opts || {};
    var host = typeof sel === "string" ? document.querySelector(sel) : sel;
    if (!host) host = document.body;
    var bar = document.createElement("div");
    bar.setAttribute("role", "status");
    bar.style.cssText = "display:none;width:100%;margin:0 0 14px;gap:9px;align-items:flex-start;border-radius:10px;padding:10px 12px;font-size:12.5px;font-weight:600;line-height:1.6;";
    host.prepend(bar);

    function render() {
      var msg;
      if (!supported()) {
        bar.style.background = "#f8e6e4"; bar.style.color = "#8c2f28"; bar.style.border = "1px solid #e8b4b1";
        msg = "⚠ <b>当前浏览器不支持语音合成</b>：本页朗读需要 Web Speech 语音能力，请改用 <b>Microsoft Edge</b> 浏览器打开。";
      } else if (!isEdge() && !hasNatural()) {
        bar.style.background = "#fff4e5"; bar.style.color = "#8a5a00"; bar.style.border = "1px solid #f0d9b8";
        msg = "⚠ <b>建议使用 Microsoft Edge</b>：本页朗读使用 Edge 内置的在线神经语音；当前浏览器非 Edge，可能声音不全或听不到朗读，换 Edge 并联网即可获得完整语音。";
      } else {
        bar.style.display = "none"; return;
      }
      bar.innerHTML = msg;
      bar.style.display = "flex";
    }
    render();
    if (supported()) { try { speechSynthesis.onvoiceschanged = render; } catch (e) {} }
    return bar;
  };

  if (supported()) {
    try { speechSynthesis.onvoiceschanged = function () {}; } catch (e) {}
  }

  window.CLListen = api;
})();
