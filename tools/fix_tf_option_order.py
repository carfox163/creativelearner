#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""统一 tf 判断题选项顺序为 ["正确","错误"]。
现状部分题为 ["错误","正确"]（顺序反）；交换选项并把 ans 下标 0↔1 翻转。
保真校验：翻转前后正确项文本必须一致；解析按文案撰写、不绑定字母，无需改动。
用法: python3 tools/fix_tf_option_order.py [--dry]
"""
import json, sys, glob, os

DRY = "--dry" in sys.argv
STD = ["正确", "错误"]
REV = ["错误", "正确"]

changed = errors = skipped = 0
files_touched = set()
for root in ["app/AALTS-QB/data", "app/AARTS-QB/data"]:
    for path in sorted(glob.glob(os.path.join(root, "*.json"))):
        if path.endswith("index.json"):
            continue
        doc = json.load(open(path, encoding="utf-8"))
        dirty = False
        for ps in doc.get("passages") or []:
            for q in ps.get("quiz") or []:
                if q.get("type") != "tf":
                    continue
                opts = q.get("options") or []
                if opts == STD:
                    continue
                if opts != REV:
                    errors += 1
                    print(f"[ERR] 非常规 tf 选项: {path} -> {opts}")
                    continue
                ans = q.get("ans")
                if not isinstance(ans, int) or ans not in (0, 1):
                    errors += 1
                    print(f"[ERR] tf ans 非 0/1: {path} ans={ans}")
                    continue
                correct_text = opts[ans]  # 交换前正确项文本
                q["options"] = STD[:]
                q["ans"] = 1 - ans       # 翻转下标
                # 保真：新下标指向的文本必须等于原正确项文本
                if STD[q["ans"]] != correct_text:
                    errors += 1
                    print(f"[ERR] 保真失败: {path} 正确项 {correct_text}")
                    continue
                changed += 1
                dirty = True
        if dirty:
            files_touched.add(path)
            if not DRY:
                json.dump(doc, open(path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)

print(f"调整题数: {changed}  涉及文件: {len(files_touched)}  错误: {errors}  dry={DRY}")
sys.exit(1 if errors else 0)
