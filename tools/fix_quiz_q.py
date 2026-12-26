#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""定向更新 quiz 题干（q）等字段，不改 ans/explain/options。

批次包格式：
{
  "<file>": {
    "passage": 0,
    "update": { "<qidx>": {"q": "...", "explain": "..."} }
  }
}

用法:
  python3 tools/fix_quiz_q.py <batch.json> [--dry] [--root app/AALTS-QB/data]
"""
import json, os, sys

ROOT = "app/AALTS-QB/data"

def main():
    global ROOT
    bp = sys.argv[1]
    dry = "--dry" in sys.argv
    if "--root" in sys.argv:
        ROOT = sys.argv[sys.argv.index("--root") + 1]
    batch = json.load(open(bp, encoding="utf-8"))
    errs, ok = [], 0
    for fn, blk in batch.items():
        path = os.path.join(ROOT, fn)
        if not os.path.exists(path):
            errs.append((fn, "文件不存在")); continue
        doc = json.load(open(path, encoding="utf-8"))
        # 支持单 passage（passage/update）或多 passage（passages: {idx: {passage, update}}）
        if "passages" in blk:
            groups = blk["passages"].values()
        else:
            groups = [blk]
        for grp in groups:
            pi = grp.get("passage", 0)
            p = doc["passages"][pi]
            quiz = p["quiz"] if isinstance(p["quiz"], list) else [p["quiz"]]
            for idx, ch in (grp.get("update") or {}).items():
                i = int(idx)
                if i >= len(quiz):
                    errs.append((fn, f"题 {pi}-{i} 题号越界")); continue
                for k, v in ch.items():
                    quiz[i][k] = v
                if not str(quiz[i].get("q") or "").strip():
                    errs.append((fn, f"题 {pi}-{i} 题干为空"))
        if not dry:
            json.dump(doc, open(path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
        ok += 1
    print(f"处理 {ok} 卷；错误 {len(errs)}")
    for e in errs: print("  [ERR]", e)
    sys.exit(1 if errs else 0)

if __name__ == "__main__":
    main()
