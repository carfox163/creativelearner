#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""AALTS-QB 题库「库内复盘材料」批量回填脚本。

为每篇 passage 生成并写入三个字段，供前端离线直接用（不再依赖运行时 AI）：
  translation : ["逐段译文", ...]      中文材料→英文；英文材料→中文
  vocab       : [{term,pos,meaning,note,example}]
  analysis    : [{sentence,structure,translation,note}]

特性：断点续跑（已有字段跳过）、并发、失败重试、JSON 原格式写回（indent=2、无尾换行）。

用法：
  export ARK_API_KEY=ark-xxxx
  python3 tools/qb_review_fill.py --root app/AALTS-QB/data --workers 6
可选：
  --limit N       只处理前 N 套卷（试跑）
  --only hsk5     只处理文件名含该关键字的卷
  --force         已有译文也重做
  --log PATH      日志文件（默认 tools/_qb_review_fill.log）
"""

import argparse
import json
import os
import re
import sys
import threading
import time
import urllib.error
import urllib.request

API = "https://ark.cn-beijing.volces.com/api/v3/chat/completions"
MODEL = os.environ.get("ARK_MODEL", "doubao-seed-2-1-lite-260915")
# 关闭深度思考可把单篇耗时从 ~55s 降到 ~5s；质量不达标时设 QB_THINK=1 打开思考
FAST = os.environ.get("QB_THINK", "0") != "1"
KEY = os.environ.get("ARK_API_KEY", "")

SYS_EN = """你是大学 / 应试英语听力教研助手。根据用户给出的一篇英文听力材料，输出一个严格合法的 JSON 对象（不要 markdown 代码块、不要任何多余文字）。
【硬性格式】最外层单个对象，以 { 开头、以 } 结尾，只含三个键 translations、words、analysis：
{ "translations": ["第一段中文译文", "..."],
  "words": [ {"term":"英文词条/词组","pos":"词性","meaning":"中文核心释义","note":"中文讲解或近义辨析","example":"英文例句（附中文释义）"} ],
  "analysis": [ {"sentence":"英文原句","structure":"中文拆解主干与从句","translation":"中文译文","note":"中文学习要点"} ] }
要求：
1) translations 按原文自然段落顺序逐段译成中文，段数与原文段落一一对应，纯中文、不夹英文、不漏译；
2) words 挑 2–5 个重点词/词组，中文讲解简明准确，example 用英文成句并附中文释义；
3) analysis 挑 2–4 个长难句，准确区分主句、从句、被动语态与修饰成分，by 引导的施动者短语不是宾语，不确定的结构从简说明，不得编造语法术语。
【引号禁令】字符串内部不得出现英文直双引号 "，引用一律用「」或单引号。"""

SYS_ZH = """你是中文—英文双语教研助手。根据用户给出的一篇中文听力材料，输出一个严格合法的 JSON 对象（不要 markdown 代码块、不要任何多余文字）。
【硬性格式】最外层单个对象，以 { 开头、以 } 结尾，只含三个键 translations、words、analysis：
{ "translations": ["第一段英文译文", "..."],
  "words": [ {"term":"中文词语","pos":"词性","meaning":"中文释义/近义辨析","note":"中文讲解（用法、搭配、易混）","example":"中文例句（附英文翻译）"} ],
  "analysis": [ {"sentence":"中文原句","structure":"中文说明句间逻辑、成分与表达作用","translation":"英文译文","note":"中文学习要点"} ] }
要求：
1) translations 按原文自然段落顺序逐段译成通顺准确的英文，段数与原文段落一一对应，不夹中文、不漏译；
2) words 挑 2–5 个重点词语（HSK 大纲词优先），meaning/note 用中文，example 用中文成句并附英文翻译；
3) analysis 挑 2–4 个关键句，说明主干、修饰成分、句间逻辑与表达作用，中文文章的 grammar 术语用中文，不得编造。
【引号禁令】字符串内部不得出现英文直双引号 "，引用一律用「」或单引号。"""

CJK = re.compile(r"[\u4e00-\u9fff]")


def log(path, msg, lock):
    line = time.strftime("%H:%M:%S ") + msg
    with lock:
        print(line, flush=True)
        if path:
            with open(path, "a", encoding="utf-8") as fh:
                fh.write(line + "\n")


def paragraphs(text):
    return [s.strip() for s in re.split(r"\n+", text or "") if s.strip()]


def is_zh(text):
    s = text or ""
    if not s.strip():
        return False
    return len(CJK.findall(s)) >= max(2, len(re.findall(r"[A-Za-z]", s)) // 3)


def extract_json(raw):
    s = (raw or "").strip()
    s = re.sub(r"^```[a-zA-Z]*\s*", "", s)
    s = re.sub(r"\s*```$", "", s)
    i, j = s.find("{"), s.rfind("}")
    if i < 0 or j <= i:
        raise ValueError("no json object")
    return json.loads(s[i : j + 1])


def call_ai(system, user, max_tokens=2600, tries=4):
    payload = {
        "model": MODEL,
        "messages": [
            {"role": "system", "content": system},
            {"role": "user", "content": user},
        ],
        "max_tokens": max_tokens,
        "temperature": 0.3,
    }
    if FAST:
        payload["thinking"] = {"type": "disabled"}
    body = json.dumps(payload).encode("utf-8")
    last = None
    for t in range(tries):
        req = urllib.request.Request(
            API,
            data=body,
            headers={"Authorization": "Bearer " + KEY, "Content-Type": "application/json"},
        )
        try:
            with urllib.request.urlopen(req, timeout=180) as r:
                d = json.load(r)
            return d["choices"][0]["message"]["content"]
        except urllib.error.HTTPError as e:
            detail = ""
            try:
                detail = e.read().decode("utf-8")[:300]
            except Exception:
                pass
            last = "HTTP %s %s" % (e.code, detail)
            if e.code in (429, 500, 502, 503, 504):
                time.sleep(2 + 2 * t)
                continue
            raise RuntimeError(last)
        except Exception as e:  # 网络抖动
            last = repr(e)[:200]
            time.sleep(2 + 2 * t)
    raise RuntimeError(last or "unknown error")


def normalize(zh, text, data, n_par):
    trans = data.get("translations") or []
    if isinstance(trans, str):
        trans = paragraphs(trans)
    trans = [str(x).strip() for x in trans if str(x).strip()]
    trans = trans[:n_par] + [""] * max(0, n_par - len(trans))
    words = []
    for w in (data.get("words") or [])[:5]:
        if not isinstance(w, dict):
            continue
        term = str(w.get("term") or w.get("word") or "").strip()
        if not term:
            continue
        words.append(
            {
                "term": term,
                "pos": str(w.get("pos") or "").strip(),
                "meaning": str(w.get("meaning") or w.get("def") or "").strip(),
                "note": str(w.get("note") or "").strip(),
                "example": str(w.get("example") or "").strip(),
            }
        )
    ana = []
    for a in (data.get("analysis") or [])[:4]:
        if not isinstance(a, dict):
            continue
        sent = str(a.get("sentence") or "").strip()
        if not sent:
            continue
        ana.append(
            {
                "sentence": sent,
                "structure": str(a.get("structure") or "").strip(),
                "translation": str(a.get("translation") or "").strip(),
                "note": str(a.get("note") or "").strip(),
            }
        )
    return trans, words, ana


def done(p):
    t = p.get("translation")
    v = p.get("vocab")
    a = p.get("analysis")
    return bool(t) and bool(v) and bool(a)


def process_passage(p, force=False):
    text = (p.get("text") or "").strip()
    paras = paragraphs(text)
    if not paras:
        return "empty"
    if done(p) and not force:
        return "skip"
    zh = is_zh(text)
    n_par = len(paras)
    user = "材料（共 %d 段）：\n%s" % (n_par, "\n".join(paras))
    sysmsg = SYS_ZH if zh else SYS_EN
    raw = call_ai(sysmsg, user)
    data = extract_json(raw)
    trans, words, ana = normalize(zh, text, data, n_par)
    if not any(trans) and not words and not ana:
        raise RuntimeError("empty result")
    if any(trans):
        p["translation"] = trans
    if words:
        p["vocab"] = words
    if ana:
        p["analysis"] = ana
    return "ok"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--root", default="app/AALTS-QB/data")
    ap.add_argument("--workers", type=int, default=6)
    ap.add_argument("--limit", type=int, default=0)
    ap.add_argument("--only", default="")
    ap.add_argument("--force", action="store_true")
    ap.add_argument("--log", default="tools/_qb_review_fill.log")
    args = ap.parse_args()

    if not KEY:
        sys.exit("请先设置 ARK_API_KEY")

    files = sorted(
        f for f in os.listdir(args.root) if f.endswith(".json") and f != "index.json"
    )
    if args.only:
        files = [f for f in files if args.only in f]
    if args.limit:
        files = files[: args.limit]

    lock = threading.Lock()
    stats = {"ok": 0, "skip": 0, "fail": 0, "empty": 0, "p_ok": 0}
    log(args.log, "开始：%d 套卷，模型 %s，并发 %d" % (len(files), MODEL, args.workers), lock)

    def work(fn):
        path = os.path.join(args.root, fn)
        try:
            with open(path, encoding="utf-8") as fh:
                doc = json.load(fh)
        except Exception as e:
            with lock:
                stats["fail"] += 1
            log(args.log, "[LOAD FAIL] %s %s" % (fn, e), lock)
            return
        changed = False
        for p in doc.get("passages") or []:
            for attempt in range(3):
                try:
                    st = process_passage(p, args.force)
                    break
                except Exception as e:
                    st = "fail"
                    err = str(e)[:180]
                    time.sleep(1.5 * (attempt + 1))
            with lock:
                stats[st] = stats.get(st, 0) + 1
                if st == "ok":
                    stats["p_ok"] += 1
            if st == "fail":
                log(args.log, "[FAIL] %s :: %s" % (fn, err), lock)
            if st == "ok":
                changed = True
        if changed:
            try:
                with open(path, "w", encoding="utf-8") as fh:
                    fh.write(json.dumps(doc, ensure_ascii=False, indent=2))
            except Exception as e:
                log(args.log, "[WRITE FAIL] %s %s" % (fn, e), lock)
        with lock:
            n = stats["ok"] + stats["skip"] + stats["fail"] + stats["empty"]
        if n % 50 == 0:
            log(
                args.log,
                "进度 %d 篇：ok=%d skip=%d fail=%d empty=%d"
                % (n, stats["ok"], stats["skip"], stats["fail"], stats["empty"]),
                lock,
            )

    threads = []
    queue = list(files)

    def worker():
        while True:
            with lock:
                if not queue:
                    return
                fn = queue.pop(0)
            work(fn)

    for _ in range(args.workers):
        t = threading.Thread(target=worker, daemon=True)
        t.start()
        threads.append(t)
    for t in threads:
        t.join()
    log(args.log, "完成：%s" % json.dumps(stats, ensure_ascii=False), lock)


if __name__ == "__main__":
    main()
