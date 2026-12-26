#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""清理 AALTS 整行空白的说话人标记（M:/W:/Man:/Woman:/男：/女： 后无内容）。
仅删空白标记行，不补写缺失台词；text 与 translation 同口径。dry-run 后 --apply 写盘。"""
import json, re, glob, os, sys, shutil

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DATA = os.path.join(ROOT, 'app', 'AALTS-QB', 'data')
ARCH = os.path.join(ROOT, 'tools', 'question_batches', 'archive')
os.makedirs(ARCH, exist_ok=True)
SPK = re.compile(r'^(M:|W:|Man:|Woman:|男：|女：)\s*$')


def clean(text):
    if not isinstance(text, str):
        return text, 0
    lines = text.split('\n')
    keep = [x for x in lines if not SPK.match(x.strip())]
    removed = len(lines) - len(keep)
    return '\n'.join(keep), removed


def main(apply=False):
    vol = 0; t_del = 0; z_del = 0; files = []
    for f in sorted(glob.glob(os.path.join(DATA, '*.json'))):
        if os.path.basename(f) == 'index.json': continue
        doc = json.load(open(f, encoding='utf-8'))
        modified = False
        for p in doc.get('passages', []):
            nt, n1 = clean(p.get('text'))
            if n1:
                p['text'] = nt; t_del += n1; modified = True
            tr = p.get('translation')
            if isinstance(tr, list):
                nz = [x for x in tr if str(x).strip()]
                if len(nz) != len(tr):
                    p['translation'] = nz; modified = True
        if modified:
            vol += 1; files.append(os.path.basename(f))
            if apply:
                bak = os.path.join(ARCH, os.path.basename(f) + '.bak')
                if not os.path.exists(bak):
                    shutil.copy2(f, bak)
                json.dump(doc, open(f, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(f'改动卷数={vol} text删除空标记行={t_del} 译文删除空标记行={z_del}')
    if not apply:
        print('DRY-RUN，样例：', files[:8])
    else:
        print('已写盘，备份目录=', ARCH)


if __name__ == '__main__':
    main(apply=('--apply' in sys.argv))
