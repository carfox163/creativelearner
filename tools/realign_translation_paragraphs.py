#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""译文段数与正文逐段对齐：把合并了多个话轮/短文的 translation 元素按说话人标记切开。
只做切分，不改字；切分后若标记序列与正文逐段标记不一致则放弃该篇（留人工）。
用法：python3 tools/realign_translation_paragraphs.py [--dry] [--files a,b]
"""
import argparse
import json
import os
import re
import sys

ROOT = 'app/AALTS-QB/data'

LEAD = re.compile(r'^\s*(M|W|男|女|旁白|Narrator|Student|Passage|Note|短文|学生|市民甲|市民乙)\s*[:：]')
# 句末标点/右引号右括号之后紧跟说话人标记，视为话轮切点
CUT = re.compile(r'(?<=[。！？…；.!?;"”’）)\]])\s*(?=(?:M|W|男|女|旁白|Narrator|Student|Passage|Note|短文|学生)\s*[:：])')


def norm_mark(s):
    m = LEAD.match(s or '')
    if not m:
        return ''
    k = m.group(1)
    return {'M': 'M', 'W': 'W', '男': 'M', '女': 'W',
            '旁白': 'P', 'Narrator': 'P', 'Student': 'P', '学生': 'P',
            'Passage': 'P', 'Note': 'P', '短文': 'P'}.get(k, k)


def paras(p):
    return [x.strip() for x in (p.get('text') or '').split('\n') if x.strip()]


def split_element(el):
    out = []
    for seg in CUT.split(el):
        if seg.strip():
            out.append(seg.strip())
    return out


def realign(p):
    t = paras(p)
    tr = list(p.get('translation') or [])
    if len(t) == len(tr):
        return tr, 'ok'
    chunks = []
    for el in tr:
        chunks.extend(split_element(el))
    if len(chunks) != len(t):
        return None, 'chunk=%d text=%d' % (len(chunks), len(t))
    for a, b in zip(chunks, t):
        ma, mb = norm_mark(a), norm_mark(b)
        if ma != mb and not (ma in ('P', '') and mb in ('P', '')):
            return None, 'mark mismatch %r vs %r' % (a[:18], b[:18])
    return chunks, 'split'


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--dry', action='store_true')
    ap.add_argument('--files', default='')
    a = ap.parse_args()
    only = set(x.strip() for x in a.files.split(',') if x.strip())
    fixed = []
    skipped = []
    for fn in sorted(os.listdir(ROOT)):
        if not fn.endswith('.json') or fn == 'index.json':
            continue
        if only and fn[:-5] not in only:
            continue
        path = os.path.join(ROOT, fn)
        d = json.load(open(path, encoding='utf-8'))
        changed = False
        for i, p in enumerate(d.get('passages') or []):
            if not p.get('translation'):
                continue
            if len(paras(p)) == len(p['translation']):
                continue
            new, how = realign(p)
            if new is None:
                skipped.append((fn, i, how))
                continue
            if how == 'split':
                p['translation'] = new
                changed = True
                fixed.append((fn, i, len(new)))
        if changed and not a.dry:
            json.dump(d, open(path, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
            open(path, 'a', encoding='utf-8').write('\n')
    print('可修 %d 处，涉及 %d 卷' % (len(fixed), len(set(f[0] for f in fixed))))
    for f in fixed:
        print('  FIX', f[0], 'p%d' % f[1], '->%d段' % f[2])
    print('待人工 %d 处' % len(skipped))
    for s in skipped:
        print('  SKIP', s[0], 'p%d' % s[1], s[2])
    print('DRY' if a.dry else 'WRITTEN')


if __name__ == '__main__':
    main()
