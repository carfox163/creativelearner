#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""补齐 quiz.type 缺失：当题目既无 type 也无 types 时，继承所属 passage.type。

- 只补类型缺失的题，已有 type/types 的题一律不动；
- 继承值必须在 QTYPE_META 合法类型内，否则记为问题不落盘；
- dry 默认不写盘。
用法：
  python3 tools/fill_quiz_type.py --dry
  python3 tools/fill_quiz_type.py --write
"""
import json, glob, os, argparse

VALID = {"sdialog", "ldialog", "single", "match", "tf",
         "dictation", "summary", "translation", "retelling", "short",
         "careful", "banked", "matching", "conclude"}
ROOTS = ["app/AALTS-QB/data", "app/AARTS-QB/data"]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry", action="store_true", default=True)
    ap.add_argument("--write", dest="dry", action="store_false")
    args = ap.parse_args()

    filled = skipped = bad = 0
    issues = []
    files_touched = set()

    for root in ROOTS:
        for fp in sorted(glob.glob(os.path.join(root, "*.json"))):
            if fp.endswith("index.json"):
                continue
            d = json.load(open(fp, encoding="utf-8"))
            doc_changed = False
            for ps in d.get("passages") or []:
                pt = ps.get("type")
                for q in ps.get("quiz") or []:
                    if q.get("type") or q.get("types"):
                        skipped += 1
                        continue
                    if not pt:
                        bad += 1
                        issues.append((os.path.basename(fp), "passage.type 也缺失"))
                        continue
                    if pt not in VALID:
                        bad += 1
                        issues.append((os.path.basename(fp), f"非法类型 {pt}"))
                        continue
                    q["type"] = pt
                    filled += 1
                    doc_changed = True
            if doc_changed and not args.dry:
                json.dump(d, open(fp, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
                files_touched.add(fp)

    print(f"补齐 quiz.type: {filled}  已有类型跳过: {skipped}  问题: {bad}  写回文件: {len(files_touched)}  dry={args.dry}")
    if issues:
        print("问题明细(前20):")
        for x in issues[:20]:
            print(" ", x)


if __name__ == "__main__":
    main()
