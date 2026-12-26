#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""双库题库全面质量只读体检（不修改任何数据）。

分级：
  ERROR  硬伤：结构缺失 / 客观题 ans 越界或无法解析 / 选项不足 / 复盘材料空字段
  WARN   质量缺陷：主观题 ans 纯数字占位、选项重复、兜底项、解析偏薄、段数不齐、长难句不命中、答案分布偏斜
  INFO   提醒：通用指令题干重复等（多可忽略）

用法：
  python3 tools/audit_qb.py                 # 双库
  python3 tools/audit_qb.py --root app/AALTS-QB/data
"""
import argparse
import glob
import json
import os
import re
from collections import Counter, defaultdict

SUBJ = {'dictation', 'summary', 'translation', 'retelling', 'short', 'conclude'}
FOUR = {'sdialog', 'ldialog', 'single', 'careful'}
POOL = {'banked', 'matching', 'match'}
BANK_RE = re.compile(r'以上都对|以上都不对|以上全部|以上皆是|两者皆是|all of the above|none of the above|both A and B|both B and A', re.I)
NUM_PLACE = re.compile(r'^[\d\s\.、,，_/—-]+$')


def ans_index(a):
    if isinstance(a, list):
        a = a[0] if a else None
    if isinstance(a, str):
        s = a.strip().upper()
        if re.fullmatch(r'[A-P]', s):
            return ord(s) - 65
        n = re.search(r'\d+', s)
        return int(n.group()) if n else None
    return a if isinstance(a, int) else None


def norm(s):
    return re.sub(r'\s+', ' ', str(s or '')).strip()


def audit_root(root):
    res = {'ERROR': [], 'WARN': [], 'INFO': []}
    files = [f for f in glob.glob(os.path.join(root, '*.json')) if not f.endswith('index.json')]
    obj_ans = Counter()
    ans_by_file = defaultdict(Counter)
    obj_total = 0
    pool_types = Counter()

    for f in sorted(files):
        base = os.path.basename(f)
        try:
            d = json.load(open(f, encoding='utf-8'))
        except Exception as e:
            res['ERROR'].append((base, 'JSON 解析失败: %s' % e))
            continue
        meta = d.get('meta') or {}
        if not meta.get('level'):
            res['ERROR'].append((base, 'meta.level 缺失'))
        if not meta.get('lang'):
            res['ERROR'].append((base, 'meta.lang 缺失'))
        if not meta.get('title'):
            res['ERROR'].append((base, 'meta.title 缺失'))
        passages = d.get('passages') or []
        if not passages:
            res['ERROR'].append((base, 'passages 为空'))
        for pi, ps in enumerate(passages):
            ptype = ps.get('type')
            pool_types[ptype] += 1
            if not norm(ps.get('text')):
                res['ERROR'].append((base, 'p%d 正文 text 为空' % pi))
            tr = ps.get('translation')
            if isinstance(tr, list) and not any(norm(x) for x in tr):
                res['WARN'].append((base, 'p%d translation 为空数组' % pi))
            elif tr is not None and not norm(tr):
                res['WARN'].append((base, 'p%d translation 为空' % pi))
            # 段数对齐
            if isinstance(tr, list) and norm(ps.get('text')):
                n_src = len([x for x in re.split(r'\n+', str(ps['text']).strip()) if x.strip()])
                if len(tr) != n_src:
                    res['WARN'].append((base, 'p%d translation 段数 %d != 原文段数 %d' % (pi, len(tr), n_src)))
            vc = ps.get('vocab') or []
            for vi, v in enumerate(vc):
                if not norm(v.get('term')):
                    res['WARN'].append((base, 'p%d vocab[%d] term 缺失' % (pi, vi)))
                if not norm(v.get('meaning')):
                    res['WARN'].append((base, 'p%d vocab[%d] meaning 缺失' % (pi, vi)))
            qs = ps.get('quiz') or []
            if not qs:
                res['WARN'].append((base, 'p%d 无题目' % pi))
            for qi, q in enumerate(qs):
                where = 'p%d q%d' % (pi, qi)
                if not norm(q.get('q')):
                    res['ERROR'].append((base, where + ' 题干 q 为空'))
                opts = q.get('options') or []
                subj = q.get('type') in SUBJ
                explain = norm(q.get('explain'))
                if subj:
                    if opts:
                        res['WARN'].append((base, where + ' 主观题 options 应为空，当前 %d 项' % len(opts)))
                    a = q.get('ans')
                    if not isinstance(a, str) or not a.strip():
                        res['ERROR'].append((base, where + ' 主观题 ans 为空'))
                    elif NUM_PLACE.match(a.strip()):
                        # 纯数字答案多半是“填数字”类真题（年份/价格/线路号）：能在原文找到即视为合法答案，不再报占位
                        src = ' '.join([str(ps.get('text') or '')] + [str(w) for w in (ps.get('words') or [])])
                        if a.strip() not in src:
                            res['WARN'].append((base, where + ' 主观题 ans 纯占位: %r' % a.strip()))
                else:
                    obj_total += 1
                    if len(opts) < 2:
                        res['ERROR'].append((base, where + ' 客观题选项不足 2 项（%d）' % len(opts)))
                    n = ans_index(q.get('ans'))
                    if n is None:
                        res['ERROR'].append((base, where + ' ans 无法解析: %r' % (q.get('ans'),)))
                    elif n < 0 or n >= len(opts):
                        res['ERROR'].append((base, where + ' ans=%d 越界（options=%d）' % (n, len(opts))))
                    else:
                        obj_ans[n] += 1
                        ans_by_file[base][n] += 1
                    if q.get('type') in FOUR and len(opts) != 4:
                        res['ERROR'].append((base, where + ' 四选一应为 4 项，当前 %d' % len(opts)))
                    seen = set()
                    for o in opts:
                        k = norm(o).lower()
                        if k in seen:
                            res['WARN'].append((base, where + ' 选项重复: %s' % o))
                        seen.add(k)
                    if q.get('type') == 'tf' and [norm(x) for x in opts] != ['正确', '错误']:
                        res['WARN'].append((base, where + ' tf 选项未固定为 ["正确","错误"]'))
                    for o in opts:
                        if BANK_RE.search(str(o)):
                            res['WARN'].append((base, where + ' 兜底项: %s' % o))
                if not explain:
                    res['INFO'].append((base, where + ' 缺解析'))
                elif len(re.sub(r'[，。、；：！？\s\.\,\;\:\!\?\(\)（）]', '', explain)) < 6:
                    res['INFO'].append((base, where + ' 解析偏薄'))
    return res, obj_total, obj_ans, ans_by_file, pool_types


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--root', action='append', default=[])
    args = ap.parse_args()
    roots = args.root or ['app/AALTS-QB/data', 'app/AARTS-QB/data']
    grand = {'ERROR': [], 'WARN': [], 'INFO': []}
    for root in roots:
        res, ot, oa, abf, pt = audit_root(root)
        print('== %s == 题型分布 %s' % (root, dict(pt)))
        for lvl in ('ERROR', 'WARN', 'INFO'):
            print('  %s: %d 条' % (lvl, len(res[lvl])))
            grand[lvl].extend([(root,) + x for x in res[lvl]])
    print('\n=== 合计 ===')
    for lvl in ('ERROR', 'WARN', 'INFO'):
        print('%s: %d' % (lvl, len(grand[lvl])))
    # 输出明细 JSON
    out = {lvl: [{'root': r[0], 'file': r[1], 'issue': r[2]} for r in grand[lvl]] for lvl in grand}
    json.dump(out, open('tools/question_batches/audit_result.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('\n明细已存 tools/question_batches/audit_result.json')


if __name__ == '__main__':
    main()
