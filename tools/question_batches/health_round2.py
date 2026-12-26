#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""双库第二轮综合体检：输出各维度真实问题清单到 health_round2.json。
只读扫描，不写题库数据。"""
import json, glob, os, re, sys

ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
LIBS = ['AARTS-QB', 'AALTS-QB']

def slots(text):
    n = re.findall(r'___(\d+)___', text)
    if n:
        return n
    return re.findall(r'_{2,}', text)

def norm(s):
    return (s or '').replace('’', "'").strip().lower()

report = {
    'hard_errors': [],        # 硬错误
    'banked_misalign': [],    # banked 空位/答案/题数不符
    'truncated': [],          # 正文尾部截断
    'seg_diff': [],           # 段数差异
    'unmarked_join': [],      # 译文无标记整段并写
    'missing_line': [],       # 对话一方缺台词
    'analysis_summary': [],   # banked analysis 非逐字概括句
    'leak': [],               # 空位后紧跟答案词（泄露）
}

for lib in LIBS:
    for f in glob.glob(os.path.join(ROOT, 'app', lib, 'data', '*.json')):
        bn = os.path.basename(f)
        if bn == 'index.json':
            continue
        d = json.load(open(f))
        for pi, p in enumerate(d.get('passages', [])):
            text = p.get('text', '')
            quiz = p.get('quiz', [])
            ans = p.get('answers', [])
            words = p.get('words', [])
            tr = p.get('translation', []) or []
            tlines = [x for x in text.strip().split('\n') if x.strip()]
            tag = f"{bn}#p{pi}"

            # 1. 硬错误
            for qi, q in enumerate(quiz):
                qt = (q.get('q') or '').strip()
                opts = q.get('options') or []
                a = q.get('ans')
                if not qt:
                    report['hard_errors'].append([tag, qi, '空题干'])
                if opts:
                    if len(set(o.strip() for o in opts)) != len(opts):
                        report['hard_errors'].append([tag, qi, '选项重复'])
                    if a is not None and not (0 <= a < len(opts)):
                        report['hard_errors'].append([tag, qi, f'ans越界:{a}/{len(opts)}'])
                if not opts and a is None:
                    report['hard_errors'].append([tag, qi, '客观题空ans'])

            # 2. banked 对齐
            if ans:
                sl = slots(text)
                issues = []
                if len(sl) != len(ans):
                    issues.append(f'空位{len(sl)}/答案{len(ans)}')
                if len(ans) != len(quiz):
                    issues.append(f'答案{len(ans)}/题{len(quiz)}')
                for i, a in enumerate(ans):
                    if words and a not in words:
                        issues.append(f'ans{i}不在词池:{a}')
                if len(set(ans)) != len(ans):
                    issues.append('重复ans')
                if issues:
                    report['banked_misalign'].append([tag, issues])
                # 截断：答案词多于空位
                if len(ans) > len(sl):
                    report['truncated'].append([tag, f'答案{len(ans)}/空位{len(sl)}', ans[len(sl):]])

            # 3. 正文尾部截断（非终止标点收尾）
            rstripped = text.rstrip()
            if rstripped and rstripped[-1] not in '.?!.”’”':
                report['truncated'].append([tag, '尾部非终止标点', rstripped[-30:]])

            # 4. 段数差异
            if len(tlines) != len(tr):
                report['seg_diff'].append([tag, len(tlines), len(tr), len(tlines)-len(tr)])

            # 5. 无标记并写：译文 1 段、text>=3 话轮、译文无 M:/W: 标记
            if len(tr) == 1 and len(tlines) >= 3 and not re.search(r'[MW][:：]', tr[0]):
                report['unmarked_join'].append([tag, len(tlines), tr[0][:60]])

            # 6. 空台词：对话行 M:/W: 台词为空
            for li, line in enumerate(tlines):
                m = re.match(r'^\s*[MW]\s*[:：]\s*(.*)$', line)
                if m and not m.group(1).strip():
                    report['missing_line'].append([tag, li, line[:30]])

            # 7. analysis 概括句（banked，sentence 非逐字子串）
            if ans:
                for ai, a in enumerate(p.get('analysis', []) or []):
                    s = norm(a.get('sentence', ''))
                    if s and s not in norm(text):
                        report['analysis_summary'].append([tag, ai, a.get('sentence', '')[:50]])

            # 8. 泄露：空位后紧跟答案词
            if ans:
                for i, a in enumerate(ans):
                    if a and re.search(r'_{2,}\s*' + re.escape(a) + r'\b', text):
                        report['leak'].append([tag, i, a])

out = os.path.join(os.path.dirname(__file__), 'health_round2.json')
json.dump(report, open(out, 'w'), ensure_ascii=False, indent=2)
for k, v in report.items():
    print(f"{k}: {len(v)}")
print('报告 ->', out)
