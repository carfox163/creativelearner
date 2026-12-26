#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""补齐两篇 14 项 banked 词库到 15 项：追加一个贴合话题的干扰词。
新增项追加到末尾，不改变现有 ans 下标；校验不重复、项数=15、ans 仍合法。
用法: python3 tools/fix_banked_wordpool.py [--dry]
"""
import json, sys, os

DRY = "--dry" in sys.argv
# (file, 追加干扰词)
EDITS = [
    ("app/AARTS-QB/data/kaoyan_en-banked-44.json", "concentration"),
    ("app/AARTS-QB/data/tem8-banked-30.json", "Pollution"),
]

changed = errors = 0
for path, word in EDITS:
    doc = json.load(open(path, encoding="utf-8"))
    ps = doc["passages"][0]
    opts = ps["quiz"][0]["options"]
    if len(opts) == 15:
        print(f"[SKIP] 已是 15 项: {path}")
        continue
    if len(opts) != 14:
        errors += 1
        print(f"[ERR] 非常规词库项数 {len(opts)}: {path}")
        continue
    if word in opts:
        errors += 1
        print(f"[ERR] 干扰词已存在: {path} {word}")
        continue
    for q in ps["quiz"]:
        if not isinstance(q.get("ans"), int) or q["ans"] >= len(opts):
            errors += 1
            print(f"[ERR] ans 越界: {path} ans={q['ans']}")
    if errors:
        continue
    words = ps.get("words") or []
    if len(words) == 14 and word not in words:
        ps["words"] = words + [word]
    for q in ps["quiz"]:
        q["options"] = opts + [word]
    if not DRY:
        json.dump(doc, open(path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    changed += 1
    print(f"[OK] {path} 14 -> 15，追加 {word!r}")

print(f"补齐文件: {changed}  错误: {errors}  dry={DRY}")
sys.exit(1 if errors else 0)
