#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""按批次 JSON 回填主观题参考答案（ans）。

批次 JSON 格式：[{"file","pi","qi","ans"}, ...]；file 位于 AALTS/AARTS data 目录，
脚本自动定位。仅当目标 ans 仍为纯数字序号占位时才写回；已回填答案不动。

用法：
  python3 tools/apply_answer_batch.py tools/question_batches/short_cet4.json --dryrun
  python3 tools/apply_answer_batch.py tools/question_batches/short_cet4.json
"""
import argparse
import glob
import json
import os
import re

ROOTS = ['app/AALTS-QB/data', 'app/AARTS-QB/data']
PLACE = re.compile(r'^\d+$')


def find_file(name):
    for root in ROOTS:
        p = os.path.join(root, name)
        if os.path.exists(p):
            return p
    return None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('batch')
    ap.add_argument('--dryrun', action='store_true')
    args = ap.parse_args()

    batch = json.load(open(args.batch, encoding='utf-8'))
    ok = 0
    skip = 0
    for e in batch:
        f = find_file(e['file'])
        if not f:
            print('未找到文件:', e['file'])
            skip += 1
            continue
        d = json.load(open(f, encoding='utf-8'))
        q = d['passages'][e['pi']]['quiz'][e['qi']]
        cur = str(q.get('ans') or '').strip()
        if not PLACE.match(cur):
            print('跳过(已回填):', e['file'], e['pi'], e['qi'])
            skip += 1
            continue
        q['ans'] = e['ans']
        ok += 1
        if not args.dryrun:
            json.dump(d, open(f, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)

    print('回填 %d 条，跳过 %d 条' % (ok, skip))
    if args.dryrun:
        print('（dryrun，未写盘）')


if __name__ == '__main__':
    main()
