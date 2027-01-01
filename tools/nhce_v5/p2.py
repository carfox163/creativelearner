#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""P2 内容补齐合并脚本：把 p2_zh.json 里的题目译文 / 篇目译文·词汇·解析 合入 data/listen.v5.json。

输入：
  data/listen.v5.json   （enhance.py 产出）
  p2_zh.json            （P2 生成结果，入库）
输出：
  data/listen.v5.json   （原地幂等合并：已含「题目译文」的题不再重复追加）
用法：
  python3 enhance.py && python3 p2.py && python3 build.py --apply
"""
import json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(HERE, "data", "listen.v5.json")
P2 = os.path.join(HERE, "p2_zh.json")


def norm_in(s):
    s = re.sub(r"^\s*\d{1,2}\s*[\.、\)．]\s*", "", str(s or ""))
    return re.sub(r"\s+", " ", s).strip()


def main():
    d = json.load(open(DATA, encoding="utf-8"))
    p2 = json.load(open(P2, encoding="utf-8"))
    qtr = p2.get("qtr", {})
    pz = p2.get("passages", {})
    st = {"q_added": 0, "q_hit": 0, "p_keys": 0, "p_miss": []}
    for bid, b in d["blocks"].items():
        for pi, p in enumerate(b["passages"]):
            key = f"{bid}|{pi}"
            ov = pz.get(key)
            if ov:
                for k in ("text", "translation", "vocab", "analysis"):
                    if k in ov and ov[k]:
                        p[k] = ov[k]
                        st["p_keys"] += 1
            for q in p.get("quiz") or []:
                if not q.get("auto"):
                    continue
                ex = q.get("explain") or ""
                if "题目译文" in ex:
                    continue
                zh = qtr.get(norm_in(q.get("q") or ""))
                if zh:
                    q["explain"] = (ex.rstrip() + "\n题目译文：" + zh).strip() if ex else ("题目译文：" + zh)
                    st["q_added"] += 1
                    st["q_hit"] += 1
    # 缺译文的客观题统计（English 题干）
    miss = 0
    for b in d["blocks"].values():
        for p in b["passages"]:
            for q in p.get("quiz") or []:
                if q.get("auto") and "题目译文" not in (q.get("explain") or ""):
                    stem = q.get("q") or ""
                    en = len(re.findall(r"[A-Za-z]", stem)); zh = len(re.findall(r"[\u4e00-\u9fff]", stem))
                    if en and zh / max(1, en + zh) < 0.3:
                        miss += 1
    for key in pz:
        if "|" not in key:
            continue
    json.dump(d, open(DATA, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print("p2 merged:", st, "auto-without-tr-left:", miss)


if __name__ == "__main__":
    main()
