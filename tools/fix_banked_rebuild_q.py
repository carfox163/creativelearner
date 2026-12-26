#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""按 text 空位顺序重建编号卷题干（仅修 q，不改 ans/options/explain/text）。

前提：quiz 顺序与 text 空位 1..10 一一对应；ans 选词不重复。
- 题 i 取 text 中第 i+1 个空位所在句；句中其他空位还原邻题答案词，本题空位留 `___`。
- 重复 ans / 顺序错位卷不适用，由调用方从批次清单排除。
用法:
  python3 tools/fix_banked_rebuild_q.py <batch.json> [--dry] [--root app/AARTS-QB/data]
批次: {"<file>": {"passage":0}}
"""
import json, os, re, sys, glob

ROOT = "app/AARTS-QB/data"
PH = re.compile(r"_{3,}\d*_{3,}|_{3,}")
NUM = re.compile(r"_{3,}(\d+)_{3,}")


def split_sentences(text):
    """按换行/句号切句，返回句子列表（保留空位标记）。"""
    parts = re.split(r"(?<=[.。])\s+|\n+", text)
    return [p.strip() for p in parts if p.strip()]


def blank_numbers(sent):
    return [int(m.group(1)) if m.group(1) else 0 for m in NUM.finditer(sent)]


def main():
    global ROOT
    dry = "--dry" in sys.argv
    if "--root" in sys.argv:
        ROOT = sys.argv[sys.argv.index("--root") + 1]
    batch = json.load(open(sys.argv[1], encoding="utf-8")) if len(sys.argv) > 1 else None
    targets = batch.keys() if batch else None
    errs, changed_vol, changed_q = [], 0, 0
    files = sorted(
        os.path.basename(f)
        for f in glob.glob(os.path.join(ROOT, "*.json"))
        if os.path.basename(f) != "index.json"
    )
    for fn in files:
        if targets and fn not in targets:
            continue
        path = os.path.join(ROOT, fn)
        doc = json.load(open(path, encoding="utf-8"))
        file_changed = False
        for pi, pa in enumerate(doc.get("passages", [])):
            quiz = pa.get("quiz")
            if not isinstance(quiz, list) or not quiz:
                continue
            if quiz[0].get("type") != "banked":
                continue
            opts = quiz[0].get("options") or []
            answords = [opts[q["ans"]] for q in quiz]
            if len(set(answords)) != len(answords):
                errs.append((fn, "答案词重复，跳过"))
                continue
            sentences = split_sentences(pa.get("text", ""))
            # 空位编号 -> 所在句
            num_to_sent = {}
            for sent in sentences:
                for n in blank_numbers(sent):
                    num_to_sent[n] = sent
            newquiz = [dict(x) for x in quiz]
            for i, q in enumerate(quiz):
                n = i + 1
                sent = num_to_sent.get(n)
                if sent is None:
                    errs.append((fn, f"题{i} 找不到空{n}所在句"))
                    continue
                # 句中空位
                nums = {m.start(): int(m.group(1)) for m in NUM.finditer(sent)}
                hits = [(m.start(), m.end(), nums.get(m.start(), 0))
                        for m in PH.finditer(sent)]
                out, last = [], 0
                for st, en, j in hits:
                    if j == n:
                        out.append(sent[last:st]); out.append("___")
                    else:
                        out.append(sent[last:st])
                        out.append(answords[j - 1] if 1 <= j <= len(answords) else "___")
                    last = en
                out.append(sent[last:])
                nq = "".join(out).strip()
                if len(PH.findall(nq)) != 1:
                    errs.append((fn, f"题{i} 重建后空数!=1"))
                    continue
                if nq != q.get("q", ""):
                    newquiz[i]["q"] = nq
                    changed_q += 1
                    file_changed = True
            if file_changed:
                changed_vol += 1
                if not dry:
                    pa["quiz"] = newquiz
        if not dry and file_changed:
            json.dump(doc, open(path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print(f"改动卷 {changed_vol}，改动题 {changed_q}")
    print(f"错误 {len(errs)}")
    for e in errs[:50]:
        print("  !", e[0], e[1])
    sys.exit(1 if errs else 0)


if __name__ == "__main__":
    main()
