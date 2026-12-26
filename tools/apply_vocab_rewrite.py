#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""vocab 整条重写批次落盘。批次 JSON: [{file, pi, vi, vocab:{term,pos,meaning,note,example}}]
仅当新 term 能在原文匹配（复用 check_vocab_terms.matches）才写盘；否则跳过报出。
用法: python3 tools/apply_vocab_rewrite.py <batch.json> [--dryrun]
"""
import json, glob, os, sys, shutil, argparse
sys.path.insert(0, "tools")
import check_vocab_terms as C

ROOTS = ["app/AALTS-QB/data", "app/AARTS-QB/data"]
BACKUP = "/tmp/vocab_rewrite_backup"

def locate(fn):
    for r in ROOTS:
        p = os.path.join(r, fn)
        if os.path.exists(p):
            return p
    return None

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("batch")
    ap.add_argument("--dryrun", action="store_true")
    args = ap.parse_args()
    batch = json.load(open(args.batch, encoding="utf-8"))
    ok, bad = [], []
    for it in batch:
        f = locate(it["file"])
        if not f:
            bad.append((it["file"], "缺文件")); continue
        d = json.load(open(f, encoding="utf-8"))
        p = d["passages"][it["pi"]]
        v = p["vocab"][it["vi"]]
        new = it["vocab"]
        if not C.matches(new["term"], p.get("text", "")):
            bad.append((it["file"], it["vi"], new["term"], "新词未在原文")); continue
        if not args.dryrun:
            os.makedirs(BACKUP, exist_ok=True)
            shutil.copy(f, os.path.join(BACKUP, it["file"]))
            p["vocab"][it["vi"]] = new
            json.dump(d, open(f, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
        ok.append((it["file"], it["vi"], v["term"], "->", new["term"]))
    print("可落盘 %d，跳过 %d" % (len(ok), len(bad)))
    for x in ok:
        print("  ", x)
    for x in bad:
        print("  跳过:", x)

if __name__ == "__main__":
    main()
