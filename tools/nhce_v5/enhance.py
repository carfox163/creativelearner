#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""新视野四册 QB 数据 v5 结构增强（P0-S1/S5 + P2-C1 规则解析）。

输入：data/listen.base.json（全四册 98 块原始题库）
输出：data/listen.v5.json

做的事：
 1. 题型原子化：每题写入 t（原子类型）与 sub（子类型），旧 type 原样保留做兼容。
 2. cloze 归位：blank 「第 N 空：<整段>」→ t='cloze'，q 改为整段，cloze_n=N；
    统一把含空段落里的 ____N____ 记号保留（渲染层据此生成一段多空）。
 3. 无前缀 blank → t='fill'（短答案，可自动判分）或 t='short'（长答案）。
 4. short 细分：qa（课文问答）/ translate（sent|para）/ spell（词形填空）。
 5. 题干清洗：去掉「1.」「【多选】」「（选出所有符合的选项）」「｜ 第 N 项」等噪声，
    第 N 项类题把前段指令剥离到 qinstr。
 6. banked 答案统一为选项字母（原来存的是下标）。
 7. 解析清洗：删掉「（PPT 第 N 页）」等来源残标；对缺失解析的自动判分客观题，
    按原文最匹配句自动生成「X 正确。依据：…」，并打 exAuto=1 标记。
 8. 删除 0 篇 0 题的空块（ls1-u3-g7、ls2-u3-g7、ls2-u4-g7）。
"""
import json, os, re, sys, collections

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(HERE, "data")
LETTERS = "ABCDEFGHIJKLMNO"
LISTEN_TYPES = {"news1", "news2", "ldialog", "passage"}

STOP = set("""a an the of to in on at for from by with and or but not no is are was were be been being have has had do does did this that these those it its they them their you your we our he his she her i me my as if so than then there here what which who whom whose when where why how about into over under after before between among during through can could will would shall should may might must also more most very just only some any each every all both such other another same own too up out off again further once""".split())


def toks(s):
    s = re.sub(r"[（(][^）)]*[）)]", " ", str(s or ""))
    return [w for w in re.findall(r"[A-Za-z][A-Za-z'-]+", s.lower()) if len(w) >= 3 and w not in STOP]


def sents(text):
    out = []
    for line in re.split(r"[\n\r]+", str(text or "")):
        line = line.strip()
        if not line:
            continue
        for s in re.split(r"(?<=[.!?。！？])\s+", line):
            s = s.strip()
            if len(s) >= 8:
                out.append(s)
    return out


def norm_ans_str(s):
    s = str(s or "").strip().lower()
    s = re.sub(r"^[\s\.\,\;\:\!\?\'\"“”‘’]+|[\s\.\,\;\:\!\?\'\"“”‘’]+$", "", s)
    return re.sub(r"\s+", " ", s)


def to_letter(ans, options=None):
    """把答案（下标数字 / 字母 / 数字串 / 数字列表）转成逗号分隔字母串。"""
    if isinstance(ans, bool):
        return ""
    if isinstance(ans, int):
        return LETTERS[ans] if 0 <= ans < len(LETTERS) else ""
    if isinstance(ans, list):
        return ",".join(LETTERS[int(x)] for x in ans if str(x).isdigit() and int(x) < len(LETTERS))
    a = str(ans if ans is not None else "").strip()
    if not a:
        return ""
    if re.fullmatch(r"[A-Oa-o](\s*,\s*[A-Oa-o])*", a):
        return ",".join(x.strip().upper() for x in a.split(","))
    if re.fullmatch(r"\d+(\s*,\s*\d+)*", a):
        return ",".join(LETTERS[int(x)] for x in a.split(",") if int(x) < len(LETTERS))
    return a.upper()


def evidence_for(passage, opt_text, stem):
    """在材料文本里找与正确选项/题干最匹配的原句。"""
    text = (passage.get("text") or "")
    if not text.strip():
        text = "\n".join(passage.get("contexts") or [])
    if not text.strip():
        return ""
    ot = set(toks(opt_text))
    st = set(toks(stem)) - ot
    if not ot:
        return ""
    best, best_sc = "", 0.0
    for s in sents(text):
        lt = toks(s)
        if not lt:
            continue
        ls = set(lt)
        hit = len(ot & ls)
        sh = len(st & ls)
        if hit == 0 and sh < 2:
            continue
        sc = hit * 1.0 + sh * 0.5
        sc = sc / (1.0 + 0.012 * max(0, len(lt) - 14))   # 轻微偏好更短的句子
        if sc > best_sc:
            best, best_sc = s, sc
    return best if best_sc >= 0.8 else ""


def classify(q, p, book):
    """返回 (t, sub, auto, extra)"""
    typ = q.get("type") or ""
    raw = (q.get("q") or "").strip()
    opts = q.get("options") or []
    ans = q.get("ans")
    extra = {}
    if opts:
        letters = to_letter(ans)
        if typ == "banked":
            return "banked", "", True, extra
        if typ == "multi" or "," in letters:
            return "multi", "", True, extra
        # 词汇选择：①题干是单词/短语、选项是中文释义；②题干是中文短语、选项是英文单词
        stem_wo_no = re.sub(r"^\s*\d+\s*[\.、]\s*", "", raw).strip()
        zh_opts = sum(1 for o in opts if re.search(r"[\u4e00-\u9fff]", str(o)))
        zh_stem = len(re.findall(r"[\u4e00-\u9fff]", re.sub(r"[（(][^）)]*[）)]", "", stem_wo_no)))
        if zh_opts >= max(2, len(opts) - 1) and len(stem_wo_no) <= 42 and not re.search(r"[.!?？。]$", stem_wo_no) and len(stem_wo_no.split()) <= 4:
            return "mcq", "vocab", True, extra
        if zh_stem >= 1 and zh_opts == 0 and len(stem_wo_no) <= 30:
            return "mcq", "vocab", True, extra
        if book.startswith("ls") or p.get("type") in LISTEN_TYPES or typ in ("news1", "news2", "ldialog", "passage"):
            return "mcq", "listening", True, extra
        return "mcq", "reading", True, extra
    # 无选项
    if typ == "blank":
        m = re.match(r"^第\s*(\d+)\s*空：\s*(.*)$", raw, re.S)
        if m:
            extra["cloze_n"] = int(m.group(1))
            return "cloze", "", True, extra
        a = str(ans or "").strip()
        if 0 < len(a) <= 40:
            return "fill", "", True, extra
        return "short", "", False, extra
    if typ == "short":
        if raw.startswith("【课文问答】"):
            return "qa", "", False, extra
        if raw.startswith("【词汇填空】") or raw.startswith("【构词"):
            return "spell", "", True, extra
        a = str(ans or "")
        zh_q = len(re.findall(r"[\u4e00-\u9fff]", re.sub(r"[（(][^）)]*[）)]", "", raw)))
        zh_a = len(re.findall(r"[\u4e00-\u9fff]", a))
        if a and ((zh_q > 0) != (zh_a > 0)):
            return "translate", ("para" if len(raw) > 150 else "sent"), False, extra
        if len(raw) > 150:
            return "translate", "para", False, extra
        return "short", "", False, extra
    if typ in ("words", "wordbuild", "expressions"):
        return typ, "", True, extra
    return typ or "short", "", False, extra


CLEAN_PREFIX = [
    (re.compile(r"^\s*【多选】\s*"), ""),
    (re.compile(r"^\s*【课文问答】\s*"), ""),
    (re.compile(r"^\s*【词汇填空】\s*"), ""),
    (re.compile(r"^\s*【选词完形[·・]?第\s*\d+\s*空】\s*"), ""),
    (re.compile(r"^\s*【构词填空】\s*"), ""),
    (re.compile(r"\s*[（(]选出所有符合的选项[）)]\s*$"), ""),
]
NUM_PREFIX = re.compile(r"^\s*\d+\s*[\.、]\s*(?=\S)")


def clean_stem(raw, t):
    s = str(raw or "").strip()
    for rx, rep in CLEAN_PREFIX:
        s = rx.sub(rep, s)
    if t not in ("cloze", "fill"):
        s = NUM_PREFIX.sub("", s)
    return s.strip()


def enhance_question(q, p, book, stats):
    t, sub, auto, extra = classify(q, p, book)
    raw = q.get("q") or ""
    q["t"] = t
    if sub:
        q["sub"] = sub
    # ｜ 第 N 项 → 指令剥离
    m = re.match(r"^(.*?)\s*[｜|]\s*(第\s*\d+\s*项(?:\s*[·:：].*)?)$", raw)
    if m and len(m.group(1).strip()) >= 8:
        q["qinstr"] = m.group(1).strip()
        raw = m.group(2).strip()
    if t == "cloze":
        q["cloze_n"] = extra["cloze_n"]
        m2 = re.match(r"^第\s*\d+\s*空：\s*(.*)$", raw, re.S)
        q["q"] = (m2.group(1) if m2 else raw).strip()
    else:
        q["q"] = clean_stem(raw, t)
    # 客观题答案统一为字母串（原数据存下标数字）
    if t in ("banked", "mcq", "multi"):
        q["ans"] = to_letter(q.get("ans"), q.get("options"))
    if t == "cloze":
        # 去掉紧贴空位的重复编号，如「1)____1____」→「____1____」
        q["q"] = re.sub(r"(?<![0-9])(\d{1,2})\)\s*_{2,}\s*\1\s*_{2,}", r"____\1____", q["q"])
    # 自动判分标记
    if auto:
        q["auto"] = 1
    # 解析清洗
    ex = q.get("explain") or ""
    if ex:
        ex2 = re.sub(r"\s*[（(]\s*(?:见\s*)?PPT\s*第?\s*\d+\s*页?\s*[）)]", "", ex)
        ex2 = re.sub(r"\s*[；;]?\s*U校园官方答案接口复核修正", "", ex2)
        ex = ex2.strip()
    # 缺失解析的客观题：规则生成「正解 + 依据句」
    if auto and not ex and q.get("options"):
        ans = str(q.get("ans"))
        letters = [x for x in ans.split(",") if x]
        opts = q.get("options") or []
        if sub == "vocab" and len(letters) == 1:
            li = LETTERS.index(letters[0]) if letters[0] in LETTERS else -1
            if 0 <= li < len(opts):
                ex = f"{letters[0]} 正确。{re.sub(r'^[A-O][\\.、)\\s]*', '', str(opts[li])).strip()}"
        if not ex:
            if len(letters) == 1:
                head = f"{letters[0]} 正确。"
                li = LETTERS.index(letters[0]) if letters[0] in LETTERS else -1
                opt_txt = re.sub(r"^[A-O][\.、\)\s]*", "", str(opts[li])) if 0 <= li < len(opts) else ""
            else:
                head = "正确答案：" + "、".join(letters) + "。"
                opt_txt = " ".join(re.sub(r"^[A-O][\.、\)\s]*", "", str(opts[LETTERS.index(L)])) for L in letters if L in LETTERS and LETTERS.index(L) < len(opts))
            ev = ""
            for L in (letters or []):
                if L in LETTERS and LETTERS.index(L) < len(opts):
                    ev = evidence_for(p, opts[LETTERS.index(L)], q.get("q") or "")
                    if ev:
                        break
            if ev:
                ex = head + "\n依据：" + ev
            else:
                kw = []
                for L in (letters or []):
                    if L in LETTERS and LETTERS.index(L) < len(opts):
                        for w in toks(opts[LETTERS.index(L)]):
                            if w not in kw:
                                kw.append(w)
                kw = kw[:3]
                ex = head + ("\n依据：请在材料原文/听力稿中定位关键词「" + "、".join(kw) + "」核对。" if kw else "\n依据：请对照材料原文/听力稿核对。")
            q["exAuto"] = 1
    q["explain"] = ex
    stats["t"][t] += 1
    stats["auto"][t if auto else "self"] += 1
    if q.get("exAuto"):
        stats["exAuto"] += 1
    return q


MARK_RE = re.compile(r"_{2,}\s*(\d+)\s*_{2,}")


def fix_para_cloze(p, stats):
    """篇章选词完形：把每个空位的 q 由碎片改回所在整段（取自 p.text 含空行），
    并把含空行从材料 text/contexts 中剔除，避免整段在页面上出现两次。"""
    qs = p.get("quiz") or []
    cl = [q for q in qs if q.get("t") == "cloze" and q.get("cloze_n")]
    if not cl:
        return
    text = p.get("text") or ""
    if not text.strip():
        return
    lines = [l.strip() for l in re.split(r"[\n\r]+", text) if l.strip()]
    para_map = {}
    for ln in lines:
        ms = [int(x) for x in MARK_RE.findall(ln)]
        if len(ms) >= 2 and len(set(ms)) == len(ms):
            for n in ms:
                para_map.setdefault(n, ln)
    if not para_map:
        return
    hit = 0
    for q in cl:
        n = q["cloze_n"]
        if n in para_map:
            q["q"] = re.sub(r"(?<![0-9])(\d{1,2})\)\s*_{2,}\s*\1\s*_{2,}", r"____\1____", para_map[n]).strip()
            q["para"] = 1
            hit += 1
    if hit:
        keep = [ln for ln in lines if not MARK_RE.search(ln)]
        p["text"] = "\n".join(keep).strip()
        if p.get("contexts"):
            p["contexts"] = [c for c in p["contexts"] if not MARK_RE.search(c)]
        if not (p.get("text") or "").strip():
            p["text"] = ""
        stats["paraCloze"] = stats.get("paraCloze", 0) + hit


def clean_cloze_material(p):
    """逐句类完形：材料里含空行会与逐题重复，剔除含空行只留指令。"""
    qs = p.get("quiz") or []
    if not any(q.get("t") == "cloze" for q in qs):
        return
    text = p.get("text") or ""
    if text and MARK_RE.search(text):
        keep = [l.strip() for l in re.split(r"[\n\r]+", text) if l.strip() and not MARK_RE.search(l)]
        p["text"] = "\n".join(keep).strip()


def main():
    src = json.load(open(os.path.join(DATA, "listen.base.json"), encoding="utf-8"))
    blocks = src["blocks"]
    stats = {"t": collections.Counter(), "auto": collections.Counter(), "exAuto": 0, "dropped_blocks": [], "passages": 0, "questions": 0}
    out_blocks = collections.OrderedDict()
    for bid, bk in blocks.items():
        passages = bk.get("passages") or []
        nq = sum(len(p.get("quiz") or []) for p in passages)
        if not passages or nq == 0:
            stats["dropped_blocks"].append(bid)
            continue
        for p in passages:
            # 篇级字段补充：是否无文字稿
            if not (p.get("text") or "").strip() and not p.get("audioUrl"):
                p["note"] = "本篇为看视频/看图作答，未配文字稿；题干可用「🔊 读题」朗读。"
            for q in p.get("quiz") or []:
                enhance_question(q, p, bk.get("book") or "", stats)
                stats["questions"] += 1
            fix_para_cloze(p, stats)
            clean_cloze_material(p)
            stats["passages"] += 1
        out_blocks[bid] = bk
    meta = src.get("meta") or {}
    meta["schema"] = "v5"
    meta["v5"] = {
        "types": dict(stats["t"]),
        "auto": stats["auto"].get("__never__", 0) and 0 or 0,
        "blocks": len(out_blocks),
        "passages": stats["passages"],
        "questions": stats["questions"],
        "dropped_blocks": stats["dropped_blocks"],
        "exAuto": stats["exAuto"],
        "paraCloze": stats.get("paraCloze", 0),
        "clozeMaterialStripped": 0,
    }
    meta["v5"]["autoCount"] = sum(v for k, v in stats["auto"].items() if k != "self")
    meta["v5"]["selfCount"] = stats["auto"].get("self", 0)
    meta["dedup_totals"] = {"blocks": len(out_blocks), "passages": stats["passages"], "questions": stats["questions"],
                            "counting_rule": "可自动判分：有选项 / 完形填空 / 短答案填空；其余主观自评"}
    out = {"meta": meta, "blocks": out_blocks}
    json.dump(out, open(os.path.join(DATA, "listen.v5.json"), "w", encoding="utf-8"), ensure_ascii=False)
    print("blocks", len(out_blocks), "dropped", stats["dropped_blocks"])
    print("passages", stats["passages"], "questions", stats["questions"])
    print("types:", dict(stats["t"].most_common()))
    print("auto:", stats["auto"].get("self", 0), "self / total", stats["questions"], "| exAuto:", stats["exAuto"], "| paraCloze:", stats.get("paraCloze", 0))


if __name__ == "__main__":
    main()
