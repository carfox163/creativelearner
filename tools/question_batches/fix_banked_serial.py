#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""banked 跳号空位重排为连续 1..N，同步 text 与 quiz.q。dry-run 默认，--apply 写回。"""
import json, os, re, sys

ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
FILES = ['ielts-banked-17.json', 'kaoyan_en-banked-39.json']
APPLY = '--apply' in sys.argv
NUM = re.compile(r'___(\d+)___')

for fn in FILES:
    f = os.path.join(ROOT, 'app', 'AARTS-QB', 'data', fn)
    d = json.load(open(f))
    p = d['passages'][0]
    old_nums = [int(x) for x in NUM.findall(p['text'])]
    mapping = {old: i + 1 for i, old in enumerate(old_nums)}
    def repl(m):
        return f"___{mapping[int(m.group(1))]}___"
    new_text = NUM.sub(repl, p['text'])
    # 校验：除编号外字符一致
    if re.sub(r'\d+', '', new_text) != re.sub(r'\d+', '', p['text']):
        print(f'[失败] {fn} 非编号字符变动'); continue
    new_q = []
    for q in p['quiz']:
        nq = NUM.sub(repl, q['q'])
        if re.sub(r'\d+', '', nq) != re.sub(r'\d+', '', q['q']):
            print(f'[失败] {fn} 题干非编号变动'); continue
        new_q.append(nq)
    new_nums = [int(x) for x in NUM.findall(new_text)]
    ok = new_nums == list(range(1, len(new_nums) + 1))
    print(f'[{"OK" if ok else "失败"}] {fn} 编号 {old_nums} -> {new_nums}')
    if APPLY and ok:
        p['text'] = new_text
        for q, nq in zip(p['quiz'], new_q):
            q['q'] = nq
        json.dump(d, open(f, 'w'), ensure_ascii=False, indent=2)

if APPLY:
    print('已写回。')
else:
    print('dry-run，加 --apply 写回。')
