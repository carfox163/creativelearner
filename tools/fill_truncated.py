#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""补全以 ... 截断的题干与词汇例句（依源文完整句）。
仅当当前字段值与预期旧值（去首尾空白）一致时才写入。
用法: python3 tools/fill_truncated.py [--dry]
"""
import json, sys, os

DRY = "--dry" in sys.argv

# (root, file, kind, passage_idx, idx, old, new)
# kind: q=quiz 题干; ex=vocab 例句
EDITS = [
    # AALTS 题干
    ("app/AALTS-QB/data", "ielts-l61.json", "q", 0, 0,
     "The app provides real-time updates on...",
     "The app provides real-time updates on bus schedules and routes."),
    ("app/AALTS-QB/data", "ielts-l61.json", "q", 0, 1,
     "The app is available on...",
     "The app is available on both iOS and Android."),
    ("app/AALTS-QB/data", "kaoyan_en-l217.json", "q", 0, 0,
     "The main topic of the conversation is about...",
     "What is the main topic of the conversation?"),
    # AARTS banked 题干（保留空位标记，补尾部被截断的源文文字）
    ("app/AARTS-QB/data", "gaokao_en-banked-20.json", "q", 0, 2,
     "___________ can sometimes be challenging, especially when...",
     "___________ can sometimes be challenging, especially when team members have conflicting goals or communication styles."),
    ("app/AARTS-QB/data", "gaokao_en-banked-20.json", "q", 0, 4,
     "Effective ___________ involves not only listening to others but also...",
     "Effective ___________ involves not only listening to others but also being open to constructive criticism."),
    ("app/AARTS-QB/data", "toefl-banked-26.json", "q", 0, 0,
     "Students frequently visit ___1___ to access digital resources...",
     "Students frequently visit ___1___ to access digital resources, collaborate on projects, or simply find a conducive environment for studying."),
    ("app/AARTS-QB/data", "toefl-banked-26.json", "q", 0, 1,
     "Many students, especially those in STEM fields, rely heavily on ___3___ for specialized data...",
     "Many students, especially those in STEM fields, rely heavily on ___3___ for specialized data and software tools."),
    ("app/AARTS-QB/data", "toefl-banked-26.json", "q", 0, 4,
     "___6___, the library's physical spaces are designed to foster collaboration and creativity...",
     "___6___, the library's physical spaces are designed to foster collaboration and creativity, with open seating areas, group study rooms, and even dedicated spaces for quiet contemplation."),
    # AARTS 例句
    ("app/AARTS-QB/data", "cet4-14.json", "ex", 3, 1,
     "The Nature Conservancy named the area...",
     "The Nature Conservancy named the area one of America's “Last Great Places”."),
    ("app/AARTS-QB/data", "cet4-careful-real-91-1.json", "ex", 0, 2,
     "Our preliminary findings show...",
     "Our preliminary findings show mothers and children do talk about disgust."),
    ("app/AARTS-QB/data", "cet6-95.json", "ex", 0, 1,
     "there is likely a feedback loop in which an increase in people...",
     "There is likely a feedback loop in which an increase in people who have negative attitudes towards nature in one generation will lead to a further increase in people with similar attitudes in the next generation."),
    # AALTS 例句
    ("app/AALTS-QB/data", "zhongkao_en-l278.json", "ex", 0, 2,
     "Scientists predict that...",
     "Scientists predict that if we don't take action, many coastal cities will be underwater in the next 50 years."),
]

changed = errors = 0
for root, fn, kind, pi, idx, old, new in EDITS:
    path = os.path.join(root, fn)
    if not os.path.exists(path):
        print(f"[ERR] 文件不存在: {path}"); errors += 1; continue
    d = json.load(open(path, encoding="utf-8"))
    ps = d["passages"][pi]
    node = ps["quiz"][idx] if kind == "q" else ps["vocab"][idx]
    field = "q" if kind == "q" else "example"
    cur = str(node.get(field) or "")
    if cur.strip() != old.strip():
        print(f"[ERR] {fn} p{pi} #{idx}.{field} 旧值不匹配: 期望 {old!r} 实际 {cur!r}")
        errors += 1; continue
    if not DRY:
        node[field] = new
        json.dump(d, open(path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    changed += 1
    print(f"[OK] {fn} p{pi} #{idx}.{field}\n     {old!r}\n  -> {new!r}")

print(f"\n写入条数: {changed}  错误: {errors}  dry={DRY}")
sys.exit(1 if errors else 0)
