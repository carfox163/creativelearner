#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""词汇 term 与原文匹配自查（口径：允许词典原形）。

口径说明（2026-12-23 定）：
`passage.vocab[].term` 采用**词典原形**教学写法，允许下列对应关系，均视为合格：
1. 原形 ↔ 原文变形：make plans ↔ made plans；take part ↔ took part；sweep ↔ swept
2. 短语 ↔ 缩写/代词化：had better ↔ you'd better；at one's own pace ↔ at your own pace；
   raise one's hand ↔ raised his hand；lose one's way ↔ lost my way
3. 复合词连字符差异：passer-by ↔ passers-by
4. 义项需要泛化时允许 sb/sth/one's 占位：be shy about doing sth.

用法：python3 tools/check_vocab_terms.py [--root app/AALTS-QB/data]
输出：不匹配清单（按上面口径仍对不上的，才算真问题），退出码 1 表示存在真问题。
"""
import argparse
import glob
import json
import os
import re

POSSESSIVE = {"one's": ("my", "your", "his", "her", "our", "their", "its", "one's", "me", "you", "him", "us", "them")}
FILLER = {"sb", "sth", "...", "to", "be", "one's", "someone", "something",
          "somewhere", "doing", "do", "done", "oneself"}
IRREGULAR_PLURAL = {"freshmen": "freshman", "women": "woman", "men": "man", "children": "child",
                    "people": "people", "criteria": "criterion", "phenomena": "phenomenon",
                    "curricula": "curriculum", "analyses": "analysis", "crises": "crisis",
                    "databases": "database", "media": "medium"}
IRREGULAR = {
    "made": "make", "took": "take", "taken": "take", "gave": "give", "given": "give",
    "got": "get", "gotten": "get", "went": "go", "gone": "go", "lost": "lose",
    "swept": "sweep", "held": "hold", "paid": "pay", "spent": "spend", "kept": "keep",
    "brought": "bring", "found": "find", "left": "leave", "felt": "feel", "met": "meet",
    "taught": "teach", "woke": "wake", "woken": "wake", "slept": "sleep", "ran": "run",
    "sat": "sit", "stood": "stand", "broken": "break", "broke": "break",
    "chose": "choose", "chosen": "choose", "wrote": "write", "written": "write", "came": "come", "become": "become", "began": "begin",
    "begun": "begin", "rose": "rise", "risen": "rise", "drove": "drive", "driven": "drive",
    "overtook": "overtake", "overtaken": "overtake", "undertook": "undertake",
    "crept": "creep", "caught": "catch",
}


def norm(s):
    s = str(s).replace("’", "'").replace("‘", "'")
    return re.sub(r"\s+", " ", s).lower()


def base(word):
    w = word.strip(",.;:?!()'\"")
    w = re.sub(r"s-", "-", w)
    if w in IRREGULAR_PLURAL:
        return IRREGULAR_PLURAL[w]
    if w in IRREGULAR:
        return IRREGULAR[w]
    for suf in ("ing", "ed", "es", "s"):
        if len(w) > 4 and w.endswith(suf):
            return w[: -len(suf)]
    return w


def shared_prefix(a, b):
    n = min(len(a), len(b))
    i = 0
    while i < n and a[i] == b[i]:
        i += 1
    return i


def tokens(text):
    t = norm(text)
    out = [base(x) for x in re.findall(r"[a-z'-]+", t)]
    # 缩写展开：you'd better 视同 had better / would rather；we're 视同 are
    if re.search(r"'d\b", t):
        out += ["had", "would"]
    if re.search(r"'ve\b", t):
        out += ["have"]
    if re.search(r"'re\b", t):
        out += ["are"]
    if re.search(r"'m\b", t):
        out += ["am"]
    if re.search(r"'s\b", t):
        out += ["is", "has", "us"]
    return out


def matches(term, text):
    t = norm(text)
    tn = norm(term)
    if tn in t:
        return True
    toks = tokens(text)
    for variant in (tn, tn.replace("one's", "your"), tn.replace("one's", "his")):
        words = [w for w in re.split(r"[\s/…\.]+", variant) if w and w not in FILLER]
        if not words:
            continue
        if all(any(_same_root(base(w), tok) for tok in toks) for w in words):
            return True
    return False


# 偶然同形、实为异根的词对，不得按同根归并
ROOT_BLACKLIST = {frozenset(("diverge", "divert"))}

# 词库候选题型：vocab 为待选词库（含干扰项），天然不全在原文，豁免原文匹配检查
POOL_TYPES = {"banked", "matching", "match", "conclude"}


def _same_root(bw, tok):
    if frozenset((bw, tok)) in ROOT_BLACKLIST:
        return False
    # 原有前缀包含；或共享前缀 ≥5 且词干长度足够，视为同根派生
    if tok.startswith(bw[: max(3, len(bw) - 1)]):
        return True
    if len(bw) >= 5 and len(tok) >= 5 and shared_prefix(bw, tok) >= 5:
        return True
    return False


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--root", default="app/AALTS-QB/data")
    args = ap.parse_args()
    bad = []
    total = 0
    for path in sorted(glob.glob(os.path.join(args.root, "*.json"))):
        if path.endswith("index.json"):
            continue
        with open(path, encoding="utf-8") as fh:
            doc = json.load(fh)
        for pi, p in enumerate(doc.get("passages") or []):
            if p.get("type") in POOL_TYPES:
                continue
            for vi, v in enumerate(p.get("vocab") or []):
                total += 1
                if not matches(v.get("term", ""), p.get("text", "")):
                    bad.append((os.path.basename(path), pi, vi, v.get("term")))
    print("检查词条 %d，按口径不匹配 %d" % (total, len(bad)))
    for b in bad:
        print("  !", b[0], "p%d v%d" % (b[1], b[2]), b[3])
    raise SystemExit(1 if bad else 0)


if __name__ == "__main__":
    main()
