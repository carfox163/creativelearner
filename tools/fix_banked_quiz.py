#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""定向修复 banked 选词填空 quiz。

批次包格式（整体重建某卷 quiz 时）：
{
  "<file>": {
    "passage": 0,
    "quiz": [ {"q": "...", "ans": <int>, "explain": "..."}, ... ]   # 整体替换
  }
}
定向更新单题（不改动其他题）：
{
  "<file>": { "passage": 0, "update": { "<idx>": {"ans":..,"explain":..,"q":..} },
             "delete": [<idx>], "insert_after": {"<idx>": {"q":..,"ans":..,"explain":..}} }
}

校验：ans 不越界、选词不重复、每题 explain/q 非空、题数与 text 占位数一致（仅告警）。
用法: python3 tools/fix_banked_quiz.py <batch.json> [--dry] [--root app/AARTS-QB/data]
"""
import json, os, re, sys

ROOT = "app/AARTS-QB/data"

def main():
    global ROOT
    bp = sys.argv[1]
    dry = "--dry" in sys.argv
    if "--root" in sys.argv:
        ROOT = sys.argv[sys.argv.index("--root") + 1]
    batch = json.load(open(bp, encoding="utf-8"))
    errs, ok = [], 0
    for fn, blk in batch.items():
        path = os.path.join(ROOT, fn)
        if not os.path.exists(path):
            errs.append((fn, "文件不存在")); continue
        doc = json.load(open(path, encoding="utf-8"))
        pi = blk.get("passage", 0)
        p = doc["passages"][pi]
        opts = p["quiz"][0]["options"] if isinstance(p["quiz"], list) else p["quiz"]["options"]
        quiz = [dict(x) for x in (p["quiz"] if isinstance(p["quiz"], list) else [p["quiz"]])]

        pool_opts = opts
        tpl = quiz[0] if quiz else {}
        if "quiz" in blk:  # 整体重建
            quiz = [dict(x) for x in blk["quiz"]]
            for q in quiz:
                q.setdefault("options", pool_opts)
                q.setdefault("type", tpl.get("type", "banked"))
                q.setdefault("score", tpl.get("score", 0.5))
        else:
            for idx, ch in (blk.get("update") or {}).items():
                i = int(idx)
                for k in ("q", "ans", "explain"):
                    if k in ch:
                        quiz[i][k] = ch[k]
            for idx in sorted(blk.get("delete") or [], reverse=True):
                quiz.pop(int(idx))
            for idx, item in (blk.get("insert_after") or {}).items():
                quiz.insert(int(idx) + 1, dict(item))

        if "text" in blk:
            p["text"] = blk["text"]

        # 校验
        answords = []
        for i, q in enumerate(quiz):
            if not str(q.get("q", "")).strip():
                errs.append((fn, f"题{i} q 为空"))
            if not str(q.get("explain", "")).strip():
                errs.append((fn, f"题{i} explain 为空"))
            if not isinstance(q.get("ans"), int) or not (0 <= q["ans"] < len(opts)):
                errs.append((fn, f"题{i} ans 越界 {q.get('ans')}")); continue
            answords.append(opts[q["ans"]])
        if len(set(answords)) != len(answords):
            errs.append((fn, f"选词重复: {answords}"))
        ph = len(re.findall(r"___\d+___", p["text"]))
        if len(quiz) != ph:
            errs.append((fn, f"题数 {len(quiz)} 与 text 空数 {ph} 不一致(告警)"))

        if errs:
            continue
        if not dry:
            if isinstance(p["quiz"], list):
                p["quiz"] = quiz
            else:
                p["quiz"] = quiz[0]
            json.dump(doc, open(path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
            # 同步 index.json 条目 count
            ip = os.path.join(ROOT, "index.json")
            if os.path.exists(ip):
                idx = json.load(open(ip, encoding="utf-8"))
                for e in idx.get("items", []):
                    if e.get("file") == fn:
                        e["count"] = len(quiz)
                json.dump(idx, open(ip, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
        ok += 1
        print(f"[OK] {fn} 题数 {len(quiz)}")

    print(f"处理 {ok} 卷；错误 {len(errs)}")
    for e in errs:
        print("  !", e[0], e[1])
    sys.exit(1 if errs else 0)

if __name__ == "__main__":
    main()
