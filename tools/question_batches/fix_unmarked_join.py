#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""无标记并写卷：按人工归位配置把整段译文拆为逐话轮段。dry-run 默认，--apply 写回。"""
import json, os, re, sys, glob

ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
CFG = os.path.join(os.path.dirname(__file__), 'unmarked_join_segments.json')
PREFIX = re.compile(r'(旁白|莎拉|马克|馆长|参观者|策展人|男|女)[:：]')
APPLY = '--apply' in sys.argv

def strip_ws(s):
    return re.sub(r'\s+', '', s)

def strip_prefix(s):
    return PREFIX.sub('', s)

def strip_all_prefix(s):
    # 全局去除句首角色前缀（整段内多个角色名）
    return PREFIX.sub('', s)

cfg = json.load(open(CFG))
for fn, segs in cfg.items():
    f = glob.glob(os.path.join(ROOT, 'app', '*', 'data', fn))[0]
    doc = json.load(open(f))
    p = doc['passages'][0]
    orig = p['translation'][0]
    # 无损校验：去前缀、去空白后拼接
    rebuilt = strip_ws(''.join(strip_prefix(s) for s in segs))
    orig_body = strip_ws(PREFIX.sub('', orig))
    if rebuilt != orig_body:
        print(f'[无损失败] {fn}')
        print('  原:', strip_ws(orig)[:120])
        print('  新:', rebuilt[:120])
        continue
    # 话轮数校验
    tlines = [x for x in p['text'].strip().split('\n') if x.strip()]
    print(f'[OK] {fn} 译文 {len(p["translation"])}->{len(segs)} 段, text 话轮 {len(tlines)}')
    if APPLY:
        p['translation'] = segs
        json.dump(doc, open(f, 'w'), ensure_ascii=False, indent=2)

if APPLY:
    print('已写回。')
else:
    print('dry-run，加 --apply 写回。')
