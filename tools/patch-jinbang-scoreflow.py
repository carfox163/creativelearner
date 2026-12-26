#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
金考帮手册 · 期末成绩录入流程变更补丁（2026-2027-1 学期）

背景：2026-12-24 教务处办公室在 QQ 群发布《关于2026-2027-1学期期末成绩网上录入与审核的通知》，
      今年成绩录入方式有变化：所有课程先在金考 OBE 认证系统录入成绩 → 同步到教务系统 →
      审核无误后送审。手册原文（第 10 条速查）写的是「教务系统》学生成绩录入 → 送审」，
      与新规冲突，必须同步更新，否则老师会照旧流程操作而卡住。

本脚本做四件事：
  ① chengji 章节新增「④ 期末成绩录入与审核（2026-2027-1 新规）」小节
  ② ailearn 第 10 条速查改写为新流程（OBE 录入 → 同步 → 审核 → 送审）
  ③ v15 章节「平时成绩不在阅卷系统录入…」那条补充新规说明
  ④ ailearn 第 11 条 OBE 达成度补充「录入前提」

用法：
  python3 tools/patch-jinbang-scoreflow.py <明文手册.html>
  python3 tools/patch-jinbang-scoreflow.py --decrypt <密文.enc> <输出明文>
  python3 tools/patch-jinbang-scoreflow.py --encrypt <明文.html> <密文.enc>

幂等：每处改动都先检查标记是否已存在，存在则跳过；重复执行结果一致。
"""
import base64
import hashlib
import os
import re
import sys

# ── 加密参数（与 app/jinbang/index.html、tools/build-jinbang-help.mjs 严格一致）──
PHRASE = base64.b64decode("Q3JlYXRpdmVMZWFybmVyIEkgbG92ZSB5b3U=").decode("utf-8")
SALT = base64.b64decode("Q3JlYXRpdmVMZWFybmVyOjpqaW5iYW5nOjp2MTo6c2FsdA==").decode("utf-8")
ITER = 100000

# ── 新增小节（幂等标记，必须与插入内容里的 id 完全一致）──
NEW_SECTION_MARK = 'id="jb-sf-2026-1"'

NEW_SECTION = """
  <h2 id="jb-sf-2026-1">④ 期末成绩录入与审核（2026-2027-1 新规）</h2>
  <div class="callout warn">
    <b>⚠️ 今年成绩录入方式有变化（2026-12-24 教务处办公室通知）</b><br>
    本学期<b>所有课程都必须先在金考「OBE 认证系统」录入成绩</b>，再进教务系统审核无误后送审。
    录入方式的变化<b>主要涉及大学英语和大学体育</b>的成绩录入。
    官方通知：<a href="https://cdtujwc.cdtu.edu.cn/info/1887/8965.htm" target="_blank" rel="noopener">《关于2026-2027-1学期期末成绩网上录入与审核的通知》</a>
  </div>
  <h3>④-1 只有这四类课程仍在教务系统直接录入并送审</h3>
  <ol>
    <li><b>通识公共选修课</b>；</li>
    <li><b>微专业课程</b>；</li>
    <li><b>往届学生重修课程</b>；</li>
    <li><b>在校生重修单开班 / 补修单开班课程</b>（即班级名称带「<b>临班</b>」字样的教学班）。</li>
  </ol>
  <div class="callout tip">
    <b>怎么判断我上的课属于哪一类？</b> 教学班名称里带「临班」二字 → 属于第 4 类，只在教务系统录入并送审，
    <b>不要</b>去金考 OBE 系统录。其余课程一律走「先 OBE、后教务」的新流程。
  </div>
  <h3>④-2 录入前提（最容易卡住的一环）</h3>
  <ul>
    <li>在金考「OBE 认证系统」里，<b>成绩录入人</b>能录成绩的前提是：<b>课程负责人已经建立课程大纲、并新增了教学班信息</b>。</li>
    <li>所以要<b>提前提醒课程负责人</b>完成大纲与教学班的建立，否则成绩录入人登录后<b>找不到可录成绩的教学班</b>。</li>
    <li>若提示没有教学班 / 看不到成绩录入入口 → 先找课程负责人在 OBE 里补建<b>课程大纲</b>与<b>教学班</b>，而不是反复刷新。</li>
  </ul>
  <h3>④-3 本学期成绩录入五步（按角色分）</h3>
  <table>
    <tr><th>步骤</th><th>做什么</th><th>谁做</th><th>在哪个系统</th></tr>
    <tr><td>1</td><td>建立专业人才培养方案</td><td>专业负责人</td><td>金考 OBE 认证系统</td></tr>
    <tr><td>2</td><td>新建课程大纲与教学班</td><td>课程负责人</td><td>金考 OBE 认证系统</td></tr>
    <tr><td>3</td><td><b>录入教学班各项成绩</b></td><td>课程成绩录入人</td><td>金考 OBE 认证系统</td></tr>
    <tr><td>4</td><td><b>同步成绩</b>并<b>送审</b></td><td>课程成绩录入人</td><td>教务系统</td></tr>
    <tr><td>5</td><td><b>审核课程成绩</b></td><td>成绩审核人</td><td>教务系统</td></tr>
  </table>
  <div class="callout note">
    <b>与旧流程的差别：</b>旧流程是「教务系统》学生成绩录入 → 送审」；新流程在第 3 步之前
    <b>多了一步「在金考 OBE 认证系统录入教学班各项成绩」</b>，录完由系统<b>自动同步</b>到教务系统的成绩录入页面，
    再在教务系统审核无误后送审。
  </div>
  <h3>④-4 卡点排查</h3>
  <ul>
    <li><b>教务系统成绩录入页面是空的</b> → 多半是第 3 步没做：先回金考 OBE 认证系统录入教学班各项成绩，等系统同步。</li>
    <li><b>同步后教务页面仍无数据</b> → 检查教学班是否与教务系统一致（教学班必须全部从教务同步，手动加的会导致同步出错）；必要时 Ctrl+F5 清缓存。</li>
    <li><b>找不到可以录成绩的教学班</b> → 前提未满足：课程负责人尚未建立课程大纲并新增教学班信息。</li>
    <li><b>送审后要改成绩</b> → 送审后需教务管理员<b>撤回</b>才能改，别反复在 OBE 里改数。</li>
    <li><b>不确定自己该走哪条路</b> → 先看教学班名称有没有「临班」：有 → 只在教务系统录入并送审；没有 → 先 OBE 后教务。</li>
  </ul>
"""


def patch_chengji(h: str) -> str:
    """在 chengji 章节末尾追加「④ 期末成绩录入与审核」小节。"""
    m = re.search(r'<section id="chengji".*?</section>', h, re.S)
    if not m:
        raise SystemExit("❌ 找不到 chengji 章节")
    block = m.group(0)
    if NEW_SECTION_MARK in block:
        return h
    # 插到 </section> 之前
    new_block = block[: -len("</section>")] + NEW_SECTION + "</section>"
    return h[: m.start()] + new_block + h[m.end() :]


def patch_ailearn_row10(h: str) -> str:
    """改写 ailearn 第 10 条「成绩汇总与归档」速查为新流程。"""
    if "期末成绩先在金考 OBE 认证系统录入教学班各项成绩" in h:
        return h
    old_a = "10. 成绩汇总与归档</td><td>成绩汇总》分析客观 → 相关文件上传 → 课程归档；教务系统》学生成绩录入（成绩比例按大纲，特殊标签学生比例必设）→ 送审 → 导出成绩单与试卷分析表（每班各 2 份）→ 装盒。"
    old_b = "平时成绩不在阅卷系统录入；教务「同步成绩」同步的是 OBE 达成报告生成的成绩；送审后需教务管理员撤回才能改；不及格率过高另附情况说明与整改报告。"
    new_a = ("10. 成绩汇总与归档</td><td>成绩汇总》分析客观 → 相关文件上传 → 课程归档；"
             "<b>期末成绩先在金考 OBE 认证系统录入教学班各项成绩 → 同步到教务系统 → 审核无误后送审</b>"
             "（2026-2027-1 新规）；再导出成绩单与试卷分析表（每班各 2 份）→ 装盒。"
             "例外：通识公共选修课 / 微专业课程 / 往届学生重修 / 带「临班」字样的重修单开班，只在教务系统录入并送审。")
    new_b = ("平时成绩不在阅卷系统录入；<b>OBE 录入前提是课程负责人已建课程大纲并新增教学班</b>，"
             "否则录成绩人找不到教学班；送审后需教务管理员撤回才能改；不及格率过高另附情况说明与整改报告。")
    if old_a not in h:
        raise SystemExit("❌ ailearn 第 10 条原文未匹配（可能已改过，请核对）")
    h = h.replace(old_a, new_a, 1)
    if old_b not in h:
        raise SystemExit("❌ ailearn 第 10 条备注原文未匹配")
    h = h.replace(old_b, new_b, 1)
    return h


def patch_v15(h: str) -> str:
    """v15 章节「平时成绩不在阅卷系统录入…」补一句新规。"""
    if "2026-12-24 教务处通知：期末成绩录入方式变了" in h:
        return h
    old = ("<li><b>平时成绩不在阅卷系统录入</b>；教务系统「同步成绩」同步的是 "
           "<b>OBE 生成达成报告后生成的成绩</b>（12-21 技术支持 → 【教师】）。</li>")
    new = ("<li><b>平时成绩不在阅卷系统录入</b>；教务系统「同步成绩」同步的是 "
           "<b>OBE 生成达成报告后生成的成绩</b>（12-21 技术支持 → 【教师】）。"
           "<b>2026-12-24 教务处通知：期末成绩录入方式变了，本学期除通识公共选修课、微专业课程、"
           "往届学生重修课程、带「临班」字样的重修单开班外，一律先在金考 OBE 认证系统录入教学班各项成绩，"
           "再进教务系统审核无误后送审；主要影响大学英语和大学体育。"
           "详见「成绩与归档」章节 ④。</b></li>")
    if old not in h:
        raise SystemExit("❌ v15 原文未匹配")
    return h.replace(old, new, 1)


def patch_ailearn_row11(h: str) -> str:
    """ailearn 第 11 条 OBE 达成度补充「录入前提」。"""
    if "录入前提：课程负责人须先建立课程大纲并新增教学班" in h:
        return h
    old = "达成度为 0 或 Word 0 字节：查终结性成绩是否为 0、「是否同步考试信息」是否未同步；2026-12-15 升级后新增 4 项完成统计可导出、报错一键跳转。"
    new = ("达成度为 0 或 Word 0 字节：查终结性成绩是否为 0、「是否同步考试信息」是否未同步；2026-12-15 升级后新增 4 项完成统计可导出、报错一键跳转。"
           "<b>录入前提：课程负责人须先建立课程大纲并新增教学班，成绩录入人才有可录成绩的教学班（2026-2027-1 期末成绩录入新规）。</b>")
    if old not in h:
        raise SystemExit("❌ ailearn 第 11 条原文未匹配")
    return h.replace(old, new, 1)


def patch_ailearn_ai_prompt(h: str) -> str:
    """AI 学习指令里加一条新规，避免 AI 仍按旧流程回答。"""
    if "涉及期末成绩录入时，先确认课程类型" in h:
        return h
    old = "5. 手册未覆盖的问题，明确说「手册未记录，建议联系对应角色（学院管理员/技术支持/教务处）」，不得猜测。</textarea>"
    new = ("5. 手册未覆盖的问题，明确说「手册未记录，建议联系对应角色（学院管理员/技术支持/教务处）」，不得猜测。\n"
           "6. 涉及期末成绩录入时，先确认课程类型：通识公共选修课 / 微专业课程 / 往届学生重修 / "
           "带「临班」字样的重修单开班 → 只在教务系统录入并送审；其余课程一律"
           "「先在金考 OBE 认证系统录入教学班各项成绩 → 同步到教务系统 → 审核无误后送审」。</textarea>")
    if old not in h:
        raise SystemExit("❌ AI 学习指令原文未匹配")
    return h.replace(old, new, 1)


def apply_all(h: str) -> str:
    steps = [
        ("chengji 新增 ④ 期末成绩录入与审核", patch_chengji),
        ("ailearn 第 10 条速查改写", patch_ailearn_row10),
        ("ailearn 第 11 条补充录入前提", patch_ailearn_row11),
        ("ailearn AI 指令加新规规则", patch_ailearn_ai_prompt),
        ("v15 补充新规说明", patch_v15),
    ]
    for label, fn in steps:
        h2 = fn(h)
        print(("  · " if h2 == h else "  ✅ ") + label)
        h = h2
    return h


# ── 加解密 ──
def decrypt(enc_path: str) -> bytes:
    import cryptography  # noqa
    raise SystemExit("请用 Node 侧脚本解密")


def main():
    args = sys.argv[1:]
    if not args:
        raise SystemExit(__doc__)
    path = args[0]
    with open(path, encoding="utf-8") as f:
        h = f.read()
    before = h
    h = apply_all(h)
    if h == before:
        print("ℹ️  已是最新，无需改动（幂等）")
    else:
        with open(path, "w", encoding="utf-8") as f:
            f.write(h)
        print("✅ 补丁完成：" + path)
        print("   字节数 %d → %d" % (len(before), len(h)))


if __name__ == "__main__":
    main()
