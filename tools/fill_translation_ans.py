#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""回填 translation 翻译题的参考答案（ans）。

口径（对齐既有已回填样本）：参考答案取该篇 `translation` 译文字段，按元素空格拼接为单行；
译文方向已由出题保证（英文题→中文译文，中文题→英文译文），直接复用即可。
仅回填 ans 为纯数字序号占位（0/1/2/3...）的题目；其余题型、已回填答案不动。

用法：
  python3 tools/fill_translation_ans.py --dryrun
  python3 tools/fill_translation_ans.py
"""
import argparse
import glob
import json
import os
import re

ROOTS = ['app/AALTS-QB/data', 'app/AARTS-QB/data']
PLACE = re.compile(r'^\d+$')


def tr_text(ps):
    tr = ps.get('translation')
    if isinstance(tr, list):
        return ' '.join(str(x).strip() for x in tr if str(x).strip())
    return str(tr or '').strip()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--dryrun', action='store_true')
    args = ap.parse_args()

    total = 0
    for root in ROOTS:
        for f in sorted(glob.glob(os.path.join(root, '*.json'))):
            if f.endswith('index.json'):
                continue
            d = json.load(open(f, encoding='utf-8'))
            changed = False
            for ps in d.get('passages') or []:
                if ps.get('type') != 'translation':
                    continue
                for q in ps.get('quiz') or []:
                    a = str(q.get('ans') or '').strip()
                    if not PLACE.match(a):
                        continue
                    new = tr_text(ps)
                    if not new:
                        continue
                    q['ans'] = new
                    total += 1
                    changed = True
            if changed and not args.dryrun:
                json.dump(d, open(f, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)

    print('回填 translation 占位题: %d' % total)
    if args.dryrun:
        print('（dryrun，未写盘）')


if __name__ == '__main__':
    main()
