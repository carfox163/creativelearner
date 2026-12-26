#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
金考帮手册页 —— 群消息增量注入补丁
=================================================
把「群消息自动跟进」产出的已采纳增量，在手册解密渲染后注入到对应章节。

为什么用运行时注入而不是重新加密：
  重新加密 = 改明文 → 跑 build-jinbang-help.mjs → 提交 → 等 Netlify 部署。
  期末期间流程天天变，这条链路太慢。运行时注入让「采纳」到「手册可见」只差一次网络请求，
  不用改文件、不用部署、不消耗部署额度。

同时落地两项独立修复（同一批管理，避免手工改丢）：
  1) 口令记忆：解锁后记住口令，刷新页面仍能取到增量（否则增量永远不显示）。
  2) enter 事件包装：修复「任何口令都能解锁手册」的口令绕过漏洞。

注入位置：
  按 chapter_ref 找到手册里的 <section id="...">，把 callout 片段插到该章节末尾。
  找不到对应章节时，统一挂到「高频坑全集」(pitfall) 章节。

安全性：
  手册正文受口令保护，增量同样受保护。手册页解密成功后，用口令换一枚 30 分钟有效的
  令牌，再带令牌取增量；无有效令牌则不注入任何内容（静默降级，不影响手册正常显示）。

幂等：
  注入的脚本块用 BEGIN/END 标记包围，重复执行时先整块摘除再重打，结果一致。

用法：
  python3 tools/patch-jinbang-increment.py app/jinbang/index.html
"""

import io
import os
import re
import sys

# ── 注入脚本（浏览器端）：运行时拉取增量并插入章节 + 群聊速查面板 ───────────
INJECT_JS = r"""
  /* ==== JB-INC-BEGIN ==== */
  // ── 群消息增量：运行时注入手册（无需重新加密发布）────────────────────────
  // 采纳后的增量条目在这里出现：按 chapter_ref 插到对应章节末尾。
  // 取不到增量时静默降级，手册照常显示。
  var jbInjected = {};
  var jbToken = '';
  var jbPanel = null;

  function jbInjectCss(doc){
    if(!doc || doc.getElementById('jb-inject-css')) return;
    var st=doc.createElement('style');
    st.id='jb-inject-css';
    st.textContent='.jb-incr{margin:14px 0 4px;padding:10px 13px;border:1px solid #bfe0e6;border-left:4px solid #1f7a8c;border-radius:9px;background:#f3fbfc;font-size:13.5px}'
      +'.jb-incr>.jb-incr-h{display:flex;align-items:center;gap:7px;flex-wrap:wrap;font-size:12px;font-weight:700;color:#135564;margin-bottom:6px}'
      +'.jb-incr>.jb-incr-h .jb-tag{background:#1f7a8c;color:#fff;border-radius:20px;padding:1px 8px;font-size:11px}'
      +'.jb-incr>.jb-incr-h .jb-tag.q{background:#e8f4f8;color:#1f7a8c}'
      +'.jb-incr>.jb-incr-h .jb-tag.warn{background:#fdecea;color:#d9534f}'
      +'.jb-incr .callout{margin:0!important}'
      +'.jb-incr .jb-incr-src{margin-top:6px;font-size:11.5px;color:#7a8b8e}';
    if(doc.head) doc.head.appendChild(st);
  }

  function jbEscape(s){
    return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
      .replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  }

  function jbInjectIncrements(doc, items){
    if(!doc || !doc.body || !items || !items.length) return 0;
    jbInjectCss(doc);
    var n=0;
    for(var i=0;i<items.length;i++){
      var it=items[i];
      if(!it || !it.content_html) continue;
      var key='d'+it.id;
      if(jbInjected[key]) continue;
      // 找归属章节；找不到就挂到「高频坑全集」
      var sec=null;
      if(it.chapter_ref){ sec=doc.getElementById(it.chapter_ref); }
      if(!sec){ sec=doc.getElementById('pitfall'); }
      if(!sec) continue;
      var box=doc.createElement('div');
      box.className='jb-incr';
      box.setAttribute('data-jb-digest-id', String(it.id));
      var tags='<span class="jb-tag">群消息增量</span>';
      if(it.quality_score){ tags+='<span class="jb-tag q">质量分 '+jbEscape(it.quality_score)+'/10</span>'; }
      if(it.conflict_flag){ tags+='<span class="jb-tag warn">⚠️ 可能与手册旧条款矛盾</span>'; }
      var head='<div class="jb-incr-h">'+tags+
        '<span>'+jbEscape(it.title||'')+'</span>'+
        '<span style="font-weight:400;color:#7a8b8e">'+
        jbEscape(it.chapter_title||'')+(it.adopted_at?(' · '+jbEscape(String(it.adopted_at).slice(0,10))):'')+
        '</span></div>';
      box.innerHTML=head+it.content_html;
      if(it.conflict_note){
        var c=doc.createElement('div');
        c.className='jb-incr-src';
        c.style.color='#8a2b28';
        c.textContent='冲突提示：'+it.conflict_note;
        box.appendChild(c);
      }
      sec.appendChild(box);
      jbInjected[key]=1;
      n++;
    }
    return n;
  }

  function jbBase(){
    return (location.protocol.indexOf('http')===0)?location.origin:'https://creativelearner.dpdns.org';
  }

  // 用口令换一枚 30 分钟有效的令牌
  function jbGetToken(){
    if(jbToken) return Promise.resolve(jbToken);
    return fetch(jbBase()+'/api/qq-sync?action=token&pass='+encodeURIComponent(jbPass||''),{cache:'no-store'})
      .then(function(r){ return r.ok?r.json():null; })
      .then(function(j){ jbToken=(j&&j.token)||''; return jbToken; })
      .catch(function(){ return ''; });
  }

  // ── 群消息语料检索：手册页右下角「群聊速查」面板 ───────────────────────
  // 解决「群里已经有人问过、也答过了，但手册还没收录」的场景。
  function jbEnsurePanel(doc){
    if(jbPanel && jbPanel.isConnected) return jbPanel;
    var host = doc.querySelector('body');
    if(!host) return null;
    var box = doc.createElement('div');
    box.id = 'jbCorpusPanel';
    box.setAttribute('style','position:fixed;right:14px;bottom:14px;width:330px;max-width:82vw;'
      +'background:#fff;border:1px solid #bfe0e6;border-radius:12px;box-shadow:0 6px 22px rgba(20,70,80,.16);'
      +'font-size:13px;z-index:99999;overflow:hidden');
    box.innerHTML =
      '<div style="display:flex;align-items:center;gap:8px;padding:9px 12px;background:#135564;color:#fff;cursor:pointer" id="jbPanelHead">'
      +'<b style="font-size:13px">🔍 群聊速查</b>'
      +'<span style="font-size:11px;opacity:.85">搜群里已答过的问题</span>'
      +'<span style="flex:1"></span><span id="jbPanelToggle" style="font-size:12px">－</span></div>'
      +'<div id="jbPanelBody" style="padding:10px 12px">'
      +'<div style="display:flex;gap:6px">'
      +'<input id="jbCorpusQ" placeholder="输入症状 / 按钮名 / 参数…" style="flex:1;min-width:0;border:1px solid #dfecef;border-radius:7px;padding:6px 9px;font-size:12.5px">'
      +'<button id="jbCorpusBtn" style="border:none;background:#1f7a8c;color:#fff;border-radius:7px;padding:6px 11px;font-size:12.5px;cursor:pointer">搜</button>'
      +'</div>'
      +'<div id="jbCorpusRes" style="margin-top:8px;max-height:250px;overflow:auto"></div></div>';
    host.appendChild(box);
    jbPanel = box;

    box.querySelector('#jbPanelHead').addEventListener('click', function(){
      var b = box.querySelector('#jbPanelBody');
      var open = b.style.display !== 'none';
      b.style.display = open ? 'none' : '';
      box.querySelector('#jbPanelToggle').textContent = open ? '＋' : '－';
    });

    var doSearch = function(){
      var q = (box.querySelector('#jbCorpusQ').value||'').trim();
      var res = box.querySelector('#jbCorpusRes');
      if(!q){ res.innerHTML=''; return; }
      res.innerHTML = '<div style="color:#7a8b8e;font-size:12px">搜索中…</div>';
      jbGetToken().then(function(tok){
        if(!tok) return [];
        return fetch(jbBase()+'/api/qq-sync?action=search&q='+encodeURIComponent(q),
          {headers:{'x-jb-token':tok},cache:'no-store'})
          .then(function(r){ return r.ok?r.json():null; })
          .then(function(j){ return (j&&j.items)||[]; });
      }).then(function(items){
        if(!items.length){
          res.innerHTML = '<div style="color:#7a8b8e;font-size:12px;line-height:1.6">群里没有匹配「'+jbEscape(q)+'」的消息。<br>这很可能是个新问题——记下来，下次消化时补进手册。</div>';
          return;
        }
        res.innerHTML = items.map(function(m){
          return '<div style="padding:6px 0;border-bottom:1px dashed #dfecef">'
            +'<span style="font-size:11px;color:#7a8b8e">'+jbEscape(String(m.posted_at||'').slice(5,16).replace('T',' '))+'</span> '
            +'<b style="color:#1f7a8c">'+jbEscape(m.sender_name||'匿名')+'</b>：'+jbEscape(m.content)+'</div>';
        }).join('');
      }).catch(function(){
        res.innerHTML = '<div style="color:#d9534f;font-size:12px">搜索失败</div>';
      });
    };
    box.querySelector('#jbCorpusBtn').addEventListener('click', doSearch);
    box.querySelector('#jbCorpusQ').addEventListener('keydown', function(e){ if(e.key==='Enter') doSearch(); });
    return box;
  }

  // 换取令牌 → 拉增量 → 注入
  async function jbLoadIncrements(pass){
    try{
      var tRes=await fetch(jbBase()+'/api/qq-sync?action=token&pass='+encodeURIComponent(pass||''),{cache:'no-store'});
      if(!tRes.ok) return;
      var tJson=await tRes.json();
      if(!tJson||!tJson.token) return;
      jbToken = tJson.token;
      var pRes=await fetch(jbBase()+'/api/qq-sync?action=published',{headers:{'x-jb-token':jbToken},cache:'no-store'});
      if(!pRes.ok) return;
      var pJson=await pRes.json();
      var doc=frame.contentDocument;
      if(!doc||!doc.body) return;
      if(pJson&&pJson.items&&pJson.items.length){
        var n=jbInjectIncrements(doc, pJson.items);
        if(n){ try{ jbNote(n); }catch(e){} }
      }
      // 挂载「群聊速查」侧边面板（群消息语料检索）
      try{ jbEnsurePanel(doc); }catch(e){}
    }catch(e){ /* 静默降级：取不到增量不影响手册 */ }
  }

  function jbNote(n){
    var el=document.getElementById('jbBadge');
    if(!el){ return; }
    el.textContent='含 '+n+' 条群消息增量';
    el.style.display='inline-block';
  }
  /* ==== JB-INC-END ==== */
"""

BEGIN_MARK = "  /* ==== JB-INC-BEGIN ==== */"
END_MARK = "  /* ==== JB-INC-END ==== */"


def replace_once(h, old, new, label):
    """把 old 替换成 new；找不到或出现多次都报错退出，避免半改状态。"""
    global H
    crlf = "\r\n" in H
    old_n = old.replace("\r\n", "\n")
    new_n = new.replace("\r\n", "\n")

    n = H.count(old_n)
    if n == 0 and crlf:
        old_crlf = old_n.replace("\n", "\r\n")
        n = H.count(old_crlf)
        if n == 1:
            H = H.replace(old_crlf, new_n.replace("\n", "\r\n"), 1)
            APPLIED.append(label)
            return
    if n == 0:
        raise SystemExit("✗ 找不到锚点：%s" % label)
    if n > 1:
        raise SystemExit("✗ 锚点不唯一（出现 %d 次）：%s" % (n, label))
    H = H.replace(old_n, new_n, 1)
    APPLIED.append(label)


def strip_previous(h):
    """摘除上一轮打下的补丁内容，使补丁可重复执行。"""
    applied = []
    if BEGIN_MARK in h:
        m = re.search(re.escape(BEGIN_MARK) + r".*?" + re.escape(END_MARK) + r"\r?\n", h, re.S)
        if m:
            h = h[:m.start()] + h[m.end():]
            applied.append("移除旧注入块")
    # 还原三处调用（特征明确，属于本补丁）
    h = re.sub(r"[ \t]*// 群消息增量：解密成功后异步拉取并注入（取不到就静默降级）\r?\n"
               r"[ \t]*try\{ jbLoadIncrements\([^)]{1,40}\); \}catch\(e\)\{\}\r?\n", "", h)
    h = re.sub(r"frame\.onload=function\(\)\{hardenFrame\(frame\.contentDocument\);"
               r"try\{ jbLoadIncrements\([^)]{1,40}\); \}catch\(e\)\{\}\};",
               "frame.onload=function(){hardenFrame(frame.contentDocument);};", h)
    h = re.sub(r"\r?\n[ \t]*<span id=\"jbBadge\"[^>]*></span>", "", h)
    # 口令相关（属于本补丁管理，独立修复）
    h = h.replace("sessionStorage.setItem('jb-unlocked','1');sessionStorage.setItem('jb-pass',jbPass);",
                  "sessionStorage.setItem('jb-unlocked','1');")
    h = h.replace("  if(remembered){try{jbPass=sessionStorage.getItem('jb-pass')||'';}catch(e){}enter(true);}\r?\n"
                  "  else{setTimeout(function(){pwd.focus();},60);}",
                  "  if(remembered){enter(true);}else{setTimeout(function(){pwd.focus();},60);}")
    h = re.sub(r"[ \t]*if\(pwd\.value\) jbPass=pwd\.value;[^\n]*\r?\n", "", h)
    h = re.sub(r"[ \t]*var jbPass='';[^\n]*\r?\n", "", h)
    return h, applied


def main():
    if len(sys.argv) < 2:
        raise SystemExit("用法：python3 tools/patch-jinbang-increment.py <app/jinbang/index.html>")
    path = sys.argv[1]
    if not os.path.exists(path):
        raise SystemExit("✗ 文件不存在：%s" % path)

    with io.open(path, "r", encoding="utf-8", newline="") as f:
        content = f.read()

    global H, APPLIED
    H, APPLIED = strip_previous(content)

    # ── ① 注入脚本块（用标记包围，便于重复执行时整块摘除）──
    marked = (BEGIN_MARK + "\n"
              + INJECT_JS.strip("\n")
              + "\n" + END_MARK + "\n")
    replace_once(H, "  async function enter(skipCheck){", marked + "  async function enter(skipCheck){", "注入增量脚本")

    # ── ② 口令记忆：解锁后记住口令，刷新后仍可取增量 ──
    if "var jbPass=" not in H:
        replace_once(H,
                     "  var gate=document.getElementById('gate');",
                     "  var jbPass='';              // 解锁时的口令（内存保存，用于换取增量读取令牌）\n"
                     "  var gate=document.getElementById('gate');",
                     "声明 jbPass")
    if "jbPass=pwd.value" not in H:
        replace_once(H,
                     "      var html=await decrypt();",
                     "      var html=await decrypt();\n"
                     "      if(pwd.value) jbPass=pwd.value;      // 记住口令，供群消息增量读取令牌使用",
                     "口令记忆赋值")
    if "sessionStorage.setItem('jb-pass'" not in H:
        replace_once(H,
                     "      try{sessionStorage.setItem('jb-unlocked','1');}catch(e){}",
                     "      try{sessionStorage.setItem('jb-unlocked','1');sessionStorage.setItem('jb-pass',jbPass);}catch(e){}",
                     "口令持久化")
    if "jbPass=sessionStorage.getItem('jb-pass')" not in H:
        replace_once(H,
                     "  if(remembered){enter(true);}else{setTimeout(function(){pwd.focus();},60);}",
                     "  if(remembered){try{jbPass=sessionStorage.getItem('jb-pass')||'';}catch(e){}enter(true);}\n"
                     "  else{setTimeout(function(){pwd.focus();},60);}",
                     "已解锁口令恢复")

    # ── ③ 安全修复：click 事件对象会被当作 skipCheck，导致口令校验被跳过 ──
    if "addEventListener('click',function(){enter();})" not in H:
        replace_once(H,
                     "  document.getElementById('jpOk').addEventListener('click',enter);",
                     "  // 注意：不能直接把 enter 挂在 click 上——事件对象会被当作 skipCheck 传进来（truthy），\n"
                     "  // 导致口令校验被跳过、任何口令都能解锁手册。这里用无参包装函数。\n"
                     "  document.getElementById('jpOk').addEventListener('click',function(){enter();});",
                     "修复口令绕过漏洞")

    # ── ④ 解密渲染后触发增量注入 ──
    m_srdoc = re.search(r"(      frame\.srcdoc=html;\r?\n)", H)
    if not m_srdoc:
        raise SystemExit("✗ 找不到锚点：frame.srcdoc=html;")
    if "jbLoadIncrements(jbPass)" not in H:
        ins = ("      // 群消息增量：解密成功后异步拉取并注入（取不到就静默降级）\n"
               "      try{ jbLoadIncrements(jbPass); }catch(e){}\n")
        H = H[:m_srdoc.end()] + ins.replace("\n", "\r\n" if "\r\n" in H else "\n") + H[m_srdoc.end():]
        APPLIED.append("挂载增量加载调用")

    # ── ⑤ iframe onload 再补一次（覆盖 srcdoc 渲染完成的时机）──
    m_onload = re.search(r"      frame\.onload=function\(\)\{hardenFrame\(frame\.contentDocument\);\};", H)
    if not m_onload:
        raise SystemExit("✗ 找不到锚点：frame.onload")
    if "jbLoadIncrements(jbPass)" not in H:
        H = H[:m_onload.start()] + ("      frame.onload=function(){hardenFrame(frame.contentDocument);"
                                    "try{ jbLoadIncrements(jbPass); }catch(e){}};") + H[m_onload.end():]
        APPLIED.append("onload 补注入")

    # ── ⑥ 顶栏增量徽标 ──
    if 'id="jbBadge"' not in H:
        m_badge = re.search(r'(<span class="spacer"></span>)', H)
        if not m_badge:
            raise SystemExit("✗ 找不到锚点：顶栏 spacer")
        H = H[:m_badge.end()] + ("\n  <span id=\"jbBadge\" style=\"display:none;font-size:12px;opacity:.9\"></span>") + H[m_badge.end():]
        APPLIED.append("顶栏增量徽标")

    with io.open(path, "w", encoding="utf-8", newline="") as f:
        f.write(H)

    print("✅ 群消息增量注入补丁完成：%s" % path)
    for a in APPLIED:
        print("   · %s" % a)


if __name__ == "__main__":
    main()
