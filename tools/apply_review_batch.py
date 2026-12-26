#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""把人工/Agent 直写的复盘批次包写入题库 JSON。

批次包格式（tools/review_batches/batch-XXX.json）：
{
  "<题库文件名>": {
    "<passage 下标>": {"translation": [...], "vocab": [...], "analysis": [...]}
  }
}

写入字段与前端契约一致（见 app/AARTS-QB/data/README-导入格式.md 第 10 节）：
  translation: string[]           逐段对齐（段数 = 材料按换行切分的段数）
  vocab:       {term,pos,meaning,note,example}[]
  analysis:    {sentence,structure,translation,note}[]

用法：
  python3 tools/apply_review_batch.py tools/review_batches/batch-001.json [--dry] [--root app/AARTS-QB/data]
"""
import json
import os
import sys

ROOT = "app/AALTS-QB/data"   # 默认听力库；AARTS 阅读库用 --root app/AARTS-QB/data


def check(passage, item):
    paras = [x for x in passage["text"].split("\n") if x.strip()]
    tr = item.get("translation") or []
    if len(tr) != len(paras):
        return "段数不符：材料 %d 段，译文 %d 段" % (len(paras), len(tr))
    for i, t in enumerate(tr):
        if not str(t).strip():
            return "第 %d 段译文为空" % (i + 1)
    for v in item.get("vocab") or []:
        for k in ("term", "pos", "meaning", "note", "example"):
            if not str(v.get(k) or "").strip():
                return "vocab 缺字段 %s" % k
    for a in item.get("analysis") or []:
        for k in ("sentence", "structure", "translation", "note"):
            if not str(a.get(k) or "").strip():
                return "analysis 缺字段 %s" % k
        if str(a["sentence"]).strip() not in passage["text"].replace("’", "'"):
            return "analysis 原句与材料不匹配：%s" % str(a["sentence"])[:40]
    return None


def main():
    if len(sys.argv) < 2:
        raise SystemExit("用法: apply_review_batch.py <batch.json> [--dry]")
    batch_path = sys.argv[1]
    dry = "--dry" in sys.argv
    global ROOT
    if "--root" in sys.argv:
        ROOT = sys.argv[sys.argv.index("--root") + 1]
    with open(batch_path, encoding="utf-8") as fh:
        batch = json.load(fh)

    ok = 0
    errs = []
    for fn, items in batch.items():
        path = os.path.join(ROOT, fn)
        if not os.path.exists(path):
            errs.append((fn, "文件不存在"))
            continue
        with open(path, encoding="utf-8") as fh:
            doc = json.load(fh)
        changed = False
        for pidx, item in items.items():
            pi = int(pidx)
            if pi >= len(doc.get("passages") or []):
                errs.append((fn, "passage 下标越界 %s" % pidx))
                continue
            p = doc["passages"][pi]
            bad = check(p, item)
            if bad:
                errs.append((fn + "#p" + pidx, bad))
                continue
            p["translation"] = item["translation"]
            p["vocab"] = item["vocab"]
            p["analysis"] = item["analysis"]
            ok += 1
            changed = True
        if changed and not dry:
            with open(path, "w", encoding="utf-8") as fh:
                fh.write(json.dumps(doc, ensure_ascii=False, indent=2))

    print(("dry " if dry else "") + "写入 %d 篇" % ok)
    for e in errs:
        print("  !", e[0], e[1])
    if errs:
        sys.exit(1)


if __name__ == "__main__":
    main()
