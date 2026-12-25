#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""仅对本轮占位补全批次包（ph-*.json）内的新补题做答案位置均衡。

- 复用 shuffle_qb_options 的种子置换与 explain 字母 remap；
- 只处理批次包记录的题，不触碰此前已均衡的题，避免二次置换；
- 内置保真校验：正确项文本不变、选项集合不变、无重复、ans 越界检查。
用法：
  python3 tools/balance_new_placeholder.py --dry [--sample 6]
  python3 tools/balance_new_placeholder.py --write
"""
import json, os, re, glob, random, argparse, collections

LETTER = "ABCD"
LATIN = re.compile(r"[A-Za-z]")
ROOT = "app/AALTS-QB/data"


def permutation(n, seed):
    rnd = random.Random(seed)
    order = list(range(n))
    rnd.shuffle(order)
    old2new = {old: new for new, old in enumerate(order)}
    return order, old2new


def remap_explain(explain, old2new, n):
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


def load_targets():
    """返回 {file: {(pi, qidx): ans}}。"""
    targets = {}
    for bp in sorted(glob.glob("tools/placeholder_batches/ph-*.json")):
        b = json.load(open(bp, encoding="utf-8"))
        for f, ps in b.items():
            for pi, qs in ps.items():
                for q in qs:
                    targets.setdefault(f, {})[(int(pi), int(q["qidx"]))] = q["ans"]
    return targets


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry", action="store_true", default=True)
    ap.add_argument("--write", dest="dry", action="store_false")
    ap.add_argument("--sample", type=int, default=0)
    args = ap.parse_args()

    targets = load_targets()
    checked = 0
    issues = []
    dist_before = collections.Counter()
    dist_after = collections.Counter()
    changed_files = 0
    shown = 0

    for f, qmap in targets.items():
        fp = os.path.join(ROOT, f)
        d = json.load(open(fp, encoding="utf-8"))
        doc_changed = False
        qno = 0
        for pi, ps in enumerate(d.get("passages") or []):
            for qi, q in enumerate(ps.get("quiz") or []):
                if (pi, qi) not in qmap:
                    qno += 1
                    continue
                opts = q.get("options") or []
                n = len(opts)
                ans = q.get("ans")
                if n not in (4, 2):
                    issues.append((f, "选项数非法")); qno += 1; continue
                if not isinstance(ans, int) or ans < 0 or ans >= n:
                    issues.append((f, "ans越界")); qno += 1; continue
                if len(set(opts)) != n:
                    issues.append((f, "选项重复")); qno += 1; continue

                seed = hash(fp) & 0xFFFFFFFF
                order, old2new = permutation(n, seed + qno)
                new_opts = [opts[old] for old in order]
                new_ans = old2new[ans]

                if new_opts[new_ans] != opts[ans]:
                    issues.append((f, "正确项文本错位")); qno += 1; continue
                if set(new_opts) != set(opts):
                    issues.append((f, "选项集合改变")); qno += 1; continue

                new_explain = remap_explain(q.get("explain"), old2new, n)
                dist_before[ans] += 1
                dist_after[new_ans] += 1
                checked += 1

                if args.sample and shown < args.sample:
                    print("=" * 60)
                    print(f, "旧ans=", ans, "新ans=", new_ans)
                    for i, o in enumerate(opts):
                        print(f"  旧 {LETTER[i]}: {o}")
                    for i, o in enumerate(new_opts):
                        print(f"  新 {LETTER[i]}: {o}")
                    print("  旧解析:", q.get("explain"))
                    print("  新解析:", new_explain)
                    shown += 1

                if not args.dry:
                    q.clear()
                    q.update({"options": new_opts, "ans": new_ans, "explain": new_explain})
                    doc_changed = True
                qno += 1

        if doc_changed and not args.dry:
            json.dump(d, open(fp, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
            changed_files += 1

    def show(tag, c):
        tot = sum(c.values())
        if not tot:
            return
        print(tag, {LETTER[k]: f"{v}({v*100//tot}%)" for k, v in sorted(c.items())})

    show("打乱前", dist_before)
    show("打乱后", dist_after)
    print(f"处理新补题: {checked}  写回文件: {changed_files}  dry={args.dry}")
    if issues:
        print("问题明细(前20):")
        for x in issues[:20]:
            print(" ", x)


if __name__ == "__main__":
    main()
