#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""中英文各难度档题库内容与格式逐档抽检（只读）。

按各库 index.json 里真实存在的档位分别抽检（三库档位体系不同，不强行对齐）：
  AWTS 主观库：18 档 × 写作/翻译
  AARTS 阅读库：按 items 聚合的档位
  AALTS 听力库：按 items 聚合的档位
每档抽 per-type 个文件，检查：meta 必填、档位合法、题型合法、题数/答案一致、
译文段数对齐、词汇与长难句命中、语言口径（英文档不混大段中文，中文档为中文）。

用法：python3 tools/spot_check_levels.py [--per-type 2]
退出码：0 无问题；1 有问题
"""
import argparse, glob, json, os, re, sys
from collections import defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = {"AWTS": "app/AWTS-QB/data", "AARTS": "app/AARTS-QB/data", "AALTS": "app/AALTS-QB/data"}
EN_LEVELS = {"zhongkao_en","gaokao_en","cet4","cet6","kaoyan_en","tem4","tem8","ielts","toefl"}
ZH_LEVELS = {"hsk3","hsk4","hsk5","hsk6","hsk7_9","mhk3","mhk4","zh_primary","zh_junior","zh_senior",
             "zh_university","zhongkao_zh","gaokao_zh","daxue_zh","xingce_zh"}
CJK = re.compile(r"[\u4e00-\u9fff]")
WORD = re.compile(r"[A-Za-z]{3,}")
OK_Q = {"single","careful","sdialog","ldialog","tf"}
SUBJ_Q = {"short","summary","conclude","dictation","translation","retelling","banked","matching","match"}

def load(p):
    with open(p, encoding="utf-8") as f:
        return json.load(f)

def zh_ratio(s):
    s = str(s or "")
    cj = len(CJK.findall(s)); la = len(WORD.findall(s))
    if cj + la == 0:
        return 0.0
    return cj / (cj + la)

def norm(s):
    return re.sub(r"[^a-z0-9\u4e00-\u9fff]+", "", str(s or "").lower())

def check_awts(files):
    issues = []
    for f in files:
        d = load(f); name = os.path.basename(f)
        m, t, ref = d.get("meta", {}), d.get("task", {}), d.get("reference", {})
        r = d.get("rubric")
        for k in ["bank", "level", "type", "file", "title", "tags"]:
            if not m.get(k):
                issues.append((name, f"meta.{k} 缺失"))
        if m.get("level") not in EN_LEVELS | ZH_LEVELS:
            issues.append((name, f"未知档位 {m.get('level')}"))
        if not str(t.get("stem") or "").strip():
            issues.append((name, "task.stem 为空"))
        if not r:
            issues.append((name, "rubric 空"))
        else:
            for dim in r:
                if not (dim.get("name") and (dim.get("max") or dim.get("score"))):
                    issues.append((name, "rubric 维度缺 name/max")); break
            tot = m.get("total")
            ssum = sum((d.get("max") or d.get("score") or 0) for d in r)
            if tot and abs(ssum - tot) > 1e-6:
                issues.append((name, f"rubric 合计 {ssum} != meta.total {tot}"))
        ty, lv = m.get("type"), m.get("level")
        if ty == "writing" and not (ref.get("model") or ref.get("sample")):
            issues.append((name, "写作缺范文"))
        if ty == "translation":
            if len(str(ref.get("model") or "")) < 40:
                issues.append((name, "译文过短(<40字)"))
            if len(str(t.get("stem") or "")) < 30:
                issues.append((name, "题干过短(<30字)"))
        body = str(t.get("stem") or "") + str(ref.get("model") or "")
        zr = zh_ratio(body)
        if ty == "writing":
            if lv in EN_LEVELS and zr > 0.5:
                issues.append((name, f"英文档写作中文占比过高 {zr:.2f}"))
            if lv in ZH_LEVELS and zr < 0.4:
                issues.append((name, f"中文档写作中文占比偏低 {zr:.2f}"))
    return issues

def check_reading(files, label):
    issues = []
    for f in files:
        d = load(f); name = os.path.basename(f)
        m = d.get("meta", {}); lv = m.get("level")
        for k in ["id", "level", "title", "tags"]:
            if not m.get(k):
                issues.append((name, f"meta.{k} 缺失"))
        if lv not in EN_LEVELS | ZH_LEVELS:
            issues.append((name, f"未知档位 {lv}"))
        ps = d.get("passages") or []
        if not ps:
            issues.append((name, "passages 为空"))
        for i, p in enumerate(ps):
            tag = f"{name}#篇{i+1}({p.get('type')})"
            if not p.get("type"):
                issues.append((tag, "type 缺失"))
            txt = str(p.get("text") or "")
            # 中文信息密度高、对话/翻译类本就短，阈值分语种与题型
            brief = p.get("type") in {"sdialog","ldialog","translation","short","dictation","retelling","summary","conclude"}
            min_len = 16 if (lv in ZH_LEVELS or brief) else 40
            if len(txt) < min_len:
                issues.append((tag, f"正文过短(<{min_len}字符, 实际 {len(txt)})"))
            quiz = p.get("quiz") or []
            if not quiz:
                issues.append((tag, "quiz 为空"))
            for j, q in enumerate(quiz[:80]):
                qt = q.get("type") or p.get("type")
                a = q.get("ans")
                if not str(q.get("q") or "").strip():
                    issues.append((tag, f"第{j+1}题题干空"))
                if qt in OK_Q:
                    opts = q.get("options") or []
                    if len(opts) < 2:
                        issues.append((tag, f"第{j+1}题选项不足({len(opts)})"))
                    if a in (None, ""):
                        issues.append((tag, f"第{j+1}题未给答案"))
                    elif isinstance(a, str) and a.strip()[0].upper() not in "ABCDEFGH":
                        issues.append((tag, f"第{j+1}题答案非字母 {a!r}"))
            tr = p.get("translation") or []
            if isinstance(tr, list) and tr:
                seg = [x for x in txt.split("\n") if x.strip()]
                if abs(len(tr) - len(seg)) > max(2, len(seg)//4):
                    issues.append((tag, f"译文段数 {len(tr)} 与正文段数 {len(seg)} 差异过大"))
            for v in (p.get("vocab") or [])[:8]:
                if isinstance(v, dict) and not (v.get("term") and v.get("meaning")):
                    issues.append((tag, "vocab 缺 term/meaning")); break
            for a in (p.get("analysis") or [])[:3]:
                s = str((a or {}).get("sentence") or "")
                if s and norm(s)[:40] not in norm(txt):
                    issues.append((tag, "analysis 句子未命中原文")); break
            if lv in EN_LEVELS and zh_ratio(txt) > 0.5:
                issues.append((tag, "英文档正文中文过多"))
    return issues

def levels_of(key):
    p = os.path.join(ROOT, DATA[key], "index.json")
    items = load(p).get("items", []) if os.path.exists(p) else []
    c = defaultdict(int)
    for it in items:
        c[it.get("level")] += 1
    return dict(c), len(items)

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--per-type", type=int, default=2)
    ap.add_argument("--json", default="tools/question_batches/spot_check_result.json")
    a = ap.parse_args()

    report = {"coverage": {}, "levels": {}, "summary": {}}
    files = {k: [f for f in glob.glob(os.path.join(ROOT, DATA[k], "*.json")) if "index" not in os.path.basename(f)]
             for k in DATA}
    cov = {}
    for k in DATA:
        cnt, total = levels_of(k)
        cov[k] = {"levels": sorted(cnt.keys()), "level_count": len(cnt), "sets": total,
                  "per_level": dict(sorted(cnt.items()))}
    report["coverage"] = cov

    # AWTS：档 × 型
    aw = defaultdict(list)
    for f in files["AWTS"]:
        d = load(f)
        aw[(d.get("meta", {}).get("level"), d.get("meta", {}).get("type"))].append(f)
    aw_issues = []
    for (lv, ty), fs in aw.items():
        aw_issues += check_awts(sorted(fs)[:a.per_type])
    # 阅读 / 听力：按档
    rd = {}
    for key in ("AARTS", "AALTS"):
        by = defaultdict(list)
        for f in files[key]:
            by[load(f).get("meta", {}).get("level")].append(f)
        iss = []
        for lv, fs in by.items():
            iss += check_reading(sorted(fs)[:a.per_type], key)
        rd[key] = iss

    # 汇总：按档
    all_levels = sorted(set(cov["AWTS"]["levels"]) | set(cov["AARTS"]["levels"]) | set(cov["AALTS"]["levels"]))
    for lv in all_levels:
        aw_l = [x for x in aw_issues if x[0].split("-")[0].startswith(lv.split("_")[0]) or lv.replace("_","-") in x[0] or x[0].startswith(lv + "-")]
        # 更精确：按文件前缀匹配档位
        aw_l = [x for x in aw_issues if re.match(re.escape(lv) + r"-(writing|translation)-\d+", x[0]) or x[0].startswith(lv + "/")]
        item = {"in": {k: (lv in cov[k]["levels"]) for k in DATA}}
        for k, src in (("AWTS", aw_l), ("AARTS", rd["AARTS"]), ("AALTS", rd["AALTS"])):
            if k != "AWTS":
                src = [x for x in src if x[0].startswith(lv + "-") or x[0].startswith(lv + "_") or x[0].startswith(lv + ".")]
            item[k] = {"count": len(src), "samples": src[:6]}
        report["levels"][lv] = item

    tot = sum(report["levels"][lv][k]["count"] for lv in report["levels"] for k in DATA)
    report["summary"] = {"level_union": len(all_levels), "issues": tot, "per_type": a.per_type,
                         "coverage": {k: (cov[k]["level_count"], cov[k]["sets"]) for k in DATA}}
    os.makedirs(os.path.dirname(os.path.join(ROOT, a.json)), exist_ok=True)
    json.dump(report, open(os.path.join(ROOT, a.json), "w", encoding="utf-8"), ensure_ascii=False, indent=1)

    print("档位覆盖：", {k: f"{cov[k]['level_count']} 档 / {cov[k]['sets']} 套" for k in DATA})
    print(f"档位并集 {len(all_levels)} 个，抽检问题合计 {tot}")
    for lv in all_levels:
        v = report["levels"][lv]
        mark = "".join(k[0] if v["in"][k] else "·" for k in ("AWTS", "AARTS", "AALTS"))
        line = f"  {'OK' if sum(v[k]['count'] for k in DATA)==0 else '!!'} [{mark}] {lv:15s}"
        for k in ("AWTS", "AARTS", "AALTS"):
            line += f" {k}:{v[k]['count']}"
        print(line)
        for k in ("AWTS", "AARTS", "AALTS"):
            for it in v[k]["samples"]:
                print(f"        - [{k}] {it[0]}: {it[1]}")
    return 0 if tot == 0 else 1

if __name__ == "__main__":
    sys.exit(main())
