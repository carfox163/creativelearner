#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""定向修复中文 vocab 子串未命中。
批次包：{ "<file>": { "<pi>": { "<vi>": {term,meaning,note,example[,pos]} } } }
深拷贝原 vocab 项，仅覆盖给定字段；保留其余字段与同段其他 vocab。
用法: python3 tools/fix_vocab_zh.py <batch.json> [--dry] [--root app/AALTS-QB/data]
"""
import json, os, re, sys

ROOT = "app/AALTS-QB/data"

def zh_main(term):
    t = re.sub(r"[（(][^）)]*[）)]", "", str(term))
    t = re.sub(r"[a-zA-Z0-9\s'·-]+", "", t)
    return t.strip()

def norm(s):
    return re.sub(r"\s+", "", str(s))

def main():
    global ROOT
    bp = sys.argv[1]
    dry = "--dry" in sys.argv
    if "--root" in sys.argv:
        ROOT = sys.argv[sys.argv.index("--root") + 1]
    batch = json.load(open(bp, encoding="utf-8"))
    ok, errs = 0, []
    for fn, items in batch.items():
        path = os.path.join(ROOT, fn)
        if not os.path.exists(path):
            errs.append((fn, "文件不存在")); continue
        doc = json.load(open(path, encoding="utf-8"))
        changed = False
        for pidx, viitems in items.items():
            pi = int(pidx)
            p = doc["passages"][pi]
            text = norm(p.get("text", ""))
            for vis, fields in viitems.items():
                vi = int(vis)
                v = p["vocab"][vi]
                newterm = fields.get("term", v.get("term", ""))
                main = zh_main(newterm)
                if main and main not in text:
                    errs.append((fn, f"p{pi}v{vi} 新term仍未命中: {newterm}")); continue
                for k in ("term", "pos", "meaning", "note", "example"):
                    if k in fields and str(fields[k]).strip():
                        v[k] = fields[k]
                # 字段完整性
                for k in ("term", "pos", "meaning", "note", "example"):
                    if not str(v.get(k) or "").strip():
                        errs.append((fn, f"p{pi}v{vi} 缺字段 {k}"))
                ok += 1; changed = True
        if changed and not dry:
            json.dump(doc, open(path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print(("dry " if dry else "") + "处理 %d 条" % ok)
    for e in errs:
        print("  !", e[0], e[1])
    if errs:
        sys.exit(1)

if __name__ == "__main__":
    main()
