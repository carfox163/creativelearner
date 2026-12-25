#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""回改中文档被缩写占位的 vocab.meaning，及补全 AARTS 截断例句。
仅当当前字段值与预期旧值（去首尾空白）一致时才写入，不覆盖其他内容。
用法: python3 tools/fill_abbr_meaning.py [--dry]
"""
import json, sys, os

DRY = "--dry" in sys.argv

# (root, file, vocab_index, field, old, new)
EDITS = [
    ("app/AALTS-QB/data", "hsk7_9-l08.json", 0, "meaning",
     "AI 技术领域。", "使计算机模拟、延伸和扩展人类智能的技术。"),
    ("app/AALTS-QB/data", "hsk7_9-l152.json", 0, "meaning",
     "AI 智能技术。", "使计算机模拟、延伸和扩展人类智能的技术。"),
    ("app/AALTS-QB/data", "hsk7_9-l155.json", 2, "meaning",
     "CBT 心理疗法。", "通过改变不合理认知和行为反应来改善情绪的心理疗法，简称 CBT。"),
    ("app/AALTS-QB/data", "hsk7_9-l29.json", 0, "meaning",
     "AI 技术领域。", "使计算机模拟、延伸和扩展人类智能的技术。"),
    ("app/AALTS-QB/data", "hsk7_9-l36.json", 0, "meaning",
     "AI 技术领域。", "使计算机模拟、延伸和扩展人类智能的技术。"),
    ("app/AALTS-QB/data", "hsk7_9-l43.json", 0, "meaning",
     "AI，模拟人类智能的技术。", "使计算机模拟、延伸和扩展人类智能的技术。"),
    ("app/AALTS-QB/data", "mhk4-l17.json", 1, "meaning",
     "AI 学科。", "研究如何使计算机模拟人类智能的学科。"),
    ("app/AARTS-QB/data", "kaoyan_en-short-29.json", 2, "example",
     "expressing their commitment to",
     "Many students are expressing their commitment to environmental sustainability."),
]

changed = 0
errors = 0
for root, fn, vi, field, old, new in EDITS:
    path = os.path.join(root, fn)
    if not os.path.exists(path):
        print(f"[ERR] 文件不存在: {path}"); errors += 1; continue
    d = json.load(open(path, encoding="utf-8"))
    v = d["passages"][0]["vocab"][vi]
    cur = str(v.get(field) or "")
    if cur.strip() != old.strip():
        print(f"[ERR] {fn} #{vi}.{field} 旧值不匹配: 期望 {old!r} 实际 {cur!r}")
        errors += 1; continue
    if not DRY:
        v[field] = new
        json.dump(d, open(path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    changed += 1
    print(f"[OK] {fn} #{vi}.{field}\n     {old!r}\n  -> {new!r}")

print(f"\n写入条数: {changed}  错误: {errors}  dry={DRY}")
sys.exit(1 if errors else 0)
