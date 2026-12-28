# 客观题双库自检（AALTS 听力 / AARTS 阅读）：只看能不能直接判分，不改数据
# 用法：python3 tools_check_objective.py            # 两个库都跑
#       python3 tools_check_objective.py AALTS-QB   # 只跑一个
import json, glob, os, sys, collections

APP = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# 有选项的题型：答案必须是 0 基下标且落在选项范围内
MCQ_HINT = ("single", "ldialog", "sdialog", "tf", "match", "careful", "banked", "matching", "multiple", "judge")
# 合法重复题干：HSK 阅读「一段话配 3 句」「同一题干选与原文一致的一项」按题型设计就是重复题干
LEGAL_REPEAT_STEMS = ("根据这段话，可以知道我", "根据短文内容，选出与原文一致的一项", "According to the passage")


def check(bank):
    base = os.path.join(APP, bank, "data")
    files = [f for f in sorted(glob.glob(os.path.join(base, "*.json"))) if not os.path.basename(f).startswith("index")]
    probs = collections.defaultdict(list)
    pos = collections.Counter(); tot = 0
    for f in files:
        nm = os.path.basename(f)
        try:
            d = json.load(open(f, encoding="utf-8"))
        except Exception:
            probs["解析失败"].append(nm); continue
        for pi, p in enumerate(d.get("passages") or []):
            seen = {}
            for qi, q in enumerate(p.get("quiz") or []):
                tot += 1
                t = str(q.get("type") or ""); opts = q.get("options") or []; a = q.get("ans")
                if opts:
                    if not isinstance(a, int) or not (0 <= a < len(opts)):
                        probs["答案越界（应为 0 基下标）"].append((nm, pi, qi, t, a, len(opts)))
                    else:
                        pos[a] += 1
                    if any(not str(x).strip() for x in opts): probs["空选项"].append((nm, pi, qi))
                    if len(set(map(str, opts))) < len(opts): probs["选项重复"].append((nm, pi, qi))
                else:
                    if not isinstance(a, str) or not a.strip(): probs["填空答案为空"].append((nm, pi, qi))
                st = str(q.get("q") or "").strip()
                if not st: probs["空题干"].append((nm, pi, qi))
                elif st in seen and not st.startswith(LEGAL_REPEAT_STEMS):
                    probs["同套题干重复"].append((nm, pi, st[:40]))
                else:
                    seen[st] = qi
                if not str(q.get("explain") or "").strip(): probs["无解析"].append((nm, pi, qi, t))
    print("==", bank, "套数", len(files), "题数", tot, "答案位置分布", dict(pos))
    if not probs:
        print("   自检通过：0 问题")
        return 0
    for k, v in probs.items():
        print("  ", k, len(v), "例", v[:3])
    return sum(len(v) for v in probs.values())


if __name__ == "__main__":
    banks = sys.argv[1:] or ["AALTS-QB", "AARTS-QB"]
    bad = 0
    for b in banks:
        bad += check(b)
    sys.exit(0 if bad == 0 else 1)
