#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""tf 误判正确→错误 批次落盘。仅当 type=tf 且当前 ans==0 才改写；其余跳过。
用法: python3 tools/apply_tf_wrongflag.py <batch.json> [--dryrun]
"""
import json, glob, os, sys, shutil, argparse

ROOTS = ["app/AALTS-QB/data", "app/AARTS-QB/data"]
BACKUP = "/tmp/tf_wrongflag_backup"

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
    applied, skipped = [], []
    for it in batch:
        f = locate(it["file"])
        if not f:
            skipped.append((it["file"], "缺文件")); continue
        d = json.load(open(f, encoding="utf-8"))
        q = d["passages"][it["pi"]]["quiz"][it["qi"]]
        if q.get("type") != "tf" or q.get("ans") != 0:
            skipped.append((it["file"], "type/ans 不符", q.get("type"), q.get("ans"))); continue
        if not args.dryrun:
            os.makedirs(BACKUP, exist_ok=True)
            shutil.copy(f, os.path.join(BACKUP, it["file"]))
            q["ans"] = 1
            q["explain"] = it["explain"]
            json.dump(d, open(f, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
        applied.append((it["file"], it["pi"], it["qi"]))
    print("改写 %d 条，跳过 %d 条" % (len(applied), len(skipped)))
    for s in skipped:
        print("  跳过:", s)

if __name__ == "__main__":
    main()
