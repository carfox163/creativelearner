#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""列出某题库下一步需要补复盘材料的篇目（断点续跑用）。

用法:
  python3 tools/qb_review_next.py --root app/AARTS-QB/data --level cet6 --type short --limit 20
  python3 tools/qb_review_next.py --root app/AALTS-QB/data --level cet4 --type dictation --limit 10
输出: JSON 数组，元素 {file, pid, type, level, title, paras, text}
"""
import argparse
import glob
import json
import os


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--root", default="app/AARTS-QB/data")
    ap.add_argument("--level", default="")
    ap.add_argument("--type", default="")
    ap.add_argument("--limit", type=int, default=10)
    a = ap.parse_args()
    rows = []
    for path in sorted(glob.glob(os.path.join(a.root, "*.json"))):
        if path.endswith("index.json"):
            continue
        with open(path, encoding="utf-8") as fh:
            doc = json.load(fh)
        meta = doc.get("meta") or {}
        if a.level and meta.get("level") != a.level:
            continue
        for i, p in enumerate(doc.get("passages") or []):
            if p.get("translation"):
                continue
            if a.type and p.get("type") != a.type:
                continue
            paras = [x for x in (p.get("text") or "").split("\n") if x.strip()]
            rows.append({
                "file": os.path.basename(path),
                "pid": i,
                "type": p.get("type"),
                "level": meta.get("level"),
                "title": p.get("title") or "",
                "paras": len(paras),
                "text": "\n".join(paras),
            })
            if len(rows) >= a.limit:
                break
        if len(rows) >= a.limit:
            break
    print(json.dumps(rows, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
