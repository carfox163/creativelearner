/* ==================================================================
   新视野四册 · QB 交互引擎 v5（P0 结构地基 + P1 交互升级）
   本脚本追加在原 app.js 之后，以「函数覆盖 + 新 UI」方式接入，不改写原引擎。
   能力：
     S1 题型原子化（cloze/mcq/multi/banked/fill/words/wordbuild/expressions/spell/qa/translate）
     S2 按册子集数据（每册只内嵌本册题库）
     S3 分节：按题型小节切块，每节 ≤15 题；完形一整段为一节
     S4 空壳块已由构建层剔除
     S5 题干清洗（构建层完成）+ 「第 N 项」指令剥离展示
     I1 逐题即时反馈   I2 完形多空（一段多 input，可批改）
     I3 学情中心（错题本 / 收藏夹 / 成绩历史 / 总进度）
     I4 随机组卷（范围 × 题型 × 题量 × 选项乱序）
     I5 读题/读解析/逐空朗读    I6 搜索覆盖题库+原文
     I7 键盘快捷键 / aria-live / 打印样式
   ================================================================== */
(function(){
'use strict';
const ORIG = {
  renderUnit: window.renderUnit, renderSidebar: window.renderSidebar,
  qbItems: window.qbItems, qbScore: window.qbScore, qbSubmit: window.qbSubmit, qbRedo: window.qbRedo,
  qbInlineHtml: window.qbInlineHtml, qbRedraw: window.qbRedraw, qbQueue: window.qbQueue,
  qbExportPaper: window.qbExportPaper
};
if(!ORIG.renderUnit || !ORIG.qbInlineHtml){ console.warn('[v5] 原引擎未就绪'); return; }

/* ---------- 常量与小工具 ---------- */
const LABELS = {cloze:'完形填空', mcq:'单项选择', multi:'多项选择', banked:'选词填空', fill:'匹配填空',
  words:'词汇填空', wordbuild:'构词填空', expressions:'短语填空', spell:'拼写填空', qa:'课文问答', translate:'翻译', short:'简答'};
const AUTO_TYPES = ['mcq','multi','banked','fill','words','wordbuild','expressions','spell'];
const ALL_TYPES = ['mcq','multi','banked','cloze','fill','words','wordbuild','expressions','spell','translate','qa'];
const PAPER_TYPES = ['mcq','multi','banked','cloze','fill','words','wordbuild','expressions','spell'];
const FS = String.fromCharCode(13);
const MAXSEC = 15;
const ITEMS_CACHE = {};

function v4x(s){ return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function v5Label(it){
  if(it.t==='mcq'){ if(it.sub==='vocab') return '词汇选择'; if(it.sub==='listening') return '听力选择'; return '阅读理解'; }
  if(it.t==='translate') return it.sub==='para' ? '段落翻译' : '单句翻译';
  return LABELS[it.t] || qbLabel(it.type) || '练习';
}
function v5NormText(s){
  return String(s==null?'':s).toLowerCase().replace(/[\u2018\u2019]/g,"'").replace(/[\u201c\u201d]/g,'"')
    .replace(/\s+/g,' ').trim().replace(/^[\s.,;:!?'"]+|[\s.,;:!?'"]+$/g,'');
}
function v5Alts(ans){
  const raw = String(ans==null?'':ans).trim();
  const parts = raw.split(/\s*[\/｜|]\s*|\s*[;；]\s*|\s+or\s+/i).map(v5NormText).filter(Boolean);
  const out = parts.length ? parts : [v5NormText(raw)];
  const full = v5NormText(raw);
  if(full && out.indexOf(full)<0) out.unshift(full);
  // 形如 "a(n) xxx" → 去掉括号提示
  out.forEach((x,i)=>{ out[i]=x.replace(/\([^)]*\)/g,'').replace(/\s+/g,' ').trim(); });
  return out.filter(Boolean);
}
function v5Letters(s){
  const a = String(s==null?'':s).trim();
  if(/^\d+(\s*,\s*\d+)*$/.test(a)) return a.split(',').map(x=>LETTERS[+x]).filter(Boolean).join(',').toUpperCase();
  return a.split(',').map(x=>x.trim().toUpperCase()).filter(Boolean).sort().join(',');
}
function v5IsLetterType(it){ return it.t==='mcq' || it.t==='multi' || it.t==='banked'; }
function v5CheckItem(it, val){
  if(v5IsLetterType(it)) return !!val && qbNormAns(val)===qbNormAns(it.ans);
  const v = v5NormText(val);
  if(!v) return false;
  const alts = v5Alts(it.ans);
  return alts.indexOf(v)>=0;
}
function v5AnsShow(it){
  if(v5IsLetterType(it)){
    const ls = String(it.ans||'').split(',').filter(Boolean);
    return ls.map(L=>{ const i=LETTERS.indexOf(L); const o=(it.options||[])[i]; return L + (o!=null ? '. ' + String(o).replace(/^[A-O][\.、\)\s]+/,'') : ''); }).join(' ｜ ');
  }
  return String(it.ans||'');
}
function v5Say(t){ const el=document.getElementById('v5live'); if(el){ el.textContent=''; setTimeout(()=>{ el.textContent=t; },30); } }

/* ---------- 数据层：items / 分节 ---------- */
function v5RawItems(block){
  const out=[];
  (block.passages||[]).forEach((p,pi)=>(p.quiz||[]).forEach((q,qi)=>{
    let ansStr = String(q.ans==null?'':q.ans).trim();
    const t = q.t || q.type;
    if(t==='mcq' || t==='multi' || t==='banked') ansStr = v5Letters(q.ans);
    const obj = (t==='mcq'||t==='multi'||t==='banked') ? true : !!q.auto;
    const it = Object.assign({}, q, {
      t:t, sub:q.sub||'', pidx:pi, qidx:qi, ptitle:p.title||'', ptype:p.type, slide:q.slide||'',
      obj:obj, ans:ansStr,
      multi: t==='multi'
    });
    out.push(it);
  }));
  return out;
}
function v5Items(block){
  if(!block) return [];
  return v5RawItems(block);
}
function v5ItemsOf(b){
  if(!b) return [];
  if(!ITEMS_CACHE[b.id]) ITEMS_CACHE[b.id]=v5Items(b);
  return ITEMS_CACHE[b.id];
}
function v5ClzKey(it){ return (it.q||'').slice(0,60) + '|' + (it.q||'').length; }
/* 分节：每篇内按「连续同型」切节，普通题型单节 ≤15 题；完形按段落成节；「第 N 项」类题各自成节 */
function v5PassageSections(block, pi){
  const items = v5ItemsOf(block).filter(x=>x.pidx===pi).sort((a,b)=>a.qidx-b.qidx);
  const secs=[];
  let cur=null;
  items.forEach(it=>{
    let key, kind='items';
    if(it.t==='cloze'){ key='cz|'+v5ClzKey(it); kind='cloze'; }
    else if(/^第\s*\d+\s*项/.test(it.q||'') || (it.qinstr&&it.qinstr.length>8 && (it.q||'').length<=14)){ key='one|'+it.qidx; }
    else key = 'it|'+it.t+'|'+(it.sub||'')+'|'+(it.type||'');
    if(cur && cur.key===key && (kind==='cloze' || cur.items.length<MAXSEC)){ cur.items.push(it); return; }
    cur = {key:key, kind:kind, pi:pi, items:[it], idx:secs.length};
    secs.push(cur);
  });
  return secs;
}

/* ---------- 状态 ---------- */
function v5St(bid){
  const st = qbState(bid);
  if(!st.checked) st.checked={};
  if(!st.czck) st.czck={};
  if(!st.t0) st.t0=0;
  return st;
}
function v5ItemKey(bid,it){ return qbKey(bid,it.pidx,it.qidx); }
function v5OrigKey(bid,it){ return it.okey || qbKey(bid,it.pidx,it.qidx); }
function v5OrigBid(bid,it){ return it.obid || bid; }

/* ---------- 题面渲染 ---------- */
function v5FbHtml(it, ok, checked){
  const ansTxt = v5AnsShow(it);
  const ex = it.explain ? FS + v4x(it.explain) : '';
  const autoTag = it.exAuto ? '<span class="lv-note">（解析由系统按原文自动定位，仅供参考）</span>' : '';
  return `<div class="lv-exp v5-fb ${ok?'okf':'nof'}" role="status"><span class="lv-badge ${ok?'ok':'no'}">${ok?'✓ 回答正确':'✗ 回答错误'}</span>`+
    `<b>正确答案：${v4x(ansTxt)}</b>${ex ? FS + ex : ''}${it.explain?FS+autoTag:''}</div>`;
}
function v5QuestionHtml(bid, it, st){
  const k = v5ItemKey(bid,it);
  const sel = st.ans[k]||'';
  const submitted = !!st.submitted;
  const checked = submitted || !!st.checked[k];
  const teachOn = CLASSROOM.on && CLASSROOM.bid===bid && !submitted;
  const teachIdx = teachOn ? v5ItemsOf(qbBlockOf(bid)).findIndex(x=>x.pidx===it.pidx&&x.qidx===it.qidx) : -1;
  const isCur = teachOn && teachIdx===CLASSROOM.cur;
  let h = `<div class="lv-q v5-q${isCur?' teach-cur':''}${checked?' done':''}" data-quiz="${bid}-${it.pidx}-${it.qidx}" data-q="${v4x(k)}" data-t="${it.t}">
    <div class="qh"><span class="qn">${it.qidx+1}</span><span class="v5-stem"><span class="lv-qtag">${v4x(v5Label(it))}</span>${v4x(it.q)}</span>
      <span class="lv-qtools"><button class="lv-btn" data-qb="speak" data-text="${v4x(it.q)}" title="朗读题干">🔊 读题</button>
      <button class="lv-btn" data-qb="fav" data-k="${v4x(k)}" title="收藏本题">${IQ.fav[k]?'★':'☆'}</button></span></div>`;
  if(it.qinstr) h += `<div class="v5-qinstr">${v4x(it.qinstr)}</div>`;
  if(it.t==='mcq' || it.t==='multi' || it.t==='banked'){
    const picked = sel ? sel.split(',') : [];
    const rightList = String(it.ans||'').split(',').filter(Boolean);
    h += (it.options||[]).map((o,j)=>{
      const L = LETTERS[j]; let cls='lv-opt'+(picked.indexOf(L)>=0?' sel':'');
      if(checked && rightList.indexOf(L)>=0) cls+=' ok';
      else if(checked && picked.indexOf(L)>=0 && rightList.indexOf(L)<0) cls+=' no';
      return `<button class="${cls}" data-qb="v5pick" data-bid="${bid}" data-k="${v4x(k)}" data-l="${L}" data-t="${it.t}"><b>${L}.</b><span>${v4x(o)}</span></button>`;
    }).join('');
    if(it.multi) h += `<div class="lv-note" style="margin-top:4px">多选题：可点选多个选项，再次点击取消；选好后点「✓ 检查本题」。</div>`;
    if(it.multi && !checked) h += `<div class="lv-bar"><button class="lv-btn" data-qb="v5check" data-bid="${bid}" data-k="${v4x(k)}">✓ 检查本题</button></div>`;
    if(checked){
      const ok = v5CheckItem(it, sel);
      h += v5FbHtml(it, ok, checked) + `</div>`;
      return h;
    }
  } else if(it.t==='words' || it.t==='wordbuild' || it.t==='expressions' || it.t==='spell' || it.t==='fill'){
    // 题干内下划线 → 行内输入框；无下划线 → 题干后输入框
    const stem = String(it.q||'');
    let body;
    if(/_{3,}/.test(stem)){
      let first=true;
      body = v4x(stem).replace(/_{3,}/g, ()=>{
        if(first){ first=false; return `<input class="v5-in" data-qb="v5fill" data-bid="${bid}" data-k="${v4x(k)}" value="${v4x(sel)}" placeholder="在此填空" autocomplete="off" autocapitalize="off" spellcheck="false">`; }
        return '__________';
      });
    } else {
      body = v4x(stem) + `<div class="lv-bar"><input class="v5-in" data-qb="v5fill" data-bid="${bid}" data-k="${v4x(k)}" value="${v4x(sel)}" placeholder="在此作答（单词/字母）" autocomplete="off" autocapitalize="off" spellcheck="false"></div>`;
    }
    h += `<div class="v5-stem-line">${body}</div>`;
    if(checked){
      const ok = v5CheckItem(it, sel);
      h += v5FbHtml(it, ok, checked) + `</div>`;
      return h;
    }
    h += `<div class="lv-bar"><button class="lv-btn primary" data-qb="v5check" data-bid="${bid}" data-k="${v4x(k)}">✓ 检查本题</button><span class="lv-note">回车也可检查</span></div>`;
  } else {
    // 主观题：翻译 / 课文问答 / 简答
    h += `<textarea class="lv-subj" rows="${it.t==='translate'&&it.sub==='para'?4:2}" data-qb="v5type" data-bid="${bid}" data-k="${v4x(k)}" placeholder="${it.t==='translate'?'在此写出译文（提交后对照参考译文自评）':'在此作答（提交后对照参考答案自评）'}" ${submitted?'readonly':''}>${v4x(sel)}</textarea>`;
    if(submitted){
      h += `<div class="lv-exp"><b>官方参考答案：</b>${v4x(it.ans)}${it.explain?FS + v4x(it.explain):''}<div class="lv-mine"><b>我的作答：</b>${v4x(sel||'（未作答）')}</div></div>`;
      h += `<div class="lv-bar" style="margin-top:6px"><span class="lv-note">自评：</span>
        <button class="lv-btn ${st.selfGrade[k]==='ok'?'primary':''}" data-qb="selfgrade" data-bid="${bid}" data-k="${v4x(k)}" data-g="ok">✓ 已掌握</button>
        <button class="lv-btn ${st.selfGrade[k]==='part'?'warn':''}" data-qb="selfgrade" data-bid="${bid}" data-k="${v4x(k)}" data-g="part">△ 部分掌握</button>
        <button class="lv-btn ${st.selfGrade[k]==='no'?'warn':''}" data-qb="selfgrade" data-bid="${bid}" data-k="${v4x(k)}" data-g="no">✗ 需复习</button></div>`;
    } else h += `<div class="lv-note" style="margin-top:4px">写完后在本板块底部点「提交答案并判分」，即可对照参考答案并自评。</div>`;
  }
  if(teachOn && (CLASSROOM.revealMode==='all' || (CLASSROOM.revealMode==='one' && isCur))){
    h += `<div class="lv-exp teach-ans"><span class="lv-badge">🎓 教师讲解（不计入学生成绩）</span><b>官方答案：${v4x(v5AnsShow(it))}</b>${it.explain?FS+v4x(it.explain):''}</div>`;
  }
  return h + `</div>`;
}

/* ---------- 完形多空 ---------- */
function v5ClzRecords(bid, block, pi, sec, st){
  const recs={};
  sec.items.forEach(it=>{ recs[it.cloze_n]={it:it, k:v5ItemKey(bid,it)}; });
  return recs;
}
function v5ClozeHtml(bid, block, pi, sec, st){
  const items = sec.items.slice().sort((a,b)=>a.cloze_n-b.cloze_n);
  const para = items[0].q || '';
  const recs = v5ClzRecords(bid, block, pi, sec, st);
  const submitted = !!st.submitted;
  const re = /_{2,}\s*(\d+)\s*_{2,}/g;
  let html='', last=0, m, total=0, done=0, right=0, review=[];
  const nums = [];
  while((m = re.exec(para))!==null){
    html += v4x(para.slice(last, m.index));
    const n = +m[1]; const rec = recs[n]; total++; nums.push(n);
    if(rec){
      const val = st.ans[rec.k]||'';
      const ck = submitted || !!st.czck[rec.k];
      const ok = ck && v5CheckItem(rec.it, val);
      if(ck){ done++; if(ok) right++; }
      const cls = 'v5-cz' + (ck ? (ok?' ok':(val?' no':' miss')) : '');
      html += `<span class="v5-cz-w"><input class="${cls}" data-qb="v5cz" data-bid="${bid}" data-p="${pi}" data-n="${n}" data-k="${v4x(rec.k)}" value="${v4x(val)}" placeholder="${n}" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="第 ${n} 空" ${submitted?'readonly':''}><span class="v5-cz-n">${n}</span></span>`;
      if(ck) review.push({n:n, ok:ok, val:val, ans:rec.it.ans});
    } else {
      html += `<span class="v5-cz-w"><span class="v5-cz-blank" title="原题此空未给出标准答案，不计分">＿＿${n}＿＿</span></span>`;
    }
    last = m.index + m[0].length;
  }
  html += v4x(para.slice(last));
  let sum = `<div class="v5-cz-bar"><span class="lv-note">共 <b>${total}</b> 空${recs && Object.keys(recs).length<total?'（其中 '+(total-Object.keys(recs).length)+' 空原题未给答案）':''}${done?` · 已批改 ${done} 空 · 正确 <b>${right}</b>`:''}</span>`;
  if(!submitted) sum += `<button class="lv-btn primary" data-qb="czall" data-bid="${bid}" data-p="${pi}" data-cq="${v4x((para||'').slice(0,60))}">✓ 批改本段</button><span class="lv-note">也可每空回车即判</span>`;
  sum += `</div>`;
  let rev = '';
  if(review.length){
    const bad = review.filter(x=>!x.ok);
    rev = `<div class="v5-cz-rev">${review.map(x=>`<span class="v5-cztag ${x.ok?'ok':'no'}">${x.n}: ${v4x(x.val||'∅')}${x.ok?'':' → '+v4x(String(x.ans||''))}</span>`).join(' ')}</div>`;
    if(bad.length) rev += `<div class="lv-note">错空对照：${bad.map(x=>`第 ${x.n} 空应为「${v4x(String(x.ans||''))}」`).join('；')}</div>`;
  }
  let wb = '';
  if(total>=3){
    const words = [...new Set(items.map(it=>String(it.ans||'').trim()).filter(Boolean))];
    if(words.length>=3){
      const seed = bid+'-'+pi;
      const sh = words.map((w,i)=>({w:w, k:((i+1)*2654435761 + seed.split('').reduce((a,c)=>a*31+c.charCodeAt(0),7))%9973})).sort((a,b)=>a.k-b.k).map(x=>x.w);
      wb = `<div class="v5-wb"><span class="v5-wb-t">📎 词库（供参考，可能含需变形的词；点击填入下一个空）</span>${sh.map(w=>`<button class="v5-wb-w" data-qb="v5wb" data-w="${v4x(w)}">${v4x(w)}</button>`).join('')}</div>`;
    }
  }
  return `<div class="v5-cloze" data-cloze="${bid}-${pi}-${items[0].qidx}" data-cq="${v4x((para||'').slice(0,60))}">${wb}${html}${sum}${rev}</div>`;
}

/* ---------- 分节渲染 ---------- */
function v5SectionHtml(bid, block, pi, sec, st){
  const items = sec.items;
  const head = items[0];
  const p = (block.passages||[])[pi] || {};
  let title, instr;
  if(sec.kind==='cloze'){ title='完形填空（一段多空）'; instr = p.title || ''; }
  else { title = v5Label(head); instr = head.qinstr || ((/^第\s*\d+\s*项/.test(head.q||'')) ? p.title : '') || ''; }
  const n = items.length;
  const ck = items.filter(it=>st.submitted || (sec.kind==='cloze' ? st.czck[v5ItemKey(bid,it)] : st.checked[v5ItemKey(bid,it)])).length;
  const right = items.filter(it=>{ const k=v5ItemKey(bid,it); const done = st.submitted || (sec.kind==='cloze'?st.czck[k]:st.checked[k]); return done && v5CheckItem(it, st.ans[k]||''); }).length;
  const mins = Math.max(1, Math.round(n * (sec.kind==='cloze'?0.6:0.9)));
  const sid = pi + '-' + items[0].qidx;
  let h = `<div class="v5-sec" data-sid="${sid}" data-p="${pi}" data-q0="${items[0].qidx}">
    <div class="v5-sec-h"><span class="v5-sec-t">${v4x(title)}</span>
      <span class="v5-sec-m">${n} ${sec.kind==='cloze'?'空':'题'} · 约 ${mins} 分钟 · 批改 ${ck}/${n}${ck?` · 正确 ${right}`:''}</span></div>`;
  if(instr && instr.trim() !== String((block.passages||[])[pi] && (block.passages[pi].title||'')).trim()) h += `<div class="v5-instr">${v4x(instr)}</div>`;
  if(sec.kind==='cloze') h += v5ClozeHtml(bid, block, pi, sec, st);
  else h += items.map(it=>v5QuestionHtml(bid, it, st)).join('');
  return h + `</div>`;
}

/* ---------- 板块整体渲染 ---------- */
function v5BlockHtml(b){
  const st = v5St(b.id), items = v5ItemsOf(b), sc = v5Score(b);
  const passages = b.passages||[], hasMat = qbHasMaterial(b);
  const classOn = CLASSROOM.on && CLASSROOM.bid===b.id;
  const typeSeq = {};
  passages.forEach(p=>{ typeSeq[p.type]=(typeSeq[p.type]||0)+1; p._seq=typeSeq[p.type]; });
  const sections = passages.map((_,pi)=>v5PassageSections(b, pi));
  const nsec = sections.reduce((s,a)=>s+a.length, 0);
  let h = '<div class="qb-inline lv v5' + (classOn?' qb-classroom':'') + '" id="qb-'+b.id+'" data-bid="'+b.id+'">';
  h += qbBanner();
  h += `<div class="qb-head"><div class="lv-secrow"><h3 style="margin:0">📝 本板块交互练习 <span class="qb-pill">交互引擎 v5</span></h3>
      <span class="qb-count">${passages.length} 篇 · ${items.length} 题 · ${nsec} 小节 · 按教材原序</span></div>
    <div class="qb-param">逐题即时判分 · 完形一段多空 · 主观题对照自评 · 错题自动入错题本 · 学情中心可重练/组卷 · 默认 Edge TTS${hasMat?'，含原声篇目可选 🎧 原声':''}</div></div>`;
  // 控制条（沿用 v4 控制项）
  h += `<div class="qb-ctrl">
    <div class="lv-bar"><button class="lv-btn primary" data-qb="playblock" data-bid="${b.id}">🔊 连续朗读本板块</button>
      <button class="lv-btn" data-qb="pause" id="qbPauseBtn">⏸ 暂停/继续</button>
      <button class="lv-btn" data-qb="stop">⏹ 停止</button>
      <button class="lv-btn" data-qb="voices">🎙 选择音色</button>
      <button class="lv-btn" data-qb="classroom" data-bid="${b.id}">${classOn?'🎓 退出课堂':'🎓 课堂模式'}</button>
      <span class="lv-note" id="qbVoiceSum"></span><span class="lv-note" id="qbCtrlInfo"></span></div>
    <div class="lv-sliders">
      <label>播放模式 <select data-qb="cfg" data-k="playMode">
        <option value="material_questions" ${IQ.playMode==='material_questions'?'selected':''}>材料 + 题目（考试模式）</option>
        <option value="material" ${IQ.playMode==='material'?'selected':''}>仅材料（盲听）</option>
        <option value="questions" ${IQ.playMode==='questions'?'selected':''}>仅题目</option></select></label>
      <label>朗读遍数 <select data-qb="cfg" data-k="replays">
        ${[1,2,3].map(n=>`<option value="${n}" ${+IQ.replays===n?'selected':''}>${n} 遍</option>`).join('')}</select></label>
      <label>语速 <input type="range" data-qb="cfg" data-k="rate" min="0.6" max="1.5" step="0.05" value="${IQ.rate}"><span>${(+IQ.rate).toFixed(2)}×</span></label>
      <label>音调 <input type="range" data-qb="cfg" data-k="pitch" min="0.6" max="1.4" step="0.05" value="${IQ.pitch}"><span>${(+IQ.pitch).toFixed(2)}</span></label>
      <label>音量 <input type="range" data-qb="cfg" data-k="vol" min="0" max="1" step="0.05" value="${IQ.vol}"><span>${Math.round(IQ.vol*100)}%</span></label>
      <label>停顿 <input type="range" data-qb="cfg" data-k="gap" min="0" max="2" step="0.2" value="${IQ.gap}"><span>${(+IQ.gap).toFixed(1)}×</span></label>
      <label>作答停顿 <select data-qb="cfg" data-k="answerPause">
        ${[5,8,10,15,20].map(n=>`<option value="${n}" ${+IQ.answerPause===n?'selected':''}>${n} 秒</option>`).join('')}</select></label>
      ${hasMat?`<label><input type="checkbox" data-qb="cfg" data-k="speakdir" ${IQ.speakDir?'checked':''}> 朗读 Directions</label>`:''}
    </div>
    <div class="lv-bar">
      ${hasMat?`<button class="lv-btn" data-qb="blind" data-bid="${b.id}">${IQ.blind?'🔓 关闭盲听':'🔒 开启盲听'}</button>
      <button class="lv-btn" data-qb="showall" data-bid="${b.id}">👁 全部显示材料</button>
      <button class="lv-btn" data-qb="hideall" data-bid="${b.id}">🙈 全部隐藏材料</button>
      <button class="lv-btn" data-qb="exportscript" data-bid="${b.id}">🔊 导出听力稿</button>`:''}
      <button class="lv-btn" data-qb="exportpaper" data-bid="${b.id}">⬇ 导出本板块复盘</button>
      <span class="lv-note">${st.submitted?'已提交判分，材料与复盘已展开':(sc.answered?`已作答 ${sc.answered}/${items.length} 题 · 正确 ${sc.right}/${sc.obj}`:'逐题作答即判；全部完成后可在底部统一提交并展开复盘')}</span>
    </div>
    ${qbTeacherBar(b)}</div>`;
  // 篇目 + 分节
  passages.forEach((p,pi)=>{
    const show = (!IQ.blind || !!st.reveal[pi] || st.submitted);
    const pText0 = (p.text||'').trim();
    const matRich = !!(pText0 && (pText0.length>=200 || (p.translation||[]).length || (p.vocab||[]).length || (p.analysis||[]).length || (p.contexts||[]).length));
    let pTitle = String(p.title||'').trim();
    if(pTitle.length>=78 && !/[.?!。？！…:：]$/.test(pTitle)) pTitle += '…';
    const heading = DATA.meta.short.indexOf('视听说')>=0 ? (qbLabel(p.type)+' '+(p._seq||1)) : pTitle;
    h += `<div class="qb-passage" data-passage="${pi}">
      <div class="lv-secrow"><h4 style="margin:0">${v4x(heading)}${DATA.meta.short.indexOf('视听说')>=0?' <span class="lv-note">'+v4x(p.title)+'</span>':''}</h4>
        <span>${matRich?`<button class="lv-btn" data-qb="eye" data-bid="${b.id}" data-p="${pi}">${show?'🙈 隐藏材料':'👁 显示材料'}</button>`:''}
        <button class="lv-btn" data-qb="playpassage" data-bid="${b.id}" data-p="${pi}">🔊 本篇朗读</button>${p.audioUrl?`<button class="lv-btn" data-qb="origaudio" data-bid="${b.id}" data-p="${pi}" title="播放官方原声在线直链，不下载；失败自动回退 Edge TTS">🎧 原声</button>`:''}</span></div>`;
    if(p.note) h += `<div class="lv-note" style="margin-top:4px">ℹ ${v4x(p.note)}</div>`;
    if(matRich){
      const matLines = p.text.split('\n').map(x=>x.trim()).filter(x=>x.length>1);
      const hasRoles = matLines.some(x=>new RegExp('(^|[\\s\\u3000.?!。！？])(?:[A-HMW]|'+NAMED_ROLES+')\\s*[:：]').test(x));
      let cursor='男声';
      const segHtml = matLines.map((t,li)=>{
        const segs = qbSplitRoles(t,cursor);
        if(!segs.length){
          return `<div class="lv-seg" data-seg="${b.id}-${pi}-${li}-0"><button class="segbtn" data-qb="replayseg" data-bid="${b.id}" data-p="${pi}" data-l="${li}" title="单句重听（不计入遍数）">🔊</button>${v4x(qbCleanSpeak(t))}</div>`;
        }
        return segs.map((r,si)=>{
          cursor=r.role;
          const namedTag = r.tag && !/^[A-HMW]$/.test(r.tag);
          const badge = hasRoles ? `<span class="lv-role ${r.role==='女声'?'f':'m'}">${namedTag?v4x(r.tag):(r.role==='女声'?'女':'男')}</span>` : '';
          return `<div class="lv-seg" data-seg="${b.id}-${pi}-${li}-${si}"><button class="segbtn" data-qb="replayseg" data-bid="${b.id}" data-p="${pi}" data-l="${li}" data-s="${si}" title="单句重听（不计入遍数）">🔊</button>${badge}${v4x(r.text)}</div>`;
        }).join('');
      }).join('');
      h += show ? `<div class="qb-mat">${segHtml}
        ${(p.translation||[]).length?`<div class="lv-trblock"><div class="lv-trtitle">对照译文</div>${p.translation.map(z=>`<div class="lv-trans">${v4x(z)}</div>`).join('')}</div>`:''}</div>`
        : '<div class="lv-mask" style="margin-top:8px">👂 盲听中，听力稿与对照译文已隐藏；点 👁 查看材料。</div>';
    }
    if((p.contexts||[]).length){
      const isListening = !!(p.audioUrl || (p.text||'').length>200 || ['news1','news2','ldialog','passage'].indexOf(p.type)>=0);
      const ctxShow = (show || !isListening);
      h += ctxShow
        ? `<div class="qb-ctx"><div class="qb-ctx-h">📄 篇级原文（本组各题共用，仅呈现一次）</div>${p.contexts.map(c=>`<div class="qb-ctx-p">${v4x(c)}</div>`).join('')}</div>`
        : '<div class="lv-mask">👂 盲听中，篇级原文已隐藏；点 👁 查看材料。</div>';
    }
    const secs = sections[pi] || [];
    if(!secs.length) h += '<div class="lv-note" style="margin-top:4px">本篇暂无题目。</div>';
    h += secs.map(sec=>v5SectionHtml(b.id, b, pi, sec, st)).join('');
    h += `</div>`;
  });
  // 提交与判分
  h += `<div class="qb-grade" id="qbGrade-${b.id}"><div class="lv-secrow"><h4 style="margin:0">✅ 提交与判分 <span class="lv-note">${sc.obj} 道自动判分题 · ${sc.subj} 道主观题</span></h4>
      <span><button class="lv-btn primary" data-qb="submit" data-bid="${b.id}" ${st.submitted?'disabled':''}>提交答案并判分</button>
      <button class="lv-btn" data-qb="redo" data-bid="${b.id}">↩ 重做</button></span></div>`;
  h += st.submitted ? `<div class="lv-score" style="margin-top:10px">自动判分题答对 <b>${sc.right}/${sc.obj}</b> 题（<b>${sc.acc}%</b>）· 得分 <b>${sc.objScore}/${sc.objMax}</b> 分
      ${sc.subj?` · 主观题自评 <b>${sc.subjDone}/${sc.subj}</b>`:''}${st.ms?` · 用时 <b>${v5FmtMs(st.ms)}</b>`:''}<span class="lv-note">（成绩与错题存本机浏览器，可在「📊 学情」查看/重练）</span></div>`
    : `<div class="lv-note" style="margin-top:6px">客观题逐题点选即判；主观题（翻译 / 课文问答）写完后在此提交，对照参考答案自评并展开三板块复盘。</div>`;
  h += `</div>`;
  // 复盘三板块
  h += `<div class="qb-review"><h4 style="margin:0 0 10px">📚 重点词汇 → 🧩 关键句解析 → 📖 逐段英汉对照</h4>`;
  h += st.submitted ? passages.map(p=>`
    <div class="lv-review"><div class="lv-review-title">${v4x(p.title)} · ${v4x(qbLabel(p.type))}</div>
      <div><b>📚 重点词汇讲解与辨析</b>${(p.vocab||[]).length?p.vocab.map(v=>`<div class="lv-vocab"><button class="segbtn" data-qb="speak" data-text="${v4x(v.term)}">🔊</button><b>${v4x(v.term)}</b> <span class="pos">${v4x(v.pos||'')}</span>${v4x(v.meaning||'')}${v.note?'<div class="lv-note">'+v4x(v.note)+'</div>':''}</div>`).join(''):'<div class="lv-note">本材料未单列词汇表。</div>'}</div>
      <div style="margin-top:8px"><b>🧩 长难句 / 关键句结构解析</b>${(p.analysis||[]).length?p.analysis.map(a=>`<div class="lv-exp"><button class="segbtn" data-qb="speak" data-text="${v4x(a.sentence)}">🔊</button>${v4x(a.sentence)}${a.translation?'\n译文：'+v4x(a.translation):''}${a.note?'\n'+v4x(a.note):''}</div>`).join(''):'<div class="lv-note">以题目依据句为准，见上方逐题解析。</div>'}</div>
      <div style="margin-top:8px"><b>📖 逐段英汉对照</b>${(p.translation||[]).length?p.translation.map(z=>`<div class="lv-trans">${v4x(z)}</div>`).join(''):'<div class="lv-note">本材料未提供中文译文，不自行编写以避免偏差。</div>'}</div>
    </div>`).join('')
    : '<div class="lv-mask">提交答案后自动展开词汇讲解、关键句解析与逐段英汉对照。</div>';
  h += `</div>
    <div class="lv-note" style="margin-top:8px;color:var(--muted)">说明：标注「解析由系统按原文自动定位」的条目为自动生成的依据句提示，仅供参考，请以教材原文为准。</div></div>`;
  return h;
}
function v5InlineHtml(unit, gi){ const b=qbBlock(unit,gi); return b ? v5BlockHtml(b) : ''; }
function v5Redraw(bid){
  const b = qbBlockOf(bid); if(!b) return;
  if(String(bid).indexOf('v5p-')===0){
    const box = document.getElementById('v5PaperBody');
    if(box){ const top = box.scrollTop; box.innerHTML = v5BlockHtml(b); box.scrollTop = top; }
    qbRefreshVoices(); qbCtrlInfo();
    return;
  }
  const el = document.getElementById('qb-'+bid); if(!el) return;
  el.outerHTML = v5BlockHtml(b);
  qbRefreshVoices(); qbCtrlInfo();
}

/* ---------- 判分 ---------- */
function v5Score(block){
  const st = v5St(block.id), items = v5ItemsOf(block);
  let right=0, obj=0, objScore=0, objMax=0, subj=0, subjDone=0, answered=0;
  items.forEach(it=>{
    const k = v5ItemKey(block.id, it), v = st.ans[k]||'';
    if(v) answered++;
    if(it.obj){ obj++; const ok=v5CheckItem(it, v);
      objScore += (it.score||1)*(ok?1:0); objMax += (it.score||1);
      if(ok) right++;
    } else { subj++; if(st.selfGrade[k]) subjDone++; }
  });
  return {right, obj, objScore, objMax, subj, subjDone, answered, acc: obj?Math.round(right/obj*100):0};
}
function v5Submit(bid){
  const b = qbBlockOf(bid); if(!b) return;
  const st = v5St(bid); if(st.submitted) return;
  const items = v5ItemsOf(b); if(!items.length) return;
  items.forEach(it=>{
    const k = v5ItemKey(bid,it), okey = v5OrigKey(bid,it);
    st.checked[k]=1; if(it.t==='cloze') st.czck[k]=1;
    if(it.obj){
      const ok = v5CheckItem(it, st.ans[k]||'');
      if(ok) delete IQ.wrong[okey]; else IQ.wrong[okey]={ts:Date.now(), bid:v5OrigBid(bid,it), t:it.t};
    } else if(st.selfGrade[k]==='ok') delete IQ.wrong[okey];
  });
  st.submitted = true;
  if(!st.t0) st.t0 = Date.now();
  st.ms = Math.max(1000, Date.now()-st.t0);
  const sc = v5Score(b);
  IQ.history.unshift({t:new Date().toLocaleString('zh-CN'), ts:Date.now(), name:(b.group||'练习')+(String(bid).indexOf('v5p-')===0?'（随机卷）':''), bid:bid, unit:b.unit||0,
    right:sc.right, obj:sc.obj, subj:sc.subj, subjDone:sc.subjDone, acc:sc.acc, ms:st.ms});
  IQ.history = IQ.history.slice(0,60);
  qbSave(); qbStop(); v5Redraw(bid);
  v5Say('已提交，答对 '+sc.right+' / '+sc.obj+' 题');
  const el = document.getElementById('qbGrade-'+bid); if(el && el.scrollIntoView) el.scrollIntoView({block:'nearest'});
  v5RefreshScIfOpen();
}
function v5Redo(bid){
  qbStop(); IQ.state[bid]={ans:{},selfGrade:{},submitted:false,reveal:{},checked:{},czck:{},t0:0,ms:0}; qbSave(); v5Redraw(bid);
}

/* ---------- 交互：即时判分 ---------- */
function v5MarkWrong(bid, it, ok){
  const okey = v5OrigKey(bid, it);
  if(ok) delete IQ.wrong[okey]; else IQ.wrong[okey] = {ts:Date.now(), bid:v5OrigBid(bid,it), t:it.t};
  qbSave(); v5TabCounts(); v5RefreshScIfOpen();
}
function v5Pick(bid, k, L, t){
  const st = v5St(bid); if(st.submitted) return;
  const b = qbBlockOf(bid); if(!b) return;
  const it = v5ItemsOf(b).find(x=>v5ItemKey(bid,x)===k); if(!it) return;
  if(!st.t0) st.t0=Date.now();
  if(it.multi){
    const cur = (st.ans[k]||'').split(',').filter(Boolean), pos = cur.indexOf(L);
    if(pos>=0) cur.splice(pos,1); else cur.push(L);
    st.ans[k] = cur.sort().join(',');
    qbSave();
    const q = document.querySelector(`.lv-q[data-q="${k}"]`);
    if(q) q.querySelectorAll('.lv-opt').forEach(x=>x.classList.toggle('sel', (st.ans[k]||'').split(',').indexOf(x.dataset.l)>=0));
  } else {
    st.ans[k] = L; st.checked[k] = 1; qbSave();
    v5MarkWrong(bid, it, v5CheckItem(it, L));
    v5Redraw(bid);
    v5Say('第 '+(it.qidx+1)+' 题：'+(v5CheckItem(it,L)?'回答正确':'回答错误，正确答案 '+v5AnsShow(it)));
  }
}
function v5CheckOne(bid, k){
  const st = v5St(bid); if(st.submitted) return;
  const b = qbBlockOf(bid); if(!b) return;
  const it = v5ItemsOf(b).find(x=>v5ItemKey(bid,x)===k); if(!it) return;
  if(!st.t0) st.t0=Date.now();
  st.checked[k]=1; qbSave();
  v5MarkWrong(bid, it, v5CheckItem(it, st.ans[k]||''));
  v5Redraw(bid);
  v5Say('第 '+(it.qidx+1)+' 题：'+(v5CheckItem(it, st.ans[k]||'')?'回答正确':'回答错误，正确答案 '+v5AnsShow(it)));
}
function v5CheckClozeAll(bid, pi, cq){
  const st = v5St(bid), b = qbBlockOf(bid); if(!b || st.submitted) return;
  if(!st.t0) st.t0=Date.now();
  let n=0, right=0;
  v5ItemsOf(b).forEach(it=>{ if(it.pidx===pi && it.t==='cloze' && (!cq || (it.q||'').slice(0,60)===cq)){ const k=v5ItemKey(bid,it); st.czck[k]=1; n++; const ok=v5CheckItem(it, st.ans[k]||''); if(ok) right++; const okey=v5OrigKey(bid,it); if(ok) delete IQ.wrong[okey]; else IQ.wrong[okey]={ts:Date.now(), bid:v5OrigBid(bid,it), t:it.t}; } });
  qbSave(); v5TabCounts(); v5RefreshScIfOpen(); v5Redraw(bid);
  v5Say('本段 '+n+' 空，答对 '+right+' 空');
}
function v5CheckOneCloze(inp){
  const bid = inp.dataset.bid, k = inp.dataset.k, st = v5St(bid);
  if(!k || st.submitted) return;
  if(!st.t0) st.t0=Date.now();
  st.ans[k] = inp.value; st.czck[k] = 1; qbSave();
  const b = qbBlockOf(bid); const it = b ? v5ItemsOf(b).find(x=>v5ItemKey(bid,x)===k) : null;
  const ok = it && v5CheckItem(it, inp.value);
  if(it) v5MarkWrong(bid, it, ok);
  inp.classList.remove('ok','no','miss'); inp.classList.add(ok?'ok':(inp.value?'no':'miss'));
  const cl = inp.closest('.v5-cloze');
  if(cl && !cl.querySelector('.v5-cz-rev')){ const d=document.createElement('div'); d.className='v5-cz-rev'; cl.appendChild(d); }
  // 轻量更新本段统计（避免整块重绘打断输入）
  const sec = inp.closest('.v5-sec');
  if(sec && b){
    const cq = (inp.closest('.v5-cloze').dataset.cq||'');
    const items = v5ItemsOf(b).filter(x=>x.pidx===+sec.dataset.p && x.t==='cloze' && (x.q||'').slice(0,60)===cq);
    const done = items.filter(x=>st.czck[v5ItemKey(bid,x)]).length;
    const right = items.filter(x=>st.czck[v5ItemKey(bid,x)] && v5CheckItem(x, st.ans[v5ItemKey(bid,x)]||'')).length;
    const m = sec.querySelector('.v5-sec-m');
    if(m) m.textContent = items.length+' 空 · 约 '+Math.max(1,Math.round(items.length*0.6))+' 分钟 · 批改 '+done+'/'+items.length+(done?' · 正确 '+right:'');
    const bar = sec.querySelector('.v5-cz-bar .lv-note');
    if(bar) bar.innerHTML = '共 <b>'+items.length+'</b> 空'+(done?' · 已批改 '+done+' 空 · 正确 <b>'+right+'</b>':'');
    const revBox = sec.querySelector('.v5-cz-rev');
    const rows = items.filter(x=>st.czck[v5ItemKey(bid,x)]).sort((a,c)=>a.cloze_n-c.cloze_n).map(x=>{ const kk=v5ItemKey(bid,x); const v=st.ans[kk]||''; const good=v5CheckItem(x,v); return `<span class="v5-cztag ${good?'ok':'no'}">${x.cloze_n}: ${v4x(v||'∅')}${good?'':' → '+v4x(String(x.ans||''))}</span>`; }).join(' ');
    if(revBox) revBox.innerHTML = rows; 
  }
  v5Say('第 '+(it?it.cloze_n:'')+' 空：'+(ok?'正确':'错误'));
}

/* ---------- 朗读队列：完形整段只读一次 ---------- */
function v5Queue(block, pi){
  const q=[];
  const passages = pi==null ? (block.passages||[]) : [block.passages[pi]];
  const offset = pi==null ? 0 : pi;
  if(pi==null && IQ.speakDir && qbHasMaterial(block)){
    q.push({text:'In this section, you will hear '+passages.length+' recordings. Listen carefully and answer the questions.',lang:'en',role:'独白',solo:true,pauseAfter:800});
  }
  passages.forEach((p,k)=>{
    const realPi = offset+k;
    const lines = (p.text||'').split('\n').map(x=>x.trim()).filter(x=>x.length>1);
    if(IQ.playMode!=='questions' && lines.length){
      const hasRole = lines.some(x=>qbSplitRoles(x,'男声').some(r=>r.tag));
      let cursor='男声';
      lines.forEach((line,li)=>{
        const segs = qbSplitRoles(line,cursor);
        if(!segs.length){
          const t = qbCleanSpeak(line);
          if(t) q.push({text:t,lang:qbLang(t),role:hasRole?cursor:'独白',solo:!hasRole,seg:block.id+'-'+realPi+'-'+li+'-0',pauseAfter:Math.round(260*IQ.gap)});
          return;
        }
        segs.forEach((r,si)=>{
          if(r.tag) cursor=r.role;
          q.push({text:r.text,lang:qbLang(r.text),role:hasRole?cursor:'独白',solo:!hasRole,seg:block.id+'-'+realPi+'-'+li+'-'+si,
            pauseAfter:si<segs.length-1?Math.round(120*IQ.gap):Math.round(260*IQ.gap)});
        });
      });
    }
    if(IQ.playMode!=='material'){
      let lastClz='';
      (p.quiz||[]).forEach((it,qi)=>{
        const t = it.t || it.type;
        if(t==='cloze'){
          if(it.q===lastClz) return;
          lastClz = it.q;
          const para = String(it.q||'').replace(/_{2,}\s*(\d+)\s*_{2,}/g,' blank ');
          const qt = qbCleanSpeak(para);
          if(qt) q.push({text:qt,lang:qbLang(qt),role:'独白',solo:true,quiz:block.id+'-'+realPi+'-'+qi,pauseAfter:Math.round(300*IQ.gap)});
          return;
        }
        q.push({text:'Question '+(qi+1),lang:'en',role:'独白',solo:true,pauseAfter:550});
        const qt = qbCleanSpeak(it.q);
        q.push({text:qt,lang:qbLang(qt),role:'独白',solo:true,quiz:block.id+'-'+realPi+'-'+qi,pauseAfter:260});
        (it.options||[]).forEach(o=>{
          const ot = qbCleanSpeak(o);
          q.push({text:ot,lang:qbLang(ot),role:'独白',solo:true,pauseAfter:120});
        });
        q.push({text:'',pauseAfter:(+IQ.answerPause||10)*1000});
      });
    }
    q.push({text:'',pauseAfter:Math.round(1000*IQ.gap)});
  });
  return q;
}

/* ---------- 导出 ---------- */
function v5ExportPaper(bid){
  const b = qbBlockOf(bid); if(!b) return;
  const st = v5St(bid), sc = v5Score(b), out=[];
  out.push('新视野大学英语（第四版）· '+DATA.meta.short+' · '+(b.unit?('Unit '+b.unit+' · '):'')+b.group);
  out.push('交互练习复盘（v5）');
  out.push('自动判分题：'+sc.right+'/'+sc.obj+'（'+sc.acc+'%）'+(sc.subj?' · 主观题自评 '+sc.subjDone+'/'+sc.subj:'')+(st.ms?' · 用时 '+v5FmtMs(st.ms):''));
  out.push('='.repeat(60));
  let lastClz = '';
  v5ItemsOf(b).forEach((it,i)=>{
    const k = v5ItemKey(bid,it), sel = st.ans[k]||'';
    if(it.t==='cloze'){
      if(it.q===lastClz){ out.push('   第 '+it.cloze_n+' 空 我的作答：'+(sel||'（未作答）')+(st.submitted||st.czck[k]?' → 答案：'+it.ans:'')); return; }
      lastClz = it.q; out.push('\n'+(i+1)+'. [完形填空]'); out.push(it.q);
      out.push('   第 '+it.cloze_n+' 空 我的作答：'+(sel||'（未作答）')+(st.submitted||st.czck[k]?' → 答案：'+it.ans:''));
      return;
    }
    out.push('\n'+(i+1)+'. ['+v5Label(it)+'] '+it.q);
    (it.options||[]).forEach((o,j)=>out.push('   '+LETTERS[j]+'. '+o));
    out.push('我的作答：'+(sel||'（未作答）'));
    if(st.submitted || st.checked[k]){ out.push('官方答案：'+v5AnsShow(it)); if(it.explain) out.push('解析：'+it.explain); }
  });
  qbDownload(DATA.meta.book+'-'+(b.unit?('u'+b.unit+'-'):'')+(b.gi>=0?b.gi:'paper')+'-复盘.txt', out.join('\n'));
}
function v5FmtMs(ms){
  ms = +ms||0; const s=Math.round(ms/1000); const m=Math.floor(s/60); return m? m+' 分 '+(s%60)+' 秒' : s+' 秒';
}

/* ==================================================================
   学情中心（错题本 / 收藏夹 / 成绩历史 / 总进度 / 随机组卷）
   ================================================================== */
let SC_TAB = 'wrong';
function v5Books(){ return Object.values(INLINE.blocks).filter(b=>String(b.id).indexOf('v5p-')!==0); }
function v5FindItemByKey(key){
  const bs = v5Books();
  for(const b of bs){
    if(key.indexOf(b.id+'-')===0){
      const rest = key.slice(b.id.length+1).split('-').map(Number);
      const pi = rest[0], qi = rest[1];
      const it = v5ItemsOf(b).find(x=>x.pidx===pi && x.qidx===qi);
      if(it) return {b:b, it:it, pi:pi, qi:qi};
    }
  }
  return null;
}
function v5WrongList(){
  const out=[];
  Object.keys(IQ.wrong||{}).forEach(k=>{
    const f = v5FindItemByKey(k);
    if(f) out.push({k:k, b:f.b, it:f.it, pi:f.pi, qi:f.qi, ts:(IQ.wrong[k]&&IQ.wrong[k].ts)||0});
  });
  out.sort((a,b)=>b.ts-a.ts);
  return out;
}
function v5FavList(){
  const out=[];
  Object.keys(IQ.fav||{}).forEach(k=>{
    const f = v5FindItemByKey(k);
    if(f) out.push({k:k, b:f.b, it:f.it, pi:f.pi, qi:f.qi});
  });
  return out;
}
function v5JumpQ(bid, pi, qi){
  const b = qbBlockOf(bid); if(!b) return;
  closeSC();
  if(curUnit !== b.unit){ curUnit = b.unit; S.unit = curUnit; saveState(); renderUnit(); }
  const st = v5St(bid);
  if(b.passages && b.passages[pi]) st.reveal[pi] = true;
  qbSave();
  const qbEl = document.getElementById('qb-'+bid);
  if(!qbEl){ return; }
  // 若该题在折叠讲义里（不应发生），直接滚动到板块
  const sel = `#qb-${CSS.escape(bid)} .lv-q[data-quiz="${bid}-${pi}-${qi}"]`;
  let el = document.querySelector(sel);
  if(!el){
    // 完形：定位第一个空输入
    el = document.querySelector(`#qb-${CSS.escape(bid)} .v5-cloze[data-cloze="${bid}-${pi}-${qi}"]`) || qbEl;
  }
  el.scrollIntoView({behavior:'auto', block:'center'});
  el.classList.add('v5-flash'); setTimeout(()=>el.classList.remove('v5-flash'), 2400);
  v5ActiveQ = el.classList.contains('lv-q') ? el : null;
}
function v5ScHtml(){
  const wl = v5WrongList(), fl = v5FavList(), hist = IQ.history||[];
  let h = '';
  if(SC_TAB==='wrong'){
    h += `<div class="v5-sc-tools"><b>错题本</b><span class="lv-note">共 ${wl.length} 题 · 提交或检查判错自动收入，重练答对自动移出</span></div>`;
    if(!wl.length) h += `<div class="lv-mask">暂无错题。做题时判错的题会自动出现在这里。</div>`;
    else {
      h += `<div class="v5-sc-tools"><button class="lv-btn primary" data-v5="sc:paperwrong">🎯 错题重练（抽 10 题）</button><button class="lv-btn" data-v5="sc:paperwrongall">🎯 全部错题重练（最多 30 题）</button></div>`;
      h += wl.map(x=>{
        const opts = x.it.options ? x.it.options.map((o,i)=>LETTERS[i]+'. '+String(o).replace(/^[A-O][\.、\)\s]+/,'')).join(' / ') : '';
        const qTxt = x.it.t==='cloze' ? ('第 '+x.it.cloze_n+' 空 · ' + String(x.it.q||'').slice(0,90)) : String(x.it.q||'').slice(0,110);
        return `<div class="v5-sc-item"><div class="v5-sc-q"><span class="lv-qtag">${v4x(v5Label(x.it))}</span>${v4x(qTxt)}</div>
          <div class="lv-note">U${x.b.unit} · ${v4x(x.b.group)} · 第 ${x.qi+1} 题 · 正解：${v4x(String(x.it.ans||'').slice(0,40))}</div>
          ${opts?`<div class="lv-note">${v4x(opts.slice(0,160))}</div>`:''}
          <div class="lv-bar"><button class="lv-btn" data-v5="jump:${v4x(x.k)}">↗ 看原题</button><button class="lv-btn" data-v5="unwrong:${v4x(x.k)}">移除</button></div></div>`;
      }).join('');
      h += `</div>`;
      return h;
    }
  }
  if(SC_TAB==='fav'){
    h += `<div class="v5-sc-tools"><b>收藏夹</b><span class="lv-note">共 ${fl.length} 题 · 题目右上角 ☆ 可收藏/取消</span></div>`;
    if(!fl.length) h += `<div class="lv-mask">暂无收藏。点题目右上角 ☆ 即可收藏到此处。</div>`;
    else {
      h += `<div class="v5-sc-tools"><button class="lv-btn primary" data-v5="sc:paperfav">🎯 收藏题重练</button></div>`;
      h += fl.map(x=>`<div class="v5-sc-item"><div class="v5-sc-q"><span class="lv-qtag">${v4x(v5Label(x.it))}</span>${v4x(String(x.it.q||'').slice(0,110))}</div>
        <div class="lv-note">U${x.b.unit} · ${v4x(x.b.group)} · 第 ${x.qi+1} 题</div>
        <div class="lv-bar"><button class="lv-btn" data-v5="jump:${v4x(x.k)}">↗ 看原题</button><button class="lv-btn" data-v5="unfav:${v4x(x.k)}">取消收藏</button></div></div>`).join('');
      h += `</div>`;
    }
  }
  if(SC_TAB==='hist'){
    h += `<div class="v5-sc-tools"><b>成绩历史</b><span class="lv-note">最近 ${hist.length} 条（本机保存）</span><button class="lv-btn" data-v5="sc:clearhist" style="margin-left:auto">清空</button></div>`;
    if(!hist.length) h += `<div class="lv-mask">暂无提交记录。完成一个板块后点「提交答案并判分」即会记录。</div>`;
    h += hist.map((x,i)=>`<div class="v5-sc-item v5-hist"><div><span class="v5-hist-t">${v4x(x.t||'')}</span> · ${x.unit?('U'+x.unit+' · '):''}${v4x(x.name||'')}</div>
      <div>自动判分题 <b>${x.right}/${x.obj}</b>（<b>${x.acc}%</b>）${x.subj?` · 自评 ${x.subjDone||0}/${x.subj}`:''}${x.ms?` · ${v5FmtMs(x.ms)}`:''}</div></div>`).join('');
    return h;
  }
  if(SC_TAB==='prog'){
    const bs = v5Books();
    let totObj=0, doneObj=0, rightObj=0, totAll=0, doneAll=0, wrongN=wl.length;
    bs.forEach(b=>{
      const st = v5St(b.id);
      v5ItemsOf(b).forEach(it=>{ const k=v5ItemKey(b.id,it); const v=st.ans[k]||''; totAll++; if(v) doneAll++;
        if(it.obj){ totObj++; if(v) doneObj++; if(v && v5CheckItem(it,v)) rightObj++; } });
    });
    const cardsDone = Object.keys(S.visited||{}).filter(k=>String(k).indexOf('rev-')!==0).length;
    const cardTotal = DATA.meta.cards||1;
    const pctCards = Math.round(cardsDone/cardTotal*100);
    const pctQ = totAll?Math.round(doneAll/totAll*100):0;
    const acc = doneObj?Math.round(rightObj/doneObj*100):0;
    let h = `<div class="v5-sc-tools"><b>总进度</b><span class="lv-note">${v4x(DATA.meta.title)}</span></div>
      <div class="v5-prog"><div class="v5-prog-row"><span>讲义已读</span><div class="v5-prog-bar"><i style="width:${pctCards}%"></i></div><b>${cardsDone}/${cardTotal}（${pctCards}%）</b></div>
      <div class="v5-prog-row"><span>练习作答</span><div class="v5-prog-bar"><i style="width:${pctQ}%"></i></div><b>${doneAll}/${totAll}（${pctQ}%）</b></div>
      <div class="v5-prog-row"><span>正确率</span><div class="v5-prog-bar"><i style="width:${acc}%"></i></div><b>${rightObj}/${doneObj}（${acc}%）</b></div>
      <div class="v5-prog-row"><span>错题待清</span><div class="v5-prog-bar"><i class="warn" style="width:${Math.min(100, wrongN)}%"></i></div><b>${wrongN} 题</b></div></div>`;
    // 分单元进度表
    h += `<div class="v5-sc-tools" style="margin-top:10px"><b>分单元</b></div><table class="v5-utable"><tr><th>单元</th><th>讲义已读</th><th>练习作答</th><th>正确率</th></tr>`;
    DATA.units.forEach(u=>{
      let cards=0, cd=0, ta=0, da=0, oa=0, or=0;
      u.groups.forEach((g,gi)=>g.cards.forEach((c,ci)=>{ cards++; if(S.visited[ckey(u.num,gi,ci)]) cd++; }));
      bs.forEach(b=>{ if(b.unit!==u.num) return; const st=v5St(b.id); v5ItemsOf(b).forEach(it=>{ const k=v5ItemKey(b.id,it); ta++; if(st.ans[k]) da++; if(it.obj && st.ans[k]){ oa++; if(v5CheckItem(it,st.ans[k])) or++; } }); });
      h += `<tr><td>U${u.num} ${v4x(u.title||'')}</td><td>${cd}/${cards}</td><td>${da}/${ta}</td><td>${oa?Math.round(or/oa*100)+'%':'—'}</td></tr>`;
    });
    h += `</table>`;
    return h;
  }
  if(SC_TAB==='paper'){
    const bs = v5Books();
    let totAll=0, doneAll=0;
    bs.forEach(b=>{ const st=v5St(b.id); v5ItemsOf(b).forEach(it=>{ totAll++; if(st.ans[v5ItemKey(b.id,it)]) doneAll++; }); });
    h += `<div class="v5-sc-tools"><b>随机组卷</b><span class="lv-note">本地出题，不联网；生成临时卷，交卷计入成绩历史</span></div>
      <div class="v5-form">
        <label>范围 <select id="v5pScope"><option value="all">整册全部（${totAll} 题）</option><option value="unit">当前单元（U${curUnit}）</option><option value="unmastered">未掌握（未作答或已做错）</option><option value="wrong">错题本（${wl.length} 题）</option><option value="fav">收藏夹（${fl.length} 题）</option></select></label>
        <label>题量 <select id="v5pCount"><option value="10">10 题</option><option value="20" selected>20 题</option><option value="30">30 题</option></select></label>
        <label><input type="checkbox" id="v5pShuffle" checked> 选项乱序（单选/多选）</label>
        <div class="v5-form-types">题型：${PAPER_TYPES.map(t=>`<label><input type="checkbox" data-v5type="${t}" checked> ${LABELS[t]||t}</label>`).join('')}</div>
        <div class="lv-bar"><button class="lv-btn primary" data-v5="sc:makepaper">🎲 生成随机卷</button><span class="lv-note">完形按整段抽取；主观题（翻译/问答）不参与随机卷</span></div>
      </div>`;
    return h;
  }
  return h;
}
function v5RenderSc(){
  const box = document.getElementById('v5ScBody'); if(!box) return;
  box.innerHTML = v5ScHtml();
  document.querySelectorAll('#v5ScTabs [data-v5]').forEach(b=>b.classList.toggle('on', b.dataset.v5==='tab:'+SC_TAB));
  document.getElementById('v5ScSub').textContent = 'U'+curUnit+' · '+DATA.meta.short;
}
function v5RefreshScIfOpen(){ const d=document.getElementById('v5SC'); if(d && d.classList.contains('open')) v5RenderSc(); }
function openSC(tab){
  if(tab) SC_TAB = tab;
  const d = document.getElementById('v5SC'); d.classList.add('open'); d.setAttribute('aria-hidden','false');
  document.getElementById('backdrop').classList.add('show');
  v5RenderSc();
}
function closeSC(){
  const d = document.getElementById('v5SC'); if(d){ d.classList.remove('open'); d.setAttribute('aria-hidden','true'); }
  const p = document.getElementById('v5Paper'); if(p && !p.classList.contains('open')) document.getElementById('backdrop').classList.remove('show');
}
function v5TabCounts(){
  const w = v5WrongList().length, f = v5FavList().length;
  const set = (id,n)=>{ const el=document.getElementById(id); if(el) el.textContent = n; };
  set('v5Nw', w); set('v5Nf', f);
}

/* ---------- 随机卷 ---------- */
let PAPER_N = 0;
function v5BuildPaper(opts){
  const bs = v5Books().slice();
  const sc = opts.scope||'all';
  const types = opts.types && opts.types.length ? opts.types : ALL_TYPES;
  const target = +opts.count||20;
  const units = [];
  bs.forEach(b=>{
    if(sc==='unit' && b.unit!==curUnit) return;
    const items = v5ItemsOf(b);
    // 构造抽取单元：完形整段为一单元，其余单题
    let czGroup=[];
    const flushCz=()=>{
      if(!czGroup.length) return;
      const g = czGroup.slice(); czGroup=[];
      if(types.indexOf('cloze')<0) return;
      if(sc==='wrong' && !g.some(it=>IQ.wrong[v5ItemKey(b.id,it)])) return;
      if(sc==='fav' && !g.some(it=>IQ.fav[v5ItemKey(b.id,it)])) return;
      units.push({type:'cloze', b:b, pi:g[0].pidx, items:g});
    };
    items.forEach(it=>{
      if(it.t==='cloze'){ if(czGroup.length && (czGroup[0].pidx!==it.pidx || czGroup[0].q!==it.q || czGroup[czGroup.length-1].qidx+1!==it.qidx)) flushCz(); czGroup.push(it); return; }
      flushCz();
      if(!it.obj) return; // 主观题不进随机卷
      if(types.indexOf(it.t)<0) return;
      const k = v5ItemKey(b.id,it);
      if(sc==='wrong' && !IQ.wrong[k]) return;
      if(sc==='fav' && !IQ.fav[k]) return;
      if(sc==='unmastered'){ const st=v5St(b.id); if(v5CheckItem(it, st.ans[k]||'')) return; }
      units.push({type:'item', b:b, pi:it.pidx, items:[it]});
    });
    flushCz();
  });
  if(!units.length) return null;
  // 洗牌
  for(let i=units.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [units[i],units[j]]=[units[j],units[i]]; }
  // 截取到目标题量（完形整段保留）
  const picked=[]; let cnt=0;
  for(const u of units){ if(cnt>=target) break; picked.push(u); cnt += u.items.length; }
  // 选项乱序（仅 mcq/multi 的纯文本选项）
  const shuffleOpt = !!opts.shuffleOpt;
  function cloneShuffled(it){
    const c = JSON.parse(JSON.stringify(it));
    if(shuffleOpt && (c.t==='mcq'||c.t==='multi') && Array.isArray(c.options) && c.options.length>2 && c.options.every(o=>!/^[A-O][\.、\)\s]/.test(String(o)))){
      const oldAns = String(c.ans||'').split(',').map(x=>LETTERS.indexOf(x));
      const idx = c.options.map((_,i)=>i);
      for(let i=idx.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [idx[i],idx[j]]=[idx[j],idx[i]]; }
      c.options = idx.map(i=>it.options[i]);
      c.ans = oldAns.map(a=>idx.indexOf(a)).filter(x=>x>=0).sort((x,y)=>x-y).map(x=>LETTERS[x]).join(',');
    }
    return c;
  }
  // 按 (bid,pi) 归组为 passage
  const groups = new Map();
  picked.forEach(u=>{
    const gk = u.b.id+'|'+u.pi;
    if(!groups.has(gk)){ const p = u.b.passages[u.pi]||{}; groups.set(gk, {src:p, srcB:u.b, quiz:[]}); }
    const g = groups.get(gk);
    u.items.forEach(it=>{
      const c = cloneShuffled(it);
      c.okey = v5ItemKey(u.b.id, it); c.obid = u.b.id;
      g.quiz.push(c);
    });
  });
  const passages = [...groups.values()].map(g=>({type:'rand', type_base:'rand', title:g.src.title||'', text:g.src.text||'', contexts:g.src.contexts||[], translation:[], vocab:[], analysis:[], quiz:g.quiz}));
  for(let i=passages.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [passages[i],passages[j]]=[passages[j],passages[i]]; }
  const pid = 'v5p-'+(++PAPER_N)+'-'+Date.now().toString(36);
  const scopeName = {all:'整册', unit:'U'+curUnit, wrong:'错题本', fav:'收藏夹', unmastered:'未掌握'}[sc]||sc;
  const block = {id:pid, book:DATA.meta.book, unit:0, gi:-1, group:'随机练习 · '+scopeName, set:'v5paper', passages:passages};
  INLINE.blocks[pid] = block;
  delete ITEMS_CACHE[pid];
  return block;
}
function v5OpenPaper(block){
  if(!block) return;
  const p = document.getElementById('v5Paper');
  document.getElementById('v5PaperTitle').textContent = '🎲 '+block.group+'（'+v5ItemsOf(block).length+' 题）';
  document.getElementById('v5PaperBody').innerHTML = v5BlockHtml(block);
  p.classList.add('open'); p.dataset.bid = block.id;
  document.getElementById('backdrop').classList.add('show');
  closeSC();
  qbRefreshVoices(); qbCtrlInfo();
  p.scrollTop = 0;
}
function v5ClosePaper(){
  const p = document.getElementById('v5Paper');
  const bid = p.dataset.bid;
  p.classList.remove('open');
  document.getElementById('v5PaperBody').innerHTML='';
  if(bid){ delete INLINE.blocks[bid]; delete ITEMS_CACHE[bid]; delete IQ.state[bid]; qbSave(); }
  p.dataset.bid='';
  document.getElementById('backdrop').classList.remove('show');
  v5RefreshScIfOpen();
}
function v5StartPaper(opts){
  closeSC();
  const blk = v5BuildPaper(opts);
  if(!blk){ alert('没有符合条件的题目：请放宽题型/范围（错题本为空时先在错题本页面看看）。'); return; }
  v5OpenPaper(blk);
}

/* ---------- 搜索：讲义 + 练习 + 原文 ---------- */
let QINDEX = null, PIDX = null;
function v5BuildSearchIndex(){
  QINDEX=[]; PIDX=[];
  v5Books().forEach(b=>{
    v5ItemsOf(b).forEach(it=>{
      const k = v5ItemKey(b.id,it);
      const extra = (it.options||[]).join(' ') + ' ' + (it.explain||'') + ' ' + (it.qinstr||'');
      const txt = String(it.q||'') + ' ' + extra;
      QINDEX.push({bid:b.id, pi:it.pidx, qi:it.qidx, k:k, u:b.unit, g:b.group, gi:b.gi, label:v5Label(it), q:it.q, ans:v5AnsShow(it), txt:txt, low:('U'+b.unit+' '+b.group+' '+v5Label(it)+' '+txt).toLowerCase()});
    });
    (b.passages||[]).forEach((p,pi)=>{
      const t = (p.text||'') + '\n' + (p.contexts||[]).join('\n') + '\n' + (p.translation||[]).join('\n');
      if(t.trim()) PIDX.push({bid:b.id, pi:pi, u:b.unit, g:b.group, title:p.title||'', txt:t, low:('U'+b.unit+' '+b.group+' '+(p.title||'')+' '+t).toLowerCase()});
    });
  });
}
function v5Search(q){
  if(!QINDEX) v5BuildSearchIndex();
  const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
  const match = (low)=>{ let sc=0; for(const t of terms){ const i=low.indexOf(t); if(i<0) return -1; sc += (i===0?4:1) + Math.min(3, t.length/4); } return sc; };
  const cards=[], qs=[], ps=[];
  for(const it of INDEX){ const s=match(it.low); if(s>=0) cards.push({it:it,s:s}); }
  for(const it of QINDEX){ const s=match(it.low); if(s>=0) qs.push({it:it,s:s}); }
  for(const it of PIDX){ const s=match(it.low); if(s>=0) ps.push({it:it,s:s}); }
  cards.sort((a,b)=>b.s-a.s); qs.sort((a,b)=>b.s-a.s); ps.sort((a,b)=>b.s-a.s);
  return {cards:cards.slice(0,6), qs:qs.slice(0,14), ps:ps.slice(0,6)};
}
function v5RenderSearch(){
  const q = SR_INPUT.value.trim().toLowerCase();
  if(q.length<2){ SR_BOX.className='searchresults'; return; }
  const r = v5Search(q);
  let h='';
  if(r.qs.length){
    h += `<div class="sr-group">练习 · 题目 / 答案 / 解析（${r.qs.length}）</div>`;
    h += r.qs.map(({it})=>{
      const st = (it.q||'').toLowerCase().indexOf(q)>=0 ? it.q : ('答案：'+it.ans+' · '+it.q);
      return `<div class="sr-item" data-jumpq="${it.bid}|${it.pi}|${it.qi}"><div class="sr-meta">U${it.u} · ${v4x(it.g)} · ${v4x(it.label)}</div><div class="sr-snip">${v4x(String(st).replace(/\s+/g,' ').slice(0,120))}</div></div>`;
    }).join('');
  }
  if(r.ps.length){
    h += `<div class="sr-group">原文 · 听力稿 / 阅读材料（${r.ps.length}）</div>`;
    h += r.ps.map(({it})=>{
      const i = it.low.indexOf(q.split(/\s+/)[0]);
      const snip = it.txt.slice(Math.max(0,i-40), i+150).replace(/\s+/g,' ');
      return `<div class="sr-item" data-jumpp="${it.bid}|${it.pi}"><div class="sr-meta">U${it.u} · ${v4x(it.g)} · ${v4x(it.title)}</div><div class="sr-snip">…${v4x(snip)}…</div></div>`;
    }).join('');
  }
  if(r.cards.length){
    h += `<div class="sr-group">讲义（${r.cards.length}）</div>`;
    h += r.cards.map(({it})=>{
      const i = it.low.indexOf(q.split(/\s+/)[0]);
      const snip = it.txt.slice(Math.max(0,i-50), i+150).replace(/\s+/g,' ');
      return `<div class="sr-item" data-jump="${ckey(it.u,it.gi,it.ci)}"><div class="sr-meta">U${it.u} · ${v4x(it.g)}</div><div class="sr-snip">…${v4x(snip)}…</div></div>`;
    }).join('');
  }
  if(!h) h = '<div class="sr-item" style="color:var(--muted)">未检索到匹配内容，试试更短的关键词</div>';
  SR_BOX.innerHTML = h;
  SR_BOX.className='searchresults show';
}
function v5JumpPassage(bid, pi){
  const b = qbBlockOf(bid); if(!b) return;
  closeSC();
  if(curUnit !== b.unit){ curUnit = b.unit; S.unit = curUnit; saveState(); renderUnit(); }
  const st = v5St(bid); st.reveal[pi] = true; qbSave(); v5Redraw(bid);
  const el = document.querySelector(`#qb-${CSS.escape(bid)} .qb-passage[data-passage="${pi}"]`);
  if(el){ el.scrollIntoView({behavior:'auto',block:'start'}); el.classList.add('v5-flash'); setTimeout(()=>el.classList.remove('v5-flash'),2400); }
}

/* ---------- 键盘快捷键 / 无障碍 ---------- */
let v5ActiveQ = null;
document.addEventListener('focusin', e=>{ const q=e.target.closest && e.target.closest('.lv-q'); if(q) v5ActiveQ=q; });
document.addEventListener('click', e=>{ const q=e.target.closest && e.target.closest('.lv-q'); if(q) v5ActiveQ=q; }, true);
document.addEventListener('keydown', e=>{
  if(e.ctrlKey||e.metaKey||e.altKey) return;
  const t = e.target;
  if(t && t.closest && t.closest('input,textarea,select,[contenteditable]')){
    // 填空/完形输入框里：回车 = 检查并跳到下一空
    if(e.key==='Enter' && t.dataset && t.dataset.qb==='v5cz'){
      e.preventDefault(); v5CheckOneCloze(t);
      const wrap = t.closest('.v5-cloze'); if(wrap){ const ins=[...wrap.querySelectorAll('input.v5-cz')]; const i=ins.indexOf(t); if(ins[i+1]) ins[i+1].focus(); }
      return;
    }
    if(e.key==='Enter' && t.dataset && t.dataset.qb==='v5fill'){
      e.preventDefault(); v5CheckOne(t.dataset.bid, t.dataset.k); return;
    }
    return;
  }
  if(!v5ActiveQ || !document.body.contains(v5ActiveQ)) return;
  const q = v5ActiveQ, key = e.key.toLowerCase();
  const opts = [...q.querySelectorAll('.lv-opt')];
  if(opts.length){
    let idx = -1;
    if(/^[1-9]$/.test(key)) idx = +key-1;
    else if(/^[a-e]$/.test(key)) idx = key.charCodeAt(0)-97;
    if(idx>=0 && opts[idx]){ e.preventDefault(); opts[idx].click(); return; }
  }
  if(key==='enter'){ const b=q.querySelector('[data-qb="v5check"]'); if(b){ e.preventDefault(); b.click(); } return; }
  if(key==='j'||key==='n'||key==='k'||key==='p'){
    const all=[...document.querySelectorAll('.lv-q')]; const i=all.indexOf(q);
    const ni = (key==='j'||key==='n') ? i+1 : i-1;
    if(all[ni]){ e.preventDefault(); v5ActiveQ=all[ni]; all[ni].scrollIntoView({block:'center'}); }
  }
});

/* ---------- 事件委托（v5 专有动作） ---------- */
document.addEventListener('click', e=>{
  const el = e.target.closest && e.target.closest('[data-qb]');
  if(el){
    const a = el.dataset.qb, bid = el.dataset.bid||'';
    if(a==='v5pick'){ v5Pick(bid, el.dataset.k, el.dataset.l, el.dataset.t); return; }
    if(a==='v5check'){ v5CheckOne(bid, el.dataset.k); return; }
    if(a==='czall'){ v5CheckClozeAll(bid, +el.dataset.p, el.dataset.cq||''); return; }
    if(a==='v5wb'){
      const cl = el.closest('.v5-cloze'); if(!cl) return;
      const ins = [...cl.querySelectorAll('input.v5-cz')].filter(i=>i.dataset.k && !i.readOnly);
      const t = ins.find(i=>!i.value.trim());
      if(!t){ v5Say('本段已填满，可点「批改本段」'); return; }
      t.value = el.dataset.w;
      t.dispatchEvent(new Event('input',{bubbles:true}));
      t.focus();
      return;
    }
  }
  const v = e.target.closest && e.target.closest('[data-v5]');
  if(v){
    const act = v.dataset.v5;
    if(act.indexOf('jump:')===0){ const k=act.slice(5); const f=v5FindItemByKey(k); if(f) v5JumpQ(f.b.id, f.pi, f.qi); return; }
    if(act.indexOf('unwrong:')===0){ delete IQ.wrong[act.slice(8)]; qbSave(); v5RenderSc(); v5TabCounts(); return; }
    if(act.indexOf('unfav:')===0){ delete IQ.fav[act.slice(6)]; qbSave(); v5RenderSc(); v5TabCounts(); return; }
    if(act==='sc:clearhist'){ IQ.history=[]; qbSave(); v5RenderSc(); return; }
    if(act==='sc:paperwrong'){ v5StartPaper({scope:'wrong', types:PAPER_TYPES, count:10, shuffleOpt:true}); return; }
    if(act==='sc:paperwrongall'){ v5StartPaper({scope:'wrong', types:PAPER_TYPES, count:30, shuffleOpt:true}); return; }
    if(act==='sc:paperfav'){ v5StartPaper({scope:'fav', types:PAPER_TYPES, count:20, shuffleOpt:true}); return; }
    if(act==='sc:makepaper'){
      const scope = (document.getElementById('v5pScope')||{}).value||'all';
      const count = +((document.getElementById('v5pCount')||{}).value||20);
      const sh = !!((document.getElementById('v5pShuffle')||{}).checked);
      const types = [...document.querySelectorAll('[data-v5type]')].filter(x=>x.checked).map(x=>x.dataset.v5type);
      if(!types.length){ alert('至少选择一种题型'); return; }
      v5StartPaper({scope:scope, types:types, count:count, shuffleOpt:sh});
      return;
    }
    if(act.indexOf('tab:')===0){ SC_TAB=act.slice(4); v5RenderSc(); return; }
    if(act.indexOf('open:')===0){ openSC(act.slice(5)); return; }
    if(act==='sc:close'){ closeSC(); return; }
    if(act==='paper:close'){ v5ClosePaper(); return; }
  }
  const j = e.target.closest && e.target.closest('.sr-item[data-jumpq],.sr-item[data-jumpp],.sr-item[data-jump]');
  if(j && j.closest('#searchResults')){
    SR_BOX.className='searchresults'; SR_INPUT.value='';
    if(j.dataset.jumpq){ const [b,p,q]=j.dataset.jumpq.split('|'); v5JumpQ(b,+p,+q); }
    else if(j.dataset.jumpp){ const [b,p]=j.dataset.jumpp.split('|'); v5JumpPassage(b,+p); }
  }
});
document.addEventListener('change', e=>{
  const el = e.target;
  if(el && el.dataset && el.dataset.qb==='v5cz'){ v5CheckOneCloze(el); return; }
});
document.addEventListener('input', e=>{
  const el = e.target; if(!el || !el.dataset) return;
  if(el.dataset.qb==='v5cz'){ const k=el.dataset.k; if(!k) return; const st=v5St(el.dataset.bid); if(st.submitted) return; if(!st.t0) st.t0=Date.now(); st.ans[k]=el.value; qbSave(); return; }
  if(el.dataset.qb==='v5fill'){ const st=v5St(el.dataset.bid); if(!st.t0) st.t0=Date.now(); st.ans[el.dataset.k]=el.value; qbSave(); return; }
  if(el.dataset.qb==='v5type'){ const st=v5St(el.dataset.bid); if(!st.t0) st.t0=Date.now(); st.ans[el.dataset.k]=el.value; qbSave(); return; }
});
document.addEventListener('focusout', e=>{
  const el = e.target;
  if(el && el.dataset && el.dataset.qb==='v5fill' && el.value.trim()){
    const bid=el.dataset.bid, k=el.dataset.k, st=v5St(bid); if(st.submitted || st.checked[k]) return;
    v5CheckOne(bid, k);
  }
});

/* ---------- 顶栏/侧栏入口与样式 ---------- */
function v5InjectUI(){
  // 顶栏按钮
  const top = document.querySelector('.topbar'); const anchor = document.getElementById('aiOpenTop');
  if(top && !document.getElementById('v5ScBtn')){
    const b = document.createElement('button'); b.className='tb-btn'; b.id='v5ScBtn'; b.title='学情中心：错题本 / 收藏夹 / 成绩历史 / 总进度 / 随机组卷'; b.textContent='📊 学情';
    b.onclick = ()=>openSC();
    if(anchor && anchor.parentNode===top) top.insertBefore(b, anchor); else top.appendChild(b);
  }
  if(!document.getElementById('v5SC')){
    const wrap = document.createElement('div');
    wrap.innerHTML = `
<aside class="v5-drawer" id="v5SC" aria-hidden="true" role="dialog" aria-label="学情中心">
  <div class="v5-sc-h"><b>📊 学情中心</b><span class="lv-note" id="v5ScSub"></span><button class="lv-btn" data-v5="sc:close" style="margin-left:auto">✕ 关闭</button></div>
  <div class="v5-tabs" id="v5ScTabs">
    <button data-v5="tab:wrong">错题本 <i id="v5Nw">0</i></button>
    <button data-v5="tab:fav">收藏夹 <i id="v5Nf">0</i></button>
    <button data-v5="tab:hist">成绩历史</button>
    <button data-v5="tab:prog">总进度</button>
    <button data-v5="tab:paper">随机组卷</button>
  </div>
  <div class="v5-sc-body" id="v5ScBody"></div>
</aside>
<div class="v5-paper" id="v5Paper" role="dialog" aria-label="随机练习卷">
  <div class="v5-paper-h"><b id="v5PaperTitle">随机练习</b><span class="lv-note">本卷为临时卷，交卷后计入成绩历史；错题回写错题本</span><button class="lv-btn" data-v5="paper:close" style="margin-left:auto">✕ 关闭并退出</button></div>
  <div class="v5-paper-body" id="v5PaperBody"></div>
</div>
<div id="v5live" class="v5-sr" aria-live="polite" aria-atomic="true"></div>`;
    while(wrap.firstChild) document.body.appendChild(wrap.firstChild);
  }
  // 侧栏入口
  const sb = document.getElementById('sidebar');
  if(sb && !document.getElementById('v5Side')){
    const box = document.createElement('div'); box.id='v5Side'; box.className='v5-side';
    box.innerHTML = `<div class="v5-side-t">学情与练习</div>
      <button data-v5="open:wrong">📕 错题本 <i id="v5Sw">0</i></button>
      <button data-v5="open:fav">★ 收藏夹 <i id="v5Sf">0</i></button>
      <button data-v5="open:hist">📈 成绩历史</button>
      <button data-v5="open:prog">📊 总进度</button>
      <button data-v5="open:paper">🎲 随机组卷</button>`;
    const foot = sb.lastElementChild;
    sb.insertBefore(box, foot || null);
    const st = document.createElement('style');
    st.textContent = `
.v5-side{margin-top:14px;padding:10px;border-top:1px solid var(--line);display:flex;flex-direction:column;gap:5px}
.v5-side-t{font-size:12px;font-weight:700;color:var(--muted);margin-bottom:2px}
.v5-side button{text-align:left;border:1px solid var(--line2);background:var(--paper);color:var(--ink2);border-radius:8px;padding:6px 9px;font-size:12.5px}
.v5-side button:hover{border-color:var(--accent);color:var(--accent)}
.v5-side i{font-style:normal;font-weight:700;color:var(--accent);margin-left:4px}`;
    document.head.appendChild(st);
  }
}
function v5InjectStyle(){
  if(document.getElementById('v5css')) return;
  const st = document.createElement('style'); st.id='v5css';
  st.textContent = `
/* ===== v5 交互样式 ===== */
.v5-sec{border:1px solid var(--line);border-radius:12px;padding:10px 12px;margin:10px 0;background:var(--card)}
.v5-sec-h{display:flex;gap:8px;flex-wrap:wrap;align-items:baseline;margin-bottom:4px}
.v5-sec-t{font-weight:700;color:var(--accent);font-size:13.5px}
.v5-sec-m{font-size:12px;color:var(--muted)}
.v5-instr{font-size:12.5px;color:var(--ink2);background:var(--paper);border-left:3px solid var(--accent);padding:5px 8px;border-radius:0 6px 6px 0;margin:4px 0 6px;line-height:1.6}
.v5-qinstr{font-size:12px;color:var(--muted);margin:-2px 0 6px 26px}
.v5-stem{flex:1 1 60%}
.v5-stem-line{font-family:var(--serif);font-size:calc(15px * var(--fs));line-height:1.8}
.v5-in{border:0;border-bottom:2px solid var(--accent);background:var(--accent-soft);border-radius:5px 5px 0 0;padding:2px 8px;font-size:calc(15px * var(--fs));font-family:var(--sans);min-width:110px;color:var(--ink);text-align:center}
.v5-in:focus{outline:2px solid var(--accent);outline-offset:1px}
.v5-q.done .lv-opt{cursor:default}
.v5-fb{margin-top:8px}
.v5-fb.okf{border-color:var(--accent);background:var(--accent-soft)}
.v5-fb.nof{border-color:var(--danger);background:var(--danger-soft)}
.v5-fb .lv-btn{margin-top:6px}
.v5-cloze{font-family:var(--serif);font-size:calc(15px * var(--fs));line-height:2.15;background:var(--paper);border:1px solid var(--line);border-radius:10px;padding:10px 12px}
.v5-cz-w{display:inline-flex;align-items:center;gap:2px;margin:0 2px;vertical-align:baseline}
.v5-cz{width:auto;min-width:88px;max-width:220px;border:0;border-bottom:2px solid var(--accent);background:var(--accent-soft);border-radius:5px 5px 0 0;padding:1px 6px;font-size:calc(14.5px * var(--fs));font-family:var(--sans);color:var(--ink);text-align:center}
.v5-cz:focus{outline:2px solid var(--accent);outline-offset:1px}
.v5-cz.ok{border-bottom-color:var(--accent);background:var(--accent-soft);color:var(--accent2);font-weight:700}
.v5-cz.no{border-bottom-color:var(--danger);background:var(--danger-soft);color:var(--danger);font-weight:700}
.v5-cz.miss{border-bottom-color:var(--danger);background:var(--danger-soft)}
.v5-cz-n{font-size:10.5px;color:var(--muted);font-family:var(--sans)}
.v5-cz-blank{color:var(--muted);border-bottom:2px dotted var(--line2);padding:0 6px;font-family:var(--mono,monospace);font-size:13px}
.v5-wb{display:flex;flex-wrap:wrap;gap:5px;align-items:center;background:var(--paper);border:1px dashed var(--line2);border-radius:9px;padding:6px 8px;margin-bottom:8px;font-family:var(--sans)}
.v5-wb-t{font-size:11.5px;color:var(--muted);margin-right:4px}
.v5-wb-w{border:1px solid var(--line2);background:var(--card);color:var(--ink);border-radius:7px;padding:2px 8px;font-size:12.5px;cursor:pointer}
.v5-wb-w:hover{border-color:var(--accent);color:var(--accent)}
.v5-cz-bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:10px;font-family:var(--sans)}
.v5-cz-rev{display:flex;flex-wrap:wrap;gap:5px;margin-top:6px;font-family:var(--sans);font-size:12px}
.v5-cztag{border-radius:6px;padding:1px 6px;font-size:11.5px;border:1px solid var(--line2)}
.v5-cztag.ok{background:var(--accent-soft);color:var(--accent);border-color:transparent}
.v5-cztag.no{background:var(--danger-soft);color:var(--danger);border-color:transparent}
.v5-flash{outline:3px solid var(--accent);outline-offset:3px;border-radius:10px;transition:outline-color .3s}
.v5-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
/* 学情中心 */
.v5-drawer{position:fixed;top:0;right:0;bottom:0;width:min(460px,100vw);background:var(--card);border-left:1px solid var(--line);box-shadow:-8px 0 30px rgba(0,0,0,.16);transform:translateX(102%);transition:transform .2s ease;z-index:90;display:flex;flex-direction:column}
.v5-drawer.open{transform:none}
.v5-sc-h{display:flex;align-items:center;gap:8px;padding:12px 14px;border-bottom:1px solid var(--line)}
.v5-tabs{display:flex;gap:4px;padding:8px 10px;border-bottom:1px solid var(--line);flex-wrap:wrap}
.v5-tabs button{border:1px solid var(--line2);background:var(--paper);color:var(--ink2);border-radius:8px;padding:5px 9px;font-size:12.5px}
.v5-tabs button.on{background:var(--accent);color:#fff;border-color:var(--accent)}
.v5-tabs i{font-style:normal;font-weight:700;margin-left:2px}
.v5-sc-body{flex:1;overflow:auto;padding:10px 12px 30px}
.v5-sc-tools{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:6px 0}
.v5-sc-item{border:1px solid var(--line);border-radius:10px;padding:8px 10px;margin:7px 0;background:var(--paper)}
.v5-sc-q{font-family:var(--serif);font-size:14px;line-height:1.55;margin-bottom:3px}
.v5-hist{font-size:12.5px}
.v5-hist-t{color:var(--muted)}
.v5-prog-row{display:flex;align-items:center;gap:8px;margin:6px 0;font-size:12.5px}
.v5-prog-row>span{width:62px;flex:none;color:var(--muted)}
.v5-prog-bar{flex:1;height:9px;background:var(--line);border-radius:6px;overflow:hidden}
.v5-prog-bar i{display:block;height:100%;background:var(--accent)}
.v5-prog-bar i.warn{background:var(--danger)}
.v5-utable{width:100%;border-collapse:collapse;font-size:12px}
.v5-utable th,.v5-utable td{border-bottom:1px solid var(--line);padding:4px 5px;text-align:left}
.v5-utable th{color:var(--muted);font-weight:600}
.v5-form{display:flex;flex-direction:column;gap:8px;font-size:13px}
.v5-form label{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
.v5-form select{border:1px solid var(--line2);background:var(--paper);color:var(--ink);border-radius:7px;padding:4px 6px}
.v5-form-types{display:flex;flex-wrap:wrap;gap:4px 10px;font-size:12px;background:var(--paper);border:1px solid var(--line);border-radius:8px;padding:7px 8px}
/* 随机卷 */
.v5-paper{position:fixed;inset:0;background:var(--paper);z-index:80;display:none;flex-direction:column}
.v5-paper.open{display:flex}
.v5-paper-h{display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding:10px 14px;border-bottom:1px solid var(--line);background:var(--card)}
.v5-paper-body{flex:1;overflow:auto;padding:12px 14px 60px;max-width:960px;width:100%;margin:0 auto}
/* 搜索结果分组 */
.sr-group{font-size:11px;font-weight:700;color:var(--muted);padding:5px 8px 2px}
@media(max-width:760px){
  .v5-sec{padding:8px 9px}
  .v5-cz{min-width:70px}
  .v5-drawer{width:100vw}
  #v5ScBtn{display:none}
}
@media print{
  .topbar,.sidebar,.qb-ctrl,.qb-head .qb-param,.ai-toggle,.ai-drawer,.backdrop,.handout-bar,.qb-review,.v5-drawer,.v5-paper,.v5-tools,.lv-btn,.reveal-bar{display:none!important}
  .handout-box{display:block!important}
  .app{display:block}
  .main{max-width:none;padding:0}
  body{background:#fff}
}`;
  document.head.appendChild(st);
}

/* ---------- 覆盖 renderUnit / renderSidebar ---------- */
function v5AfterRender(){
  // 更新引导文案（v5 能力说明）
  try{
    const main = document.getElementById('main');
    const notices = main.querySelectorAll('.notice');
    if(notices[1]) notices[1].innerHTML = '📝 <strong>交互练习引擎 v5</strong>：每题按题型独立交互——<b>单选/多选/选词填空点选即判</b>，<b>完形填空一段多空、回车逐空判分</b>，<b>词汇/构词/短语填空打字即判</b>，<b>翻译/问答提交后对照参考答案自评</b>。判错自动进「📊 学情 · 错题本」，可一键错题重练、收藏重练或按范围/题型/题量随机组卷；学情中心还提供成绩历史与总进度。逐页讲义默认折叠，按需展开对照。';
    if(notices[0]) notices[0].textContent = '📌 使用说明：左侧按教材单元与板块导航；点击「🔊 朗读 / 读题」使用统一 Edge 音色跟读；视听说 1 Further listening 可切换官方原声（需联网），视听说 2 统一使用 Edge TTS；键盘 1-9 / A-E 选选项、Enter 检查、J/K 上下题；右下角「AI 学习助手」支持基于本册全文的检索答疑。';
  }catch(e){}
  v5TabCounts();
  const sw=document.getElementById('v5Sw'), sf=document.getElementById('v5Sf');
  if(sw) sw.textContent = v5WrongList().length;
  if(sf) sf.textContent = v5FavList().length;
  v5RefreshScIfOpen();
}
window.renderUnit = function(){
  ORIG.renderUnit();
  v5AfterRender();
};
window.renderSidebar = function(){
  ORIG.renderSidebar();
  const st = document.getElementById('v5Side'); if(!st) v5InjectUI();
  const sw=document.getElementById('v5Sw'), sf=document.getElementById('v5Sf');
  if(sw) sw.textContent = v5WrongList().length;
  if(sf) sf.textContent = v5FavList().length;
  // 侧栏进度：讲义 + 练习双进度
  const pt = document.getElementById('progText');
  if(pt){
    const total = DATA.meta.cards||1, done = Object.keys(S.visited||{}).filter(k=>String(k).indexOf('rev-')!==0).length;
    let ta=0, da=0; v5Books().forEach(b=>{ const stt=v5St(b.id); v5ItemsOf(b).forEach(it=>{ ta++; if(stt.ans[v5ItemKey(b.id,it)]) da++; }); });
    pt.textContent = '讲义 '+Math.round(done/total*100)+'% · 练习 '+(ta?Math.round(da/ta*100):0)+'%';
    pt.title = '讲义已读 '+done+'/'+total+' · 练习已答 '+da+'/'+ta;
  }
  const gb = document.querySelectorAll('.gbtn'); // 板块按钮上追加练习进度
  gb.forEach(btn=>{
    const m = /^g-(\d+)$/.exec(btn.dataset.g||''); if(!m) return;
    const b = qbBlock(curUnit, +m[1]); if(!b) return;
    const stt = v5St(b.id), items = v5ItemsOf(b);
    const ck = items.filter(it=>{ const k=v5ItemKey(b.id,it); return stt.submitted || stt.checked[k] || stt.czck[k]; }).length;
    const cnt = btn.querySelector('.cnt');
    if(cnt && !btn.dataset.v5c){ btn.dataset.v5c='1'; cnt.textContent = cnt.textContent + ' · 题 ' + ck + '/' + items.length; }
  });
};
window.qbItems = v5Items;
window.qbScore = v5Score;
window.qbSubmit = v5Submit;
window.qbRedo = v5Redo;
window.qbInlineHtml = v5InlineHtml;
window.qbRedraw = v5Redraw;
window.qbQueue = v5Queue;
window.qbExportPaper = v5ExportPaper;

/* ---------- 覆盖搜索 ---------- */
SR_INPUT.oninput = v5RenderSearch;

/* ---------- 深链：#nhce_<book>_u<unit>-g<gi> 或 #<book>-u<unit>-g<gi> ---------- */
function v5HashGo(){
  const h = (location.hash||'').replace(/^#/,'');
  if(!h) return;
  const m = /^(?:nhce_)?([a-z]{2}\d)_?u(\d+)[-_](?:g(\d+)|(further|school|home|test|unit))/.exec(h);
  if(!m) return;
  const u = +m[2];
  if(!DATA.units.some(x=>x.num===u)) return;
  setTimeout(()=>{
    if(curUnit!==u){ curUnit=u; S.unit=u; saveState(); renderUnit(); }
    if(m[3]!=null){ setTimeout(()=>{ const el=document.getElementById('qb-'+m[1]+'-u'+u+'-g'+m[3]); if(el){ el.scrollIntoView({behavior:'auto',block:'start'}); el.classList.add('v5-flash'); setTimeout(()=>el.classList.remove('v5-flash'),2200);} },150); }
    else {
      const kw = m[4];
      const map = {further:'Further', school:'School', home:'Home', test:'Test', unit:'Unit'};
      const gs = [...document.querySelectorAll('.qb-inline')];
      const t = gs.find(el=>new RegExp(map[kw]||kw,'i').test(el.id) || new RegExp(map[kw]||kw,'i').test((el.previousElementSibling&&el.previousElementSibling.textContent)||''));
      if(t) t.scrollIntoView({behavior:'auto',block:'start'});
    }
  }, 60);
}
window.addEventListener('hashchange', v5HashGo);

/* ---------- 启动 ---------- */
v5InjectStyle();
v5InjectUI();
(function(){ const bd=document.getElementById('backdrop'); if(bd) bd.addEventListener('click', ()=>{ closeSC(); }); })();
// 让旧版 renderUnit 初始渲染以 v5 重绘一次
try{ renderUnit(); }catch(e){ console.error(e); }
v5HashGo();
})();
