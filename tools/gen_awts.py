#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""AWTS 离线增量造题：素材 JSON 数组 → 落盘静态题库 + 登记 index.json。

素材契约（tools/data/awts/<level>_<type>_<part>.json，数组）：
  {
    "title": "档位中文 · 主题",
    "stem":  "题干 / 原文 / 命题指令",
    "model": "参考范文 / 参考译文",
    "notes": ["亮点/译法要点1", "..."],
    "requirements": ["要求1", "..."]   // 可选，缺省沿用同档模板
  }

口径：增量编号接续同档现有最大序号（现有 01-30，从 31 起）；
rubric / words / time / total / task_kind / direction 均复用同档 01 套模板，保证与存量同档一致。
用法：
  python3 tools/gen_awts.py --dry            # 干校验，不落盘
  python3 tools/gen_awts.py --level hsk3 --type writing
  python3 tools/gen_awts.py                  # 处理素材目录全部
"""
import argparse, glob, json, os, re, sys, collections

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DST = os.path.join(ROOT, "app/AWTS-QB/data")
SRC = os.path.join(ROOT, "tools/data/awts")
ZH = re.compile(r'[\u4e00-\u9fff]')

ZH_LEVELS = {"hsk3", "hsk4", "hsk5", "hsk6", "hsk7_9", "mhk3", "mhk4",
             "zh_primary", "zh_junior", "zh_senior", "zh_university"}
LV_ALIAS = {
    "cet4": ["四级", "CET4", "cet4"], "cet6": ["六级", "CET6", "cet6"],
    "kaoyan_en": ["考研", "kaoyan"], "gaokao_en": ["高考", "gaokao"], "zhongkao_en": ["中考", "zhongkao"],
    "toefl": ["托福", "toefl"], "ielts": ["雅思", "ielts"], "tem4": ["专四", "tem4"], "tem8": ["专八", "tem8"],
    "hsk3": ["HSK3", "hsk3"], "hsk4": ["HSK4", "hsk4"], "hsk5": ["HSK5", "hsk5"], "hsk6": ["HSK6", "hsk6"],
    "hsk7_9": ["HSK7-9", "HSK7", "hsk7_9"], "mhk3": ["MHK3", "mhk3"], "mhk4": ["MHK4", "mhk4"],
    "zh_primary": ["小学", "小学语文", "zh_primary"], "zh_junior": ["初中", "初中语文", "zh_junior"],
    "zh_senior": ["高中", "高中语文", "zh_senior"], "zh_university": ["大学", "大学语文", "zh_university"],
}
TYPE_ALIAS = {"writing": ["写作"], "translation": ["翻译"]}


def load_existing():
    """读现有静态套，返回 {(level,type): [meta...]} 与指纹集合。"""
    bags = collections.defaultdict(list)
    stems, models = set(), set()
    for f in sorted(glob.glob(os.path.join(DST, "*.json"))):
        if f.endswith("index.json"):
            continue
        d = json.load(open(f, encoding="utf-8"))
        m = d.get("meta", {})
        key = (m.get("level"), m.get("type"))
        bags[key].append(d)
        stems.add(str(d.get("task", {}).get("stem") or "").strip())
        models.add(str(d.get("reference", {}).get("model") or "")[:60].strip())
    return bags, stems, models


def template_for(bags, level, typ):
    """取同档 01 套作为模板。"""
    rows = bags.get((level, typ), [])
    if not rows:
        raise SystemExit(f"无同档模板：{level}/{typ}")
    return rows[0]


def next_seq(rows):
    nums = []
    for d in rows:
        b = os.path.basename(d["meta"]["file"])
        mm = re.search(r"-(\d+)\.json$", b)
        if mm:
            nums.append(int(mm.group(1)))
    return (max(nums) if nums else 0) + 1


def validate(level, typ, row, model, stems, models, exist_tags):
    """干校验，返回 (dup 列表, hard 问题列表)。"""
    dup, hard = [], []
    stem = str(row.get("stem") or "")
    model = str(model or "")
    if typ == "writing":
        if len(stem) < 12: hard.append("题干过短")
    else:
        if len(stem) < 30: hard.append("题干过短")
    if len(model) < 40: hard.append("范文/译文过短")
    if not row.get("notes"): hard.append("notes 空")
    if typ == "writing" and level not in ZH_LEVELS and len(ZH.findall(model)) > 0:
        hard.append("英文范文混入中文")
    tags = exist_tags or []
    if level and not any(a in tags for a in LV_ALIAS.get(level, [])):
        hard.append("tags 缺档位")
    if typ and not any(a in tags for a in TYPE_ALIAS.get(typ, [])):
        hard.append("tags 缺题型")
    if stem.strip() in stems: dup.append("题干与存量重复")
    if model[:60].strip() in models: dup.append("范文与存量重复")
    return dup, hard


def build(level, typ, idx, row, tpl, existing):
    tm = tpl["meta"]
    tk = row.get("task_kind") or tm.get("task_kind")
    total = row.get("total", tm.get("total", 15))
    model = str(row.get("model") or "")
    stem = str(row.get("stem") or "")
    req = row.get("requirements") or tpl["task"].get("requirements") or []
    tags = row.get("tags") or tm.get("tags") or []
    fname = f"{level}-{typ}-{idx:02d}.json"
    meta = {
        "bank": "AWTS", "level": level, "type": typ, "file": fname,
        "title": row["title"], "task_kind": tk, "total": total,
        "source": row.get("source", "自编原创"), "tags": tags,
        "words_min": row.get("words_min", tm.get("words_min")),
        "words_max": row.get("words_max", tm.get("words_max")),
        "time_min": row.get("time_min", tm.get("time_min")),
    }
    if row.get("ans_lang") or tm.get("ans_lang"):
        meta["ans_lang"] = row.get("ans_lang") or tm.get("ans_lang")
    if tm.get("textbook"):
        meta["textbook"] = tm["textbook"]
    task = {
        "direction": row.get("direction") or tpl["task"].get("direction", ""),
        "stem": stem, "requirements": req,
    }
    ref = {"model": model, "notes": row.get("notes") or []}
    rubric = json.loads(json.dumps(row.get("rubric") or tpl.get("rubric") or []))
    obj = {
        "meta": meta, "task": task, "reference": ref, "rubric": rubric,
        "ai": {"promptKey": f"awts-{typ}-{level}", "schema": "total+dims+issues+rewrite"},
    }
    # 细则合计 = 总分
    if rubric:
        s = sum(float(x.get("max", 0) or 0) for x in rubric)
        if abs(s - total) > 0.01:
            raise SystemExit(f"细则合计 {s} ≠ 总分 {total}：{fname}")
    return obj


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--level", default="")
    ap.add_argument("--type", dest="typ", default="")
    ap.add_argument("--dry", action="store_true")
    a = ap.parse_args()

    bags, stems, models = load_existing()
    files = sorted(glob.glob(os.path.join(SRC, "*_*.json")))
    if a.level:
        files = [f for f in files if os.path.basename(f).startswith(a.level + "_")]
    if a.typ:
        files = [f for f in files if f"_{a.typ}_" in os.path.basename(f)]

    made, skipped = [], 0
    problems = collections.defaultdict(list)
    seq_pool = {}  # (level,type) -> 下一个待分配序号，跨素材文件内存接续
    for f in files:
        base = os.path.basename(f)
        parts = base[:-5].split("_")  # 去 .json
        lv = "_".join(parts[:-2])      # level 可含下划线，如 zh_primary
        ty = parts[-2]                 # writing / translation
        rows = json.load(open(f, encoding="utf-8"))
        tpl = template_for(bags, lv, ty)
        key = (lv, ty)
        if key not in seq_pool:
            seq_pool[key] = next_seq(bags[key])
        for row in rows:
            seq = seq_pool[key]
            obj = build(lv, ty, seq, row, tpl, bags)
            dup, hard = validate(lv, ty, row, obj["reference"]["model"], stems, models, obj["meta"]["tags"])
            if dup:
                skipped += 1
                continue
            if hard:
                problems[base].append((row.get("title"), hard))
                continue
            seq_pool[key] = seq + 1
            made.append(obj)
            stems.add(obj["task"]["stem"].strip())
            models.add(obj["reference"]["model"][:60].strip())

    if problems:
        print("!! 干校验未过：")
        for k, v in problems.items():
            print("  ", k, v)
        if not a.dry:
            raise SystemExit("存在未过校验素材，未落盘；请先修正")
    print(f"素材文件 {len(files)}，拟入库 {len(made)} 套，跳过已存在 {skipped} 套")
    if a.dry:
        for o in made[:6]:
            print("  DRY", o["meta"]["file"], o["meta"]["title"])
        print("DRY：未落盘")
        return

    for obj in made:
        with open(os.path.join(DST, obj["meta"]["file"]), "w", encoding="utf-8") as f:
            json.dump(obj, f, ensure_ascii=False, indent=2)

    # 登记 index.json
    ip = os.path.join(DST, "index.json")
    idx = json.load(open(ip, encoding="utf-8"))
    old = {it["file"]: it for it in idx["items"]}
    for obj in made:
        m = obj["meta"]
        old[m["file"]] = {"file": m["file"], "level": m["level"], "type": m["type"],
                          "title": m["title"], "count": 1, "total": m["total"],
                          "types": [m["type"]], "tags": m["tags"], "source": m["source"],
                          "task_kind": m["task_kind"]}
    idx["items"] = sorted(old.values(), key=lambda x: (x["level"], x["type"], x["file"]))
    with open(ip, "w", encoding="utf-8") as f:
        json.dump(idx, f, ensure_ascii=False, indent=2)
    print(f"index.json 已更新：items {len(idx['items'])}")


if __name__ == "__main__":
    main()
