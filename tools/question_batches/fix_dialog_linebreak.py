#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""AALTS 对话同行粘连修复：
- text: 同一行内 >=2 个 M:/W: 标记时，在标记前换行；
- translation: 同一行内 >=2 个 男：/女： 时，拆成多个 list 元素；
- 独白/单标记行原样保留；text/译文轮数既有差异仅记录不强改。写盘前 dry-run。"""
import json, re, glob, os, sys, shutil

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DATA = os.path.join(ROOT, 'app', 'AALTS-QB', 'data')
ARCH = os.path.join(ROOT, 'tools', 'question_batches', 'archive')
os.makedirs(ARCH, exist_ok=True)

EN_MARK = re.compile(r'(M:|W:)')
ZH_MARK = re.compile(r'(男：|女：|男:)')


def split_line(line, mark_re):
    """单行内 >=2 标记拆成多行；无标记行原样返回，不 strip、不吞空行。"""
    if len(mark_re.findall(line)) < 2:
        return [line]
    parts = mark_re.split(line)
    if len(parts) <= 2:
        return [line]
    buf = parts[0]; rows = []
    for i in range(1, len(parts), 2):
        mk = parts[i]
        content = parts[i + 1] if i + 1 < len(parts) else ''
        if buf.strip():
            rows.append(buf.strip())
        buf = mk + ' ' + content.lstrip()
    if buf.strip():
        rows.append(buf.strip())
    return rows


def norm_mark_space(line, mark_re):
    """行首说话人标记后补规范单空格（幂等）。"""
    m = re.match(r'^(\s*)(M:|W:|男：|女：|男:)(\s*)(.*)$', line)
    return m.group(1) + m.group(2) + ' ' + m.group(4) if m else line


def split_text(text, mark_re):
    if not isinstance(text, str) or not text:
        return []
    out = []
    for line in text.split('\n'):
        out += split_line(line, mark_re)
    return out


def main(apply=False):
    vol = 0; en_lines = 0; zh_lines = 0; mismatch = []; files = []
    for f in sorted(glob.glob(os.path.join(DATA, '*.json'))):
        if os.path.basename(f) == 'index.json': continue
        doc = json.load(open(f, encoding='utf-8'))
        modified = False
        for p in doc.get('passages', []):
            t = p.get('text')
            trows = split_text(t, EN_MARK)
            if t and '\n'.join(trows) != t:
                p['text'] = '\n'.join(trows); en_lines += len(trows) - len(t.split('\n')); modified = True
            tr = p.get('translation')
            if isinstance(tr, list):
                zrows = []
                for s in tr:
                    zrows += split_text(s, ZH_MARK)
                if zrows != tr:
                    p['translation'] = zrows; zh_lines += len(zrows) - len(tr); modified = True
            if isinstance(t, str) and len(EN_MARK.findall(t)) >= 2 and trows and zrows and len(trows) != len(zrows):
                mismatch.append((os.path.basename(f), len(trows), len(zrows)))
        if modified:
            vol += 1; files.append(os.path.basename(f))
            if apply:
                bak = os.path.join(ARCH, os.path.basename(f) + '.bak')
                if not os.path.exists(bak):
                    shutil.copy2(f, bak)
                json.dump(doc, open(f, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(f'改动卷数={vol} 英文text轮数增量={en_lines} 中文translation轮数增量={zh_lines}')
    print('text/译文轮数不一致卷数=', len(mismatch))
    for m in mismatch[:10]: print('  不一致:', m)
    if not apply:
        print('DRY-RUN，未写盘。样例：', files[:5])
    else:
        print('已写盘，备份目录=', ARCH)


if __name__ == '__main__':
    main(apply=('--apply' in sys.argv))
