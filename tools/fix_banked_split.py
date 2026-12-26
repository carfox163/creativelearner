#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""拆分 banked 卷中「同句多空未拆分」的题干。

范式：同一句含 k 个空，quiz 中连续 k 道题对应这 k 个空。现状是每题题干都把
整句的多个空留空；修复后每题只留自身空位，其余空位还原为同组邻题答案词。
- 只改 q 字段；ans / options / explain / text 均不动。
- 组内按 quiz 顺序对齐空位顺序，第 m 题对应组内第 m 个空。

用法:
  python3 tools/fix_banked_split.py [--dry] [--root app/AARTS-QB/data]
"""
import json, os, re, sys, glob

ROOT = "app/AARTS-QB/data"
PH = re.compile(r"_{3,}\d*_{3,}|_{3,}")
WS = re.compile(r"\s+")


def norm(q):
    return WS.sub(" ", PH.sub("", q).strip()).lower()


def split_group(q, answords, m):
    """返回第 m 题新题干：第 m 个空保留，其余替换为对应答案词。"""
    out = []
    last = 0
    idx = 0
    for mt in PH.finditer(q):
        if idx == m:
            out.append(q[last:mt.start()])
            out.append("___")
        else:
            out.append(q[last:mt.start()])
            out.append(answords[idx])
        last = mt.end()
        idx += 1
    out.append(q[last:])
    return "".join(out)


def main():
    global ROOT
    dry = "--dry" in sys.argv
    if "--root" in sys.argv:
        ROOT = sys.argv[sys.argv.index("--root") + 1]
    errs, changed_vol, changed_q = [], 0, 0
    files = sorted(
        os.path.basename(f)
        for f in glob.glob(os.path.join(ROOT, "*.json"))
        if os.path.basename(f) != "index.json"
    )
    for fn in files:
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
            # 按归一化题干分组
            groups = {}
            order = []
            for qi, q in enumerate(quiz):
                k = norm(q.get("q", ""))
                if k not in groups:
                    groups[k] = []
                    order.append(k)
                groups[k].append(qi)
            newquiz = [dict(x) for x in quiz]
            vol_changed = False
            vol_err = False
            for k in order:
                idxs = groups[k]
                if len(idxs) < 2:
                    continue
                answords = [opts[quiz[i]["ans"]] for i in idxs]
                if len(set(answords)) != len(answords):
                    errs.append((fn, f"卷内答案词重复: {answords}"))
                    vol_err = True
                    continue
                for pos, i in enumerate(idxs):
                    old = quiz[i].get("q", "")
                    nph = len(PH.findall(old))
                    if nph != len(idxs):
                        errs.append((fn, f"题{i} 空数{nph} 与组大小{len(idxs)} 不符"))
                        vol_err = True
                        continue
                    nq = split_group(old, answords, pos)
                    if len(PH.findall(nq)) != 1:
                        errs.append((fn, f"题{i} 修复后空数!=1"))
                        vol_err = True
                        continue
                    newquiz[i]["q"] = nq
                    if nq != old:
                        changed_q += 1
                        vol_changed = True
            if vol_changed and not vol_err:
                changed_vol += 1
                file_changed = True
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
