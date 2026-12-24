#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""金考帮手册增量补丁：建议④（投票 + 质量分）、建议⑥（章节引用 + 一键跳转）

用法:
    python3 tools/patch-jinbang-share.py <明文手册.html>

幂等：重复执行不会重复注入（靠标记串检测）。
补丁完成后用 node tools/build-jinbang-help.mjs 重新加密成 assets/jinbang-help.enc。
"""
import io
import sys

PATH = sys.argv[1] if len(sys.argv) > 1 else None
if not PATH:
    print("用法: python3 tools/patch-jinbang-share.py <明文手册.html>")
    sys.exit(1)

with io.open(PATH, "r", encoding="utf-8", newline="") as f:
    H = f.read()

ORIG = len(H)
applied = []


def replace_once(old, new, label):
    """old 必须唯一出现；否则报错退出（避免半吊子补丁）。

    手册明文是 CRLF 行尾，而本脚本里的锚点用 LF 书写；
    因此匹配时按「行尾无关」方式做，替换时沿用原文行尾风格。
    """
    global H
    crlf = "\r\n" in H
    old_n = old.replace("\r\n", "\n")
    new_n = new.replace("\r\n", "\n")

    n = H.count(old_n)
    if n == 0 and crlf:
        n = H.count(old_n.replace("\n", "\r\n"))
        if n:
            H = H.replace(old_n.replace("\n", "\r\n"), new_n.replace("\n", "\r\n"), 1)
            applied.append(label)
            return
    if n == 0:
        raise SystemExit("✗ 找不到锚点：%s" % label)
    if n > 1:
        raise SystemExit("✗ 锚点不唯一（出现 %d 次）：%s" % (n, label))
    H = H.replace(old_n, new_n, 1)
    applied.append(label)


def insert_before(anchor, text, label):
    global H
    crlf = "\r\n" in H
    a_n = anchor.replace("\r\n", "\n")
    t_n = text.replace("\r\n", "\n")
    if H.count(a_n) != 1:
        if crlf and H.count(a_n.replace("\n", "\r\n")) == 1:
            H = H.replace(a_n.replace("\n", "\r\n"), t_n.replace("\n", "\r\n") + a_n.replace("\n", "\r\n"), 1)
            applied.append(label)
            return
        raise SystemExit("✗ 锚点异常：%s" % label)
    H = H.replace(a_n, t_n + a_n, 1)
    applied.append(label)


# ---------- 1) CSS：卡片增加点赞按钮 / 章节标签 / 质量分 / 已采纳徽标 ----------
CSS_MARK = "/* ================= 经验分享墙增强（投票 / 章节引用 / 质量分） ================= */"
if CSS_MARK not in H:
    CSS = """
""" + CSS_MARK + """
.sw-card .foot{display:flex;gap:10px;align-items:center;margin-top:9px;padding-top:8px;border-top:1px dashed var(--line);font-size:12px;color:var(--ink2);flex-wrap:wrap}
.sw-card .vote{border:1px solid var(--line);background:#fff;border-radius:999px;padding:3px 11px;font-size:12.5px;cursor:pointer;color:var(--ink);font-family:inherit}
.sw-card .vote:hover{border-color:#ffd591;background:#fff7e6}
.sw-card .vote.done{background:#fff7e6;border-color:#ffd591;color:#ad4e00;font-weight:700}
.sw-card .vote:disabled{opacity:.55;cursor:default}
.sw-card .chap{font-size:12px;color:#ad4e00;background:#fff7e6;border:1px solid #ffd591;border-radius:8px;padding:4px 8px;display:inline-block;margin-top:2px}
.sw-card .chap a{color:#ad4e00;text-decoration:none;font-weight:700}
.sw-card .qscore{color:#ad4e00;font-weight:700}
.sw-card .adopted{color:#2e9e6b;font-weight:700;font-size:12px}
.sw-card .qtip{font-size:11.5px;color:var(--ink2);opacity:.8}
"""
    insert_before("/* ============ 经验分享墙 ============ */", CSS, "分享墙增强 CSS")

# ---------- 2) 章节索引常量（建议⑥的章节下拉数据源） ----------
if "window.__JB_SHARE_CHAPTERS__=" not in H:
    CHAPTERS_JS = """/* 建议⑥：手册章节索引（id 与本手册 section id 一致，共 26 项） */
window.__JB_SHARE_CHAPTERS__=[
{id:"home",title:"导读与总览"},{id:"roles",title:"角色与权限"},
{id:"flow",title:"全流程地图"},{id:"modules",title:"系统模块全景地图"},
{id:"ablink",title:"AB 卷关联速查卡"},{id:"login",title:"登录与准备"},
{id:"kaowu",title:"考务管理（课程/信息）"},{id:"tiku",title:"题库与试题导入"},
{id:"mingti",title:"命题组卷与审核"},{id:"dtk",title:"答题卡设计"},
{id:"urlmap",title:"页面地图与直达 URL"},{id:"biaozhun",title:"评分标准与标答导入"},
{id:"scan",title:"扫描与识别"},{id:"yuejuan",title:"阅卷操作"},
{id:"chengji",title:"成绩与归档"},{id:"obe",title:"OBE 与达成度"},
{id:"obesop",title:"OBE 实操速查"},{id:"obefaq",title:"OBE 注意事项"},
{id:"newpit",title:"12-13 新增实测"},{id:"v15",title:"12-23 群聊增量"},
{id:"aiqa",title:"问 AI 使用说明"},{id:"allqa",title:"全量疑难问题速查"},
{id:"faq",title:"智能问题速查"},{id:"ailearn",title:"AI 快速学习包"},
{id:"pitfall",title:"高频坑全集"},{id:"sharewall",title:"经验分享墙"}
];
"""
    insert_before("/* ================= 经验分享墙 ================= */", CHAPTERS_JS, "章节索引常量")

# ---------- 3) 分享面板：加「对应手册章节」下拉 ----------
if 'id="shChapter"' not in H:
    replace_once(
        '    <label>经验内容 <span style="font-weight:400">（写清操作路径、前提条件、注意事项）</span></label>',
        '    <label>对应手册章节 <span style="font-weight:400">（选填；选了可一键跳回手册对应位置）</span></label>\n'
        '    <select id="shChapter"><option value="">（不指定）</option></select>\n'
        '    <label>经验内容 <span style="font-weight:400">（写清操作路径、前提条件、注意事项）</span></label>',
        "分享面板章节下拉")

# ---------- 4) 分享墙工具条：加免口令公开页入口 ----------
if 'id="swOpenPublic"' not in H:
    replace_once(
        '    <button class="mini" id="swAsk" type="button">💡 我要分享</button>',
        '    <button class="mini" id="swAsk" type="button">💡 我要分享</button>\n'
        '    <a class="mini" id="swOpenPublic" href="../jinbang-shares/index.html" style="text-decoration:none;display:inline-block">🔓 免口令公开页</a>',
        "免口令公开页入口")

# ---------- 5) cardHtml：投票 + 章节 + 质量分 + 已采纳 ----------
if "__JB_SHARE_VOTED__" not in H:
    replace_once(
        """  function cardHtml(s){
    var who=(s.guest_name&&String(s.guest_name).trim())?esc(s.guest_name):'匿名老师';
    var body=esc(s.content||'');
    var long=body.length>150;
    return '<div class="sw-card">'+
      '<div class="t">'+esc(s.title||'')+'</div>'+
      '<div class="m"><span class="tag">'+esc(s.topic||'其他')+'</span><span>'+who+'</span><span>'+fmtDate(s.created_at)+'</span></div>'+
      '<div class="c'+(long?' more':'')+'">'+body+'</div>'+
      (long?'<button class="more-btn" type="button">展开全文 ▾</button>':'')+
      '</div>';
  }""",
        """  function cardHtml(s){
    var who=(s.guest_name&&String(s.guest_name).trim())?esc(s.guest_name):'匿名老师';
    var body=esc(s.content||'');
    var long=body.length>150;
    /* 建议⑥：对应手册章节 → 一键跳回手册对应位置 */
    var chap='';
    if(s.chapter_ref){
      chap='<div class="chap">📎 对应手册章节：<a href="#'+esc(s.chapter_ref)+'">'+esc(s.chapter_title||'手册章节')+'</a></div>';
    }
    /* 建议④：点赞 + 质量分 + 已采纳标记 */
    var votes=Number(s.vote_up||0), score=Number(s.quality_score||0);
    var voted=window.__JB_SHARE_VOTED&&window.__JB_SHARE_VOTED[s.id];
    var foot='<div class="foot">'+
      '<button class="vote'+(voted?' done':'')+'" type="button" data-vote="'+esc(String(s.id))+'">👍 有用 '+votes+'</button>'+
      (score?'<span class="qscore">质量分 '+score+'/10</span><span class="qtip">按可操作性 / 具体性评分</span>':'')+
      (s.adopted?'<span class="adopted">✅ 已被站长采纳</span>':'')+
      '</div>';
    return '<div class="sw-card">'+
      '<div class="t">'+esc(s.title||'')+'</div>'+
      '<div class="m"><span class="tag">'+esc(s.topic||'其他')+'</span><span>'+who+'</span><span>'+fmtDate(s.created_at)+'</span></div>'+
      chap+
      '<div class="c'+(long?' more':'')+'">'+body+'</div>'+
      (long?'<button class="more-btn" type="button">展开全文 ▾</button>':'')+
      foot+
      '</div>';
  }""",
        "cardHtml 增强")

# ---------- 6) 投票事件 ----------
if "data-vote" not in H:
    replace_once(
        """  list.addEventListener('click',function(e){
    var b=e.target;
    if(b&&b.classList&&b.classList.contains('more-btn')){
      var c=b.parentNode.querySelector('.c');
      if(c){c.classList.remove('more');b.textContent='收起 ▴';}
    }
  });""",
        """  window.__JB_SHARE_VOTED=window.__JB_SHARE_VOTED||{};
  list.addEventListener('click',function(e){
    var b=e.target;
    if(b&&b.classList&&b.classList.contains('more-btn')){
      var c=b.parentNode.querySelector('.c');
      if(c){c.classList.remove('more');b.textContent='收起 ▴';}
      return;
    }
    /* 建议④：👍 有用 —— 每 IP 每条只计一票（服务端按 ip_hash 去重） */
    if(b&&b.classList&&b.classList.contains('vote')){
      var vid=b.getAttribute('data-vote');
      if(!vid||String(vid).indexOf('local')===0||String(vid).indexOf('s')===0)return;
      if(window.__JB_SHARE_VOTED[vid])return;
      b.disabled=true;
      fetch(apiBase()+'?action=vote',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({id:Number(vid)})})
        .then(function(r){return r.json().then(function(j){return {ok:r.ok,j:j};}).catch(function(){return {ok:false,j:{error:'返回格式异常'}};});})
        .then(function(x){
          if(!x.ok||!x.j||!x.j.ok)throw new Error((x.j&&x.j.error)||'投票失败');
          window.__JB_SHARE_VOTED[vid]=true;
          for(var i=0;i<SHARES.length;i++){
            if(String(SHARES[i].id)===String(vid))SHARES[i].vote_up=Number(SHARES[i].vote_up||0)+1;
          }
          render();
        })
        .catch(function(err){b.disabled=false;alert('投票失败：'+((err&&err.message)||err));});
    }
  });""",
        "投票事件处理")

# ---------- 7) 章节下拉选项 ----------
if "__JB_SHARE_CHAPTERS__||[]" not in H:
    replace_once(
        """  TOPICS.forEach(function(t){
    var o1=document.createElement('option');o1.value=t;o1.textContent=t;
    if(shTopic)shTopic.appendChild(o1);
    var o2=document.createElement('option');o2.value=t;o2.textContent=t;
    if(topicEl)topicEl.appendChild(o2);
  });""",
        """  TOPICS.forEach(function(t){
    var o1=document.createElement('option');o1.value=t;o1.textContent=t;
    if(shTopic)shTopic.appendChild(o1);
    var o2=document.createElement('option');o2.value=t;o2.textContent=t;
    if(topicEl)topicEl.appendChild(o2);
  });
  /* 建议⑥：对应手册章节下拉（与手册 section id 对齐） */
  var CHAPTERS=window.__JB_SHARE_CHAPTERS__||[];
  var shChapter=document.getElementById('shChapter');
  CHAPTERS.forEach(function(c){
    var o=document.createElement('option');o.value=c.id;o.textContent=c.title;
    if(shChapter)shChapter.appendChild(o);
  });""",
        "章节下拉选项")

# ---------- 8) 提交带上章节 ----------
if "chapter_ref:chapter" not in H:
    replace_once(
        "        topic=(shTopic&&shTopic.value)||'其他';",
        "        topic=(shTopic&&shTopic.value)||'其他',\n"
        "        chapterEl=document.getElementById('shChapter'),\n"
        "        chapter=(chapterEl&&chapterEl.value)||'';",
        "提交变量加章节")
    replace_once(
        "      body:JSON.stringify({title:title,content:content,guest_name:name,contact:contact,topic:topic})})",
        "      body:JSON.stringify({title:title,content:content,guest_name:name,contact:contact,topic:topic,chapter_ref:chapter})})",
        "提交 body 加章节")
    replace_once(
        "        var s=x.j.share||{id:'s'+Date.now(),title:title,content:content,guest_name:name,topic:topic,created_at:new Date().toISOString()};",
        "        var s=x.j.share||{id:'s'+Date.now(),title:title,content:content,guest_name:name,topic:topic,chapter_ref:chapter,created_at:new Date().toISOString()};",
        "分享回填加章节")
    replace_once(
        "        var s={id:'local'+Date.now(),title:title,content:content,guest_name:name,topic:topic,created_at:new Date().toISOString()};",
        "        var s={id:'local'+Date.now(),title:title,content:content,guest_name:name,topic:topic,chapter_ref:chapter,created_at:new Date().toISOString()};",
        "本机暂存加章节")

# ---------- 9) 首页说明补充 ----------
if "经验分享墙支持点赞与章节跳转" not in H:
    replace_once(
        "<li><b>💡 我要分享</b>：右上角按钮（挨着「问 AI」）打开分享面板，把你踩过的坑、验证过的操作路径写下来，<b>可署名也可匿名</b>；发布后在同页「💡 经验分享墙」集中展示，并会作为参考依据喂给「🤖 问 AI」，让回答优先引用同行做法；</li>",
        "<li><b>💡 我要分享</b>：右上角按钮（挨着「问 AI」）打开分享面板，把你踩过的坑、验证过的操作路径写下来，<b>可署名也可匿名</b>；发布后在同页「💡 经验分享墙」集中展示，并会作为参考依据喂给「🤖 问 AI」，让回答优先引用同行做法；<b>经验分享墙支持点赞与章节跳转</b>——觉得有用可点「👍 有用」（同一条只计一票），发布时还能选「对应手册章节」，发布后一键跳回手册对应位置；</li>",
        "首页说明补充")

# ---------- 10) 分享墙章节说明补充 ----------
if "免口令公开页</b>（🔓）单独开放分享墙" not in H:
    replace_once(
        "<b>说明</b>：分享由访问者提交、站长审核后展示，内容仅代表分享者个人实践，可能因系统版本升级而变化，操作前请以自己环境的实测结果为准。",
        "<b>说明</b>：分享由访问者提交、站长审核后展示，内容仅代表分享者个人实践，可能因系统版本升级而变化，操作前请以自己环境的实测结果为准。<b>免口令公开页</b>（🔓）单独开放分享墙，方便随时查看与投稿，深度手册仍受口令保护。",
        "分享墙说明补充")

with io.open(PATH, "w", encoding="utf-8", newline="") as f:
    f.write(H)

print("✓ 补丁完成：%s  %d → %d 字节（+%d）" % (PATH, ORIG, len(H), len(H) - ORIG))
for a in applied:
    print("  · " + a)
