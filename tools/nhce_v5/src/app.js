
const DATA = JSON.parse(document.getElementById('course-data').textContent);
const BOOKS = [
  ['rw1','读写教程 1','../nhcerw1/student.html'],
  ['rw2','读写教程 2','../nhcerw2/student.html'],
  ['ls1','视听说教程 1','../nhcels1/student.html'],
  ['ls2','视听说教程 2','../nhcels2/student.html']
];
const KEY = 'nhce4_' + DATA.meta.book + '_state_v1';
let S = Object.assign({unit:1, mode:'study', theme:'light', fs:1, revealAll:false, visited:{}, starred:{}, quiz:{}}, loadState());
let curUnit = S.unit, speaking = false, speechQueue = [], speechIdx = 0, activeCardKey = null;

function loadState(){ try{ return JSON.parse(localStorage.getItem(KEY)||'{}'); }catch(e){ return {}; } }
function saveState(){ try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){} }
function esc(s){ return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function ckey(u,gi,ci){ return u+'-'+gi+'-'+ci; }
function isLS(){ return DATA.meta.book.startsWith('ls'); }

/* ---------- 初始化 UI ---------- */
document.getElementById('booklinks').innerHTML = BOOKS.map(([k,t,f])=>
  `<a href="${f}" class="${k===DATA.meta.book?'cur':''}">${t}</a>`).join('');
document.title = DATA.meta.title + ' · AI互动课件';
document.documentElement.dataset.theme = S.theme;
document.documentElement.style.setProperty('--fs', S.fs);
document.getElementById('modeStudy').classList.toggle('on', S.mode==='study');
document.getElementById('modeQuiz').classList.toggle('on', S.mode==='quiz');

document.getElementById('menuBtn').onclick = ()=>document.getElementById('sidebar').classList.toggle('open');
document.getElementById('themeBtn').onclick = ()=>{ S.theme = S.theme==='light'?'dark':'light'; document.documentElement.dataset.theme=S.theme; saveState(); };
document.getElementById('modeStudy').onclick = ()=>setMode('study');
document.getElementById('modeQuiz').onclick = ()=>setMode('quiz');
function setMode(m){
  S.mode=m;
  document.getElementById('modeStudy').classList.toggle('on',m==='study');
  document.getElementById('modeQuiz').classList.toggle('on',m==='quiz');
  /* 学习/自测模式与 QB 盲听联动：自测=盲听+隐藏答案；学习=显示材料，便于教师讲解与学生对照 */
  if(typeof IQ!=='undefined'){
    IQ.blind=(m==='quiz');
    if(CLASSROOM && CLASSROOM.on) CLASSROOM={on:false,bid:'',cur:0,revealMode:'one'};
    if(typeof qbSave==='function') qbSave();
  }
  saveState(); renderUnit();
}

/* ---------- 侧栏 ---------- */
function renderSidebar(){
  document.getElementById('unitList').innerHTML = DATA.units.map(u=>
    `<button class="unitbtn ${u.num===curUnit?'active':''}" data-u="${u.num}">
      <span class="u">U${u.num}</span><span>${esc(u.title)}</span></button>`).join('');
  document.querySelectorAll('.unitbtn').forEach(b=>b.onclick=()=>{ curUnit=+b.dataset.u; S.unit=curUnit; saveState(); renderSidebar(); renderUnit(); document.getElementById('sidebar').classList.remove('open'); window.scrollTo(0,0); });
  const u = DATA.units.find(x=>x.num===curUnit);
  let html = u.groups.map((g,i)=>{
    const n = g.cards.length;
    const done = g.cards.filter((c,j)=>S.visited[ckey(u.num,i,j)]).length;
    return `<button class="gbtn" data-g="g-${i}"><span>${esc(g.name)}</span><span class="cnt">${done}/${n}</span></button>`;
  }).join('');
  if(isLS()){
    const fl = u.groups.findIndex(g=>g.bare==='Further listening');
    if(fl>=0) html += `<button class="gbtn future" data-g="g-${fl}">★ 直达 Further listening（${u.groups[fl].cards.length} 页）</button>`;
    const ut = u.groups.findIndex(g=>g.bare==='Unit test');
    if(ut>=0) html += `<button class="gbtn future" data-g="g-${ut}">★ 直达 Unit test（${u.groups[ut].cards.length} 页）</button>`;
  }
  document.getElementById('groupList').innerHTML = html;
  document.querySelectorAll('.gbtn').forEach(b=>b.onclick=()=>{
    const el = document.getElementById(b.dataset.g); if(el) el.scrollIntoView({behavior:'auto',block:'start'});
    document.getElementById('sidebar').classList.remove('open');
  });
  const total = DATA.meta.cards, done = Object.keys(S.visited).length;
  document.getElementById('progText').textContent = Math.round(done/total*100)+'%';
}

/* ---------- 主内容 ---------- */
const TYPE_LABEL = {1:'参考答案 / 解析',2:'听力原文 / Script'};
function parseMCQ(body){
  // split stem & A-D options from a body text
  const re = /(?:^|[\n\s])([A-D])[\.、\)]\s+/g;
  const marks = []; let m;
  while((m = re.exec(body)) !== null) marks.push({letter:m[1], start:m.index + m[0].indexOf(m[1]), end:m.index + m[0].length});
  // filter to a consecutive A,B,C,D sequence
  for(let i=0;i<marks.length;i++){
    if(marks[i].letter!=='A') continue;
    let seq=[marks[i]];
    for(let j=i+1;j<marks.length && seq.length<4;j++) if(marks[j].letter===String.fromCharCode(65+seq.length)) seq.push(marks[j]);
    if(seq.length<4) continue;
    const stem = body.slice(0, seq[0].start).trim();
    const opts = seq.map((s,idx)=>({letter:s.letter, text:body.slice(s.end, idx<3?seq[idx+1].start:body.length).replace(/\s{2,}/g,' ').trim()}));
    if(opts.every(o=>o.text.length>0) && stem.length>3) return {stem, opts};
    break;
  }
  return null;
}
function renderBlock(typ, text, key, revealed){
  const hidden = S.mode==='quiz' && (typ===1||typ===2) && !revealed;
  let cls = 'blk t'+typ + (hidden?' hidden-blk':'');
  let prefix = (typ===1||typ===2)?`<span class="blk-label">${TYPE_LABEL[typ]}</span>`:'';
  let content = esc(text);
  if(S.mode==='quiz' && typ===0 && /_{4,}/.test(text)){
    content = content.replace(/_{4,}/g, '<input class="blank" data-ans="" placeholder="填空">');
  }
  return `<div class="${cls}" data-blk="${key}">${prefix}${content}</div>`;
}
function renderCard(u, g, gi, ci){
  const c = g.cards[ci], slide=c[0], sec=c[1], sub=c[2], ans=c[3], blocks=c[4];
  const key = ckey(u.num,gi,ci), visited = !!S.visited[key], starred = !!S.starred[key];
  const revealed = !!S.revealAll || !!S.visited['rev-'+key];
  const hasHidden = blocks.some(b=>b[0]===1||b[0]===2);
  const quiz = S.quiz[key] || null;
  let bodyHtml = '';
  // MCQ interactive widget
  let mcqDone = false;
  if(ans && /^[A-D](,[A-D])?$/.test(ans)){
    for(const [typ,txt] of blocks){
      if(typ!==0) continue;
      const p = parseMCQ(txt);
      if(p){ mcqDone = true;
        const correct = quiz ? quiz.correct : (S.mode==='study');
        bodyHtml += `<div class="mcq" data-mcq="${key}" data-ans="${ans}"><div class="stem">${esc(p.stem)}</div>` +
          p.opts.map(o=>{
            const isC = ans.includes(o.letter);
            const cls = (quiz && quiz.sel===o.letter) ? (isC?'opt correct':'opt wrong') : (correct && isC?'opt correct':'opt');
            const tag = (quiz && quiz.sel===o.letter) ? (isC?'<span class="tag">✓ 正确</span>':'<span class="tag">✗ 再想想</span>') : (correct&&isC?'<span class="tag">正确答案</span>':'');
            return `<button class="${cls}" data-sel="${o.letter}" data-key="${key}"><span class="letter">${o.letter}.</span><span>${esc(o.text)}</span>${tag}</button>`;
          }).join('') + `</div>`;
        break;
      }
    }
  }
  for(let bi=0;bi<blocks.length;bi++){
    const [typ,txt] = blocks[bi];
    if(mcqDone && typ===0 && parseMCQ(txt)) continue;
    bodyHtml += renderBlock(typ, txt, key+'-'+bi, revealed);
  }
  let revealBar = (S.mode==='quiz' && hasHidden && !revealed) ?
    `<div class="reveal-bar"><button class="reveal-btn" data-rev="${key}">👁 显示答案 / 听力原文</button></div>` : '';
  let checkBar = (S.mode==='quiz' && blocks.some(b=>b[0]===0 && /_{4,}/.test(b[1]))) ?
    `<div class="reveal-bar"><button class="reveal-btn" data-check="${key}">✓ 核对填空</button></div>` : '';
  return `<article class="card ${visited?'visited':''} ${starred?'starred':''}" id="c-${key}" data-card="${key}">
    <div class="card-h">

      ${sec!=='Unit'?`<span class="pill">${esc(sec)}</span>`:''}
      ${sub?`<span class="pill sub">${esc(sub)}</span>`:''}
      ${ans?`<span class="pill ans">答案 ${esc(ans)}</span>`:''}
      <div class="card-actions">
        <button class="mini" data-speak="${key}">🔊 朗读</button>
        ${hasHidden?`<button class="mini" data-rev="${key}">${revealed?'隐藏答案':'显示答案'}</button>`:''}
        <button class="mini ai" data-ask="${key}">✦ 问AI</button>
        <button class="mini" data-star="${key}" title="收藏">${starred?'★':'☆'}</button>
      </div>
    </div>
    <div class="card-b">${bodyHtml}</div>
    ${revealBar}${checkBar}
    <div class="card-f"><span>${esc(g.name)}</span>
      <span style="margin-left:auto"><button class="mini" data-done="${key}">${visited?'✓ 已学':'标记已学'}</button></span>
    </div>
  </article>`;
}
/* 讲义呈现层折叠：交互题唯一承载，逐页讲义按需展开 */
const HO_KEY='nhce4-handout-open-v42';
let HO={}; try{HO=JSON.parse(localStorage.getItem(HO_KEY)||'{}');}catch(e){}
function hoSave(){ try{localStorage.setItem(HO_KEY,JSON.stringify(HO));}catch(e){} }
function hoOn(u,gi){ return !!HO[u+'-'+gi] || !!HO[u+'-all']; }
function hoBtnLabel(u,gi,pages){ return hoOn(u,gi)?'📕 收起对照讲义':'📖 展开对照讲义（'+pages+' 页）'; }
function hoToggle(u,gi,btn){
  const box=document.getElementById('ho-'+u+'-'+gi); if(!box) return;
  const on=box.classList.toggle('open'); HO[u+'-'+gi]=on;
  if(!on && HO[u+'-all']) HO[u+'-all']=false;
  hoSave(); btn.textContent=hoBtnLabel(u,gi,box.dataset.pages);
}
function hoToggleUnit(u,btn){
  const boxes=document.querySelectorAll('.handout-box[data-unit="'+u+'"]');
  const on=!HO[u+'-all']; HO[u+'-all']=on;
  boxes.forEach(b=>{ b.classList.toggle('open',on);
    const t=document.querySelector('[data-ho="'+u+'-'+b.dataset.gi+'"]');
    if(t) t.textContent=hoBtnLabel(u,b.dataset.gi,b.dataset.pages); });
  btn.textContent=on?'📕 收起本单元全部讲义':'📖 展开本单元全部讲义'; hoSave();
}
function renderUnit(){
  const u = DATA.units.find(x=>x.num===curUnit);
  const cards = u.groups.reduce((s,g)=>s+g.cards.length,0);
  let html = `<section class="hero">
    <div class="eyebrow">${esc(DATA.meta.short)} · Unit ${u.num}</div>
    <h2>${esc(u.title)}</h2>
    <div class="sub">依据外研社官方教学材料逐页整理，保持教材原有结构、题目与答案解析。</div>
    <div class="stat">
      <span class="chip">板块 <b>${u.groups.length}</b></span>
      <span class="chip">课件页 <b>${cards}</b></span>
      <span class="chip">全册 <b>${DATA.meta.cards}</b> 页 / <b>${(DATA.meta.chars/10000).toFixed(1)}</b> 万字</span>
      <span class="chip">模式 <b>${S.mode==='study'?'学习（全量展示）':'自测（隐藏答案）'}</b></span>
    </div>
  </section>
  <div class="notice">📌 使用说明：左侧按教材单元与板块导航；点击「朗读」使用统一 Edge 音色跟读；视听说 1 Further listening 可一键播放官方原声（需联网，默认仍为 Edge TTS），视听说 2 因官方音频域名证书异常统一使用 Edge TTS；右下角「AI 学习助手」支持基于本册全文的检索答疑。</div>
  <div class="notice" style="border-color:var(--accent);background:var(--accent-soft)">📝 <strong>去重优选 · QB 交互练习唯一承载</strong>：同一练习不再重复呈现，以 U 校园官方权威题为准；<b>学生自主学测</b>：选「自测」自动盲听，逐题作答后提交判分并进行词汇·关键句·对照译文复盘；<b>教师课堂训练</b>：选「学习」或点板块内「🎓 课堂模式」，可投屏展示材料、逐题推进、临时显示讲解答案（不计入学生成绩）并查看课堂速览。下方逐页讲义默认折叠，按需展开查阅，不干扰自测。</div>`;
  const pathGroups = u.groups.map((g,gi)=>({g,gi})).filter(x=>qbBlock(u.num,x.gi));
  html += `<div class="study-path"><b>🧭 本单元学测路径</b><span class="lv-note">按「输入 → 交互练习 → 自测验收」顺序推进；点击直达对应板块，练习区唯一承载题目</span>
    <div class="lv-bar">${pathGroups.map((x,i)=>`<button class="lv-btn ${i===0?'primary':''}" data-path="g-${x.gi}">${i+1}. ${esc(x.g.bare||x.g.name)}</button>`).join('')}
    <button class="lv-btn" data-hoall="${u.num}">${HO[u.num+'-all']?'📕 收起本单元全部讲义':'📖 展开本单元全部讲义'}</button></div></div>`;
  u.groups.forEach((g,gi)=>{
    html += `<section class="group" id="g-${gi}">
      <div class="group-h"><h3>${esc(g.name)}</h3><span class="gm">${g.cards.length} 页</span></div>
      ${qbInlineHtml(u.num, gi)}
      <div class="handout-bar"><button class="lv-btn" data-ho="${u.num}-${gi}">${hoOn(u.num,gi)?'📕 收起对照讲义':'📖 展开对照讲义（'+g.cards.length+' 页）'}</button><span class="lv-note">与上方交互练习对应的逐页原文与解析，按需查阅；自测态折叠不剧透</span></div>
      <div class="handout-box ${hoOn(u.num,gi)?'open':''}" id="ho-${u.num}-${gi}" data-unit="${u.num}" data-gi="${gi}" data-pages="${g.cards.length}">${g.cards.map((c,ci)=>renderCard(u,g,gi,ci)).join('')}</div>
    </section>`;
  });
  document.getElementById('main').innerHTML = html;
  bindCards(u);
  renderSidebar();
}
function getCardByKey(key){
  const [u,gi,ci] = key.split('-').map(Number);
  const unit = DATA.units.find(x=>x.num===u);
  return {unit, group:unit.groups[gi], gi, ci, card:unit.groups[gi].cards[ci]};
}
let CARD_IOS=[];function bindCards(u){ CARD_IOS.forEach(io=>{try{io.disconnect();}catch(e){}}); CARD_IOS=[];
  document.querySelectorAll('[data-card]').forEach(el=>{
    const key = el.dataset.card;
    const io = new IntersectionObserver(es=>{ es.forEach(e=>{ if(e.isIntersecting){ S.visited[key]=1; el.classList.add('visited'); saveState(); io.disconnect(); } }); }, {threshold:.25});
    io.observe(el); CARD_IOS.push(io);
  });
  const _qbMain=document.getElementById('main'); if(!_qbMain || _qbMain._qbClickBound) return; _qbMain._qbClickBound=true; _qbMain.addEventListener('click', ev=>{
    const t = ev.target.closest('button'); if(!t) return;
    const a = t.dataset;
    if(a.path){ const el=document.getElementById(a.path); if(el) el.scrollIntoView({behavior:'auto',block:'start'}); document.getElementById('sidebar').classList.remove('open'); return; }
    if(a.ho){ const u=a.ho.split('-')[0], gi=a.ho.split('-')[1]; hoToggle(u,gi,t); return; }
    if(a.hoall){ hoToggleUnit(a.hoall,t); return; }
    if(a.sel){ const obj=getCardByKey(a.key); S.quiz[a.key]={sel:a.sel, correct:obj.card[3].includes(a.sel)}; saveState(); renderUnit(); return; }
    if(a.rev){ const rev=!!S.visited['rev-'+a.rev]; S.visited['rev-'+a.rev]=rev?0:1; saveState(); renderUnit(); return; }
    if(a.done){ S.visited[a.done]=S.visited[a.done]?0:1; saveState(); renderUnit(); return; }
    if(a.star){ S.starred[a.star]=S.starred[a.star]?0:1; saveState(); renderUnit(); return; }
    if(a.speak){ speakCard(a.speak); return; }
    if(a.ask){ const obj=getCardByKey(a.ask); openAI(); askAI('讲解本页：'+cardText(obj.card).slice(0,1200), obj); return; }
    if(a.check){ checkBlanks(a.check); return; }
  });
}
function cardText(c){ return c[4].map(b=>b[1]).join('\n'); }
function checkBlanks(key){
  const obj = getCardByKey(key), card = obj.card;
  const answers = card[4].filter(b=>b[0]===1).map(b=>b[1]).join(' ');
  const el = document.getElementById('c-'+key);
  const blanks = [...el.querySelectorAll('.blank')];
  let ok = 0;
  blanks.forEach(inp=>{
    const v = inp.value.trim().toLowerCase();
    const hit = v && (answers.toLowerCase().includes(v) || cardText(card).toLowerCase().includes(v));
    inp.classList.add(hit?'ok':'no'); if(hit) ok++;
  });
  alert(`已核对 ${blanks.length} 个空：匹配 ${ok} 项。完整答案请点「显示答案」。`);
}

/* ---------- 语音朗读 ---------- */
function voices(){ return window.speechSynthesis ? speechSynthesis.getVoices() : []; }
function pickVoice(lang){
  const vs = voices();
  return vs.find(v=>v.lang.toLowerCase().startsWith(lang)) || vs.find(v=>v.lang.toLowerCase().startsWith(lang.slice(0,2))) || null;
}
function stopSpeak(){ speaking=false; speechQueue=[]; speechIdx=0; document.querySelectorAll('.speaking').forEach(e=>e.classList.remove('speaking')); if(window.speechSynthesis) speechSynthesis.cancel(); document.getElementById('ttsBtn').textContent='🔊 朗读'; }
/* 讲义朗读与 QB 练习共用 Edge 音色引擎：按角色分声、标签不朗读、独白在默认男女间随机 */
function speakTexts(items){
  stopSpeak(); if(!window.speechSynthesis) { alert('当前浏览器不支持语音合成'); return; }
  if(typeof qbRefreshVoices==='function') qbRefreshVoices();
  const expanded=[];
  (items||[]).forEach(it=>{
    const text=typeof it==='string'?it:(it.text||''), el=it.el||null;
    if(!text) return;
    if(typeof qbSplitRoles==='function'){
      const segs=qbSplitRoles(text,'男声');
      const hasRole=segs.some(s=>s.tag);
      segs.forEach(s=>{ const clean=typeof qbCleanSpeak==='function'?qbCleanSpeak(s.text):s.text;
        if(clean) expanded.push({text:clean,el,role:hasRole?s.role:'独白'}); });
    } else expanded.push({text,el,role:'独白'});
  });
  speaking=true; speechQueue=expanded; speechIdx=0;
  if(typeof IP!=='undefined') IP.soloRole=Math.random()<0.5?'男声':'女声';
  document.getElementById('ttsBtn').textContent='⏹ 停止';
  nextSpeak();
}
function nextSpeak(){
  if(!speaking || speechIdx>=speechQueue.length){ stopSpeak(); return; }
  const it=speechQueue[speechIdx++], text=it.text;
  if(!text || text.length<2){ nextSpeak(); return; }
  const u = new SpeechSynthesisUtterance(text.slice(0,3000));
  const lg = typeof qbLang==='function' ? qbLang(text) : ((/[\u4e00-\u9fff]/.test(text) && !/[A-Za-z]{4,}/.test(text))?'zh':'en');
  u.lang = lg==='zh' ? 'zh-CN' : 'en-US'; u.rate = lg==='zh' ? 1.0 : 0.92;
  const v = typeof qbVoiceFor==='function' ? qbVoiceFor(it.role||'独白',lg,text) : pickVoice(u.lang);
  if(v){ u.voice=v; u.lang=v.lang; }
  document.querySelectorAll('.speaking').forEach(e=>e.classList.remove('speaking'));
  if(it.el) it.el.classList.add('speaking');
  u.onend = ()=>setTimeout(nextSpeak, 160);
  u.onerror = ()=>setTimeout(nextSpeak, 160);
  speechSynthesis.speak(u);
}
function speakCard(key){
  if(speaking){ stopSpeak(); return; }
  const obj = getCardByKey(key), el = document.getElementById('c-'+key);
  const items = obj.card[4].filter(b=>b[0]===0||b[0]===4).map((b,i)=>({text:b[1], el:el?el.querySelector('.blk.t'+b[0]):null}));
  speakTexts(items);
}
document.getElementById('ttsBtn').onclick = ()=>{
  if(speaking){ stopSpeak(); return; }
  const cards = [...document.querySelectorAll('[data-card]')];
  const vis = cards.find(el=>{ const r=el.getBoundingClientRect(); return r.top>-50 && r.bottom<window.innerHeight; }) || cards[0];
  if(vis) speakCard(vis.dataset.card);
};

/* ---------- 全文检索 ---------- */
const INDEX = [];
DATA.units.forEach(u=>u.groups.forEach((g,gi)=>g.cards.forEach((c,ci)=>{
  const txt = c[4].map(b=>b[1]).join('\n');
  const metaTxt = 'Unit '+u.num+' '+g.name+' '+(c[2]||'');
  INDEX.push({u:u.num, gi, ci, slide:c[0], g:g.name, sub:c[2], ans:c[3], txt, low:(metaTxt+' '+txt).toLowerCase()});
})));
const SR_INPUT = document.getElementById('searchInput'), SR_BOX = document.getElementById('searchResults');
SR_INPUT.oninput = ()=>{
  const q = SR_INPUT.value.trim().toLowerCase();
  if(q.length<2){ SR_BOX.className='searchresults'; return; }
  const terms = q.split(/\s+/).filter(t=>t.length>0);
  const hits = [];
  for(const it of INDEX){
    let score=0, ok=true;
    for(const t of terms){ const i=it.low.indexOf(t); if(i<0){ ok=false; break; } score += (i===0?5:2); }
    if(ok){ hits.push({it, score}); if(hits.length>=40) break; }
  }
  hits.sort((a,b)=>b.score-a.score);
  SR_BOX.innerHTML = hits.length ? hits.slice(0,20).map(({it})=>{
    const i = it.low.indexOf(terms[0]);
    const snip = it.txt.slice(Math.max(0,i-50), i+170).replace(/\s+/g,' ');
    return `<div class="sr-item" data-jump="${ckey(it.u,it.gi,it.ci)}">
      <div class="sr-meta">U${it.u} · ${esc(it.g)}</div>
      <div class="sr-snip">…${esc(snip)}…</div></div>`;
  }).join('') : '<div class="sr-item" style="color:var(--muted)">未检索到匹配内容，试试更短的关键词</div>';
  SR_BOX.className='searchresults show';
  document.querySelectorAll('.sr-item[data-jump]').forEach(el=>el.onclick=()=>{ jumpTo(el.dataset.jump); SR_BOX.className='searchresults'; SR_INPUT.value=''; });
};
document.addEventListener('click',e=>{ if(!e.target.closest('.searchwrap')) SR_BOX.className='searchresults'; });
function jumpTo(key){
  const obj = getCardByKey(key);
  if(!obj) return;
  if(curUnit!==obj.unit.num){ curUnit=obj.unit.num; S.unit=curUnit; saveState(); renderUnit(); }
  const el = document.getElementById('c-'+key);
  if(el){ el.scrollIntoView({behavior:'auto',block:'center'}); el.style.boxShadow='0 0 0 3px var(--accent)'; setTimeout(()=>el.style.boxShadow='',2200); }
}

/* ---------- AI 答疑（课件内检索 + 可选在线大模型） ---------- */
const AI = {base:'', key:'', model:'', online:false};
try{ const c=JSON.parse(localStorage.getItem('nhce4_ai_cfg')||'{}'); Object.assign(AI,c); }catch(e){}
function refreshAIBadge(){ document.getElementById('aiModeBadge').textContent = AI.online && AI.key ? '在线大模型 + 课件检索' : '课件内检索（离线）'; }
function openAI(){ document.getElementById('aiDrawer').classList.add('open'); document.getElementById('backdrop').classList.add('show'); refreshAIBadge(); }
function closeAI(){ document.getElementById('aiDrawer').classList.remove('open'); document.getElementById('backdrop').classList.remove('show'); }
document.getElementById('aiOpenTop').onclick=openAI;
document.getElementById('aiToggle').onclick=openAI;
document.getElementById('aiClose').onclick=closeAI;
document.getElementById('backdrop').onclick=closeAI;
document.getElementById('cfgBase').value=AI.base; document.getElementById('cfgKey').value=AI.key;
document.getElementById('cfgModel').value=AI.model; document.getElementById('cfgOnline').checked=AI.online;
document.getElementById('cfgSave').onclick=()=>{
  AI.base=document.getElementById('cfgBase').value.trim(); AI.key=document.getElementById('cfgKey').value.trim();
  AI.model=document.getElementById('cfgModel').value.trim()||'THUDM/GLM-4-9B-0414'; AI.online=document.getElementById('cfgOnline').checked;
  localStorage.setItem('nhce4_ai_cfg', JSON.stringify(AI)); refreshAIBadge(); closeAI();
  alert('设置已保存在本机浏览器。');
};
function tokenize(q){
  const s = q.toLowerCase();
  const en = (s.match(/[a-z][a-z'-]{1,}/g) || []).filter(t=>!/^u\d+$/.test(t));
  const zh = [];
  const runs = s.match(/[\u4e00-\u9fff]+/g) || [];
  for(const r of runs){ if(r.length===1) zh.push(r); for(let i=0;i<r.length-1;i++) zh.push(r.slice(i,i+2)); }
  return [...en,...zh];
}
function intentOf(q){
  if(/原文|文字稿|script|transcript|听力材料/.test(q)) return 'script';
  if(/答案|正确选项|key|解析|依据/.test(q)) return 'answer';
  if(/翻译|译文|中文意思/.test(q)) return 'zh';
  if(/单词|词汇|短语|vocab/.test(q)) return 'vocab';
  return 'general';
}
const NOISE_LINES = new Set(['听力文字稿 / Listening script','听力文字稿译文 / Translation',
  '投影同步显示（解析概要）','讲解文字稿（配音同步播放）','Scripts','scripts','New words',
  '正确答案：','参考答案','答案','Unit test','Further listening','一、Unit test','二、Further listening']);
function informativeLines(text){
  return text.split('\n').map(x=>x.trim()).filter(x=>
    x.length>=12 && !NOISE_LINES.has(x) && !/^Q\d+$/.test(x) &&
    !/^(News report|Conversation|Passage)（\d+ 题）/.test(x) &&
    !/每题含音频|扫描二维码|单元测验|目录/.test(x));
}
function retrieve(q, limit=5){
  const toks = [...new Set(tokenize(q))], intent = intentOf(q);
  const um = q.match(/(?:^|[\s·])[Uu](\d)/) || q.match(/第([1-6])单元/);
  const targetUnit = um ? +um[1] : 0;
  const scored = [];
  for(const it of INDEX){
    let score=0;
    const lines = informativeLines(it.txt);
    const ansTxt = lines.filter(l=>/正确答案|参考答案|答案|依据/.test(l)).join(' ');
    const zhTxt = lines.filter(l=>/[\u4e00-\u9fff]/.test(l)).join(' ');
    for(const t of toks){
      if(it.low.includes(t)) score += 1 + (t.length>3?0.8:0);
      if(intent==='answer' && ansTxt.toLowerCase().includes(t)) score += 4;
      if(intent==='script' && it.txt.toLowerCase().includes(t)) score += 2;
      if(intent==='zh' && zhTxt.toLowerCase().includes(t)) score += 2;
    }
    if(targetUnit){ if(it.u===targetUnit) score += 25; else score -= 12; }
    if(q.length>3 && it.low.includes(q.toLowerCase())) score += 12;
    if(/further\s*listening/i.test(q)){
      if(it.g.includes('Further listening')) score += 30;
      else if(!it.g.includes('补充')) score -= 20;
    }
    if(/unit\s*test|单元测试/i.test(q) && it.g.includes('Unit test')) score += 24;
    if(intent==='answer' && it.ans) score += 14;
    if(intent==='answer' && /正确答案|参考答案/.test(it.txt)) score += 6;
    if(intent==='answer' && it.g.includes('补充')) score -= 8;
    if(score>0) scored.push({it,score});
  }
  scored.sort((a,b)=>b.score-a.score);
  const main = scored.filter(x=>!x.it.g.includes('补充')).slice(0,limit-1);
  const supp = scored.filter(x=>x.it.g.includes('补充')).slice(0,1);
  return {hits:[...main,...supp].sort((a,b)=>b.score-a.score), intent};
}
function bestLines(text, q, max=3){
  const toks = [...new Set(tokenize(q))];
  const lines = informativeLines(text);
  const ranked = lines.map(l=>{
    const lo=l.toLowerCase(); let sc=0; for(const t of toks) if(lo.includes(t)) sc++;
    if(/正确答案|参考答案|依据：/.test(l)) sc += 2;
    return {l,sc};
  }).sort((a,b)=>b.sc-a.sc);
  const seen=new Set(), out=[];
  for(const x of ranked){ if(x.sc>0 && !seen.has(x.l)){ seen.add(x.l); out.push(x.l); if(out.length>=max) break; } }
  return out;
}
function localAnswer(q, hits, intent){
  if(!hits.length) return '课件中未检索到与问题直接相关的文本。请尝试使用单元号、板块名或原文关键词（如 “Further listening”“News report”“答案”）重新提问。';
  const out = [];
  hits.slice(0,3).forEach(({it})=>{
    let lines = bestLines(it.txt, q, 3);
    if(intent==='answer'){
      const a = informativeLines(it.txt).filter(l=>/正确答案|参考答案|答案[：:]|依据：/.test(l));
      lines = [...new Set([...a.slice(0,3), ...lines])].slice(0,4);
    }
    if(!lines.length) lines = informativeLines(it.txt).slice(0,2);
    const head = `【U${it.u} · ${it.g}】`;
    out.push(head + (it.ans?` 正确答案：${it.ans}`:'') + '\n' + lines.join('\n'));
  });
  return out.join('\n\n');
}
async function onlineAnswer(q, hits, intent){
  const ctx = hits.slice(0,4).map(({it})=>`[U${it.u} ${it.g}]\n${it.txt.slice(0,2600)}`).join('\n\n---\n\n');
  const base = (AI.base||'https://api.siliconflow.cn/v1').replace(/\/$/,'');
  const body = {
    model: AI.model||'THUDM/GLM-4-9B-0414', temperature:0.2,
    messages:[
      {role:'system',content:'你是《新视野大学英语（第四版）》自主学习助手。只能依据提供的课件片段回答问题，不得编造；答案需注明来源单元与板块；若片段不足，明确说明课件未提供。用中文讲解，必要时保留英文原句。'},
      {role:'user',content:`问题：${q}\n\n课件依据：\n${ctx}`}
    ]
  };
  const resp = await fetch(base+'/chat/completions',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+AI.key},body:JSON.stringify(body)});
  if(!resp.ok) throw new Error('HTTP '+resp.status);
  const j = await resp.json();
  return (j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content) || '模型未返回内容，请改用离线检索。';
}
function addMsg(role, text, cites){
  const d = document.createElement('div'); d.className='msg '+role;
  d.textContent = text;
  if(cites && cites.length){
    cites.slice(0,5).forEach(it=>{
      const a=document.createElement('div'); a.className='cite'; a.textContent='↗ 跳转：U'+it.u+' · '+it.g;
      a.onclick=()=>jumpTo(ckey(it.u,it.gi,it.ci)); d.appendChild(a);
    });
  }
  document.getElementById('aiMsgs').appendChild(d);
  document.getElementById('aiMsgs').scrollTop = 1e6;
}
async function askAI(q, ctxObj){
  if(!q.trim()) return;
  addMsg('u', q);
  let hits, intent;
  if(ctxObj){
    const obj = getCardByKey(ckey(ctxObj.unit.num, ctxObj.gi, ctxObj.ci));
    hits = [{it:{u:obj.unit.num,gi:obj.gi,ci:obj.ci,slide:obj.card[0],g:obj.group.name,sub:obj.card[2],ans:obj.card[3],txt:cardText(obj.card)},score:99}];
    intent = intentOf(q);
  } else {
    ({hits, intent} = retrieve(q));
  }
  if(AI.online && AI.key){
    try{ const ans = await onlineAnswer(q, hits, intent); addMsg('a', ans, hits.map(h=>h.it)); return; }
    catch(e){ addMsg('a', '在线模型调用失败（'+e.message+'），以下为课件内检索结果：\n\n'+localAnswer(q,hits,intent), hits.map(h=>h.it)); return; }
  }
  addMsg('a', localAnswer(q, hits, intent), hits.map(h=>h.it));
}
document.getElementById('aiSend').onclick = ()=>{ const v=document.getElementById('aiInput').value; document.getElementById('aiInput').value=''; askAI(v); };
document.getElementById('aiInput').onkeydown = e=>{ if(e.key==='Enter') document.getElementById('aiSend').click(); };
function updateAICtx(){
  const cards=[...document.querySelectorAll('[data-card]')];
  const el=cards.find(x=>{const r=x.getBoundingClientRect(); return r.top>-40 && r.bottom<window.innerHeight;})||cards[0];
  if(el){ const o=getCardByKey(el.dataset.card); activeCardKey=el.dataset.card;
    document.getElementById('aiCtx').textContent='当前位置：U'+o.unit.num+' · '+o.group.name; }
}
window.addEventListener('scroll', updateAICtx, {passive:true});
function refreshChips(){
  const chips = ['本册 Further listening 答案','显示本页听力原文','本页重点词汇','本单元测试答案','总结本单元'];
  document.getElementById('aiChips').innerHTML = chips.map(c=>`<button>${c}</button>`).join('');
  document.querySelectorAll('#aiChips button').forEach(b=>b.onclick=()=>{
    let q=b.textContent;
    if(q==='本页重点词汇' && activeCardKey){ const o=getCardByKey(activeCardKey); askAI('讲解重点词汇：'+cardText(o.card).slice(0,900), o); return; }
    if(q==='显示本页听力原文' && activeCardKey){ const o=getCardByKey(activeCardKey); askAI('显示听力原文：'+cardText(o.card).slice(0,600), o); return; }
    askAI(q.replace('本册','U'+curUnit+' '));
  });
}
refreshChips(); refreshAIBadge(); updateAICtx();
/* ==================================================================
   AI 互动课件 4.2：QB 模式直接嵌入课件板块（无独立 QB 页面、无抽题组卷）
   按 PPT 原有「单元 → 板块 → 题目」顺序原位练习，对齐 AALTS-QB v1.4：
   4.1 修复：行内多角色拆段分声；M:/W:/A:/B:/C: 等角色标签与选项字母不朗读；
             跨行续接继承角色；答案标注行不朗读。
   4.2 修复：英文材料按角色逐句分行显示（男/女徽章），每句独立 🔊 重听，
             播放高亮与句子一一对应，结构对齐对照译文。
   4.2 原地优化：清理混入解析行并加固朗读清洗；学习/自测与盲听联动；
             新增教师课堂训练工具条（逐题推进、讲解答案、课堂速览）。
   4.2 再优化：全界面清除 PPT 来源标签及溯源说明；导航瞬时直达；
             全部 TTS 统一 Edge 指定音色（英/混 Ava+Andrew Multilingual，
             纯中文 晓晓+云扬，独白默认男女随机），音色可选。
   ================================================================== */
const INLINE = JSON.parse(document.getElementById('listen-data').textContent);
const QTYPE_META = INLINE.meta.qtype_meta || {};
const LETTERS = 'ABCDEFGHIJKLMNO';
const IQ_KEY = 'nhce4_' + DATA.meta.book + '_qb_inline_v42';

const VOICE_TABS = [{k:'en',label:'英文'},{k:'zh',label:'纯中文'},{k:'mix',label:'中英混排'}];
/* 默认 Edge 音色：英文及中英混合 → Ava Multilingual(女) / Andrew Multilingual(男)；
   纯中文 → 晓晓 Xiaoxiao(女) / 云扬 Yunyang(男)；独白在默认男女间随机 */
const EDGE_DEFAULTS = {
  en_mix:{female:['avamultilingual','ava multilingual','ava neural','ava'],male:['andrewmultilingual','andrew multilingual','andrew neural','andrew']},
  zh:{female:['xiaoxiao','晓晓'],male:['yunyang','云扬']}
};
const VOICE_PREFS = {
  en:{male:{names:['andrewmultilingual','andrew multilingual','andrew','guy','christopher','eric','roger','steffan','brian','david','mark'],accents:['en-US','en-GB']},
      female:{names:['avamultilingual','ava multilingual','ava','emma','aria','michelle','jenny','zira','woman','female'],accents:['en-US','en-GB']}},
  zh:{male:{names:['yunyang','云扬','yunjian','yunxi','云希'],accents:['zh-CN']},
      female:{names:['xiaoxiao','晓晓'],accents:['zh-CN']}},
  mix:{male:{names:['andrewmultilingual','andrew multilingual','brianmultilingual','andrew','brian','yunyang'],accents:['en-US','zh-CN']},
       female:{names:['avamultilingual','ava multilingual','emmamultilingual','ava','emma','aria','xiaoxiao'],accents:['en-US','zh-CN']}}
};
const MALE_NAME=/guy|david|alex|christopher|eric|george|daniel|james|andrew|brian|davis|lewis|ian|henry|jeff|jason|leo|liam|nathan|oliver|thomas|william|brendan|eliot|damon|keith|roger|steffan|stefan|yunyang|yangyang|yunxi|yunjian|yunye|yunfeng/i;
const FEMALE_NAME=/woman|female|jenny|aria|zira|sara|susan|michelle|ava|olivia|emma|mia|nancy|naomi|elizabeth|kate|mary|patricia|jessica|karen|lisa|amy|anna|laura|nicole|sofia|camila|victoria|amelia|charlotte|harper|evelyn|abigail|mila|ella|avery|scarlett|madison|angela|brenda|pamela|donna|melissa|deborah|stephanie|rebecca|sharon|cynthia|carol|amanda|dorothy|barbara|jennifer|linda|betty|margaret|sandra|ashley|kimberly|emily|heather|monica|tracy|valerie|emilia|camille|colette|eloise|denise|paulina|ximena|ana|marisol|carmen|rosa|elsa|katja|alina|seraphina|ayane|nanami|haruka|moona|gwyneth|megan|ruth|katrin|beatrice|daisy|felicity|grace|hazel|iris|julia|june|kylie|lily|lucy|nora|poppy|ruby|sophie|stella|violet|chloe|claire|diana|elena|fiona|hope|jasmine|leah|rachel|sage|zoe|xiaoxiao|晓晓/i;
const EXCLUDE_VOICE_NAMES=['kangkang','yaoyao','huihui','xiaomei','xiaoyi','xiaohan','xiaomeng','xiaomo','xiaorui','康康','慧慧','瑶瑶','晓梅','晓一','晓涵','晓梦'];
const VOICE_ALLOW_LANG=['zh-cn','en-us','en-gb'];

function qbMeta(t){ return QTYPE_META[t] || {label:t||'练习', kind:'objective'}; }
function qbLabel(t){ return qbMeta(t).label; }
function qbDefault(){
  return {
    playMode:'material_questions', replays:1, answerPause:10,
    rate:0.9, pitch:1, vol:1, gap:1, speakDir:false, blind:true,
    manualVoices:{en:{male:null,female:null},zh:{male:null,female:null},mix:{male:null,female:null}},
    state:{}, wrong:{}, fav:{}, history:[]
  };
}
function qbLoadState(){
  const def=qbDefault(), base='nhce4_'+DATA.meta.book+'_qb_inline';
  [base+'_v4',base+'_v41',IQ_KEY].forEach(k=>{ try{ const x=JSON.parse(localStorage.getItem(k)||'{}'); if(x&&typeof x==='object') Object.assign(def,x); }catch(e){} });
  return def;
}
let IQ = qbLoadState();
let IP = {bid:'', queue:[], qi:0, playing:false, paused:false, gen:0, timer:null, plays:0, voiceTab:'en', soloRole:''};
let VOICES = [];
/* 教师课堂训练态：仅内存态，绝不写入学生作答记录 */
let CLASSROOM = {on:false, bid:'', cur:0, revealMode:'one'};
function qbSave(){ try{ localStorage.setItem(IQ_KEY, JSON.stringify(IQ)); }catch(e){} }
function qbBlock(unit, gi){ return INLINE.blocks[DATA.meta.book+'-u'+unit+'-g'+gi] || null; }
function qbState(bid){
  if(!IQ.state[bid]) IQ.state[bid]={ans:{},selfGrade:{},submitted:false,reveal:{}};
  return IQ.state[bid];
}
function qbKey(bid,pi,qi){ return bid+'-'+pi+'-'+qi; }
function qbItems(block){
  const out=[];
  (block.passages||[]).forEach((p,pi)=>(p.quiz||[]).forEach((q,qi)=>{
    const isObj=Array.isArray(q.options) && q.options.length>0;
    out.push(Object.assign({},q,{
      pidx:pi,qidx:qi,ptitle:p.title,ptype:p.type,
      slide:q.slide||'', obj:isObj,
      multi:isObj && String(q.ans).indexOf(',')>=0,
      ans:isObj ? String(q.ans).split(',').map(x=>LETTERS[+String(x).trim()]).filter(Boolean).join(',') : String(q.ans||'')
    }));
  }));
  return out;
}
function qbNormAns(s){ return String(s||'').split(',').map(x=>String(x).trim().toUpperCase()).filter(Boolean).sort().join(','); }
function qbSameAns(a,b){ return qbNormAns(a)===qbNormAns(b); }
function qbHasMaterial(block){ return (block.passages||[]).some(p=>(p.text||'').trim().length>1); }

/* ---------- 音色引擎（对齐线上 AALTS-QB） ---------- */
function qbRefreshVoices(){
  if('speechSynthesis' in window){ try{ VOICES=speechSynthesis.getVoices()||[]; }catch(e){ VOICES=[]; } }
  qbVoiceSummary();
}
function qbVKey(v){ return (v.name||'')+'|'+(v.lang||''); }
function qbFindVoice(k){ return VOICES.find(v=>qbVKey(v)===k)||null; }
function qbVoiceGroup(v){
  const n=(v.name||'').toLowerCase(), l=(v.lang||'').toLowerCase();
  if(/multilingual/.test(n)) return 'all';   /* 多语言音色在英文/纯中文/混排三页均可选 */
  if(l.startsWith('zh')) return 'zh';
  if(l.startsWith('en')) return 'en';
  return null;
}
function qbVoiceGender(v){ return FEMALE_NAME.test(v.name||'')?'female':'male'; }
function qbVoiceAllowed(v){
  const lower=(v.name||'').toLowerCase();
  if(EXCLUDE_VOICE_NAMES.some(x=>lower.includes(x))) return false;
  if(/multilingual/.test(lower)) return true;
  return VOICE_ALLOW_LANG.includes((v.lang||'').toLowerCase());
}
function qbOnlineRank(v){ return /online|natural/i.test(v.name||'')?0:1; }
function qbAccentRank(v,pref){
  const i=pref.accents.findIndex(a=>(v.lang||'').toLowerCase().startsWith(a.toLowerCase()));
  return i<0?99:i;
}
function qbDetectMix(t){ return /[\u4e00-\u9fff]/.test(t) && /[A-Za-z]/.test(t); }
/* 按指定默认音色精确匹配（在线神经语音优先） */
function qbDefaultVoice(gender, lg){
  const keys=(lg==='zh'?EDGE_DEFAULTS.zh:EDGE_DEFAULTS.en_mix)[gender];
  const pool=VOICES.filter(qbVoiceAllowed).filter(v=>lg==='zh'?/^zh/i.test(v.lang||''):true);
  for(const kw of keys){
    const hits=pool.filter(v=>(v.name||'').toLowerCase().includes(kw));
    if(hits.length){ hits.sort((a,b)=>qbOnlineRank(a)-qbOnlineRank(b)); return hits[0]; }
  }
  return null;
}
function qbDisplayName(v){ return v&&v.name?v.name.replace(/\s*Online\s*\(Natural\).*$/i,'').replace(/\s*-\s*[^-]*$/,'').trim():'未加载'; }
function qbVoiceFor(role, lang, text){
  const isSolo=(role==='独白'||role==='');
  const soloRole=IP.soloRole||(Math.random()<0.5?'男声':'女声');
  const gender=isSolo?(soloRole==='女声'?'female':'male'):(role==='女声'?'female':'male');
  const lg=(lang==='zh'||lang==='en'||lang==='mix')?lang:(qbDetectMix(text||'')?'mix':'en');
  /* 手动指定优先：英文与混排共享同一组男女可选音色 */
  let manual=null;
  if(IQ.manualVoices){
    if(lg==='zh') manual=IQ.manualVoices.zh[gender];
    else manual=IQ.manualVoices.mix[gender]||IQ.manualVoices.en[gender];
  }
  if(manual){ const mv=qbFindVoice(manual); if(mv) return mv; }
  const def=qbDefaultVoice(gender,lg);
  if(def) return def;
  const pref=VOICE_PREFS[lg]?VOICE_PREFS[lg][gender]:VOICE_PREFS.en[gender];
  const pool=VOICES.filter(v=>{
    if(!qbVoiceAllowed(v)) return false;
    return lg==='mix'?true:(v.lang||'').toLowerCase().slice(0,2)===lg;
  });
  if(!pool.length) return null;
  for(const kw of pref.names){
    const hits=pool.filter(v=>(v.name||'').toLowerCase().includes(kw));
    if(hits.length){ hits.sort((a,b)=>qbOnlineRank(a)-qbOnlineRank(b)); return hits[0]; }
  }
  const sorted=[...pool].sort((a,b)=>qbAccentRank(a,pref)-qbAccentRank(b,pref)||qbOnlineRank(a)-qbOnlineRank(b));
  const re=gender==='male'?MALE_NAME:FEMALE_NAME;
  return sorted.find(v=>re.test(v.name||''))||sorted[0]||null;
}
function qbVoiceSummary(){
  const el=document.getElementById('qbVoiceSum'); if(!el) return;
  const enF=qbFindVoice((IQ.manualVoices&&(IQ.manualVoices.mix.female||IQ.manualVoices.en.female))||'')||qbDefaultVoice('female','en');
  const enM=qbFindVoice((IQ.manualVoices&&(IQ.manualVoices.mix.male||IQ.manualVoices.en.male))||'')||qbDefaultVoice('male','en');
  const zhF=qbFindVoice((IQ.manualVoices&&IQ.manualVoices.zh.female)||'')||qbDefaultVoice('female','zh');
  const zhM=qbFindVoice((IQ.manualVoices&&IQ.manualVoices.zh.male)||'')||qbDefaultVoice('male','zh');
  if(!VOICES.length){ el.textContent='Edge 在线音色待加载（首次打开请稍候或点「选择音色」刷新）'; return; }
  el.textContent='英/混：'+qbDisplayName(enF)+' / '+qbDisplayName(enM)+' · 中文：'+qbDisplayName(zhF)+' / '+qbDisplayName(zhM)+' · 独白随机';
}
function qbOpenVoices(){
  if(!('speechSynthesis' in window)){ alert('当前浏览器不支持语音合成，请使用 Microsoft Edge。'); return; }
  qbRefreshVoices(); qbRenderVoices();
  document.getElementById('qbVoiceOverlay').style.display='flex';
}
function qbCloseVoices(){ document.getElementById('qbVoiceOverlay').style.display='none'; }
function qbRenderVoices(){
  const tabs=document.getElementById('qbVoiceTabs'); if(!tabs) return;
  tabs.innerHTML=VOICE_TABS.map(t=>`<button class="lv-vtab ${IP.voiceTab===t.k?'on':''}" data-qb="vtab" data-k="${t.k}">${t.label}</button>`).join('');
  const box=document.getElementById('qbVoiceGroups'); box.innerHTML='';
  ['male','female'].forEach(g=>{
    const list=VOICES.filter(qbVoiceAllowed).filter(v=>(qbVoiceGroup(v)===IP.voiceTab||qbVoiceGroup(v)==='all') && qbVoiceGender(v)===g);
    const cur=IQ.manualVoices[IP.voiceTab][g] || (IP.voiceTab!=='zh' && (IQ.manualVoices.mix[g]||IQ.manualVoices.en[g]));
    const def=qbDefaultVoice(g,IP.voiceTab);
    box.innerHTML+=`<div class="lv-vgroup"><div class="lv-vgtitle">${g==='male'?'男声':'女声'}${def?' · 默认 '+esc(qbDisplayName(def)):''}</div>
      <div class="lv-vopt ${!cur?'sel':''}" data-qb="vset" data-g="${g}" data-k="">🤖 默认音色${def?'（'+esc(qbDisplayName(def))+'）':''}</div>
      ${list.map(v=>`<div class="lv-vopt ${cur===qbVKey(v)?'sel':''}" data-qb="vset" data-g="${g}" data-k="${esc(qbVKey(v))}"><span>${esc(v.name)}</span><span class="meta">${esc(v.lang)} · ${/online|natural/i.test(v.name)?'在线':'本地'}</span></div>`).join('')}
    </div>`;
  });
}
function qbCanListen(){
  return 'speechSynthesis' in window && (/Edg\//.test(navigator.userAgent||'') || VOICES.some(v=>/online|natural/i.test(v.name||'')));
}
function qbBanner(){
  if(!('speechSynthesis' in window)) return '<div class="lv-banner err" style="display:flex">⚠ <b>当前浏览器不支持语音合成</b>：朗读请改用 <b>Microsoft Edge</b>。</div>';
  if(!qbCanListen()) return '<div class="lv-banner warn" style="display:flex">⚠ <b>建议使用 Microsoft Edge</b>：优先使用 Edge 在线神经语音，换 Edge 并联网可获得完整朗读体验。</div>';
  return '';
}

/* ---------- 角色清洗、分声与播放队列（4.1 修复） ---------- */
/* 角色标签规则：M/A/C/E/G → 男声；W/B/D/F/H → 女声。
   标签只作视觉提示与分声依据，绝不进入朗读文本。 */
/* 具名对话角色白名单：与教材实际出现标签一一对应，标签仅作视觉与分声依据，绝不朗读 */
const NAMED_ROLES = 'Male|Sara|Kevin|Peter|Wa|I|S1|S2|S3|V1|V2|V3';
const NAMED_ROLE_VOICE = {MALE:'男声',SARA:'女声',KEVIN:'男声',PETER:'男声',WA:'男声',I:'男声',
  S1:'女声',S2:'男声',S3:'女声',V1:'男声',V2:'女声',V3:'男声'};
/* 结构字段标签：仅剥离标签名，保留冒号后正文，避免朗读 Question: / Symptoms: 等栏目名 */
const STRUCT_FIELD_CLEAN = /^(?:Question|Questions|Complaint|Symptoms|Duration|Suggestions|Diagnosis|Time\s*period|Time|Distance|Purpose|Main\s*topic|To|From|Day|Original\s*date|New\s*date|Caller|Message|Cause\s*\d|Effect\s*\d|Conclusion|The\s*People|Picture\s*this|The\s*humanities|Alaska|Checklist|Notes?|Directions?)\s*[:：]\s*/i;
const ROLE_TAG_GLOBAL = new RegExp('(^|[\\s\\u3000.?!。！？])([A-HMW]|'+NAMED_ROLES+')\\s*[:：]\\s*','g');
const ROLE_TAG_CLEAN   = new RegExp('(^|[\\s\\u3000.?!。！？])(?:[A-HMW]|'+NAMED_ROLES+')\\s*[:：]\\s*','g');
const ANNOT_CLEAN      = /答案标注\s*[:：]?\s*[√✔✓]?|答案\s*[A-O]\s*依据\s*[:：]?|市长说\s*[:：]|有人留言\s*[:：]/g;
const ANNOT_SKIP       = /答案标注\s*[:：]|答案\s*[A-O]\s*依据\s*[:：]/;
function qbRoleOfTag(tag){
  const t=String(tag||'').toUpperCase();
  if(NAMED_ROLE_VOICE[t]) return NAMED_ROLE_VOICE[t];
  return (t==='W'||t==='B'||t==='D'||t==='F'||t==='H')?'女声':'男声';
}
function qbCleanSpeak(text){
  let s=String(text||'').replace(/\s+/g,' ').trim();
  s=s.replace(ANNOT_CLEAN,'').replace(ROLE_TAG_CLEAN,'$1').replace(STRUCT_FIELD_CLEAN,'');
  s=s.replace(/^\s*[A-O]\s*[.、)]\s*(?=\S)/,'');
  return s.replace(/^[√✔✓\s]+/,'').replace(/\s+/g,' ').trim();
}
function qbSplitRoles(line, fallbackRole){
  const raw=String(line||'').replace(/\s+/g,' ').trim();
  if(!raw || ANNOT_SKIP.test(raw)) return [];
  const parts=[]; let m, last=0, curTag=null;
  ROLE_TAG_GLOBAL.lastIndex=0;
  while((m=ROLE_TAG_GLOBAL.exec(raw))!==null){
    const head=raw.slice(last,m.index).trim();
    if(head) parts.push({text:head,role:curTag?qbRoleOfTag(curTag):(fallbackRole||'男声'),tag:curTag||''});
    curTag=m[2]; last=m.index+m[0].length;
  }
  const tail=raw.slice(last).trim();
  if(tail) parts.push({text:tail,role:curTag?qbRoleOfTag(curTag):(fallbackRole||'男声'),tag:curTag||''});
  const out=[];
  parts.forEach(x=>{ const t=qbCleanSpeak(x.text); if(t) out.push({text:t,role:x.role,tag:x.tag}); });
  return out;
}
function qbParseRole(line){
  const m=new RegExp('^\\s*([A-HMW]|'+NAMED_ROLES+')\\s*[:：]\\s*(.+)$').exec(String(line||''));
  if(!m) return {role:'男声',tag:'',text:String(line||'').trim()};
  const tag=m[1].toUpperCase(), named=!/^[A-HMW]$/.test(tag);
  return {role:qbRoleOfTag(tag),tag:named?m[1]:(tag==='M'?'男':tag==='W'?'女':tag),text:m[2].trim()};
}
function qbLang(text){
  const zh=/[\u4e00-\u9fff]/.test(text), en=/[A-Za-z]{3,}/.test(text);
  return (zh&&en)?'mix':(zh?'zh':'en');
}
function qbQueue(block, pi){
  const q=[];
  const passages = pi==null ? (block.passages||[]) : [block.passages[pi]];
  const offset = pi==null ? 0 : pi;
  if(pi==null && IQ.speakDir && qbHasMaterial(block)){
    q.push({text:'In this section, you will hear '+passages.length+' recordings. Listen carefully and answer the questions.',lang:'en',role:'独白',solo:true,pauseAfter:800});
  }
  passages.forEach((p,k)=>{
    const realPi=offset+k;
    const lines=(p.text||'').split('\n').map(x=>x.trim()).filter(x=>x.length>1);
    if(IQ.playMode!=='questions' && lines.length){
      const hasRole=lines.some(x=>qbSplitRoles(x,'男声').some(r=>r.tag)); /* 按篇目判定独白/对话 */
      let cursor='男声';
      lines.forEach((line,li)=>{
        const segs=qbSplitRoles(line,cursor);
        if(!segs.length){
          const t=qbCleanSpeak(line);
          if(t) q.push({text:t,lang:qbLang(t),role:hasRole?cursor:'独白',solo:!hasRole,
            seg:block.id+'-'+realPi+'-'+li+'-0',pauseAfter:Math.round(260*IQ.gap)});
          return;
        }
        segs.forEach((r,si)=>{
          if(r.tag) cursor=r.role;
          q.push({text:r.text,lang:qbLang(r.text),role:hasRole?cursor:'独白',solo:!hasRole,
            seg:block.id+'-'+realPi+'-'+li+'-'+si,
            pauseAfter:si<segs.length-1?Math.round(120*IQ.gap):Math.round(260*IQ.gap)});
        });
      });
    }
    if(IQ.playMode!=='material'){
      (p.quiz||[]).forEach((it,qi)=>{
        q.push({text:'Question '+(qi+1),lang:'en',role:'独白',solo:true,pauseAfter:550});
        const qt=qbCleanSpeak(it.q);
        q.push({text:qt,lang:qbLang(qt),role:'独白',solo:true,quiz:block.id+'-'+realPi+'-'+qi,pauseAfter:260});
        (it.options||[]).forEach(o=>{
          const ot=qbCleanSpeak(o);
          q.push({text:ot,lang:qbLang(ot),role:'独白',solo:true,pauseAfter:120});
        });
        q.push({text:'',pauseAfter:(+IQ.answerPause||10)*1000});
      });
    }
    q.push({text:'',pauseAfter:Math.round(1000*IQ.gap)});
  });
  return q;
}
function qbStop(){
  IP.gen++; IP.playing=false; IP.paused=false; IP.queue=[]; IP.qi=0; IP.bid='';
  if(IP.timer){ clearTimeout(IP.timer); IP.timer=null; }
  if(window.speechSynthesis){ try{ speechSynthesis.cancel(); }catch(e){} }
  document.querySelectorAll('.lv-seg.playing,.lv-q.playing').forEach(e=>e.classList.remove('playing'));
  qbOrigStop();
  qbCtrlInfo();
}
/* ---------- 官方原声双通道（在线直链，不下载不落盘，失败回退 Edge TTS） ---------- */
let ORIG_AUDIO=null, ORIG_KEY='';
function qbOrigStop(){
  if(ORIG_AUDIO){ try{ ORIG_AUDIO.pause(); ORIG_AUDIO.removeAttribute('src'); }catch(e){} }
  ORIG_KEY='';
  document.querySelectorAll('[data-qb="origaudio"]').forEach(b=>{ b.classList.remove('primary'); b.textContent='🎧 原声'; });
  const tip=document.getElementById('qbAudioTip'); if(tip) tip.remove();
}
function qbOrigPlay(bid,pi,btn){
  const b=qbBlockOf(bid), p=b && (b.passages||[])[pi];
  if(!p || !p.audioUrl) return;
  if(ORIG_KEY===bid+'-'+pi && ORIG_AUDIO && !ORIG_AUDIO.paused){ qbOrigStop(); return; }
  qbStop();
  qbOrigStop();
  if(typeof Audio==='undefined'){ qbQueue(b,pi); return; }
  if(!ORIG_AUDIO) ORIG_AUDIO=new Audio();
  ORIG_AUDIO.preload='auto';
  ORIG_AUDIO.src=p.audioUrl;
  ORIG_AUDIO.playbackRate=+IQ.rate||1;
  ORIG_AUDIO.volume=+IQ.vol||1;
  ORIG_KEY=bid+'-'+pi;
  btn.classList.add('primary'); btn.textContent='⏹ 停止原声';
  ORIG_AUDIO.onended=()=>qbOrigStop();
  const fallback=()=>{
    if(!b){ qbOrigStop(); return; }
    qbOrigStop();
    const box=document.getElementById('qb-'+bid);
    if(box && !document.getElementById('qbAudioTip')){
      const tip=document.createElement('div'); tip.id='qbAudioTip'; tip.className='lv-banner warn';
      tip.textContent='⚠ 官方原声直链暂不可用（需联网），已自动回退 Edge TTS 朗读';
      box.prepend(tip);
    }
    qbQueue(b,pi);
  };
  ORIG_AUDIO.onerror=fallback;
  const pr=ORIG_AUDIO.play();
  if(pr && pr.catch) pr.catch(()=>{ if(b) fallback(); else qbOrigStop(); });
}
function qbPause(){
  if(!IP.playing || !window.speechSynthesis) return;
  if(IP.paused){ speechSynthesis.resume(); IP.paused=false; }
  else{ speechSynthesis.pause(); IP.paused=true; }
  qbCtrlInfo();
}
function qbStart(bid, segs, countReplay){
  qbStop();
  if(!('speechSynthesis' in window)){ alert('当前浏览器不支持语音合成，请使用 Microsoft Edge。'); return; }
  IP.bid=bid; IP.playing=true; IP.queue=segs; IP.qi=0; IP.plays=0; IP.countReplay=!!countReplay;
  IP.soloRole=Math.random()<0.5?'男声':'女声';   /* 独白：本次播放任务在默认男女音色间随机一次 */
  qbNext();
}
function qbPlayBlock(bid){ const b=qbBlockOf(bid); if(b) qbStart(bid,qbQueue(b),true); }
function qbPlayPassage(bid,pi){ const b=qbBlockOf(bid); if(b) qbStart(bid,qbQueue(b,pi),false); }
function qbSegQueue(bid,pi,li,si){
  const b=qbBlockOf(bid); if(!b) return [];
  const allLines=((b.passages[pi]||{}).text||'').split('\n');
  const line=allLines[li]; if(!line) return [];
  let cursor='男声';
  for(let k=0;k<li;k++){
    const prev=qbSplitRoles(allLines[k]||'',cursor);
    if(prev.length) cursor=prev[prev.length-1].role;
  }
  const segs=qbSplitRoles(line,cursor);
  if(!segs.length){
    const t=qbCleanSpeak(line);
    return t?[{text:t,lang:qbLang(t),role:'独白',solo:true,seg:bid+'-'+pi+'-'+li+'-0',pauseAfter:0}]:[];
  }
  const hasRole=segs.some(r=>r.tag);
  const idx=(si!=null && si>=0 && si<segs.length)?si:-1;
  const picks=idx>=0?[{r:segs[idx],i:idx}]:segs.map((r,i)=>({r,i}));
  return picks.map(x=>({text:x.r.text,lang:qbLang(x.r.text),role:hasRole?x.r.role:'独白',solo:!hasRole,
    seg:bid+'-'+pi+'-'+li+'-'+x.i,pauseAfter:0}));
}
function qbReplaySeg(bid,pi,li,si){
  const q=qbSegQueue(bid,pi,li,si); if(q.length) qbStart(bid,q,false);
}
function qbSpeak(text,role){
  const clean=qbCleanSpeak(text); if(!clean) return;
  qbStop();
  if(!('speechSynthesis' in window)) return;
  const solo=!role;
  IP.playing=true; IP.queue=[{text:clean.slice(0,2000),lang:qbLang(clean),role:solo?'独白':role,solo,pauseAfter:0}]; IP.qi=0; IP.plays=0; IP.countReplay=false;
  IP.soloRole=Math.random()<0.5?'男声':'女声';
  qbNext();
}
function qbNext(){
  if(!IP.playing) return;
  if(IP.qi>=IP.queue.length){
    IP.plays++;
    if(IP.countReplay && IP.plays<(+IQ.replays||1)){ IP.qi=0; IP.timer=setTimeout(qbNext,Math.round(700*IQ.gap)); return; }
    qbStop(); return;
  }
  const it=IP.queue[IP.qi++];
  if(!it.text){ if(it.pauseAfter) IP.timer=setTimeout(qbNext,it.pauseAfter); else qbNext(); return; }
  document.querySelectorAll('.lv-seg.playing,.lv-q.playing').forEach(e=>e.classList.remove('playing'));
  let hl=null;
  if(it.seg) hl=document.querySelector('[data-seg="'+it.seg+'"]');
  else if(it.quiz) hl=document.querySelector('[data-quiz="'+it.quiz+'"]');
  if(hl){ hl.classList.add('playing'); hl.scrollIntoView({block:'nearest'}); }
  const u=new SpeechSynthesisUtterance(String(it.text).slice(0,3000));
  const l=it.lang||qbLang(it.text);
  const v=qbVoiceFor(it.solo?'独白':(it.role||'男声'),l,it.text);
  if(v){ u.voice=v; u.lang=v.lang; } else u.lang=(l==='zh'?'zh-CN':'en-US');
  u.rate=IQ.rate; u.pitch=it.role==='女声'?Math.min(1.5,IQ.pitch*1.12):(it.role==='男声'?Math.max(0.5,IQ.pitch*0.94):IQ.pitch); u.volume=IQ.vol;
  const myGen=++IP.gen;
  u.onend=()=>{ if(IP.gen!==myGen) return; IP.timer=setTimeout(qbNext,Math.round(120*IQ.gap)); };
  u.onerror=()=>{ if(IP.gen!==myGen) return; IP.timer=setTimeout(qbNext,80); };
  IP.gen=myGen;
  try{ speechSynthesis.speak(u); }catch(e){ IP.timer=setTimeout(qbNext,80); }
  qbCtrlInfo();
}
function qbCtrlInfo(){
  const box=document.getElementById('qbCtrlInfo');
  if(box) box.textContent=IP.playing?(IP.paused?'已暂停':'播放中 · 第 '+(Math.min(IP.plays+1,+IQ.replays||1))+'/'+(+IQ.replays||1)+' 遍'):(IP.plays?'本板块已播放完整遍数':'未播放');
  const pb=document.getElementById('qbPauseBtn'); if(pb) pb.textContent=IP.paused?'▶ 继续':'⏸ 暂停/继续';
}
function qbBlockOf(bid){
  return Object.values(INLINE.blocks).find(b=>b.id===bid)||null;
}

/* ---------- 判分与导出 ---------- */
function qbScore(block){
  const st=qbState(block.id), items=qbItems(block);
  let right=0,obj=0,objScore=0,objMax=0,subj=0,subjDone=0;
  items.forEach(it=>{
    if(it.obj){ obj++; const ok=qbSameAns(st.ans[qbKey(block.id,it.pidx,it.qidx)],it.ans);
      objScore+=(it.score||1)*(ok?1:0); objMax+=(it.score||1);
      if(ok) right++;
    } else { subj++; if(st.selfGrade[qbKey(block.id,it.pidx,it.qidx)]) subjDone++; }
  });
  return {right,obj,objScore,objMax,subj,subjDone,acc:obj?Math.round(right/obj*100):0};
}
function qbSubmit(bid){
  const b=qbBlockOf(bid); if(!b) return;
  const st=qbState(bid); if(st.submitted) return;
  const items=qbItems(b);
  if(!items.length) return;
  items.forEach(it=>{
    const k=qbKey(bid,it.pidx,it.qidx), sel=st.ans[k]||'';
    const ok=it.obj?qbSameAns(sel,it.ans):(st.selfGrade[k]==='ok');
    if(ok) delete IQ.wrong[k]; else IQ.wrong[k]=1;
  });
  st.submitted=true;
  const sc=qbScore(b);
  IQ.history.unshift({t:new Date().toLocaleString('zh-CN'),name:b.group,right:sc.right,obj:sc.obj,acc:sc.acc});
  IQ.history=IQ.history.slice(0,40);
  qbSave(); qbStop(); qbRedraw(bid);
  const el=document.getElementById('qbGrade-'+bid); if(el) el.scrollIntoView({block:'nearest'});
}
function qbRedo(bid){
  qbStop(); IQ.state[bid]={ans:{},selfGrade:{},submitted:false,reveal:{}}; qbSave(); qbRedraw(bid);
}
function qbSelfGrade(bid,k,g){
  const st=qbState(bid); if(!st.submitted) return;
  st.selfGrade[k]=g;
  const b=qbBlockOf(bid), it=qbItems(b).find(x=>qbKey(bid,x.pidx,x.qidx)===k);
  if(it){ if(g==='ok') delete IQ.wrong[k]; else IQ.wrong[k]=1; }
  qbSave(); qbRedraw(bid);
}
function qbDownload(name,text){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob(['\ufeff'+text],{type:'text/plain;charset=utf-8'}));
  a.download=name; document.body.appendChild(a); a.click();
  setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); },500);
}
function qbExportPaper(bid){
  const b=qbBlockOf(bid); if(!b) return;
  const st=qbState(bid), sc=qbScore(b), out=[];
  out.push('新视野大学英语（第四版）· '+DATA.meta.short+' · Unit '+b.unit+' · '+b.group);
  out.push('课件内嵌 QB 练习复盘');
  out.push('客观题：'+sc.right+'/'+sc.obj+'（'+sc.acc+'%）'+(sc.subj?' · 主观题自评 '+sc.subjDone+'/'+sc.subj:''));
  out.push('='.repeat(60));
  qbItems(b).forEach((it,i)=>{
    const k=qbKey(bid,it.pidx,it.qidx), sel=st.ans[k]||'';
    out.push('\n'+(i+1)+'. ['+qbLabel(it.type)+'] '+it.q);
    (it.options||[]).forEach((o,j)=>out.push('   '+LETTERS[j]+'. '+o));
    out.push('我的作答：'+(sel||'（未作答）'));
    if(st.submitted){ out.push('官方答案：'+it.ans); if(it.explain) out.push('解析：'+it.explain); }
  });
  qbDownload(DATA.meta.book+'-u'+b.unit+'-'+b.gi+'-复盘.txt',out.join('\n'));
}
function qbExportScript(bid){
  const b=qbBlockOf(bid); if(!b) return;
  const out=['新视野大学英语（第四版）· '+DATA.meta.short+' · Unit '+b.unit+' · '+b.group+' · 听力稿'];
  (b.passages||[]).forEach(p=>{
    if(!(p.text||'').trim()) return;
    out.push('\n--- '+p.title+' ['+qbLabel(p.type)+'] ---');
    out.push(p.text);
  });
  qbDownload(DATA.meta.book+'-u'+b.unit+'-'+b.gi+'-听力稿.txt',out.join('\n'));
}

/* ---------- 渲染：直接嵌在课件板块内 ---------- */
function qbTeacherBar(b){
  if(!CLASSROOM.on || CLASSROOM.bid!==b.id) return '';
  const items=qbItems(b), st=qbState(b.id), n=items.length;
  const cur=Math.min(CLASSROOM.cur,Math.max(0,n-1));
  const modeTxt=CLASSROOM.revealMode==='all'?'全部答案':(CLASSROOM.revealMode==='one'?'本题答案':'隐藏答案');
  const answered=items.filter(x=>!!st.ans[qbKey(b.id,x.pidx,x.qidx)]).length;
  const sc=qbScore(b);
  return `<div class="lv-bar qb-teacher-bar"><span class="qb-pill">🎓 教师课堂训练</span>
    <button class="lv-btn" data-qb="teachprev" data-bid="${b.id}">⏮ 上一题</button>
    <span class="lv-note">第 ${n?(cur+1):0} / ${n} 题</span>
    <button class="lv-btn" data-qb="teachnext" data-bid="${b.id}">⏭ 下一题</button>
    <button class="lv-btn primary" data-qb="teachreveal" data-bid="${b.id}">💡 ${modeTxt}</button>
    <span class="lv-note">课堂速览：已作答 ${answered}/${n} 题${st.submitted?' · 客观题 '+sc.right+'/'+sc.obj:''}</span>
    <span class="lv-note">讲解答案不计入学生成绩</span></div>`;
}
function qbFocusTeach(bid){
  const el=document.querySelector('#qb-'+bid+' .lv-q.teach-cur');
  if(el) el.scrollIntoView({block:'center'});
}
function qbInlineHtml(unit, gi){
  const b=qbBlock(unit,gi); if(!b) return '';
  const st=qbState(b.id), items=qbItems(b), sc=qbScore(b);
  const passages=b.passages||[], hasMat=qbHasMaterial(b);
  const classOn=CLASSROOM.on && CLASSROOM.bid===b.id;
  const typeSeq={}; passages.forEach(p=>{ typeSeq[p.type]=(typeSeq[p.type]||0)+1; p._seq=typeSeq[p.type]; });
  let h='<div class="qb-inline lv'+(classOn?' qb-classroom':'')+'" id="qb-'+b.id+'" data-bid="'+b.id+'">';
  h+=qbBanner();
  h+=`<div class="qb-head"><div class="lv-secrow"><h3 style="margin:0">📝 本板块 QB 模式练习 <span class="qb-pill">${esc(passages[0]?qbLabel(passages[0].type):'课后练习')}</span></h3>
      <span class="qb-count">${passages.length} 篇 · ${items.length} 题 · 按课件原序</span></div>
    <div class="qb-param">AALTS-QB v1.4 对齐 · 官方权威题源唯一承载 · 学生自主训练 / 教师课堂训练 · 默认 Edge TTS，含原声直链的篇目可选 🎧 原声</div></div>`;
  // 控制条
  h+=`<div class="qb-ctrl">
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
      <span class="lv-note">${st.submitted?'已提交判分，材料与复盘已展开':'提交前隐藏答案、解析与复盘材料'}</span>
    </div>
    ${qbTeacherBar(b)}</div>`;
  // 篇目 + 题目
  passages.forEach((p,pi)=>{
    const show=(!IQ.blind || !!st.reveal[pi] || st.submitted);
    const heading=DATA.meta.short.includes('视听说') ? (qbLabel(p.type)+' '+(p._seq||1)) : p.title;
    h+=`<div class="qb-passage" data-passage="${pi}">
      <div class="lv-secrow"><h4 style="margin:0">${esc(heading)}${DATA.meta.short.includes('视听说')?' <span class="lv-note">'+esc(p.title)+'</span>':''}</h4>
        <span>${hasMat&&(p.text||'').trim()?`<button class="lv-btn" data-qb="eye" data-bid="${b.id}" data-p="${pi}">${show?'🙈 隐藏材料':'👁 显示材料'}</button>`:''}
        <button class="lv-btn" data-qb="playpassage" data-bid="${b.id}" data-p="${pi}">🔊 本篇朗读</button>${p.audioUrl?`<button class="lv-btn" data-qb="origaudio" data-bid="${b.id}" data-p="${pi}" title="播放官方原声在线直链，不下载；失败自动回退 Edge TTS">🎧 原声</button>`:''}</span></div>`;
    if((p.text||'').trim()){
      const matLines=p.text.split('\n').map(x=>x.trim()).filter(x=>x.length>1);
      const hasRoles=matLines.some(x=>new RegExp('(^|[\\s\\u3000.?!。！？])(?:[A-HMW]|'+NAMED_ROLES+')\\s*[:：]').test(x));
      let cursor='男声';
      const segHtml=matLines.map((t,li)=>{
        const segs=qbSplitRoles(t,cursor);
        if(!segs.length){
          return `<div class="lv-seg" data-seg="${b.id}-${pi}-${li}-0"><button class="segbtn" data-qb="replayseg" data-bid="${b.id}" data-p="${pi}" data-l="${li}" title="单句重听（不计入遍数）">🔊</button>${esc(qbCleanSpeak(t))}</div>`;
        }
        return segs.map((r,si)=>{
          cursor=r.role;
          const namedTag=r.tag && !/^[A-HMW]$/.test(r.tag);
          const badge=hasRoles?`<span class="lv-role ${r.role==='女声'?'f':'m'}">${namedTag?esc(r.tag):(r.role==='女声'?'女':'男')}</span>`:'';
          return `<div class="lv-seg" data-seg="${b.id}-${pi}-${li}-${si}"><button class="segbtn" data-qb="replayseg" data-bid="${b.id}" data-p="${pi}" data-l="${li}" data-s="${si}" title="单句重听（不计入遍数）">🔊</button>${badge}${esc(r.text)}</div>`;
        }).join('');
      }).join('');
      h+= show ? `<div class="qb-mat">${segHtml}
        ${(p.translation||[]).length?`<div class="lv-trblock"><div class="lv-trtitle">对照译文</div>${p.translation.map(z=>`<div class="lv-trans">${esc(z)}</div>`).join('')}</div>`:''}</div>`
        : '<div class="lv-mask" style="margin-top:8px">👂 盲听中，听力稿与对照译文已隐藏；点 👁 查看材料。</div>';
    }
    if((p.contexts||[]).length){
      /* 仅听力材料随盲听隐藏；阅读/完形篇级原文为做题必需上下文，始终呈现一次 */
      const isListening=!!(p.audioUrl||(p.text||'').length>200||['news1','news2','ldialog','passage'].includes(p.type));
      const ctxShow=(show || !isListening);
      h+= ctxShow
        ? `<div class="qb-ctx"><div class="qb-ctx-h">📄 篇级原文（本组各空共用，仅呈现一次）</div>${p.contexts.map(c=>`<div class="qb-ctx-p">${esc(c)}</div>`).join('')}</div>`
        : '<div class="lv-mask">👂 盲听中，篇级原文已隐藏；点 👁 查看材料。</div>';
    }
    h+=`<div class="qb-qlist">${items.filter(x=>x.pidx===pi).sort((a,b2)=>a.qidx-b2.qidx).map(x=>qbQuestionHtml(b.id,x,st)).join('')}</div></div>`;
  });
  // 提交判分
  h+=`<div class="qb-grade" id="qbGrade-${b.id}"><div class="lv-secrow"><h4 style="margin:0">✅ 提交与判分 <span class="lv-note">${sc.obj} 道客观题 · ${sc.subj} 道主观题</span></h4>
      <span><button class="lv-btn primary" data-qb="submit" data-bid="${b.id}" ${st.submitted?'disabled':''}>提交答案并判分</button>
      <button class="lv-btn" data-qb="redo" data-bid="${b.id}">↩ 重做</button></span></div>`;
  h+= st.submitted ? `<div class="lv-score" style="margin-top:10px">客观题答对 <b>${sc.right}/${sc.obj}</b> 题（<b>${sc.acc}%</b>）· 得分 <b>${sc.objScore}/${sc.objMax}</b> 分
      ${sc.subj?` · 主观题自评 <b>${sc.subjDone}/${sc.subj}</b>`:''}<span class="lv-note">（成绩与错题仅存本机浏览器）</span></div>`
    : '<div class="lv-note" style="margin-top:6px">按课件原有题序完成作答后提交，系统自动判分并展开全部材料与三板块复盘。</div>';
  h+='</div>';
  // 复盘三板块
  h+=`<div class="qb-review"><h4 style="margin:0 0 10px">📚 重点词汇 → 🧩 关键句解析 → 📖 逐段英汉对照</h4>`;
  h+= st.submitted ? passages.map(p=>`
    <div class="lv-review"><div class="lv-review-title">${esc(p.title)} · ${esc(qbLabel(p.type))}</div>
      <div><b>📚 重点词汇讲解与辨析</b>${(p.vocab||[]).length?p.vocab.map(v=>`<div class="lv-vocab"><button class="segbtn" data-qb="speak" data-text="${esc(v.term)}">🔊</button><b>${esc(v.term)}</b> <span class="pos">${esc(v.pos||'')}</span>${esc(v.meaning||'')}${v.note?'<div class="lv-note">'+esc(v.note)+'</div>':''}</div>`).join(''):'<div class="lv-note">本材料未单列词汇表。</div>'}</div>
      <div style="margin-top:8px"><b>🧩 长难句 / 关键句结构解析</b>${(p.analysis||[]).length?p.analysis.map(a=>`<div class="lv-exp"><button class="segbtn" data-qb="speak" data-text="${esc(a.sentence)}">🔊</button>${esc(a.sentence)}${a.translation?'\n译文：'+esc(a.translation):''}${a.note?'\n'+esc(a.note):''}</div>`).join(''):'<div class="lv-note">以题目依据句为准，见上方逐题解析。</div>'}</div>
      <div style="margin-top:8px"><b>📖 逐段英汉对照</b>${(p.translation||[]).length?p.translation.map(z=>`<div class="lv-trans">${esc(z)}</div>`).join(''):'<div class="lv-note">本材料未提供中文译文，不自行编写以避免偏差。</div>'}</div>
    </div>`).join('')
    : '<div class="lv-mask">提交答案后自动展开词汇讲解、关键句解析与逐段英汉对照。</div>';
  h+='</div></div>';
  return h;
}
function qbQuestionHtml(bid,it,st){
  const k=qbKey(bid,it.pidx,it.qidx), sel=st.ans[k]||'';
  const teachOn=CLASSROOM.on && CLASSROOM.bid===bid && !st.submitted;
  const teachIdx=teachOn?qbItems(qbBlockOf(bid)).findIndex(x=>x.pidx===it.pidx&&x.qidx===it.qidx):-1;
  const isCur=teachOn && teachIdx===CLASSROOM.cur;
  let h=`<div class="lv-q${isCur?' teach-cur':''}" data-quiz="${bid}-${it.pidx}-${it.qidx}" data-q="${esc(k)}">
    <div class="qh"><span class="qn">${it.qidx+1}</span><span><span class="lv-qtag">${esc(qbLabel(it.type))}</span>${esc(it.q)}</span>
      <span class="lv-qtools"><button class="lv-btn" data-qb="speak" data-text="${esc(it.q)}" title="朗读题干">🔊</button>
      <button class="lv-btn" data-qb="fav" data-k="${esc(k)}" title="收藏">${IQ.fav[k]?'★':'☆'}</button></span></div>`;
  if(it.obj){
    const picked=sel?sel.split(','):[], rightList=qbNormAns(it.ans).split(',').filter(Boolean);
    h+=(it.options||[]).map((o,j)=>{
      const L=LETTERS[j]; let cls='lv-opt'+(picked.indexOf(L)>=0?' sel':'');
      if(st.submitted && rightList.indexOf(L)>=0) cls+=' ok';
      else if(st.submitted && picked.indexOf(L)>=0 && rightList.indexOf(L)<0) cls+=' no';
      return `<button class="${cls}" data-qb="choose" data-bid="${bid}" data-k="${esc(k)}" data-l="${L}"><b>${L}.</b><span>${esc(o)}</span></button>`;
    }).join('');
    if(it.multi) h+='<div class="lv-note" style="margin-top:4px">多选题：可点选多个选项，再次点击取消选择。</div>';
  } else {
    h+=`<textarea class="lv-subj" rows="2" data-qb="type" data-bid="${bid}" data-k="${esc(k)}" placeholder="在此作答（提交后核对官方参考答案并自评）" ${st.submitted?'readonly':''}>${esc(sel)}</textarea>`;
  }
  if(st.submitted){
    if(it.obj){
      const right=qbSameAns(sel,it.ans);
      h+=`<div class="lv-exp"><span class="lv-badge ${right?'ok':'no'}">${right?'回答正确':(sel?'回答错误':'未作答')}</span><b>官方答案：${esc(it.ans)}</b>${it.explain?'\n'+esc(it.explain):''}</div>`;
    } else {
      h+=`<div class="lv-exp"><b>官方参考答案：</b>${esc(it.ans)}${it.explain?'\n<b>评分要点：</b>'+esc(it.explain):''}<div class="lv-mine"><b>我的作答：</b>${esc(sel||'（未作答）')}</div></div>`;
      h+=`<div class="lv-bar" style="margin-top:6px"><span class="lv-note">自评：</span>
        <button class="lv-btn ${st.selfGrade[k]==='ok'?'primary':''}" data-qb="selfgrade" data-bid="${bid}" data-k="${esc(k)}" data-g="ok">✓ 已掌握</button>
        <button class="lv-btn ${st.selfGrade[k]==='part'?'warn':''}" data-qb="selfgrade" data-bid="${bid}" data-k="${esc(k)}" data-g="part">△ 部分掌握</button>
        <button class="lv-btn ${st.selfGrade[k]==='no'?'warn':''}" data-qb="selfgrade" data-bid="${bid}" data-k="${esc(k)}" data-g="no">✗ 需复习</button></div>`;
    }
  }
  if(teachOn && (CLASSROOM.revealMode==='all' || (CLASSROOM.revealMode==='one' && isCur))){
    h+=`<div class="lv-exp teach-ans"><span class="lv-badge">🎓 教师讲解（不计入学生成绩）</span><b>官方答案：${esc(it.ans)}</b>${it.explain?'\n'+esc(it.explain):''}</div>`;
  }
  return h+'</div>';
}
function qbRedraw(bid){
  const el=document.getElementById('qb-'+bid); if(!el) return;
  const b=qbBlockOf(bid); if(!b) return;
  el.outerHTML=qbInlineHtml(b.unit,b.gi);
  qbRefreshVoices(); qbCtrlInfo();
}
function qbVoiceOverlay(){
  return `<div id="qbVoiceOverlay" class="lv-vo" style="display:none" data-qb="vobg">
    <div class="lv-vpanel"><div class="lv-vhead"><b>🎙 朗读人选择</b><button class="lv-btn" data-qb="voclose">✕</button></div>
      <div class="lv-vtabs" id="qbVoiceTabs"></div><div class="lv-vgroups" id="qbVoiceGroups"></div>
      <div class="lv-bar" style="justify-content:flex-end;border-top:1px solid var(--line);padding-top:10px">
        <button class="lv-btn" data-qb="voreset">恢复默认音色</button><button class="lv-btn primary" data-qb="voclose">完成</button></div>
    </div></div>`;
}

/* ---------- 事件委托 ---------- */
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-qb]'); if(!el) return;
  const a=el.dataset.qb, bid=el.dataset.bid||'';
  const st=bid?qbState(bid):null;
  switch(a){
    case 'vobg': if(el.id==='qbVoiceOverlay') qbCloseVoices(); break;
    case 'voclose': qbCloseVoices(); break;
    case 'voreset':
      IQ.manualVoices={en:{male:null,female:null},zh:{male:null,female:null},mix:{male:null,female:null}};
      qbSave(); qbRenderVoices(); qbVoiceSummary(); break;
    case 'voices': qbOpenVoices(); break;
    case 'vtab': IP.voiceTab=el.dataset.k; qbRenderVoices(); break;
    case 'vset':
      IQ.manualVoices[IP.voiceTab][el.dataset.g]=el.dataset.k||null;
      qbSave(); qbRenderVoices(); qbVoiceSummary(); break;
    case 'playblock': qbPlayBlock(bid); break;
    case 'playpassage': qbPlayPassage(bid,+el.dataset.p); break;
    case 'replayseg': qbReplaySeg(bid,+el.dataset.p,+el.dataset.l,el.dataset.s!=null?+el.dataset.s:null); break;
    case 'pause': qbPause(); break;
    case 'stop': qbStop(); break;
    case 'speak': qbSpeak(el.dataset.text||''); break;
    case 'blind': IQ.blind=!IQ.blind; qbSave(); qbRedraw(bid); break;
    case 'showall': (qbBlockOf(bid).passages||[]).forEach((_,pi)=>st.reveal[pi]=true); qbSave(); qbRedraw(bid); break;
    case 'hideall': st.reveal={}; qbSave(); qbRedraw(bid); break;
    case 'eye': st.reveal[el.dataset.p]=!st.reveal[el.dataset.p]; qbSave(); qbRedraw(bid); break;
    case 'choose':{
      if(st.submitted) return;
      const k=el.dataset.k, L=el.dataset.l;
      const b=qbBlockOf(bid), it=b && qbItems(b).find(x=>qbKey(bid,x.pidx,x.qidx)===k);
      if(it && it.multi){
        const cur=(st.ans[k]||'').split(',').filter(Boolean), pos=cur.indexOf(L);
        if(pos>=0) cur.splice(pos,1); else cur.push(L);
        st.ans[k]=cur.sort().join(',');
      } else st.ans[k]=L;
      qbSave();
      const q=el.closest('.lv-q');
      if(q) q.querySelectorAll('.lv-opt').forEach(x=>x.classList.toggle('sel',(st.ans[k]||'').split(',').indexOf(x.dataset.l)>=0));
      break;
    }
    case 'origaudio': qbOrigPlay(el.dataset.bid,+el.dataset.p,el); break;
    case 'submit': qbSubmit(bid); break;
    case 'redo': qbRedo(bid); break;
    case 'selfgrade': qbSelfGrade(bid,el.dataset.k,el.dataset.g); break;
    case 'fav':{
      const k=el.dataset.k; if(IQ.fav[k]) delete IQ.fav[k]; else IQ.fav[k]=1;
      qbSave(); el.textContent=IQ.fav[k]?'★':'☆'; break;
    }
    case 'exportpaper': qbExportPaper(bid); break;
    case 'exportscript': qbExportScript(bid); break;
    case 'classroom':{
      const on=!(CLASSROOM.on && CLASSROOM.bid===bid);
      if(on){ IQ.blind=false; qbSave(); CLASSROOM={on:true,bid,cur:0,revealMode:'one'}; }
      else CLASSROOM={on:false,bid:'',cur:0,revealMode:'one'};
      qbRedraw(bid); qbFocusTeach(bid); break;
    }
    case 'teachprev':{
      const n=qbItems(qbBlockOf(bid)).length;
      if(n){ CLASSROOM.cur=(CLASSROOM.cur-1+n)%n; qbRedraw(bid); qbFocusTeach(bid); } break;
    }
    case 'teachnext':{
      const n=qbItems(qbBlockOf(bid)).length;
      if(n){ CLASSROOM.cur=(CLASSROOM.cur+1)%n; qbRedraw(bid); qbFocusTeach(bid); } break;
    }
    case 'teachreveal':{
      CLASSROOM.revealMode=CLASSROOM.revealMode==='one'?'all':(CLASSROOM.revealMode==='all'?'none':'one');
      qbRedraw(bid); qbFocusTeach(bid); break;
    }
  }
});
document.addEventListener('change',e=>{
  const el=e.target.closest('[data-qb]'); if(!el) return;
  if(el.dataset.qb==='cfg'){
    const k=el.dataset.k;
    IQ[k]=el.type==='checkbox'?el.checked:(el.type==='range'?+el.value:el.value);
    qbSave(); qbVoiceSummary();
    const sib=el.parentElement.querySelector('span');
    if(sib){ if(k==='rate') sib.textContent=(+IQ.rate).toFixed(2)+'×'; else if(k==='pitch') sib.textContent=(+IQ.pitch).toFixed(2); else if(k==='vol') sib.textContent=Math.round(IQ.vol*100)+'%'; else if(k==='gap') sib.textContent=(+IQ.gap).toFixed(1)+'×'; }
  }
});
document.addEventListener('input',e=>{
  const el=e.target.closest('[data-qb="type"]'); if(!el) return;
  qbState(el.dataset.bid).ans[el.dataset.k]=el.value; qbSave();
});
if('speechSynthesis' in window){
  try{ speechSynthesis.onvoiceschanged=()=>qbRefreshVoices(); }catch(e){}
}
document.body.insertAdjacentHTML('beforeend', qbVoiceOverlay());
qbRefreshVoices();
renderUnit();

