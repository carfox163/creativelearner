# AWTS-QB 内容级自检：结构与套数由 check.py 管，本脚本查「内容能不能直接给学生」
# 用法：python3 tools_check_content.py   （在 app/AWTS-QB 目录下）
import json, glob, os, re, collections

BASE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data")
ZH = re.compile(r'[\u4e00-\u9fff]')
# 中文档（含 HSK 全部层级）：写作范文应为中文
ZH_LEVELS = {"hsk3", "hsk4", "hsk5", "hsk6", "hsk7-9", "hsk7_9", "mhk3", "mhk4",
             "zh_primary", "zh_junior", "zh_senior", "zh_university"}
# 档位在 tags 里可能写中文名或大写名
LV_ALIAS = {
    "cet4": ["四级", "CET4", "cet4"], "cet6": ["六级", "CET6", "cet6"],
    "kaoyan_en": ["考研", "kaoyan"], "gaokao_en": ["高考", "gaokao"], "zhongkao_en": ["中考", "zhongkao"],
    "toefl": ["托福", "toefl"], "ielts": ["雅思", "ielts"], "tem4": ["专四", "tem4"], "tem8": ["专八", "tem8"],
    "hsk3": ["HSK3", "hsk3"], "hsk4": ["HSK4", "hsk4"], "hsk5": ["HSK5", "hsk5"], "hsk6": ["HSK6", "hsk6"],
    "hsk7-9": ["HSK7-9", "HSK7", "hsk7-9"], "hsk7_9": ["HSK7-9", "HSK7", "hsk7_9"],
    "mhk3": ["MHK3", "mhk3"], "mhk4": ["MHK4", "mhk4"],
    "zh_primary": ["小学", "小学语文", "zh_primary"], "zh_junior": ["初中", "初中语文", "zh_junior"],
    "zh_senior": ["高中", "高中语文", "zh_senior"], "zh_university": ["大学", "大学语文", "zh_university"],
}
TYPE_ALIAS = {"writing": ["写作"], "translation": ["翻译"]}
# 题干几乎都用同一句式开头（"Write a passage of about 150 words about ..."），
# 直接比前 40 字会全部误报，所以用「去掉模板词与标点后的字符集」做 Jaccard 相似度
STOP = set("write a an the essay passage composition letter report words word about of in on at to for with and or "
           "your you please that this it is are was were be as by from not no 请 写 一 篇 段 字 的 关于 要求 字数 左右")


def sig(s):
    t = re.sub(r"[^a-z\u4e00-\u9fff0-9]+", "", s.lower())
    return set(ch for ch in t if ch not in STOP)


def jac(a, b):
    if not a or not b: return 0.0
    return len(a & b) / len(a | b)


def main():
    files = [f for f in sorted(glob.glob(os.path.join(BASE, "*.json"))) if not f.endswith("index.json")]
    probs = collections.defaultdict(list)
    stems, models = {}, {}
    for f in files:
        d = json.load(open(f, encoding="utf-8"))
        m = d.get("meta", {}); t = d.get("task", {}); r = d.get("reference", {}) or {}
        ru = d.get("rubric") or []
        name = os.path.basename(f); lv = m.get("level"); ty = m.get("type")
        stem = str(t.get("stem") or ""); model = str(r.get("model") or "")
        # 1 空题干 / 空范文
        floor = 12 if ty == "writing" else 30
        if len(stem) < floor: probs["题干过短"].append((name, len(stem), floor))
        if len(model) < 40: probs["范文过短"].append((name, len(model)))
        # 2 题干混入标记
        for bad in ["未提及", "Passage", "参考译文："]:
            if bad in stem: probs["题干混入标记"].append((name, bad))
        # 3 评分细则合计 = 总分
        if not ru:
            probs["无评分细则"].append(name)
        else:
            s = sum(float(x.get("max", 0) or 0) for x in ru)
            tot = float(m.get("total") or 0)
            if abs(s - tot) > 0.01: probs["细则合计≠总分"].append((name, s, tot))
        # 4 语种：中文档写作范文应为中文，英语档写作范文不应整段中文
        if ty == "writing":
            if lv in ZH_LEVELS:
                if not ZH.search(model): probs["中文写作范文缺中文"].append(name)
            else:
                if len(ZH.findall(model)) > 0: probs["英语写作范文混入中文"].append((name, len(ZH.findall(model))))
        # 4b 翻译方向与范文语种一致：ce_to_en 范文应为英文，ec_to_ce/zh_trans 范文应为中文
        if ty == "translation":
            tk = m.get("task_kind"); zh_model = bool(ZH.search(model))
            if tk == "ce_to_en" and zh_model:
                probs["中译英范文混入中文"].append((name, len(ZH.findall(model))))
            elif tk in ("ec_to_ce", "zh_trans") and not zh_model:
                probs["英译中/文言译文缺中文"].append(name)
        # 5 tags 覆盖档位与题型
        tags = [str(x) for x in (m.get("tags") or [])]
        if lv and not any(a in tags for a in LV_ALIAS.get(lv, [])): probs["tags缺档位"].append((name, lv))
        if ty and not any(a in tags for a in TYPE_ALIAS.get(ty, [])): probs["tags缺题型"].append((name, ty))
        # 6 重复：题干/范文首段完全一致才算真重复（字符集相似度对短题噪声太大，不采用）
        if stem.strip() in stems: probs["题干完全相同"].append((name, stems[stem.strip()]))
        else: stems[stem.strip()] = name
        k2 = model[:60].strip()
        if k2 in models and models[k2] != name: probs["范文重复"].append((name, models[k2]))
        else: models[k2] = name
    print("套数", len(files))
    if not probs:
        print("内容自检通过：0 问题")
        return
    for k, v in probs.items():
        print(k + ":", len(v))
        for x in v[:3]: print("   ", x)


if __name__ == "__main__":
    main()
