#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""回填 dictation 听写题的参考答案（ans）。

口径（对齐既有已回填样本）：
- 对话型（文稿含 ≥2 个说话人标签，如 M:/W:/男：/女：）：ans 取文稿 text 原样，保留全部标签与换行。
- 独白型（仅 1 个开头标签）：ans 取文稿并剥离开头说话人标签。
仅回填 ans 为纯数字序号占位（0/1/2/3...）的题目；其余题型、已回填答案不动。

用法：
  python3 tools/fill_dictation_ans.py --dryrun   # 只统计对照，不写盘
  python3 tools/fill_dictation_ans.py            # 落盘
"""
import argparse
import glob
import json
import os
import re

ROOTS = ['app/AALTS-QB/data', 'app/AARTS-QB/data']
LEAD = re.compile(r'^[A-Za-z]+\s*[：:]\s*|^[男女]\s*[：:]\s*')
TAG = re.compile(r'[A-Za-z]+\s*[:：]|[男女]\s*[:：]')
PLACE = re.compile(r'^\d+$')


def fill(text):
    t = str(text or '').strip()
    if len(TAG.findall(t)) >= 2:
        return t
    return LEAD.sub('', t)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--dryrun', action='store_true')
    args = ap.parse_args()

    total = 0
    dia = 0
    mono = 0
    for root in ROOTS:
        for f in sorted(glob.glob(os.path.join(root, '*.json'))):
            if f.endswith('index.json'):
                continue
            d = json.load(open(f, encoding='utf-8'))
            changed = False
            for ps in d.get('passages') or []:
                if ps.get('type') != 'dictation':
                    continue
                for q in ps.get('quiz') or []:
                    a = str(q.get('ans') or '').strip()
                    if not PLACE.match(a):
                        continue
                    new = fill(ps.get('text'))
                    if len(TAG.findall(str(ps.get('text') or ''))) >= 2:
                        dia += 1
                    else:
                        mono += 1
                    q['ans'] = new
                    total += 1
                    changed = True
            if changed and not args.dryrun:
                json.dump(d, open(f, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)

    print('回填 dictation 占位题: %d（对话保留标签 %d，独白剥离开头标签 %d）' % (total, dia, mono))
    if args.dryrun:
        print('（dryrun，未写盘）')


if __name__ == '__main__':
    main()
