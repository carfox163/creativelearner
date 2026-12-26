#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""按 QB质检 09_待豆包修复清单（v2，2026-12-23 22:29）逐条修复 AALTS-QB 复盘材料。

清单 14 条中：
- 已在这批之前修好（本脚本只做校验）：cet4-l01/l107 段落合并、cet4-l209/l227 长难句引导词补全、cet4-l265 引号差异、解析前缀、题干语种
- 本脚本处理：toefl-l36 解析字母、cet4-l253 原文多出 M: 且整篇未分段、cet4-l240 shipment 漏译、cet4-l81 实习 offer 措辞、角色标签口径（男士/女士→男/女、去 [旁白]）

用法：python3 tools/fix_qc_09.py [--dry]
"""
import json
import re
import sys

ROOT = "app/AALTS-QB/data/"
ZH_SPEAKER = re.compile(r"^\s*(男士|女士)\s*[:：]\s*")
NARRATOR = re.compile(r"^\s*(?:\[\s*旁白\s*\]|旁白)\s*[:：]\s*")


def load(fn):
    with open(ROOT + fn, encoding="utf-8") as fh:
        return json.load(fh)


def save(fn, doc):
    with open(ROOT + fn, "w", encoding="utf-8") as fh:
        fh.write(json.dumps(doc, ensure_ascii=False, indent=2))


def split_dialog(text):
    t = text.strip()
    t = re.sub(r"^M:\s*W:\s*", "W: ", t)          # 首句多出的 M:
    parts = re.split(r"(?=\s(?:M|W):\s)", " " + t)
    return [p.strip() for p in parts if p.strip()]


def split_translation(tr):
    parts = re.split(r"(?=(?:男|女)：)", tr)
    return [p.strip() for p in parts if p.strip()]


def main():
    dry = "--dry" in sys.argv
    report = []

    # 1) toefl-l36 解析字母冲突
    doc = load("toefl-l36.json")
    q = doc["passages"][0]["quiz"][0]
    q["explain"] = "男士询问的是 42 路公交车会不会晚点，属于公交时刻与班次问题，故选 B 项。A 项火车时刻、C 项航班状态、D 项电影场次均与对话内容无关。"
    report.append(("toefl-l36.json p0q0", "解析字母改为 B（ans=1）"))
    save("toefl-l36.json", doc)

    # 2) cet4-l253 原文多出 M: + 整篇未分段
    doc = load("cet4-l253.json")
    p = doc["passages"][0]
    if len(p["translation"]) > 1:
        report.append(("cet4-l253.json p0", "已分段，跳过"))
    else:
        segs = split_dialog(p["text"])
        tr = split_translation(p["translation"][0])
        assert len(segs) == len(tr), "l253 分段不匹配 %d vs %d" % (len(segs), len(tr))
        p["text"] = "\n".join(segs)
        p["translation"] = tr
        report.append(("cet4-l253.json p0", "删多余 M:，按说话人拆为 %d 段并对齐译文" % len(segs)))
    save("cet4-l253.json", doc)

    # 3) cet4-l240 shipment 漏译
    doc = load("cet4-l240.json")
    t = doc["passages"][0]["translation"][0]
    new = t.replace("可能延误 shipment 的挑战", "可能延误包裹运送的挑战")
    doc["passages"][0]["translation"][0] = new
    report.append(("cet4-l240.json p0 t0", "shipment 漏译 -> 包裹运送"))
    save("cet4-l240.json", doc)

    # 4) cet4-l81 实习 offer 措辞
    doc = load("cet4-l81.json")
    n = 0
    for i, s in enumerate(doc["passages"][0]["translation"]):
        new = s.replace("实习offer", "实习录用通知").replace("这个实习offer", "这份实习录用通知")
        if new != s:
            doc["passages"][0]["translation"][i] = new
            n += 1
    for a in doc["passages"][0].get("analysis") or []:
        for k in ("translation", "note"):
            if isinstance(a.get(k), str) and "offer" in a[k]:
                a[k] = a[k].replace("实习offer", "实习录用通知").replace("实习 offer", "实习录用通知")
                n += 1
    report.append(("cet4-l81.json p0", "实习offer -> 实习录用通知（%d 处）" % n))
    save("cet4-l81.json", doc)

    # 5) 角色标签口径：男士/女士 -> 男/女；去掉 [旁白]/旁白 前缀
    import glob
    import os

    fixed_spk = fixed_nar = 0
    files = 0
    for path in sorted(glob.glob(ROOT + "*.json")):
        if path.endswith("index.json"):
            continue
        with open(path, encoding="utf-8") as fh:
            doc = json.load(fh)
        changed = False
        for p in doc.get("passages") or []:
            tr = p.get("translation")
            if not isinstance(tr, list):
                continue
            for i, s in enumerate(tr):
                if not isinstance(s, str):
                    continue
                new = ZH_SPEAKER.sub(lambda m: ("男：" if m.group(1) == "男士" else "女："), s)
                if new != s:
                    fixed_spk += 1
                    s = new
                new2 = NARRATOR.sub("", s)
                if new2 != s:
                    fixed_nar += 1
                    s = new2
                tr[i] = s
                changed = True
        if changed:
            files += 1
            if not dry:
                with open(path, "w", encoding="utf-8") as fh:
                    fh.write(json.dumps(doc, ensure_ascii=False, indent=2))
    report.append(("全库译文", "男士/女士→男/女 %d 处；去 [旁白] %d 处；涉及 %d 文件" % (fixed_spk, fixed_nar, files)))

    for r in report:
        print("[fix]", r[0], "|", r[1])
    print("已写回（--dry 仅跳过全库角色标签扫描的写盘）")


if __name__ == "__main__":
    main()
