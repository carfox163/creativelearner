#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""教师出题端口径体检：难度档命名（英语类必须带「英语」）+ 题型中文名覆盖。

用法： python3 tools/audit_teacher_labels.py
输出： ①难度档裸标注残留 ②三库题型键在各页面中文映射中的缺失
"""
import json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
APP = os.path.join(ROOT, "app")

# 三个题库的 index.json
BANKS = {
    "AALTS-QB": os.path.join(APP, "AALTS-QB", "data", "index.json"),
    "AARTS-QB": os.path.join(APP, "AARTS-QB", "data", "index.json"),
    "AWTS-QB":  os.path.join(APP, "AWTS-QB", "data", "index.json"),
}

# 需要检查中文题型名的页面与变量名；第三个元素＝只比对哪个库的题型（None＝三库合集）
MAP_PAGES = [
    ("app/admin/homework/index.html", ["TY"], None),
    ("app/admin/homework/index.html", ["TYPE_NAME"], None),
    ("app/admin/homework/index.html", ["TN"], None),
    ("app/admin/qbank/index.html", ["TYPES"], None),
    # 单库出题台只需覆盖本库题型（听力台不会出现阅读题型，反之亦然），否则是误报
    ("app/AALTS-QB/index.html", ["QTYPE_META"], "AALTS-QB"),
    ("app/AARTS-QB/index.html", ["QTYPE_META"], "AARTS-QB"),
]
# single 的分值走 presetScore 的 cet4/cet6 专分支，不必进 TYPE_SCORE，故不再检查分值预设表

EN_LEVELS = {"cet4", "cet6", "tem4", "tem8", "kaoyan_en", "gaokao_en", "zhongkao_en", "ielts", "toefl"}


def read(p):
    with open(p, encoding="utf-8") as f:
        return f.read()


def bank_types():
    out = {}
    for bank, path in BANKS.items():
        if not os.path.exists(path):
            out[bank] = {}
            continue
        d = json.load(open(path, encoding="utf-8"))
        per = {}
        for it in d.get("items", []):
            ts = it.get("types")
            if not ts:
                ts = [it.get("type")] if it.get("type") else []
            for t in ts:
                per.setdefault(t, 0)
                per[t] += 1
        out[bank] = per
    return out


def extract_map(html, varname):
    """从 HTML 文本里抓 var/const NAME={k:"v",...} 或 NAME={id:..} 的单行/多行对象键集合。"""
    m = re.search(r"(?:var|const|let)\s+%s\s*=\s*\{" % re.escape(varname), html)
    if not m:
        return None
    i = m.end() - 1
    depth = 0
    for j in range(i, len(html)):
        ch = html[j]
        if ch == "{":
            depth += 1
        elif ch == "}":
            depth -= 1
            if depth == 0:
                body = html[i:j + 1]
                break
    else:
        return None
    return set(re.findall(r"([A-Za-z_][A-Za-z0-9_]*)\s*:", body))


def bare_level_labels():
    """扫所有页面 option/标签里可能出现的裸英文类难度标注。"""
    pat = re.compile(r">([^<>]{1,24})<")
    bad = []
    for dirpath, _dirnames, files in os.walk(APP):
        for fn in files:
            if not fn.endswith(".html") or "旧版备份" in fn:
                continue
            p = os.path.join(dirpath, fn)
            html = read(p)
            for m in pat.finditer(html):
                txt = m.group(1).strip()
                if not txt or len(txt) > 24:
                    continue
                # 只关心难度档标签：含 CET/TEM/四级/六级/高考/考研 等，且在前 200 行之外也算
                if re.search(r"^(CET-4|CET-6|TEM-4|TEM-8|四级|六级|高考|考研|中考)$", txt):
                    line = html.count("\n", 0, m.start()) + 1
                    bad.append((os.path.relpath(p, ROOT), line, txt))
    return bad


def main():
    types = bank_types()
    all_types = {}
    for bank, per in types.items():
        for t, n in per.items():
            all_types.setdefault(t, {})[bank] = n
    print("=== 三库题型键 ===")
    for t in sorted(all_types):
        print("  %-12s %s" % (t, all_types[t]))

    print("\n=== 题型中文名覆盖 ===")
    problems = []
    cache = {}
    for item in MAP_PAGES:
        rel, vars_ = item[0], item[1]
        only = item[2] if len(item) > 2 else None
        target = (types.get(only) or {}) if only else all_types
        p = os.path.join(ROOT, rel)
        if p not in cache:
            cache[p] = read(p)
        html = cache[p]
        for v in vars_:
            keys = extract_map(html, v)
            if keys is None:
                print("  [跳过] %s 中未找到 %s" % (rel, v))
                continue
            miss = sorted(t for t in target if t not in keys)
            # TYPE_SCORE 里缺键只影响预设分，单独标注
            tag = "分值预设缺失" if v == "TYPE_SCORE" else "中文名缺失"
            if miss:
                problems.append((rel, v, tag, miss))
                print("  ✗ %s · %s %s: %s" % (rel, v, tag, ", ".join(miss)))
            else:
                print("  ✓ %s · %s 全覆盖（%d 键）" % (rel, v, len(keys)))

    print("\n=== 难度档裸标注 ===")
    bad = bare_level_labels()
    if not bad:
        print("  ✓ 无裸英文类难度标注")
    for rel, line, txt in bad:
        print("  ✗ %s:%s «%s»" % (rel, line, txt))

    print("\n=== 结论 ===")
    if not problems and not bad:
        print("  ✅ 教师出题端口径全绿")
        return 0
    print("  ⚠ 待修 %d 项题型映射 / %d 处难度标注" % (len(problems), len(bad)))
    return 1


if __name__ == "__main__":
    sys.exit(main())
