#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""批68：解析段号越界改写为引文定位（正文已压平为单段/段数不足时，段号无从对应）。"""
import argparse
import glob
import json
import re

PARA = re.compile(r'第[一二三四五六七八九十\d]+段(?:的)?(首句|末句|开头|结尾|末尾|第一句|最后一句)?')
CN = {'一': 1, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6, '七': 7, '八': 8, '九': 9, '十': 10}


def cn2i(s):
    if s.isdigit():
        return int(s)
    if s in CN:
        return CN[s]
    if '十' in s:
        a, b = s.split('十')
        return CN.get(a, 1) * 10 + CN.get(b, 0)
    return None


def fix_exp(exp, npara):
    """返回改写后的解析；无越界段号则原样返回。"""
    changed = False

    def rep(m):
        nonlocal changed
        n = cn2i(re.search(r'第([一二三四五六七八九十\d]+)段', m.group(0)).group(1))
        if not n or n <= npara:
            return m.group(0)
        changed = True
        tail = m.group(1) or ''
        if tail in ('首句', '第一句'):
            return '原文首句'
        if tail in ('末句', '最后一句'):
            return '原文末句'
        return '原文'

    out = PARA.sub(rep, exp)
    if not changed:
        return exp
    out = out.replace('原文原文', '原文')
    out = re.sub(r'原文(?:中|里)?的(?![「“"(])', '原文中的', out)
    out = re.sub(r'文章原文', '文章', out)
    out = re.sub(r'原文\s+(?=[提到指明])', '原文', out)
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--dry', action='store_true')
    a = ap.parse_args()
    n = 0
    for root in ['app/AALTS-QB/data', 'app/AARTS-QB/data']:
        for f in sorted(glob.glob(root + '/*.json')):
            if f.endswith('index.json'):
                continue
            d = json.load(open(f, encoding='utf-8'))
            changed = False
            for i, p in enumerate(d['passages']):
                if p.get('type') in ('summary', 'conclude'):
                    continue  # 归纳类解析中的段落指代不作数
                npara = len([x for x in (p.get('text') or '').split('\n') if x.strip()])
                for k, q in enumerate(p.get('quiz') or []):
                    old = q.get('explain') or ''
                    new = fix_exp(old, npara)
                    if new != old:
                        n += 1
                        if n <= 12:
                            print('—', f.split('/')[-1], 'p%dq%d' % (i, k))
                            print('   前:', old[:90].replace('\n', ' '))
                            print('   后:', new[:90].replace('\n', ' '))
                        if not a.dry:
                            q['explain'] = new
                            changed = True
            if changed:
                with open(f, 'w', encoding='utf-8') as fh:
                    json.dump(d, fh, ensure_ascii=False, indent=2)
                    fh.write('\n')
    print('改写', n, '条', 'DRY' if a.dry else 'WRITTEN')


if __name__ == '__main__':
    main()
