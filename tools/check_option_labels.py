#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""选项标号残留提醒级体检（只读，不阻断入库；硬校验以 validate-qb.js 为准）。

识别两类客观题选项问题：
1) 选项数组内夹杂孤立单字母标号（A–Z），同时又存在真实文本选项（标号残留、选项残缺）；
2) 客观题 ans 下标落到了被误当作选项的字母标号上（答案错位）。

全为单字母的段落匹配题（matching/banked/match）选项本身即 A–M 标号，属正常，不报。
用法：
  python3 tools/check_option_labels.py --root app/AALTS-QB/data
  python3 tools/check_option_labels.py --root app/AARTS-QB/data
"""
import argparse
import glob
import json
import os
import re

SUBJ = {"dictation", "summary", "translation", "retelling", "short"}
LETTER = re.compile(r"^[A-Z]$")


def is_letter(o):
    return bool(LETTER.match(str(o).strip()))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--root", default="app/AALTS-QB/data")
    args = ap.parse_args()

    bad = []
    total = 0
    for path in sorted(glob.glob(os.path.join(args.root, "*.json"))):
        if path.endswith("index.json"):
            continue
        with open(path, encoding="utf-8") as fh:
            doc = json.load(fh)
        for pi, p in enumerate(doc.get("passages") or []):
            if p.get("type") in SUBJ:
                continue
            for qi, q in enumerate(p.get("quiz") or []):
                opts = q.get("options") or []
                if not opts:
                    continue
                total += 1
                letter_idx = [i for i, o in enumerate(opts) if is_letter(o)]
                text_idx = [i for i, o in enumerate(opts) if not is_letter(o)]
                # 全字母 = 段落匹配题，正常
                if not text_idx:
                    continue
                ans = q.get("ans")
                if letter_idx:
                    ans_hit = "letter" if isinstance(ans, int) and ans in letter_idx else "text"
                    bad.append((os.path.basename(path), pi, qi, len(text_idx), ans_hit,
                                [str(o) for o in opts]))

    print("客观题 %d，选项标号残留 %d" % (total, len(bad)))
    for fn, pi, qi, ntext, ans_hit, opts in bad:
        print("  !", fn, "p%d q%d" % (pi, qi), "文本=%d" % ntext, "ans=%s" % ans_hit, opts)
    raise SystemExit(1 if bad else 0)


if __name__ == "__main__":
    main()
