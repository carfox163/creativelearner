#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""导出中文 vocab 未命中清单为结构化 JSON，供逐条甄别。"""
import json, glob, os, re, sys

def zh_main(t):
    t = re.sub(r"[（(][^）)]*[）)]", "", str(t))
    t = re.sub(r"[a-zA-Z0-9\s'·\-]+", "", t)
    return t.strip()

def norm(s):
    return re.sub(r"\s+", "", str(s))

def main():
    out = sys.argv[1] if len(sys.argv) > 1 else "/tmp/zh_review.json"
    rows = []
    for root in ["app/AALTS-QB/data", "app/AARTS-QB/data"]:
        for path in sorted(glob.glob(os.path.join(root, "*.json"))):
            if path.endswith("index.json"):
                continue
            d = json.load(open(path, encoding="utf-8"))
            for pi, p in enumerate(d.get("passages") or []):
                text = norm(p.get("text", ""))
                for vi, v in enumerate(p.get("vocab") or []):
                    term = v.get("term", "")
                    if not re.search(r"[一-鿿]", term):
                        continue
                    m = zh_main(term)
                    if not m or m in text:
                        continue
                    qtypes = [q.get("type") for q in p.get("quiz", []) if q.get("type")]
                    rows.append({"file": os.path.basename(path), "pi": pi, "vi": vi,
                                 "term": term, "meaning": v.get("meaning", ""),
                                 "example": v.get("example", ""), "text": p.get("text", ""),
                                 "qtypes": qtypes})
    json.dump(rows, open(out, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("总数", len(rows))
    from collections import Counter
    print(Counter(r["file"].split("-")[0] for r in rows))
    pool = [r for r in rows if any(t in ("banked", "matching", "match", "conclude") for t in r["qtypes"])]
    print("POOL豁免", len(pool))

if __name__ == "__main__":
    main()
