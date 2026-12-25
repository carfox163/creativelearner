#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""为缺题干 q 的题补写题干。

批次包格式（tools/question_batches/qt-XXX.json）：
{
  "<题库文件名>.json": {
    "<passage 下标>": [ {"qidx": 0, "q": "What is the main focus?"}, ... ]
  }
}

校验：题干非空；仅当当前 q 为空才写入（不覆盖已有题干）；ans/options 不动。
默认根目录 AALTS；--root 切换。用法：
  python3 tools/fill_question_text.py <batch.json> [--dry] [--root app/AALTS-QB/data]
"""
import json, os, sys

ROOT = "app/AALTS-QB/data"


def check(q, item):
    qtext = str(item.get("q") or "").strip()
    if not qtext:
        return "题干为空"
    if str(q.get("q") or "").strip():
        return "已有题干，不覆盖"
    return None


def main():
    if len(sys.argv) < 2:
        raise SystemExit("用法: fill_question_text.py <batch.json> [--dry]")
    dry = "--dry" in sys.argv
    global ROOT
    if "--root" in sys.argv:
        ROOT = sys.argv[sys.argv.index("--root") + 1]
    batch_path = sys.argv[1]
    batch = json.load(open(batch_path, encoding="utf-8"))

    ok = 0; errs = []
    for fn, passages in batch.items():
        fp = os.path.join(ROOT, fn)
        if not os.path.exists(fp):
            errs.append("文件不存在：%s" % fn); continue
        d = json.load(open(fp, encoding="utf-8"))
        changed = False
        for pi_str, items in passages.items():
            pi = int(pi_str)
            passage = d["passages"][pi]
            for it in items:
                q = passage["quiz"][it["qidx"]]
                err = check(q, it)
                if err:
                    errs.append("%s p%s q%s：%s" % (fn, pi, it["qidx"], err)); continue
                if not dry:
                    q["q"] = str(it["q"]).strip()
                ok += 1; changed = True
        if changed and not dry:
            json.dump(d, open(fp, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print("写入题数: %d  错误: %d  dry=%s" % (ok, len(errs), dry))
    for e in errs[:30]:
        print("  ", e)
    if errs:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
