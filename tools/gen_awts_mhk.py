#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""AWTS 新增 MHK3 / MHK4 档：写作（中文）+ 翻译（中译英）批量出卷。
内容源：tools/data/awts_mhk/<level>_<type>*.json（数组，每条一套）
输出：app/AWTS-QB/data/<level>-<type>-NN.json，并同步 index.json（items/levels/types）
用法：python3 tools/gen_awts_mhk.py [--level mhk3] [--type writing] [--dry]
"""
import json, os, sys, glob, argparse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "tools/data/awts_mhk")
DST = os.path.join(ROOT, "app/AWTS-QB/data")

LEVEL_NAME = {"mhk3": "MHK3", "mhk4": "MHK4"}
WORDS = {"mhk3": (250, 300), "mhk4": (400, 500)}
TWORD = {"mhk3": (110, 150), "mhk4": (150, 200)}
TIME = {"mhk3": 40, "mhk4": 45}

RUBRIC_W = [
    {"dim": "content", "name": "内容切题", "max": 10, "desc": "围绕题目写作，中心明确，材料具体，不跑题"},
    {"dim": "structure", "name": "结构清楚", "max": 8, "desc": "分段合理，先写什么后写什么清楚，首尾照应"},
    {"dim": "language", "name": "语言通顺", "max": 8, "desc": "句子通顺，用词准确，少病句，有细节描写"},
    {"dim": "accuracy", "name": "标点书写", "max": 4, "desc": "标点使用正确，格式规范，卷面整洁"},
]
RUBRIC_T = [
    {"dim": "accuracy", "name": "信息完整", "max": 12, "desc": "要点不漏译、不错译，数字与专名准确"},
    {"dim": "language", "name": "语言质量", "max": 12, "desc": "语法正确、用词地道、无中式表达"},
    {"dim": "structure", "name": "衔接流畅", "max": 6, "desc": "句间衔接自然、语篇连贯"},
]
DIR_W = "请按题目要求写一篇短文，先想清楚要写哪几件事，再动笔，注意分段和标点。"
DIR_T = "将下面这段中文译成英文，注意人名、地名和数字的准确性，不必逐字直译，句子要通顺。"


def build(level, typ, idx, row):
    lv_cn = LEVEL_NAME[level]
    fname = f"{level}-{typ}-{idx:02d}.json"
    if typ == "writing":
        wmin, wmax = WORDS[level]
        meta = {
            "bank": "AWTS", "level": level, "type": "writing", "file": fname,
            "title": row["title"], "task_kind": "zh_essay", "total": 30,
            "source": "自编原创",
            "tags": [lv_cn, "写作", "中文写作", f"{wmin}-{wmax}字", f"{lv_cn} 写作"],
            "words_min": wmin, "words_max": wmax, "time_min": TIME[level],
        }
        task = {"direction": DIR_W, "stem": row["stem"], "requirements": row.get("requirements") or ["写清楚题目要求的内容", "分段合理，语言通顺"]}
        ref = {"model": row["model"], "notes": row.get("notes") or []}
        rubric, pk = RUBRIC_W, f"awts-writing-{level}"
    else:
        tmin, tmax = TWORD[level]
        meta = {
            "bank": "AWTS", "level": level, "type": "translation", "file": fname,
            "title": row["title"], "task_kind": "ce_to_en", "total": 30,
            "source": "自编原创",
            "tags": [lv_cn, "翻译", "中译英", f"{tmin}-{tmax}字", f"{lv_cn} 翻译"],
            "words_min": tmin, "words_max": tmax, "time_min": TIME[level],
        }
        task = {"direction": DIR_T, "stem": row["stem"], "requirements": ["信息完整，不漏译不错译", "英文通顺，避免中式表达"]}
        ref = {"model": row["model"], "notes": row.get("notes") or []}
        rubric, pk = RUBRIC_T, f"awts-translation-{level}"
    return {
        "meta": meta, "task": task, "reference": ref, "rubric": rubric,
        "ai": {"promptKey": pk, "schema": "total+dims+issues+rewrite"},
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--level", default="")
    ap.add_argument("--type", dest="typ", default="")
    ap.add_argument("--dry", action="store_true")
    a = ap.parse_args()
    levels = [a.level] if a.level else ["mhk3", "mhk4"]
    types = [a.typ] if a.typ else ["writing", "translation"]
    made = []
    for lv in levels:
        for ty in types:
            part = sorted(glob.glob(os.path.join(SRC, f"{lv}_{ty}*.json")))
            rows = []
            for p in part:
                rows += json.load(open(p, encoding="utf-8"))
            for i, row in enumerate(rows, 1):
                obj = build(lv, ty, i, row)
                made.append((obj["meta"]["file"], obj["meta"]["title"]))
                if not a.dry:
                    with open(os.path.join(DST, obj["meta"]["file"]), "w", encoding="utf-8") as f:
                        json.dump(obj, f, ensure_ascii=False, indent=2)
            print(f"{lv}/{ty}: 源 {len(rows)} 套 → 写入 {len(rows)} 文件（分片 {[os.path.basename(p) for p in part]}）")
    if a.dry:
        print("DRY：共", len(made), "套，未写盘"); return
    # 同步 index.json
    ip = os.path.join(DST, "index.json")
    idx = json.load(open(ip, encoding="utf-8"))
    for lv in levels:
        idx["levels"].setdefault(lv, LEVEL_NAME[lv])
    old = {(it["file"]): it for it in idx["items"]}
    for fname, title in made:
        lv, ty = fname.split("-")[0], fname.split("-")[1]
        meta = json.load(open(os.path.join(DST, fname), encoding="utf-8"))["meta"]
        old[fname] = {"file": fname, "level": lv, "type": ty, "title": title, "count": 1,
                      "total": meta["total"], "types": [ty], "tags": meta["tags"],
                      "source": meta["source"], "task_kind": meta["task_kind"]}
    idx["items"] = sorted(old.values(), key=lambda x: (x["level"], x["type"], x["file"]))
    with open(ip, "w", encoding="utf-8") as f:
        json.dump(idx, f, ensure_ascii=False, indent=2)
    print("index.json 已更新：items", len(idx["items"]), "| levels", len(idx["levels"]))


if __name__ == "__main__":
    main()
