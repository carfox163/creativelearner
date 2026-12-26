#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""中文 vocab 子串复核：区分脚本误报(term 主干在原文出现)与真脱节(未命中)。
用法: python3 tools/check_vocab_zh.py [--root app/AALTS-QB/data] [--miss-only]
"""
import json, glob, os, re, argparse, sys

def zh_main(term):
    # 去掉括号及其中英文/拼音注释，保留中文主干
    t = re.sub(r"[（(][^）)]*[）)]", "", str(term))
    t = re.sub(r"[a-zA-Z0-9\s'·-]+", "", t)
    return t.strip()

def norm(s):
    return re.sub(r"\s+", "", str(s))

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--root", default="app/AALTS-QB/data")
    ap.add_argument("--miss-only", action="store_true")
    args = ap.parse_args()
    hit, miss = [], []
    for path in sorted(glob.glob(os.path.join(args.root, "*.json"))):
        if path.endswith("index.json"):
            continue
        doc = json.load(open(path, encoding="utf-8"))
        for pi, p in enumerate(doc.get("passages") or []):
            text = norm(p.get("text", ""))
            for vi, v in enumerate(p.get("vocab") or []):
                term = v.get("term", "")
                if not re.search(r"[一-鿿]", term):
                    continue
                main = zh_main(term)
                if not main:
                    continue
                ok = main in text
                row = (os.path.basename(path), pi, vi, term, p.get("text", "")[:60].replace("\n", " / "))
                (hit if ok else miss).append(row)
    print(f"严格子串命中(误报) {len(hit)}；未命中 {len(miss)}")
    print("=== 未命中清单 ===" if args.miss_only else "=== 命中清单 ===")
    rows = miss if args.miss_only else hit
    for r in rows:
        print(f"  {r[0]} p{r[1]} v{r[2]} {r[3]}  | {r[4]}")

if __name__ == "__main__":
    main()
