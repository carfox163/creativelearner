#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""修复选项标号残留批次包：剥离孤立字母标号、重建 4 选项、对齐 ans。

批次包格式（tools/question_batches/label_residue_fix.json）：
{
  "<file>.json": {
    "<pi>": [ {"qidx": 0, "ans": 1, "options": ["...", "...", "...", "..."]}, ... ]
  }
}

校验：4 选项非空、无重复、ans 为合法下标；不覆盖未列出的题。
本脚本会重写 ans（原 ans 多已错位到字母标号），故不做 ans 原值一致性断言。
用法：
  python3 tools/fix_label_residue.py [--dry] [--root app/AALTS-QB/data]
"""
import json
import os
import sys

ROOT = "app/AALTS-QB/data"
BATCH = "tools/question_batches/label_residue_fix.json"


def check(q, item):
    opts = item.get("options") or []
    ans = item.get("ans")
    if len(opts) != 4:
        return "选项数不是 4：%d" % len(opts)
    if any(not str(o).strip() for o in opts):
        return "存在空选项"
    if len(set(map(str, opts))) != 4:
        return "选项重复"
    if not isinstance(ans, int) or ans < 0 or ans >= 4:
        return "ans 非法：%r" % ans
    return None


def main():
    dry = "--dry" in sys.argv
    global ROOT
    if "--root" in sys.argv:
        ROOT = sys.argv[sys.argv.index("--root") + 1]
    batch = json.load(open(BATCH, encoding="utf-8"))

    ok = 0
    errs = []
    for fn, passages in batch.items():
        fp = os.path.join(ROOT, fn)
        if not os.path.exists(fp):
            errs.append("文件不存在：%s" % fn)
            continue
        d = json.load(open(fp, encoding="utf-8"))
        changed = False
        for pi_str, items in passages.items():
            pi = int(pi_str)
            passage = d["passages"][pi]
            for it in items:
                q = passage["quiz"][it["qidx"]]
                err = check(q, it)
                if err:
                    errs.append("%s p%s q%s：%s" % (fn, pi, it["qidx"], err))
                    continue
                if not dry:
                    q["options"] = it["options"]
                    q["ans"] = it["ans"]
                ok += 1
                changed = True
        if changed and not dry:
            json.dump(d, open(fp, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print("写入题数: %d  错误: %d  dry=%s" % (ok, len(errs), dry))
    for e in errs[:30]:
        print("  ", e)
    if errs:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
