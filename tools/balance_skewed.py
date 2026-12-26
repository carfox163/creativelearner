#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""仅对答案位置 100% 集中的 26 卷做选项位置均衡。

- 复用 shuffle_qb_options 的种子置换、ans 同步与 explain 字母 remap；
- 目标集合硬编码为偏斜卷清单，不触碰其余已均衡题，避免二次置换；
- 保真校验：正确项文本不变、选项集合不变、无重复、ans 不越界。
用法：
  python3 tools/balance_skewed.py --dry
  python3 tools/balance_skewed.py --write
"""
import json, os, glob, collections, argparse
import shuffle_qb_options as S

TARGETS = {
    "ielts-careful-22.json", "kaoyan_en-careful-3.json", "mhk3-careful-25.json",
    "zhongkao_zh-careful-22.json", "gaokao_en-l209.json", "gaokao_en-l213.json",
    "gaokao_en-l236.json", "hsk3-l10.json", "hsk3-l204.json", "hsk3-l208.json",
    "hsk4-l45.json", "hsk4-l64.json", "hsk5-l215.json", "hsk5-l67.json",
    "hsk6-l17.json", "hsk7_9-l181.json", "hsk7_9-l244.json", "hsk7_9-l54.json",
    "ielts-l67.json", "ielts-l79.json", "kaoyan_en-l02.json", "mhk4-l13.json",
    "tem8-l205.json", "tem8-l60.json", "toefl-l196.json", "zhongkao_en-l181.json",
}
ROOTS = ["app/AARTS-QB/data", "app/AALTS-QB/data"]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry", action="store_true", default=True)
    ap.add_argument("--write", dest="dry", action="store_false")
    ap.add_argument("--sample", type=int, default=0)
    args = ap.parse_args()

    checked = skipped = shown = 0
    issues = []
    before = collections.Counter(); after = collections.Counter()
    changed_files = 0

    for root in ROOTS:
        for fp in sorted(glob.glob(os.path.join(root, "*.json"))):
            b = os.path.basename(fp)
            if b.endswith("index.json") or b not in TARGETS:
                continue
            d = json.load(open(fp, encoding="utf-8"))
            doc_changed = False
            qno = 0
            for ps in d.get("passages") or []:
                for q in ps.get("quiz") or []:
                    seed = hash(fp) & 0xFFFFFFFF
                    new_q, status = S.process_question(q, seed + qno)
                    qno += 1
                    if status != "ok":
                        skipped += 1; issues.append((b, status)); continue
                    checked += 1
                    before[q["ans"]] += 1; after[new_q["ans"]] += 1
                    if args.sample and shown < args.sample:
                        print("=" * 60); print(b, "旧ans=", q["ans"], "新ans=", new_q["ans"])
                        for i, o in enumerate(q["options"]): print(f"  旧 {S.LETTER[i]}: {o}")
                        for i, o in enumerate(new_q["options"]): print(f"  新 {S.LETTER[i]}: {o}")
                        print("  旧解析:", q.get("explain")); print("  新解析:", new_q["explain"])
                        shown += 1
                    if not args.dry:
                        q.clear(); q.update(new_q)
                    doc_changed = True
            if doc_changed and not args.dry:
                json.dump(d, open(fp, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
                changed_files += 1

    def show(tag, c):
        tot = sum(c.values())
        if not tot: return
        print(tag, {S.LETTER[k]: f"{v}({v*100//tot}%)" for k, v in sorted(c.items())})
    show("打乱前", before); show("打乱后", after)
    print(f"处理题数: {checked}  跳过: {skipped}  写回文件: {changed_files}  dry={args.dry}")
    if issues:
        print("问题明细(前20):"); [print(" ", x) for x in issues[:20]]


if __name__ == "__main__":
    main()
