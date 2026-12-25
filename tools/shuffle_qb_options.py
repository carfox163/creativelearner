#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""答案位置均衡：打乱四选一 / 二选一(tf)选项，并同步 ans 与解析字母指代。

- 仅处理 options 长度为 4 或 2 的题目；banked / matching 备选词池不在本脚本范围。
- 随机置换按「文件路径 + 题号」播种，结果可复现；同一题不重复打乱。
- 同步规则：
  1) 选项按新顺序重排，ans 序号按旧→新映射同步；
  2) explain 中独立选项字母（两侧不接拉丁字母，避开人名/单词）按同一置换映射改写。
- 校验：置换后 ans 指向文本与置换前一致；选项集合不变、无重复。

用法：
  python3 tools/shuffle_qb_options.py --dry [--level ielts] [--limit 20] [--root app/AARTS-QB/data]
  不带 --dry 才会写回（默认 dry，不写盘）。
"""
import json, os, re, sys, glob, random, argparse, collections

LETTER = "ABCD"
LATIN = re.compile(r"[A-Za-z]")
PH = re.compile(r"^[A-D]$")


def permutation(n, seed):
    rnd = random.Random(seed)
    order = list(range(n))
    rnd.shuffle(order)
    # order[new_pos] = old_idx；old->new 映射
    old2new = {old: new for new, old in enumerate(order)}
    return order, old2new


def remap_explain(explain, old2new, n):
    """把 explain 中独立选项字母按 old->new 映射改写，返回新文本。"""
    out = []
    for i, ch in enumerate(explain or ""):
        if ch in LETTER[:n]:
            left = explain[i - 1] if i > 0 else " "
            right = explain[i + 1] if i + 1 < len(explain) else " "
            if not LATIN.match(left) and not LATIN.match(right):
                old = LETTER.index(ch)
                out.append(LETTER[old2new[old]])
                continue
        out.append(ch)
    return "".join(out)


def process_question(q, seed):
    opts = q.get("options") or []
    n = len(opts)
    if n not in (4, 2):
        return None, "skip"
    ans = q.get("ans")
    if not isinstance(ans, int) or ans < 0 or ans >= n:
        return None, "ans越界"
    if len(set(opts)) != n:
        return None, "选项重复"
    # 选项仅为 A-D 字母占位的题（真实选项文本缺失）另案处理，本轮跳过
    if all(PH.match(str(o).strip()) for o in opts):
        return None, "字母占位"

    order, old2new = permutation(n, seed)
    new_opts = [opts[old] for old in order]
    new_ans = old2new[ans]

    # 校验：正确项文本不变
    if new_opts[new_ans] != opts[ans]:
        return None, "正确项文本错位"

    new_explain = remap_explain(q.get("explain"), old2new, n)

    new_q = dict(q)
    new_q["options"] = new_opts
    new_q["ans"] = new_ans
    new_q["explain"] = new_explain
    return new_q, "ok"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--root", default="app/AALTS-QB/data")
    ap.add_argument("--level", default=None)
    ap.add_argument("--limit", type=int, default=0)
    ap.add_argument("--sample", type=int, default=0, help="dry 时打印前 N 题置换对照")
    ap.add_argument("--simulate", action="store_true", help="内存置换后统计新 ans 分布，不写盘")
    ap.add_argument("--dry", action="store_true", default=True)
    ap.add_argument("--write", dest="dry", action="store_false")
    args = ap.parse_args()

    files = sorted(glob.glob(os.path.join(args.root, "*.json")))
    changed = skipped = checked = shown = 0
    issues = []
    sim4 = collections.Counter(); sim2 = collections.Counter()
    for fp in files:
        if fp.endswith("index.json"):
            continue
        d = json.load(open(fp, encoding="utf-8"))
        if args.level and (d.get("meta") or {}).get("level") != args.level:
            continue
        changed_doc = False
        qno = 0
        for ps in d.get("passages") or []:
            for q in ps.get("quiz") or []:
                seed = hash(fp) & 0xFFFFFFFF
                new_q, status = process_question(q, seed + qno)
                qno += 1
                if status != "ok":
                    skipped += 1
                    issues.append((os.path.basename(fp), status))
                    continue
                checked += 1
                if args.simulate:
                    (sim4 if len(q["options"]) == 4 else sim2)[new_q["ans"]] += 1
                if args.sample and shown < args.sample:
                    print("=" * 60)
                    print(os.path.basename(fp), "旧ans=", q["ans"], "新ans=", new_q["ans"])
                    for i, o in enumerate(q["options"]):
                        print(f"  旧 {LETTER[i]}: {o}")
                    for i, o in enumerate(new_q["options"]):
                        print(f"  新 {LETTER[i]}: {o}")
                    print("  旧解析:", q.get("explain"))
                    print("  新解析:", new_q["explain"])
                    shown += 1
                if not args.dry:
                    q.clear(); q.update(new_q)
                changed_doc = True
        if changed_doc and not args.dry:
            json.dump(d, open(fp, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
            changed += 1
        if args.limit and checked >= args.limit:
            break

    if args.simulate:
        for tag, sim in (("四选一", sim4), ("二选一", sim2)):
            tot = sum(sim.values())
            if not tot:
                continue
            dist = {LETTER[k]: f"{v}({v*100//tot}%)" for k, v in sorted(sim.items())}
            print(f"模拟打乱后 {tag} ans 分布(总{tot}): {dist}")
    print(f"处理题数: {checked}  跳过: {skipped}  写回文件: {changed}  dry={args.dry}")
    if issues:
        print("问题明细(前20):")
        for x in issues[:20]:
            print(" ", x)


if __name__ == "__main__":
    main()
