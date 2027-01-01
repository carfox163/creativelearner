/* =============================================================
 * 科研论文板块 · 共享前端核心（2027-01-01）
 * 公开页 index.html 与管理后台 admin.html 共用：
 *   1) 纯文本论文的自动识别与自动排版（标题 / 摘要 / 关键词 / 正文 / 参考文献 / 项目说明 / 备注）
 *   2) 结构化论文渲染（renderDoc：标题、作者·发布时间、摘要块、关键词、正文、参考文献、项目说明、备注）
 *   3) 阅读 / 预览器（右上角关闭、三色底、字号、全屏）
 *   4) 小工具：时间格式化、转义、链接识别、txt 文件读取（UTF-8 / GBK 自动判断）
 * 用法：<script src="papers-core.js?v=20270101"></script> → window.CLPaper
 * ============================================================= */
(function (global) {
  "use strict";

  /* ---------------- 基础工具 ---------------- */
  function esc(s) { return String(s == null ? "" : s); }
  function escHtml(x) {
    return String(x == null ? "" : x)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function fmtTime(iso) {
    if (!iso) return "";
    var d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso);
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()) + " " + pad2(d.getHours()) + ":" + pad2(d.getMinutes());
  }
  function fmtDate(iso) {
    if (!iso) return "";
    var d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso);
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
  }

  /* ---------------- 链接识别 ---------------- */
  function extractUrl(text) {
    var s = String(text || "");
    var m = s.match(/https?:\/\/[^\s<>"'，。；、）)】\]》]+/i);
    if (!m) return "";
    return m[0].replace(/[.,;:!?]+$/, "");
  }
  // 粘贴内容是否「基本就是一条链接」（允许前后带几个字的分享文案）
  function looksLikeUrlOnly(text) {
    var s = String(text || "").trim();
    if (!s) return false;
    var u = extractUrl(s);
    if (!u) return false;
    if (/^https?:\/\/\S+$/i.test(s)) return true;
    return s.length <= 200 && s.replace(/\s+/g, "").length - u.length <= 12;
  }

  /* ---------------- 文本规范化 ---------------- */
  function normalizeText(raw) {
    var s = String(raw == null ? "" : raw);
    s = s.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
    s = s.replace(/[\u200B-\u200D\u2060]/g, "");
    s = s.replace(/\u00a0|\u3000/g, " ").replace(/\t/g, " ");
    var lines = s.split("\n").map(function (l) { return l.replace(/[ ]+$/g, "").replace(/^[ ]+/g, ""); });
    // 去掉 PDF 复制常见的纯页码行 / 分隔线 / 空标点行
    lines = lines.filter(function (l) {
      if (!l) return true;
      if (/^[-—–·•\s]*\d{1,3}[-—–·•\s]*$/.test(l)) return false;
      if (/^第\s*\d+\s*页(\s*[/／]?\s*共\s*\d+\s*页)?$/.test(l)) return false;
      if (/^(page|p\.?)\s*\d+(\s*(of|\/)\s*\d+)?$/i.test(l)) return false;
      if (/^[·•\-—_=*~～\s]+$/.test(l)) return false;
      return true;
    });
    return lines.join("\n");
  }

  /* ---------------- 结构识别 ---------------- */
  var RE = {
    absLabel: /^(?:【\s*(?:摘\s*要|内容摘\s*要|内容提\s*要|Abstract)\s*】|(?:摘\s*要|内容摘\s*要|内容提\s*要|中文摘\s*要)\s*[:：]|(?:abstract|summary)\b\s*[:：]?)\s*/i,
    absOnly: /^(?:【?\s*(?:摘\s*要|内容摘\s*要|内容提\s*要|中文摘\s*要|abstract|summary)\s*】?)$/i,
    keyLabel: /^(?:【\s*关\s*键\s*[词字]\s*】|(?:关\s*键\s*[词字])\s*[:：]|(?:keywords?|key\s*words?)\b\s*[:：]?)\s*/i,
    refOnly: /^(?:【?\s*)?(?:主要?参考文献|参考文献|引用文献|注释与参考文献|注释|references|bibliography)(?:\s*】)?\s*[:：]?$/i,
    refInline: /^(?:主要?参考文献|参考文献|references|bibliography)\s*[:：]\s*(.+)$/i,
    projLabel: /^(?:【\s*(?:项目说明|基金项目|项目来源|课题项目|项目基金)\s*】|(?:项目说明|基金项目|项目来源|项目基金|课题项目|资助项目|项目资助)\s*[:：]?)\s*/,
    remarkLabel: /^(?:【\s*(?:备\s*注|作者备注|投稿备注)\s*】|(?:备\s*注|作者备注|投稿备注|附\s*注)\s*[:：]?)\s*/,
    metaLine: /^(中图分类号|文献标识码|文章编号|DOI|doi\s*[:：]|收稿日期|修回日期|作者简介|作者单位|责任编辑|开放科学|基金项目编号)\s*[:：]?/,
    listStart: /^([-*•●▪■◆▶►·]|\d{1,2}[)）]|[（(]\d{1,2}[）)]|[①-⑳]|\[\d+\])\s*\S/
  };

  function stripLabel(re, line) {
    var t = String(line || "");
    var m = t.match(re);
    return m ? t.slice(m[0].length).trim() : t.trim();
  }
  function isAbs(line) {
    var t = String(line || "").trim();
    if (!t) return false;
    if (/^(?:【?\s*(?:摘\s*要|内容摘\s*要|内容提\s*要|中文摘\s*要|abstract|summary)\s*】?)$/i.test(t)) return true;
    if (/^【\s*(?:摘\s*要|内容摘\s*要|内容提\s*要|Abstract)\s*】/i.test(t)) return true;
    if (/^(?:摘\s*要|内容摘\s*要|内容提\s*要|中文摘\s*要)\s*[:：]/.test(t)) return true;
    if (/^(?:abstract|summary)\b\s*[:：]?/i.test(t)) return true;
    return false;
  }
  function isKey(line) {
    var t = String(line || "").trim();
    if (!t) return false;
    if (/^(?:【?\s*关\s*键\s*[词字]\s*】?)$/.test(t)) return true;
    if (/^【\s*关\s*键\s*[词字]\s*】/.test(t)) return true;
    if (/^关\s*键\s*[词字]\s*[:：]/.test(t)) return true;
    if (/^(?:keywords?|key\s*words?)\b\s*[:：]?/i.test(t)) return true;
    return false;
  }
  function isProj(line) {
    var t = String(line || "").trim();
    if (/^【\s*(?:项目说明|基金项目|项目来源|课题项目|项目基金)\s*】/.test(t)) return true;
    if (/^(?:项目说明|基金项目|项目来源|项目基金|课题项目|资助项目|项目资助)\s*[:：]?/.test(t)) return true;
    return false;
  }
  function isRemark(line) {
    var t = String(line || "").trim();
    if (/^【\s*(?:备\s*注|作者备注|投稿备注)\s*】/.test(t)) return true;
    if (/^(?:备\s*注|作者备注|投稿备注|附\s*注)\s*[:：]?/.test(t)) return true;
    return false;
  }

  function headingLevel(line) {
    var t = String(line || "").trim();
    if (!t || t.length > 48) return 0;
    if (/[。；;，,]$/.test(t)) return 0;
    if ((t.match(/[，,]/g) || []).length >= 2) return 0;
    if (/^[一二三四五六七八九十百]+[、.．]\s*\S/.test(t)) return 2;
    if (/^[（(][一二三四五六七八九十]+[）)]\s*\S/.test(t)) return 3;
    if (/^第[一二三四五六七八九十百\d]+[章节部分篇讲]\s*\S/.test(t)) return 2;
    if (/^\d{1,2}(?:[.．]\d{1,2})+[\s、.．)]*\s*\S/.test(t)) return 3;
    if (/^\d{1,2}[、.．)]\s*\S/.test(t)) return 2;
    if (/^[A-Z][A-Z\s&,'\-:]{4,60}$/.test(t) && t.split(/\s+/).length <= 8) return 2;
    return 0;
  }

  function classify(line) {
    var t = String(line || "").trim();
    if (!t) return "";
    if (isAbs(t)) return "abs";
    if (isKey(t)) return "key";
    if (RE.refOnly.test(t)) return "ref";
    if (RE.refInline.test(t)) return "refinline";
    if (isProj(t)) return "proj";
    if (isRemark(t)) return "remark";
    if (RE.metaLine.test(t)) return "meta";
    if (headingLevel(t)) return "heading";
    if (RE.listStart.test(t)) return "list";
    return "";
  }

  function lastChar(s) { s = String(s || ""); return s ? s.charAt(s.length - 1) : ""; }
  function endsSentence(s) {
    return /[。！？!?；;…]["”』」）)\]]?\s*$/.test(s) || /\.\s*["”』」）)]?\s*$/.test(s);
  }
  function isCJK(ch) { return /[\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef\u3000-\u303f]/.test(ch || ""); }
  function glue(a, b) {
    if (!a) return b;
    var x = lastChar(a), y = b.charAt(0);
    if (isCJK(x) || isCJK(y)) return a + b;
    if (/[-–—\/]$/.test(x)) return a + b;
    return a + " " + b;
  }

  // 纯文本 → 逻辑块（合并 PDF / 网页复制造成的硬换行）
  function buildBlocks(raw) {
    var lines = normalizeText(raw).split("\n");
    var blocks = [], cur = null;
    function flush() { if (cur && cur.text) blocks.push(cur); cur = null; }
    for (var i = 0; i < lines.length; i++) {
      var L = lines[i].trim();
      if (!L) { flush(); continue; }
      var kind = classify(L);
      if (kind) {
        flush();
        if (kind === "heading" || kind === "meta" || kind === "list" || kind === "ref" || kind === "refinline" || kind === "key") {
          blocks.push({ kind: kind, text: L });
        } else {
          cur = { kind: kind, text: L };   // 摘要 / 项目说明 / 备注 允许续行
        }
        continue;
      }
      if (!cur) { cur = { kind: "", text: L }; continue; }
      // 标记块：只有还没说完（不以句末标点结束）才继续并入
      if (cur.kind === "abs" || cur.kind === "proj" || cur.kind === "remark") {
        if (!endsSentence(cur.text) || (cur.kind === "abs" && cur.text.length < 60)) cur.text = glue(cur.text, L);
        else { flush(); cur = { kind: "", text: L }; }
        continue;
      }
      // 普通段落：上一行没有句末标点 → 是硬换行，并回同一段
      if (!endsSentence(cur.text)) cur.text = glue(cur.text, L);
      else { flush(); cur = { kind: "", text: L }; }
    }
    flush();
    return blocks;
  }

  function normalizeKeywords(s) {
    var t = String(s || "").replace(/\s+/g, " ").trim();
    if (!t) return "";
    var parts;
    if (/[;；]/.test(t)) parts = t.split(/[;；]+/);
    else if (/[,，、]/.test(t)) parts = t.split(/[,，、]+/);
    else if (/\s{2,}/.test(t)) parts = t.split(/\s{2,}/);
    else parts = [t];
    parts = parts.map(function (x) { return x.replace(/^[\s·•\-]+|[\s·•\-]+$/g, "").trim(); }).filter(Boolean);
    return parts.join("；");
  }
  function keywordsToArray(s) {
    return String(s || "").split(/[;；,，、]+/).map(function (x) { return x.trim(); }).filter(Boolean);
  }

  function cleanSummary(t) {
    var s = String(t || "").replace(/\s+/g, " ").trim();
    if (s.length > 1000) s = s.slice(0, 1000);
    return s;
  }
  function autoSummaryFrom(blocks) {
    for (var i = 0; i < blocks.length; i++) {
      var t = blocks[i];
      if (t.length < 30) continue;
      if (headingLevel(t)) continue;
      var s = t.replace(/\s+/g, " ").trim();
      if (s.length <= 220) return s;
      s = s.slice(0, 220);
      var sp = s.lastIndexOf(" ");
      if (sp > 120 && /[A-Za-z]/.test(s.charAt(sp - 1))) s = s.slice(0, sp);
      return s + "…";
    }
    return "";
  }

  /* ---------------- 解析：纯文本 → 结构化字段 ---------------- */
  function parse(raw) {
    var blocks = buildBlocks(raw);
    var out = { title: "", summary: "", keywords: "", content: "", refs: "", project_desc: "", remarks: "" };
    var body = [], refs = [], proj = [], remark = [];
    var state = "front", titleDone = false;
    for (var i = 0; i < blocks.length; i++) {
      var b = blocks[i], t = b.text, kind = b.kind;

      if (kind === "abs" && !out.summary) {
        var ar = stripLabel(RE.absLabel, t);
        out.summary = cleanSummary(ar);
        state = "abs";
        continue;
      }
      if (kind === "key" && !out.keywords) {
        out.keywords = normalizeKeywords(stripLabel(RE.keyLabel, t));
        state = "body";
        continue;
      }
      if (kind === "ref") { state = "refs"; continue; }
      if (kind === "refinline") {
        refs.push(t.replace(RE.refInline, "$1").trim());
        state = "refs";
        continue;
      }
      if (kind === "proj" && !out.project_desc) {
        out.project_desc = stripLabel(RE.projLabel, t);
        state = "proj";
        continue;
      }
      if (kind === "remark" && !out.remarks) {
        out.remarks = stripLabel(RE.remarkLabel, t);
        state = "remark";
        continue;
      }
      if (kind === "meta") continue;

      if (state === "front" && !titleDone) {
        titleDone = true;
        var looksTitle = kind !== "heading" && kind !== "list" && t.length >= 2;
        if (looksTitle) {
          if (t.length <= 120) { out.title = t; continue; }
          out.title = t.slice(0, 80).trim();
          // 过长：这一块同时当正文首段
          body.push(t);
          state = "body";
          continue;
        }
        state = "body";
      }
      if (state === "front") state = "body";
      if (state === "refs") refs.push(t);
      else if (state === "proj") proj.push(t);
      else if (state === "remark") remark.push(t);
      else body.push(t);
    }
    if (!out.summary) out.summary = autoSummaryFrom(body);
    out.content = body.join("\n");
    out.refs = refs.join("\n");
    if (proj.length) out.project_desc = [out.project_desc].concat(proj).filter(Boolean).join("\n");
    if (remark.length) out.remarks = [out.remarks].concat(remark).filter(Boolean).join("\n");
    out.title = out.title.replace(/^#{1,6}\s*/, "").trim();
    out._stats = {
      chars: out.content.replace(/\s+/g, "").length,
      paragraphs: body.length,
      refs: refs.length,
      hasTitle: !!out.title, hasSummary: !!out.summary, hasKeywords: !!out.keywords,
      hasRefs: refs.length > 0, hasProject: !!out.project_desc, hasRemarks: !!out.remarks
    };
    return out;
  }

  // 自动排版：规范化换行、并回硬换行、结构标签统一成「摘要：」「关键词：」「参考文献」…
  function formatBody(raw) {
    var blocks = buildBlocks(raw);
    var out = [];
    blocks.forEach(function (b) {
      var t = b.text;
      if (b.kind === "abs") { var r = stripLabel(RE.absLabel, t); out.push(r ? "摘要：" + r : "摘要"); }
      else if (b.kind === "key") { var k = normalizeKeywords(stripLabel(RE.keyLabel, t)); out.push(k ? "关键词：" + k : "关键词"); }
      else if (b.kind === "ref") out.push("参考文献");
      else if (b.kind === "refinline") out.push("参考文献：" + t.replace(RE.refInline, "$1").trim());
      else if (b.kind === "proj") { var p = stripLabel(RE.projLabel, t); out.push(p ? "项目说明：" + p : "项目说明"); }
      else if (b.kind === "remark") { var rm = stripLabel(RE.remarkLabel, t); out.push(rm ? "备注：" + rm : "备注"); }
      else out.push(t);
    });
    return out.join("\n");
  }

  /* ---------------- Markdown 轻渲染（与旧版一致，够用即止） ---------------- */
  function inlineMd(t) {
    return String(t)
      .replace(/`([^`]+)`/g, function (_, c) { return "<code>" + c + "</code>"; })
      .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>")
      .replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<i>$2</i>")
      .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, function (_, tx, u) {
        return '<a href="' + u + '" target="_blank" rel="noopener noreferrer">' + tx + "</a>";
      });
  }
  function mdToHtml(src) {
    var raw = String(src || "").replace(/\r\n/g, "\n").split("\n");
    var out = [], inCode = false, inList = false, inQuote = false, para = [];
    function flushPara() {
      if (!para.length) return;
      var txt = para.join(" ").trim();
      if (txt) out.push("<p>" + inlineMd(escHtml(txt)) + "</p>");
      para = [];
    }
    function closeList() { if (inList) { out.push(inList === "ol" ? "</ol>" : "</ul>"); inList = false; } }
    function closeQuote() { if (inQuote) { out.push("</blockquote>"); inQuote = false; } }
    for (var i = 0; i < raw.length; i++) {
      var line = raw[i];
      if (/^```/.test(line.trim())) {
        if (inCode) { out.push("</pre>"); inCode = false; }
        else { flushPara(); closeList(); closeQuote(); out.push("<pre><code>"); inCode = true; }
        continue;
      }
      if (inCode) { out.push(escHtml(line)); continue; }
      if (!line.trim()) { flushPara(); closeList(); closeQuote(); continue; }
      var m;
      if ((m = line.match(/^(#{1,4})\s+(.*)$/))) {
        flushPara(); closeList(); closeQuote();
        var lv = Math.min(m[1].length, 3);
        out.push("<h" + lv + ">" + inlineMd(escHtml(m[2].trim())) + "</h" + lv + ">");
        continue;
      }
      if (/^\s*([-*_])\s*\1\s*\1[\s\-*_]*$/.test(line) || /^---+$/.test(line.trim())) {
        flushPara(); closeList(); closeQuote(); out.push("<hr>"); continue;
      }
      if (/^>\s?/.test(line)) {
        flushPara(); closeList();
        if (!inQuote) { out.push("<blockquote>"); inQuote = true; }
        out.push("<p>" + inlineMd(escHtml(line.replace(/^>\s?/, ""))) + "</p>");
        continue;
      }
      if ((m = line.match(/^\s*[-*+]\s+(.*)$/))) {
        flushPara(); closeQuote();
        if (inList !== "ul") { closeList(); out.push("<ul>"); inList = "ul"; }
        out.push("<li>" + inlineMd(escHtml(m[1])) + "</li>");
        continue;
      }
      if ((m = line.match(/^\s*\d+[.、)]\s+(.*)$/))) {
        flushPara(); closeQuote();
        if (inList !== "ol") { closeList(); out.push("<ol>"); inList = "ol"; }
        out.push("<li>" + inlineMd(escHtml(m[1])) + "</li>");
        continue;
      }
      para.push(line.trim());
    }
    flushPara(); closeList(); closeQuote();
    if (inCode) out.push("</pre>");
    if (!out.length && String(src || "").trim()) out.push("<p>" + inlineMd(escHtml(String(src).trim())) + "</p>");
    return out.join("\n").replace(/<p><\/p>/g, "");
  }

  /* ---------------- 论文纯文本 → HTML（逐行判断结构，绝不合并） ----------------
     opts.withTitle=false 时不把首行当标题（调用方已单独渲染 h1） */
  var P_RE = {
    reNumAr: /^(\d+(?:[.．]\d+)*)[.、．)]?\s*(.+)$/,
    reCn: /^([一二三四五六七八九十百]+)[、.．]\s*(.+)$/,
    reParen: /^[（(]([一二三四五六七八九十]+)[）)]\s*(.+)$/,
    reAbs: /^(?:【\s*(?:摘\s*要|内容摘\s*要)\s*】|(?:摘\s*要|内容摘\s*要)\s*[:：]|(?:abstract)\s*[:：]?)\s*/i,
    reKey: /^(?:【\s*关\s*键\s*[词字]\s*】|关\s*键\s*[词字]\s*[:：]|(?:key\s*words?|keywords?)\s*[:：]?)\s*/i,
    reMeta: /^(中图分类号|文献标识码|文章编号|DOI|收稿日期|修回日期|基金项目|作者简介|作者单位|责任编辑)\s*[:：]?/i
  };
  function paperToHtml(src, opts) {
    var withTitle = !(opts && opts.withTitle === false);
    var lines = String(src || "").replace(/\r\n?/g, "\n").split("\n").map(function (l) {
      return l.replace(/[\s\u3000]+$/g, "").replace(/^[\s\u3000]+/g, "");
    });
    var out = [], i = 0, inRef = false;
    while (i < lines.length && !lines[i]) i++;
    if (withTitle && i < lines.length && !P_RE.reAbs.test(lines[i]) && !P_RE.reKey.test(lines[i])) {
      var t = lines[i], sub = "";
      var mt = t.match(/^(.{2,80}?)\s*[—–]{2,}\s*(.{2,80})$/);
      if (mt) { t = mt[1]; sub = mt[2]; i++; }
      else {
        i++;
        while (i < lines.length && !lines[i]) i++;
        if (i < lines.length && /^[—–-]{1,4}\s*\S/.test(lines[i]) && lines[i].length <= 80) {
          sub = lines[i].replace(/^[—–-]+\s*/, ""); i++;
        }
      }
      out.push("<h1>" + escHtml(t) + (sub ? ('<span class="sub">' + escHtml(sub) + "</span>") : "") + "</h1>");
    }
    for (; i < lines.length; i++) {
      var line = lines[i];
      if (!line) continue;
      if (P_RE.reAbs.test(line)) {
        var rest = line.replace(P_RE.reAbs, "");
        if (!rest) {
          var buf = [], j = i + 1;
          while (j < lines.length) {
            var nx = lines[j];
            if (!nx) { if (buf.length) break; j++; continue; }
            if (P_RE.reKey.test(nx) || P_RE.reNumAr.test(nx) || P_RE.reCn.test(nx) || P_RE.reParen.test(nx)) break;
            buf.push(nx); j++;
            if (buf.join("").length > 900) break;
          }
          rest = buf.join(""); i = j - 1;
        }
        out.push('<div class="pp-abs"><b>摘　要</b><p>' + inlineMd(escHtml(rest)) + "</p></div>");
        continue;
      }
      if (P_RE.reKey.test(line)) {
        out.push('<p class="pp-meta"><b>关键词：</b>' + escHtml(normalizeKeywords(line.replace(P_RE.reKey, ""))) + "</p>");
        continue;
      }
      if (P_RE.reMeta.test(line)) { out.push('<p class="pp-meta">' + escHtml(line) + "</p>"); continue; }
      if (/^(参考文献|注释|References|REFERENCES|Bibliography)\s*[:：]?$/.test(line)) {
        inRef = true;
        out.push("<h2>" + escHtml(line) + "</h2>"); continue;
      }
      if (inRef) { out.push('<p class="pp-ref">' + inlineMd(escHtml(line)) + "</p>"); continue; }
      if (/^\[\d+\]|\[[MJCNSDRP]{1,2}\]|\[EB\/(OL|M)\]|\[Z\]/.test(line)) {
        out.push('<p class="pp-ref">' + inlineMd(escHtml(line)) + "</p>"); continue;
      }
      var isParaEnd = /[。；;]$/.test(line);
      var looksSentence = (line.match(/[，,]/g) || []).length >= 2 || (line.match(/[.]/g) || []).length >= 3;
      if (!looksSentence && P_RE.reCn.test(line) && line.length <= 40 && !isParaEnd) { out.push("<h2>" + escHtml(line) + "</h2>"); continue; }
      if (!looksSentence && P_RE.reParen.test(line) && line.length <= 40 && !isParaEnd) { out.push("<h3>" + escHtml(line) + "</h3>"); continue; }
      var ma = line.match(P_RE.reNumAr);
      if (!looksSentence && ma && line.length <= 45 && !isParaEnd && /\d/.test(ma[1]) && line.replace(ma[1], "").length < 44) {
        var lv = (ma[1].indexOf(".") >= 0 || ma[1].indexOf("．") >= 0) ? 3 : 2;
        out.push("<h" + lv + ">" + escHtml(line) + "</h" + lv + ">");
        continue;
      }
      if (/^[A-Z][A-Z\s&,'\-]{4,60}$/.test(line) && line.split(/\s+/).length <= 8) { out.push("<h2>" + escHtml(line) + "</h2>"); continue; }
      out.push("<p>" + inlineMd(escHtml(line)) + "</p>");
    }
    return out.join("\n");
  }
  function paperBodyHtml(src, opts) {
    var s = String(src || "");
    if (/^#{1,4}\s+\S/m.test(s)) return mdToHtml(s);
    return paperToHtml(s, opts);
  }

  /* ---------------- 结构化论文 → 阅读 HTML ---------------- */
  function stripLeadingTitle(content, title) {
    var c = String(content || "").replace(/^\s+/, "");
    var t = String(title || "").trim();
    if (!c || !t) return c;
    var nl = c.indexOf("\n");
    var first = (nl < 0 ? c : c.slice(0, nl)).trim();
    function norm(x) { return String(x || "").replace(/[\s\u3000]+/g, "").replace(/[—–]/g, "-").toLowerCase(); }
    var f = norm(first), tt = norm(t);
    var stripped = false;
    if (first.length <= 140 && (f === tt || tt.indexOf(f) === 0 || f.indexOf(tt) === 0) && first.length >= 2) {
      c = nl < 0 ? "" : c.slice(nl + 1).replace(/^\s+/, "");
      stripped = true;
    }
    // 旧稿首行后紧跟的副标题行（——xxx）一并去掉，避免标题在正文里重复出现
    if (stripped) {
      var nl2 = c.indexOf("\n");
      var second = (nl2 < 0 ? c : c.slice(0, nl2)).trim();
      if (second && second.length <= 120 && /^[—–-]{1,2}\s*\S/.test(second)) {
        c = nl2 < 0 ? "" : c.slice(nl2 + 1).replace(/^\s+/, "");
      }
    }
    return c;
  }

  function renderDoc(p) {
    p = p || {};
    var out = [];
    var title = String(p.title || "").trim(), sub = "";
    var mt = title.match(/^(.{2,120}?)\s*[—–]{2,}\s*(.{2,120})$/);
    if (mt) { title = mt[1]; sub = mt[2]; }
    out.push("<h1>" + escHtml(title || "（未命名稿件）") + (sub ? ('<span class="sub">' + escHtml(sub) + "</span>") : "") + "</h1>");

    // 作者 · 发布时间 · 更新 · 分类
    var by = [];
    by.push("作者：" + escHtml(p.author_name || "网站收录"));
    var pub = p.published_at || p.created_at;
    if (pub) by.push("发布时间：" + escHtml(fmtTime(pub)));
    if (p.updated_at && pub) {
      var dU = new Date(p.updated_at).getTime() - new Date(pub).getTime();
      if (dU > 3600 * 1000) by.push("更新于：" + escHtml(fmtTime(p.updated_at)));
    }
    if (p.category) by.push(escHtml(p.category));
    out.push('<div class="pp-byline">' + by.join('<span class="dot">·</span>') + "</div>");

    var body = stripLeadingTitle(p.content, p.title);
    var hasInlineAbs = /(^|\n)\s*(?:【\s*(?:摘\s*要|内容摘\s*要)\s*】|(?:摘\s*要|内容摘\s*要)\s*[:：]|abstract\s*[:：])/i.test(body);
    var summary = String(p.summary || "").trim();
    if (summary && !hasInlineAbs) out.push('<div class="pp-abs"><b>摘　要</b><p>' + inlineMd(escHtml(summary)) + "</p></div>");
    var hasInlineKey = /(^|\n)\s*(?:【\s*关\s*键\s*[词字]\s*】|关\s*键\s*[词字]\s*[:：]|key\s*words?\s*[:：])/i.test(body);
    var kw = normalizeKeywords(p.keywords);
    if (kw && !hasInlineKey) out.push('<p class="pp-meta"><b>关键词：</b>' + escHtml(kw) + "</p>");

    var bodyHtml = body ? paperBodyHtml(body, { withTitle: false }) : "";
    if (bodyHtml) out.push(bodyHtml);

    var refs = String(p.refs || "").trim();
    if (refs) {
      out.push("<h2>参考文献</h2>");
      out.push(refs.split(/\n+/).map(function (l) { return '<p class="pp-ref">' + inlineMd(escHtml(l.trim())) + "</p>"; }).join(""));
    }
    var pd = String(p.project_desc || "").trim();
    if (pd) out.push("<h2>项目说明</h2>" + pd.split(/\n+/).map(function (l) { return "<p>" + inlineMd(escHtml(l.trim())) + "</p>"; }).join(""));
    var rm = String(p.remarks || "").trim();
    if (rm) out.push("<h2>备注</h2>" + rm.split(/\n+/).map(function (l) { return "<p>" + inlineMd(escHtml(l.trim())) + "</p>"; }).join(""));
    return out.join("\n");
  }

  /* ---------------- 阅读 / 预览器 ---------------- */
  var READER_BG_KEY = "cl_reader_bg";
  var READER_FS_KEY = "cl_reader_fs";
  function readerBg() { try { return localStorage.getItem(READER_BG_KEY) || "bg-white"; } catch (e) { return "bg-white"; } }
  function readerFs() { var k = parseFloat(localStorage.getItem(READER_FS_KEY) || "1"); return (isNaN(k) || k < 0.85 || k > 1.4) ? 1 : k; }

  function openReader(p) {
    p = p || {};
    var fsK = readerFs();
    var mask = document.createElement("div"); mask.className = "reader-mask";
    var box = document.createElement("div"); box.className = "reader";
    var bar = document.createElement("div"); bar.className = "reader-bar";
    var h = document.createElement("h3"); h.textContent = "阅读 · " + (p.title || "论文");
    var strip = document.createElement("div"); strip.className = "theme-strip";
    var label = document.createElement("span"); label.textContent = "底色";
    strip.appendChild(label);
    var body = document.createElement("div");
    function paint() { body.className = "reader-body " + currentBg + " paper"; applyFs(); }
    var currentBg = readerBg();
    [["bg-white", "#ffffff", "白"], ["bg-warm", "#fdf9ef", "米"], ["bg-green", "#eef6ef", "绿"]].forEach(function (t) {
      var b = document.createElement("button"); b.type = "button"; b.title = t[2];
      b.style.background = t[1]; b.setAttribute("data-bg", t[0]);
      if (t[0] === currentBg) b.classList.add("on");
      b.addEventListener("click", function () {
        box.querySelectorAll("[data-bg]").forEach(function (x) { x.classList.remove("on"); });
        b.classList.add("on");
        currentBg = t[0];
        paint();
        try { localStorage.setItem(READER_BG_KEY, t[0]); } catch (e) {}
      });
      strip.appendChild(b);
    });
    var fsGroup = document.createElement("div"); fsGroup.className = "reader-fs";
    var fsMinus = document.createElement("button"); fsMinus.type = "button"; fsMinus.textContent = "A−"; fsMinus.title = "缩小字号";
    var fsVal = document.createElement("span"); fsVal.className = "fs-val";
    var fsPlus = document.createElement("button"); fsPlus.type = "button"; fsPlus.textContent = "A＋"; fsPlus.title = "放大字号";
    fsGroup.appendChild(fsMinus); fsGroup.appendChild(fsVal); fsGroup.appendChild(fsPlus);
    function applyFs() { body.style.fontSize = (15.5 * fsK).toFixed(1) + "px"; fsVal.textContent = Math.round(fsK * 100) + "%"; }
    function stepFs(d) { fsK = Math.min(1.4, Math.max(0.85, Math.round((fsK + d) * 20) / 20)); applyFs(); try { localStorage.setItem(READER_FS_KEY, String(fsK)); } catch (e) {} }
    fsMinus.addEventListener("click", function () { stepFs(-0.05); });
    fsPlus.addEventListener("click", function () { stepFs(0.05); });
    var fullBtn = document.createElement("button"); fullBtn.type = "button"; fullBtn.className = "reader-full-btn"; fullBtn.title = "全屏阅读"; fullBtn.textContent = "⛶";
    fullBtn.addEventListener("click", function () {
      var full = box.classList.toggle("full");
      mask.classList.toggle("fullpad", full);
      fullBtn.textContent = full ? "✕" : "⛶";
      fullBtn.title = full ? "退出全屏" : "全屏阅读";
    });
    var x = document.createElement("button"); x.className = "reader-x"; x.type = "button"; x.textContent = "✕"; x.title = "关闭（Esc）";
    bar.appendChild(h); bar.appendChild(strip); bar.appendChild(fsGroup); bar.appendChild(fullBtn); bar.appendChild(x);
    paint();
    body.innerHTML = renderDoc(p) || "（这篇稿件只有摘要，没有正文）";
    box.appendChild(bar); box.appendChild(body);
    if (p.url) {
      var tip = document.createElement("div"); tip.className = "reader-tip";
      var a = document.createElement("a"); a.href = p.url; a.target = "_blank"; a.rel = "noopener noreferrer"; a.textContent = "打开原文 ↗";
      tip.appendChild(a);
      box.appendChild(tip);
    }
    mask.appendChild(box);
    function close() { if (mask.parentNode) document.body.removeChild(mask); document.removeEventListener("keydown", onKey); }
    function onKey(e) { if (e.key === "Escape") close(); }
    x.addEventListener("click", close);
    mask.addEventListener("click", function (e) { if (e.target === mask) close(); });
    document.addEventListener("keydown", onKey);
    document.body.appendChild(mask);
    body.scrollTop = 0;
  }

  /* ---------------- 自动取标题 / 摘要（轻量，供表单兜底） ---------------- */
  function autoTitle(text) {
    var lines = String(text || "").split(/\n/).map(function (x) { return x.trim(); }).filter(Boolean);
    if (!lines.length) return "";
    var first = lines[0].replace(/^#{1,6}\s*/, "").replace(/^【[^】]*】\s*/, "").trim();
    if (first.length > 60) first = first.slice(0, 60).replace(/[，,。.;；:：]$/, "");
    if (lines[1] && /^(——|—|--|－)/.test(lines[1]) && lines[1].length <= 60) {
      var sub = lines[1].replace(/^(——|—|--|－)\s*/, "").trim();
      if (sub) first = first + "——" + sub;
    }
    return first;
  }
  function autoSummary(text) {
    var d = parse(text);
    return d.summary || "";
  }

  /* ---------------- txt 文件读取（UTF-8 → GBK 自动兜底） ---------------- */
  function readTextFile(file) {
    return new Promise(function (resolve, reject) {
      var fr = new FileReader();
      fr.onload = function () {
        var buf = fr.result;
        var text = "";
        try { text = new TextDecoder("utf-8", { fatal: true }).decode(buf); }
        catch (e1) {
          try { text = new TextDecoder("gbk").decode(buf); }
          catch (e2) { text = new TextDecoder("utf-8").decode(buf); }
        }
        resolve(text);
      };
      fr.onerror = function () { reject(new Error("读取文件失败")); };
      fr.readAsArrayBuffer(file);
    });
  }

  global.CLPaper = {
    esc: esc, escHtml: escHtml, fmtTime: fmtTime, fmtDate: fmtDate,
    extractUrl: extractUrl, looksLikeUrlOnly: looksLikeUrlOnly,
    normalizeText: normalizeText, normalizeKeywords: normalizeKeywords, keywordsToArray: keywordsToArray,
    parse: parse, formatBody: formatBody, buildBlocks: buildBlocks, headingLevel: headingLevel,
    mdToHtml: mdToHtml, paperToHtml: paperToHtml, paperBodyHtml: paperBodyHtml,
    renderDoc: renderDoc, openReader: openReader,
    autoTitle: autoTitle, autoSummary: autoSummary, readTextFile: readTextFile
  };
})(typeof window !== "undefined" ? window : globalThis);
