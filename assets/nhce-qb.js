/* =====================================================================
 * CreativeLearner · 新视野 QB 精练引擎（nhce-qb.js）
 * 依赖：window.NHCE_QB（同目录 qb-data.js）
 * 能力：选单元/板块 → 逐题作答 → 提交判分（客观题自动 / 主观题对照自评）
 *       → 复盘讲解（答案 · 译文 · 提示 · 原文）；朗读：音色 / 语速 / 连读 / 原文
 * ===================================================================== */
(function () {
  'use strict';
  var DATA = window.NHCE_QB;
  if (!DATA || !DATA.units) { console.error('NHCE_QB 数据缺失：请确认同目录 qb-data.js 已加载'); return; }

  var KEY = DATA.key;
  var LS_PROG = 'nhceqb:prog:' + KEY;
  var LS_PREF = 'nhceqb:prefs';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function normA(s) {
    return String(s == null ? '' : s).toLowerCase().replace(/[’‘`]/g, "'")
      .replace(/[^a-z0-9\u4e00-\u9fa5']+/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function loadLS(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v || d; } catch (e) { return d; } }
  function saveLS(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  var prefs = loadLS(LS_PREF, { voice: '', rate: 1, zh: true });
  var prog = loadLS(LS_PROG, { results: {} });

  var S = { unitIdx: 0, partKey: '', sets: [], answers: {}, graded: {}, selfEval: {}, view: 'answer', onlyWrong: false };

  /* ---------------- 查找 ---------------- */
  function unit() { return DATA.units[S.unitIdx]; }
  function findSetById(id) {
    var us = DATA.units;
    for (var i = 0; i < us.length; i++) for (var j = 0; j < us[i].sets.length; j++) if (us[i].sets[j].id === id) return us[i].sets[j];
    return null;
  }
  function unitOfSet(id) {
    for (var i = 0; i < DATA.units.length; i++) if (DATA.units[i].sets.some(function (s) { return s.id === id; })) return i;
    return -1;
  }
  function setHasGradable(set) {
    if (set.type === 'cloze') return (set.cloze && set.cloze.n > 0);
    return (set.items || []).some(function (it) { return it.mode === 'exact'; });
  }
  function countItems(set) {
    if (set.type === 'cloze') return set.cloze ? set.cloze.n : 0;
    return (set.items || []).length;
  }
  function kindLabel(set) {
    if (set.type === 'cloze') return '选词填空（自动判分）';
    var k = {}, has = function (t) { return (set.items || []).some(function (it) { return it.kind === t; }); };
    if (has('mc')) k.mc = 1; if (has('tf')) k.tf = 1; if (has('fill')) k.fill = 1;
    if (has('qa')) k.qa = 1; if (has('translate')) k.tr = 1; if (has('open')) k.oa = 1;
    var a = [];
    if (k.mc) a.push('单选'); if (k.tf) a.push('判断'); if (k.fill) a.push('填空');
    if (k.tr) a.push('翻译'); if (k.qa) a.push('问答'); if (k.oa) a.push('开放');
    return a.join(' / ') || '练习';
  }

  /* ---------------- 选择区 ---------------- */
  function renderPicker() {
    var box = $('#qbUnits');
    box.innerHTML = DATA.units.map(function (u, i) {
      return '<button class="qb-chip' + (i === S.unitIdx ? ' on' : '') + '" data-unit="' + i + '"><b>' + esc(u.unit) + '</b>' +
        '<small>' + esc(u.title_zh || u.title_en || '') + '</small></button>';
    }).join('');
    var u = unit();
    if (!S.partKey || !u.parts.some(function (p) { return p.key === S.partKey; })) S.partKey = u.parts.length ? u.parts[0].key : '';
    var pb = $('#qbParts');
    pb.innerHTML = u.parts.map(function (p) {
      var n = p.sets.reduce(function (a, id) { var s = findSetById(id); return a + (s ? countItems(s) : 0); }, 0);
      return '<button class="qb-chip' + (p.key === S.partKey ? ' on' : '') + '" data-part="' + esc(p.key) + '">' +
        '<b>' + esc(p.label) + '</b><small>' + esc(p.label_en || '') + ' · ' + n + ' 题</small></button>';
    }).join('');
    renderSetList();
  }

  function renderSetList() {
    var u = unit();
    var part = u.parts.filter(function (p) { return p.key === S.partKey; })[0];
    var box = $('#qbSetList');
    if (!part) { box.innerHTML = '<div class="qb-empty">本单元暂无练习</div>'; return; }
    var sets = part.sets.map(findSetById).filter(Boolean);
    var total = sets.reduce(function (a, s) { return a + countItems(s); }, 0);
    var html = '<div class="qb-row"><span class="qb-muted">本板块共 <b>' + sets.length + '</b> 组 · <b>' + total + '</b> 题</span>' +
      '<button class="qb-btn primary" data-startall="1">▶ 一次练本板块全部（' + sets.length + ' 组）</button></div>';
    sets.forEach(function (s, i) {
      var r = prog.results[s.id];
      var last = r ? ('上次 ' + r.got + '/' + r.total + '（' + r.pct + '%）') : '尚未练习';
      html += '<div class="qb-setcard"><div class="no">' + (i + 1) + '</div>' +
        '<div class="t"><b>' + esc(s.title || s.part_label) + '</b>' + (s.title_zh && s.title_zh !== s.title ? '<em>' + esc(s.title_zh) + '</em>' : '') +
        '<small>' + countItems(s) + ' 题 · ' + esc(kindLabel(s)) + ' · ' + last + '</small></div>' +
        '<button class="qb-btn" data-start="' + esc(s.id) + '">▶ 精练</button></div>';
    });
    box.innerHTML = html;
  }

  function startPaper(ids) {
    S.sets = ids.map(findSetById).filter(Boolean);
    if (!S.sets.length) return;
    S.answers = {}; S.graded = {}; S.selfEval = {}; S.view = 'answer'; S.onlyWrong = false;
    $('#qbPicker').hidden = true;
    $('#qbDrill').hidden = false;
    renderBar();
    renderPaper();
    window.scrollTo({ top: 0 });
  }

  function backToPicker() {
    stopSpeak();
    $('#qbDrill').hidden = true;
    $('#qbPicker').hidden = false;
    renderPicker();
    window.scrollTo({ top: 0 });
  }

  /* ---------------- 工具条 ---------------- */
  function renderBar() {
    var u = unit();
    var part = u.parts.filter(function (p) { return p.key === S.partKey; })[0];
    var title = S.sets.length === 1 ? (S.sets[0].title || S.sets[0].part_label) : (part ? part.label : '本套练习');
    var sub = u.unit + ' · ' + (u.title_zh || '') + (S.sets.length > 1 ? ' · ' + S.sets.length + ' 组' : '');
    $('#qbBarTitle').innerHTML = esc(title) + '<small>' + esc(sub) + '</small>';
    var anyGraded = S.sets.some(function (s) { return !!S.graded[s.id]; });
    $('#qbBtnAns').classList.toggle('on', S.view === 'answer');
    $('#qbBtnRev').classList.toggle('on', S.view === 'review');
    $('#qbBtnRev').disabled = !anyGraded;
    $('#qbBtnZh').classList.toggle('on', !!prefs.zh);
    $('#qbBtnZh').textContent = prefs.zh ? '中英对照' : '仅英文';
    $('#qbBtnSubmitAll').disabled = (S.view === 'review');
  }

  function renderPaper() {
    var u = unit();
    var wrap = $('#qbPaper');
    if (S.view === 'review') {
      var sub = S.sets.filter(function (s) { return !!S.graded[s.id]; });
      var row = '<div class="qb-row" style="padding:0 4px">' +
        '<button class="qb-tgl' + (S.onlyWrong ? ' on' : '') + '" data-act="onlywrong">只看错题</button>' +
        '<button class="qb-btn primary" data-act="redo-wrong">↺ 重做错题</button>' +
        '<span class="qb-muted">复盘模式：逐题对照正确答案 · 译文 · 提示；已提交 ' + sub.length + '/' + S.sets.length + ' 组</span></div>';
      wrap.innerHTML = row + S.sets.map(function (s, i) { return reviewSetHtml(s, i); }).join('');
      renderBar();
      return;
    }
    wrap.innerHTML = S.sets.map(function (s, i) { return setHtml(s, i); }).join('');
    renderBar();
  }

  /* ---------------- 套题 HTML ---------------- */
  function qPlain(s) {
    return esc(s == null ? '' : s).replace(/\[\[(.+?)\]\]/g, '<u>$1</u>').replace(/_{3,}/g, '<span class="bl"></span>').replace(/\n/g, '<br>');
  }

  function scriptHtml(set) {
    var u = unit();
    var key = set.scriptKey || set.part;
    if (set.type === 'cloze') return '';
    if (DATA.kind === 'ls') {
      var paras = (u.texts || {})[key];
      if (!paras || !paras.length) return '';
      return paras.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('');
    }
    var ref = set.textRef || 'A';
    var arr = (u.texts || {})[ref] || [];
    if (!arr.length) return '';
    return arr.map(function (p, i) { return '<p>' + esc(p) + '</p>'; }).join('');
  }

  function setMetaText(set) { return countItems(set) + ' 题 · ' + kindLabel(set); }

  function setHtml(set, idx) {
    var g = S.graded[set.id];
    var hasScript = !!scriptHtml(set);
    var body = '';
    if (set.type === 'cloze') body = clozeHtml(set, g);
    else body = '<ol class="qb-items">' + (set.items || []).map(function (it, i) { return itemHtml(set, it, i, g); }).join('') + '</ol>';
    var foot = '<div class="qb-set-foot">' +
      (g ? '<span class="score">' + scoreText(g) + '</span>' : '') +
      '<button class="qb-btn primary" data-act="submit" data-set="' + esc(set.id) + '"' + (g ? ' disabled' : '') + '>✅ 提交本组并判分</button>' +
      '<button class="qb-btn" data-act="redo" data-set="' + esc(set.id) + '">↺ 重做本组</button>' +
      '<button class="qb-btn ghost" data-act="readset" data-set="' + esc(set.id) + '">🔊 朗读本组题干</button>' +
      (hasScript ? '<button class="qb-btn ghost" data-act="script" data-set="' + esc(set.id) + '">👁 查看原文</button>' : '') +
      (hasScript ? '<button class="qb-btn ghost" data-act="readscript" data-set="' + esc(set.id) + '">▶ 朗读原文</button>' : '') +
      '</div>';
    return '<section class="qb-set" data-set="' + esc(set.id) + '" id="set-' + esc(set.id) + '">' +
      '<div class="qb-set-head"><div class="no">' + (idx + 1) + '</div>' +
      '<div><h3>' + esc(set.title || set.part_label || '练习') + (set.title_zh && set.title_zh !== set.title ? '<em>' + esc(set.title_zh) + '</em>' : '') + '</h3>' +
      '<div class="sub">' + esc(setMetaText(set)) + '</div></div>' +
      '</div>' +
      (set.instr ? '<div class="qb-instr">' + esc(set.instr) + (set.instr_zh ? '<span class="zh">' + esc(set.instr_zh) + '</span>' : '') + '</div>' : '') +
      (hasScript ? '<div class="qb-script" hidden>' + scriptHtml(set) + '</div>' : '') +
      body + foot + '</section>';
  }

  function scoreText(g) {
    var t = '客观题 ' + g.objGot + '/' + g.objTotal;
    if (g.objTotal) t += '（' + Math.round(g.objGot / g.objTotal * 100) + '%）';
    if (g.subjN) t += ' · 主观/开放 ' + g.subjN + ' 题';
    return t;
  }

  /* 单题 */
  function itemHtml(set, it, i, g) {
    var key = set.id + '#' + i;
    var ans = S.answers[key];
    var gi = g && g.items ? g.items[i] : null;
    var locked = !!g;
    var q = it.q == null ? '' : String(it.q);
    var head = '<div class="qb-q"><span class="n">' + (i + 1) + '</span><span class="qt">' +
      (it.kind === 'fill' ? esc(q.split(/_{3,}/)[0]) + '<span class="bl"></span>'.repeat(0) + '' : qPlain(q)) + '</span>' +
      '<button class="qb-spk" data-act="spk" data-set="' + esc(set.id) + '" data-i="' + i + '" title="朗读本题">🔊</button></div>';

    var zh = it.zh ? '<div class="qb-qzh">' + esc(it.zh) + '</div>' : '';
    var hint = it.hint ? '<div class="qb-hint">提示：' + esc(it.hint) + '</div>' : '';
    var widget = '';

    if (it.kind === 'mc') {
      widget = '<div class="qb-opts">' + (it.opts || []).map(function (o) {
        var cls = 'qb-opt';
        if (ans === o.k) cls += ' sel';
        if (gi && it.a) { if (o.k === it.a) cls += ' ok'; else if (ans === o.k) cls += ' bad'; }
        return '<button class="' + cls + '" data-act="opt" data-kind="mc" data-set="' + esc(set.id) + '" data-i="' + i + '" data-k="' + esc(o.k) + '"' + (locked ? ' disabled' : '') + '>' +
          '<b class="k">' + esc(o.k) + '</b><span class="en">' + esc(o.en) + '</span>' + (o.zh ? '<span class="zh">' + esc(o.zh) + '</span>' : '') + '</button>';
      }).join('') + '</div>';
    } else if (it.kind === 'tf') {
      widget = '<div class="qb-tfrow">' + [['T', '正确 True'], ['F', '错误 False']].map(function (p) {
        var k = p[0], cls = 'qb-opt';
        if (ans === k) cls += ' sel';
        if (gi && it.a) { if (k === it.a) cls += ' ok'; else if (ans === k) cls += ' bad'; }
        return '<button class="' + cls + '" data-act="opt" data-kind="tf" data-set="' + esc(set.id) + '" data-i="' + i + '" data-k="' + k + '"' + (locked ? ' disabled' : '') + '>' +
          '<b class="k">' + k + '</b><span class="en">' + esc(p[1]) + '</span></button>';
      }).join('') + '</div>';
    } else if (it.kind === 'fill') {
      var parts = q.split(/_{3,}/);
      var v = Array.isArray(ans) ? ans : [];
      var fh = '';
      parts.forEach(function (p, k) {
        fh += esc(p).replace(/\[\[(.+?)\]\]/g, '<u>$1</u>');
        if (k < parts.length - 1) {
          var cls = 'qb-blank';
          if (gi && gi.parts && gi.parts[k]) cls += gi.parts[k].ok ? ' ok' : ' bad';
          fh += '<input class="' + cls + '" data-act="blank" data-set="' + esc(set.id) + '" data-i="' + i + '" data-b="' + k + '" value="' + esc(v[k] || '') + '"' + (locked ? ' disabled' : '') +
            ' autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="' + (k + 1) + '">';
        }
      });
      // 填空：序号 + 题干与输入框同行排版，不再单独显示重复题干
      head = '';
      widget = '<div class="qb-filltext"><span class="n">' + (i + 1) + '</span> <span class="ft">' + fh + '</span>' +
        '<button class="qb-spk" data-act="spk" data-set="' + esc(set.id) + '" data-i="' + i + '" title="朗读本题">🔊</button></div>';
    } else { /* qa / translate / open */
      var cls2 = 'qb-sa';
      widget = '<textarea class="' + cls2 + '" data-act="sa" data-set="' + esc(set.id) + '" data-i="' + i + '"' + (locked ? ' readonly' : '') +
        ' placeholder="' + (it.kind === 'translate' ? '写出你的英文译文…' : (it.kind === 'open' ? '写下你的想法（开放题）…' : '用英文写出你的答案…')) + '">' + esc(ans || '') + '</textarea>';
    }

    return '<li class="qb-item" data-i="' + i + '" data-kind="' + esc(it.kind || '') + '">' + head + widget + zh + hint +
      anaHtml(set, it, i, gi) + '</li>';
  }

  function anaHtml(set, it, i, gi) {
    if (!gi) return '';
    var key = set.id + '#' + i;
    var cls = gi.subjective ? 'subj' : (gi.gradable ? (gi.got === gi.total ? 'good' : 'bad') : 'none');
    var res, rcls;
    if (gi.subjective) { res = '✎ 主观题 · 对照参考答案自评'; rcls = 'subj'; }
    else if (!gi.gradable) { res = '— 本题暂无标准答案（不计分）'; rcls = 'none'; }
    else if (gi.got === gi.total) { res = '✔ 回答正确'; rcls = 'ok'; }
    else if (gi.got > 0) { res = '✘ 部分正确（' + gi.got + '/' + gi.total + '）'; rcls = 'bad'; }
    else { res = '✘ 回答错误'; rcls = 'bad'; }

    var ansBox = answerHtml(set, it, gi);
    var hint = it.hint ? '<div class="hint">💡 ' + esc(it.hint) + '</div>' : '';
    var self = '';
    if (gi.subjective) {
      var ev = S.selfEval[key];
      self = '<div class="qb-self"><span>自评：</span>' +
        '<button data-act="self" data-set="' + esc(set.id) + '" data-i="' + i + '" data-v="1" class="' + (ev === true ? 'on' : '') + '">✓ 我答对了</button>' +
        '<button data-act="self" data-set="' + esc(set.id) + '" data-i="' + i + '" data-v="0" class="' + (ev === false ? 'on' : '') + '">✗ 还要再练</button></div>';
    }
    return '<div class="qb-ana show ' + cls + '"><div class="qb-res ' + rcls + '">' + res + '</div>' + ansBox + hint + self + '</div>';
  }

  function answerHtml(set, it, gi) {
    var h = '';
    if (it.kind === 'mc' || it.kind === 'tf') {
      if (!it.a) return '<div class="qb-ansbox"><b>说明：</b>本题暂无标准答案，作答后可按原文核对。</div>';
      if (it.kind === 'mc') {
        var o = (it.opts || []).filter(function (x) { return x.k === it.a; })[0] || { k: it.a, en: '', zh: '' };
        h += '<div class="qb-ansbox"><b>正确答案：</b><span class="en">' + esc(o.k + '. ' + o.en) + '</span>' +
          (o.zh ? '<div class="zh">' + esc(o.zh) + '</div>' : '') + '</div>';
      } else {
        h += '<div class="qb-ansbox"><b>正确答案：</b><span class="en">' + esc(it.a === 'T' ? 'True（正确）' : 'False（错误）') + '</span></div>';
      }
      if (it.az && !/^对应选项/.test(it.az)) h += '<div class="zh" style="font-size:12.5px;color:#5c7074">' + esc(it.az) + '</div>';
      return h;
    }
    if (it.kind === 'fill') {
      var parts = gi.parts || [];
      h += '<div class="qb-ansbox"><b>参考答案：</b>';
      if (!parts.length) {
        h += '<span class="en">' + esc((it.answers || []).join(' ／ ') || '（开放作答，无固定答案）') + '</span>';
      } else {
        parts.forEach(function (p, k) {
          h += '<div class="bl-line">第 ' + (k + 1) + ' 空：<span class="en">' + esc(p.right) + '</span>' +
            (p.ok ? ' <span style="color:#2e9e6b">✓</span>' : (p.given ? ' <span style="color:#d9534f">（你填：' + esc(p.given) + '）</span>' : '')) + '</div>';
        });
      }
      h += '</div>';
      if (it.az) h += '<div class="zh" style="font-size:12.5px;color:#5c7074">' + esc(it.az) + '</div>';
      return h;
    }
    if (it.kind === 'translate' || it.kind === 'qa') {
      h += '<div class="qb-ansbox"><b>参考答案：</b><span class="en">' + esc(it.a || '') + '</span></div>';
      if (it.az) h += '<div class="zh" style="font-size:12.5px;color:#5c7074">' + esc(it.az) + '</div>';
      return h;
    }
    /* open */
    if (it.az) h += '<div class="qb-ansbox"><b>参考要点：</b><span>' + esc(it.az) + '</span></div>';
    else h += '<div class="qb-ansbox"><b>说明：</b>开放题，无唯一答案，可结合小组讨论作答。</div>';
    return h;
  }

  /* ---------- 选词填空（cloze） ---------- */
  function clozeHtml(set, g) {
    var cz = set.cloze || {};
    var passage = String(cz.passage || '');
    var bank = cz.bank || [];
    var answers = cz.answers || [];
    var ans = Array.isArray(S.answers[set.id]) ? S.answers[set.id] : [];
    var gi = g ? g.items : null;
    var parts = passage.split(/\{\{(\d+)\}\}/);
    var html = '';
    var opts = '<option value="">— 选择 —</option>' + bank.map(function (b) {
      var m = String(b).match(/^\s*([A-Z])\s+(.+)$/);
      var k = m ? m[1] : b, w = m ? m[2] : '';
      return '<option value="' + esc(k) + '">' + esc(k + ' ' + w) + '</option>';
    }).join('');
    for (var i = 0; i < parts.length; i++) {
      if (i % 2 === 0) html += esc(parts[i]);
      else {
        var n = parseInt(parts[i], 10) - 1;
        var sel = ans[n] || '';
        var cls = '';
        if (gi && gi.parts && gi.parts[n]) cls = gi.parts[n].ok ? ' ok' : ' bad';
        html += '<select class="' + cls + '" data-act="clz" data-set="' + esc(set.id) + '" data-b="' + n + '"' + (g ? ' disabled' : '') + '>' +
          opts.replace('value="' + esc(sel) + '"', 'value="' + esc(sel) + '" selected') + '</select>';
      }
    }
    var bankHtml = '<div class="qb-bank">' + bank.map(function (b) { return '<span>' + esc(b) + '</span>'; }).join('') + '</div>';
    var ana = '';
    if (g) {
      var box = '';
      for (var k = 0; k < answers.length; k++) {
        var p = gi.parts && gi.parts[k];
        box += '<div class="bl-line">第 ' + (k + 1) + ' 空：<span class="en">' + esc(answers[k]) + '</span>' +
          (p && p.ok ? ' <span style="color:#2e9e6b">✓</span>' : (p && p.given ? ' <span style="color:#d9534f">（你选：' + esc(p.given) + '）</span>' : '')) + '</div>';
      }
      var good = gi.got === gi.total;
      ana = '<div class="qb-ana show ' + (good ? 'good' : 'bad') + '" style="margin-left:0">' +
        '<div class="qb-res ' + (good ? 'ok' : 'bad') + '">' + (good ? '✔ 全部正确' : '✘ 答对 ' + gi.got + '/' + gi.total) + '</div>' +
        '<div class="qb-ansbox"><b>参考答案：</b>' + box + '</div></div>';
    }
    return '<div class="qb-cz" style="margin-left:16px;margin-right:16px">' + html + '</div>' + bankHtml + ana;
  }

  /* ---------------- 判分 ---------------- */
  function gradeItem(it, v, gi_set) {
    if (it.kind === 'mc' || it.kind === 'tf') {
      if (!it.a) return { gradable: false, got: 0, total: 0 };
      var ok = String(v || '').toUpperCase() === it.a;
      return { gradable: true, got: ok ? 1 : 0, total: 1 };
    }
    if (it.kind === 'fill') {
      var parts = String(it.q || '').split(/_{3,}/).length - 1;
      if (!parts || parts < 1) parts = it.blanks || 1;
      if (it.mode !== 'exact' || !it.answers || !it.answers.length) {
        // 无标准答案（开放填空）→ 不计分
        return { gradable: false, got: 0, total: 0, subjective: false };
      }
      var arr = Array.isArray(v) ? v : [];
      var out = [], got = 0;
      for (var i = 0; i < parts; i++) {
        var alts = parts === 1 ? it.answers.slice() : [it.answers[i] || ''];
        var given = String(arr[i] || '');
        var g0 = normA(given);
        var okb = g0 && alts.some(function (a) { return normA(a) && normA(a) === g0; });
        if (okb) got++;
        out.push({ ok: !!okb, given: given, right: alts.join(' / ') });
      }
      return { gradable: true, got: got, total: parts, parts: out };
    }
    return { gradable: false, got: 0, total: 0, subjective: true };
  }

  function gradeCloze(set) {
    var cz = set.cloze || {};
    var ans = Array.isArray(S.answers[set.id]) ? S.answers[set.id] : [];
    var out = [], got = 0, total = cz.n || (cz.answers || []).length;
    for (var i = 0; i < total; i++) {
      var right = String((cz.answers || [])[i] || '').trim().toUpperCase();
      var given = String(ans[i] || '').trim().toUpperCase();
      var ok = right && given === right;
      if (ok) got++;
      out.push({ ok: !!ok, given: given, right: right });
    }
    return { gradable: true, got: got, total: total, parts: out };
  }

  function gradeSet(setId) {
    var set = findSetById(setId);
    if (!set) return;
    var g = { items: {}, objGot: 0, objTotal: 0, subjN: 0, ts: Date.now() };
    if (set.type === 'cloze') {
      g.items = gradeCloze(set);
      g.objGot = g.items.got; g.objTotal = g.items.total;
    } else {
      (set.items || []).forEach(function (it, i) {
        var r = gradeItem(it, S.answers[setId + '#' + i]);
        g.items[i] = r;
        if (r.gradable) { g.objGot += r.got; g.objTotal += r.total; }
        else if (r.subjective) g.subjN++;
      });
    }
    g.pct = g.objTotal ? Math.round(g.objGot / g.objTotal * 100) : 0;
    S.graded[setId] = g;
    var old = prog.results[setId];
    if (!old || g.pct >= old.pct) {
      prog.results[setId] = { got: g.objGot, total: g.objTotal, pct: g.pct, ts: Date.now() };
      saveLS(LS_PROG, prog);
    }
  }

  function submitAll() {
    S.sets.forEach(function (s) { if (!S.graded[s.id]) gradeSet(s.id); });
    S.view = 'answer';
    renderPaper();
    toast('已判分：' + S.sets.map(function (s) { var g = S.graded[s.id]; return g ? (g.objGot + '/' + g.objTotal) : ''; }).filter(Boolean).join(' · '));
  }

  function redoSet(setId) {
    var set = findSetById(setId);
    if (!set) return;
    delete S.graded[setId];
    (set.items || []).forEach(function (it, i) { delete S.answers[setId + '#' + i]; delete S.selfEval[setId + '#' + i]; });
    if (set.type === 'cloze') delete S.answers[setId];
    renderPaper();
  }

  function redoWrong() {
    S.sets.forEach(function (set) {
      var g = S.graded[set.id];
      if (!g) return;
      if (set.type === 'cloze') {
        (g.items.parts || []).forEach(function (p, i) {
          if (!p.ok) { var arr = S.answers[set.id] || []; arr[i] = ''; S.answers[set.id] = arr; }
        });
      } else {
        (set.items || []).forEach(function (it, i) {
          var r = g.items[i];
          if (!r || (r.gradable && r.got < r.total)) { delete S.answers[set.id + '#' + i]; }
        });
      }
      delete S.graded[set.id];
    });
    S.view = 'answer';
    renderPaper();
    window.scrollTo({ top: 0 });
  }

  /* ---------------- 复盘视图 ---------------- */
  function reviewSetHtml(set, idx) {
    var g = S.graded[set.id];
    if (!g) {
      return '<section class="qb-set" data-set="' + esc(set.id) + '"><div class="qb-set-head"><div class="no">' + (idx + 1) + '</div>' +
        '<div><h3>' + esc(set.title || set.part_label) + '</h3><div class="sub">尚未提交</div></div></div>' +
        '<div class="qb-empty">本组尚未提交判分，请先切回「📝 答题」完成作答并提交，再来看复盘。</div></section>';
    }
    var rows = '';
    if (set.type === 'cloze') {
      var cz = set.cloze || {};
      (g.items.parts || []).forEach(function (p, i) {
        if (S.onlyWrong && p.ok) return;
        rows += '<div class="qb-rev-item"><div class="qb-rev-q"><span class="rk' + (p.ok ? '' : ' bad') + '">' + (p.ok ? '✔' : '✘') + '</span>第 ' + (i + 1) + ' 空</div>' +
          '<div class="qb-rev-a"><b>正确答案：</b>' + esc(p.right) + (p.ok ? '' : ' · 你的选择：' + (p.given || '（未作答）')) + '</div></div>';
      });
      if (!rows) rows = '<div class="qb-empty">全部正确，没有错题 🎉</div>';
    } else {
      (set.items || []).forEach(function (it, i) {
        var r = g.items[i] || {};
        var wrong = r.gradable && r.got < r.total;
        if (S.onlyWrong && !wrong) return;
        var mark = r.subjective ? '✎' : (!r.gradable ? '·' : (wrong ? '✘' : '✔'));
        rows += '<div class="qb-rev-item"><div class="qb-rev-q"><span class="rk' + (wrong ? ' bad' : '') + '">' + mark + '</span>' + (i + 1) + '. ' + qPlain(it.q) + '</div>' +
          (it.zh ? '<div class="qb-rev-z">' + esc(it.zh) + '</div>' : '') +
          '<div class="qb-rev-a">' + answerHtml(set, it, r).replace(/^<div class="qb-ansbox">/, '<div class="qb-ansbox">') + '</div>' +
          (it.hint ? '<div class="qb-rev-z">💡 ' + esc(it.hint) + '</div>' : '') + '</div>';
      });
      if (!rows) rows = '<div class="qb-empty">本组没有错题 🎉 全部正确</div>';
    }
    return '<section class="qb-set" data-set="' + esc(set.id) + '"><div class="qb-set-head"><div class="no">' + (idx + 1) + '</div>' +
      '<div><h3>' + esc(set.title || set.part_label) + (set.title_zh && set.title_zh !== set.title ? '<em>' + esc(set.title_zh) + '</em>' : '') + '</h3>' +
      '<div class="sub">' + esc(scoreText(g)) + '</div></div></div>' +
      '<div style="padding:6px 16px 14px">' + rows + '</div></section>';
  }

  /* ---------------- 朗读（Web Speech） ---------------- */
  var TTS = { voices: [], q: [], i: -1, gen: 0, timer: null, playing: false, paused: false };

  function onlineRank(v) { return /online|natural|neural/i.test(v.name || '') ? 0 : 1; }
  function vkey(v) { return (v.name || '') + '|' + (v.lang || ''); }
  function loadVoices() {
    if (!('speechSynthesis' in window)) return;
    try { TTS.voices = speechSynthesis.getVoices() || []; } catch (e) { TTS.voices = []; }
    fillVoiceSelect();
  }
  function fillVoiceSelect() {
    var sel = $('#qbVoice'); if (!sel) return;
    var vs = TTS.voices || [];
    var en = vs.filter(function (v) { return /^en/i.test(v.lang || ''); })
      .sort(function (a, b) { return onlineRank(a) - onlineRank(b) || String(a.name).localeCompare(String(b.name)); });
    var zh = vs.filter(function (v) { return /^zh/i.test(v.lang || '') && !/-(hk|mo|tw)|hant/i.test(v.lang || ''); })
      .sort(function (a, b) { return onlineRank(a) - onlineRank(b) || String(a.name).localeCompare(String(b.name)); });
    var h = '<option value="">自动（推荐音色）</option>';
    if (en.length) h += '<optgroup label="英语音色">' + en.map(function (v) {
      return '<option value="' + esc(vkey(v)) + '">' + esc(v.name.replace(/\s*-\s*English.*$/, '')) + '（' + esc(v.lang) + (/online|natural/i.test(v.name) ? ' · 在线' : '') + '）</option>';
    }).join('') + '</optgroup>';
    if (zh.length) h += '<optgroup label="中文音色">' + zh.map(function (v) {
      return '<option value="' + esc(vkey(v)) + '">' + esc(v.name) + '（' + esc(v.lang) + '）</option>';
    }).join('') + '</optgroup>';
    sel.innerHTML = h;
    sel.value = prefs.voice || '';
    if (sel.value !== (prefs.voice || '')) sel.value = '';
  }
  function byName(list, names) {
    for (var i = 0; i < names.length; i++) for (var j = 0; j < list.length; j++) if (String(list[j].name || '').toLowerCase().indexOf(names[i]) >= 0) return list[j];
    return null;
  }
  function pickVoice(text) {
    var t = String(text || '');
    var zh = /[\u4e00-\u9fa5]/.test(t), en = /[A-Za-z]/.test(t);
    var pv = null;
    if (prefs.voice) { var arr = TTS.voices || []; for (var i = 0; i < arr.length; i++) if (vkey(arr[i]) === prefs.voice) { pv = arr[i]; break; } }
    if (pv) {
      if (zh && !en && /^zh/i.test(pv.lang || '')) return pv;
      if (!zh && /^en/i.test(pv.lang || '')) return pv;
    }
    var vs = TTS.voices || [];
    if (zh && en) { var m = vs.filter(function (v) { return /multilingual/i.test(v.name || ''); }).sort(function (a, b) { return onlineRank(a) - onlineRank(b); })[0]; if (m) return m; }
    if (zh) {
      var zs = vs.filter(function (v) { return /^zh-(cn|hans)/i.test(v.lang || '') || /^zh-cn/i.test(v.lang || ''); });
      return byName(zs, ['yunyang', 'yunjian', 'xiaoxiao', 'xiaoyi', 'yunxi']) || zs[0] || null;
    }
    var es = vs.filter(function (v) { return /^en/i.test(v.lang || ''); });
    var male = es.filter(function (v) { return onlineRank(v) === 0; });
    return byName(male, ['andrew', 'brian', 'guy', 'christopher', 'eric', 'roger', 'steffan', 'david', 'ryan']) ||
      byName(es, ['andrew', 'brian', 'guy', 'christopher', 'eric', 'roger', 'steffan', 'david', 'ryan', 'mark']) ||
      byName(es, ['ava', 'emma', 'aria', 'michelle', 'jenny', 'sonia']) ||
      es.sort(function (a, b) { return onlineRank(a) - onlineRank(b); })[0] || null;
  }
  function cleanForSpeech(s) {
    return String(s || '').replace(/\[\[(.+?)\]\]/g, '$1').replace(/_{3,}/g, ' blank ').replace(/\{\{\d+\}\}/g, ' blank ')
      .replace(/\s+/g, ' ').trim();
  }
  function chunks(text) {
    var s = cleanForSpeech(text);
    if (!s) return [];
    var parts = s.match(/[^.!?。！？]+[.!?。！？]+["'”’]?\s*|[^.!?。！？]+$/g) || [s];
    var out = [], buf = '';
    parts.forEach(function (p) {
      if ((buf + p).length > 170 && buf) { out.push(buf.trim()); buf = p; } else buf += p;
    });
    if (buf.trim()) out.push(buf.trim());
    return out;
  }
  function clearSpeakMark() { $$('.speaking').forEach(function (e) { e.classList.remove('speaking'); }); }
  function stopSpeak() {
    TTS.gen++; TTS.q = []; TTS.i = -1; TTS.playing = false; TTS.paused = false;
    if (TTS.timer) { clearTimeout(TTS.timer); TTS.timer = null; }
    try { if ('speechSynthesis' in window) speechSynthesis.cancel(); } catch (e) {}
    clearSpeakMark();
  }
  function togglePause() {
    if (!('speechSynthesis' in window) || !TTS.playing) return;
    try {
      if (TTS.paused) { speechSynthesis.resume(); TTS.paused = false; } else { speechSynthesis.pause(); TTS.paused = true; }
    } catch (e) {}
    var b = $('#qbBtnPause'); if (b) b.textContent = TTS.paused ? '▶ 继续' : '⏸ 暂停';
  }
  function speakList(list) {
    if (!('speechSynthesis' in window)) { toast('当前浏览器不支持语音朗读，请用 Edge 打开'); return; }
    stopSpeak();
    var gen = ++TTS.gen;
    var q = [];
    list.forEach(function (it) {
      var cs = chunks(it.text);
      cs.forEach(function (c) { q.push({ t: c, el: it.el || null }); });
    });
    if (!q.length) { toast('没有可朗读的文本'); return; }
    TTS.q = q; TTS.i = -1; TTS.playing = true; TTS.paused = false;
    TTS.gen = gen;
    var b = $('#qbBtnPause'); if (b) b.textContent = '⏸ 暂停';
    advanceSpeech(gen);
  }
  function advanceSpeech(gen) {
    if (gen !== TTS.gen) return;
    if (TTS.timer) { clearTimeout(TTS.timer); TTS.timer = null; }
    TTS.i++;
    if (TTS.i >= TTS.q.length) { TTS.playing = false; clearSpeakMark(); return; }
    var job = TTS.q[TTS.i];
    clearSpeakMark();
    if (job.el) {
      job.el.classList.add('speaking');
      try { job.el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {}
    }
    var text = job.t;
    try {
      if (speechSynthesis.speaking || speechSynthesis.pending) { /* 不 cancel，保持队列连续 */ }
      if (speechSynthesis.paused) speechSynthesis.resume();
      var u = new SpeechSynthesisUtterance(text);
      var v = pickVoice(text);
      if (v) { u.voice = v; u.lang = v.lang || (/[\u4e00-\u9fa5]/.test(text) ? 'zh-CN' : 'en-US'); }
      else u.lang = /[\u4e00-\u9fa5]/.test(text) ? 'zh-CN' : 'en-US';
      u.rate = Math.max(0.5, Math.min(1.6, Number(prefs.rate) || 1));
      u.pitch = 1;
      var done = false;
      var next = function () { if (done) return; done = true; if (gen === TTS.gen) setTimeout(function () { advanceSpeech(gen); }, 50); };
      u.onend = next;
      u.onerror = function (ev) {
        var er = ev && ev.error;
        if (er === 'canceled' || er === 'interrupted') return;
        next();
      };
      speechSynthesis.speak(u);
      /* 在线神经音偶发不触发 onend：按字数估算超时兜底 */
      var est = Math.max(3500, text.length * 95 + 1500);
      TTS.timer = setTimeout(next, est);
    } catch (e) { TTS.playing = false; }
  }

  function speakItem(setId, i) {
    var set = findSetById(setId); if (!set) return;
    var it = set.items ? set.items[i] : null; if (!it) return;
    var el = $('.qb-set[data-set="' + cssEsc(setId) + '"] .qb-item[data-i="' + i + '"]');
    var txt = it.kind === 'fill' ? (it.q || '').replace(/_{3,}/g, ' blank ') : (it.q || '');
    speakList([{ text: txt, el: el }]);
  }
  function speakSet(setId) {
    var set = findSetById(setId); if (!set) return;
    var host = $('.qb-set[data-set="' + cssEsc(setId) + '"]');
    var list = [];
    if (set.type === 'cloze') { list.push({ text: (set.cloze.passage || '').replace(/\{\{\d+\}\}/g, ' blank '), el: host }); }
    else (set.items || []).forEach(function (it, i) {
      var el = host ? host.querySelector('.qb-item[data-i="' + i + '"]') : null;
      var t = it.kind === 'fill' ? (it.q || '').replace(/_{3,}/g, ' blank ') : (it.q || '');
      if (it.opts && it.opts.length && it.kind === 'mc') t += ' . ' + it.opts.map(function (o) { return o.k + '. ' + o.en; }).join(' ; ');
      if (t) list.push({ text: t, el: el });
    });
    speakList(list);
  }
  function speakScript(setId) {
    var set = findSetById(setId); if (!set) return;
    var host = $('.qb-set[data-set="' + cssEsc(setId) + '"]');
    var box = host && host.querySelector('.qb-script');
    if (!box) { toast('本组没有听力原文'); return; }
    box.hidden = false;
    var ps = $$('p', box);
    speakList(ps.map(function (p) { return { text: p.textContent, el: p }; }));
  }
  function speakPaper() {
    var list = [];
    S.sets.forEach(function (set) {
      var host = $('.qb-set[data-set="' + cssEsc(set.id) + '"]');
      if (!host) return;
      if (set.type === 'cloze') return;
      (set.items || []).forEach(function (it, i) {
        var el = host.querySelector('.qb-item[data-i="' + i + '"]');
        var t = it.kind === 'fill' ? (it.q || '').replace(/_{3,}/g, ' blank ') : (it.q || '');
        if (t) list.push({ text: t, el: el });
      });
    });
    speakList(list);
  }
  function cssEsc(s) { return String(s).replace(/["\\]/g, '\\$&'); }

  var toastTimer = null;
  function toast(msg) {
    var el = $('#qbToast'); if (!el) return;
    el.textContent = msg; el.classList.add('on');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { el.classList.remove('on'); }, 2200);
  }

  /* ---------------- 事件 ---------------- */
  function bind() {
    document.addEventListener('click', function (ev) {
      var t = ev.target.closest ? ev.target.closest('button') : null;
      if (!t) return;

      if (t.dataset.unit != null) { S.unitIdx = +t.dataset.unit; S.partKey = ''; renderPicker(); return; }
      if (t.dataset.part != null) { S.partKey = t.dataset.part; renderPicker(); return; }
      if (t.dataset.startall != null) {
        var u = unit(), p = u.parts.filter(function (x) { return x.key === S.partKey; })[0];
        startPaper(p ? p.sets.slice() : []);
        return;
      }
      if (t.dataset.start) { startPaper([t.dataset.start]); return; }

      var act = t.dataset.act;
      if (!act) return;
      if (act === 'opt') {
        var set = t.closest('.qb-set'); if (!set) return;
        var sid = t.closest('.qb-item') ? set.dataset.set : set.dataset.set;
        var i = t.dataset.i;
        S.answers[sid + '#' + i] = t.dataset.k;
        // 局部更新选项状态
        $$('.qb-opt', t.parentNode).forEach(function (b) { b.classList.toggle('sel', b === t); });
        return;
      }
      if (act === 'submit') { gradeSet(t.dataset.set); var y = window.scrollY; renderPaper(); window.scrollTo(0, y); toast('本组已判分'); return; }
      if (act === 'redo') { redoSet(t.dataset.set); return; }
      if (act === 'spk') { speakItem(t.dataset.set, +t.dataset.i); return; }
      if (act === 'readset') { speakSet(t.dataset.set); return; }
      if (act === 'readscript') { speakScript(t.dataset.set); return; }
      if (act === 'script') {
        var box = t.closest('.qb-set').querySelector('.qb-script');
        if (box) { box.hidden = !box.hidden; t.textContent = box.hidden ? '👁 查看原文' : '👁 收起原文'; }
        return;
      }
      if (act === 'self') {
        var key = t.dataset.set + '#' + t.dataset.i;
        S.selfEval[key] = t.dataset.v === '1';
        $$('.qb-self button', t.parentNode).forEach(function (b) { b.classList.toggle('on', b === t); });
        return;
      }
      if (act === 'redo-wrong') { redoWrong(); return; }
      if (act === 'onlywrong') { S.onlyWrong = !S.onlyWrong; renderPaper(); return; }
    });

    document.addEventListener('input', function (ev) {
      var el = ev.target;
      if (!el || !el.dataset || !el.dataset.act) return;
      var act = el.dataset.act;
      if (act === 'blank') {
        var key = el.dataset.set + '#' + el.dataset.i;
        var arr = Array.isArray(S.answers[key]) ? S.answers[key] : [];
        arr[+el.dataset.b] = el.value;
        S.answers[key] = arr;
      } else if (act === 'sa') {
        S.answers[el.dataset.set + '#' + el.dataset.i] = el.value;
      }
    });
    document.addEventListener('change', function (ev) {
      var el = ev.target;
      if (!el || !el.dataset || el.dataset.act !== 'clz') return;
      var sid = el.dataset.set;
      var arr = Array.isArray(S.answers[sid]) ? S.answers[sid] : [];
      arr[+el.dataset.b] = el.value;
      S.answers[sid] = arr;
    });

    /* 工具条按钮 */
    $('#qbBtnBack').onclick = backToPicker;
    $('#qbBtnAns').onclick = function () { S.view = 'answer'; renderPaper(); };
    $('#qbBtnRev').onclick = function () { S.view = 'review'; stopSpeak(); renderPaper(); window.scrollTo({ top: 0 }); };
    $('#qbBtnZh').onclick = function () { prefs.zh = !prefs.zh; saveLS(LS_PREF, prefs); document.body.classList.toggle('nozh', !prefs.zh); renderBar(); };
    $('#qbBtnRead').onclick = function () { speakPaper(); };
    $('#qbBtnPause').onclick = togglePause;
    $('#qbBtnStop').onclick = function () { stopSpeak(); var b = $('#qbBtnPause'); if (b) b.textContent = '⏸ 暂停'; };
    $('#qbBtnSubmitAll').onclick = submitAll;
    $('#qbBtnRedo').onclick = function () {
      S.sets.forEach(function (s) { redoSet(s.id); });
      S.view = 'answer'; renderPaper(); toast('已重做');
    };
    var vs = $('#qbVoice');
    if (vs) vs.onchange = function () { prefs.voice = vs.value; saveLS(LS_PREF, prefs); };
    var rt = $('#qbRate');
    if (rt) {
      rt.value = prefs.rate || 1;
      $('#qbRateVal').textContent = (Number(prefs.rate) || 1).toFixed(2) + '×';
      rt.oninput = function () {
        prefs.rate = +rt.value; saveLS(LS_PREF, prefs);
        $('#qbRateVal').textContent = (+rt.value).toFixed(2) + '×';
      };
    }
  }

  /* ---------------- 入口 / hash 路由 ---------------- */
  function routeFromHash() {
    var h = decodeURIComponent((location.hash || '').replace(/^#/, '')).trim();
    if (!h) return false;
    // ① 精确 set id
    var st = findSetById(h);
    if (st) {
      var ui = unitOfSet(h); if (ui < 0) return false;
      S.unitIdx = ui;
      S.partKey = st.part;
      startPaper([h]);
      return true;
    }
    // ② 前缀匹配（如 nhce_ls1_u4-further → 该板块全部 4 组）
    var hits = [];
    DATA.units.forEach(function (u, ui) {
      u.sets.forEach(function (s) { if (s.id.indexOf(h) === 0) hits.push({ ui: ui, s: s }); });
    });
    if (hits.length) {
      S.unitIdx = hits[0].ui;
      S.partKey = hits[0].s.part;
      startPaper(hits.map(function (x) { return x.s.id; }));
      return true;
    }
    // ③ 单元 id（读写册整单元）
    for (var i = 0; i < DATA.units.length; i++) {
      if (DATA.units[i].id === h || h.indexOf(DATA.units[i].id) === 0) {
        S.unitIdx = i;
        var all = [];
        DATA.units[i].sets.forEach(function (s) { all.push(s.id); });
        if (all.length) { S.partKey = DATA.units[i].sets[0].part; startPaper(all); return true; }
      }
    }
    return false;
  }

  function boot() {
    document.body.classList.toggle('nozh', !prefs.zh);
    bind();
    renderPicker();
    loadVoices();
    if ('speechSynthesis' in window) {
      try { speechSynthesis.onvoiceschanged = loadVoices; } catch (e) {}
      setTimeout(loadVoices, 500);
    }
    if (!routeFromHash()) { /* 默认停在选择区 */ }
    window.addEventListener('hashchange', function () {
      if (routeFromHash()) window.scrollTo({ top: 0 });
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
