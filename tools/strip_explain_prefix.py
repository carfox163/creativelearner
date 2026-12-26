#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""清理题库解析里的重复前缀（「中文解析：」「解析：」「参考解析：」等）。

理由：页面本身已有「解析：」标签，数据里再写一遍会显示成「解析：中文解析：…」。
前端 sanitizeQuiz 已做兜底剥离，这里做数据侧一次性清洗，保证导出/第三方调用也干净。
用法：python3 tools/strip_explain_prefix.py [--dry]
"""
import json
import os
import re
import sys

DIRS = ["app/AALTS-QB/data", "app/AARTS-QB/data"]
PREFIX = re.compile(r"^\s*(?:中文解析|英文解析|参考解析|解析|评分要点|参考答案)\s*[:：]\s*")


def main():
    dry = "--dry" in sys.argv
    total = 0
    files = 0
    for d in DIRS:
        for fn in sorted(os.listdir(d)):
            if not fn.endswith(".json") or fn == "index.json":
                continue
            path = os.path.join(d, fn)
            with open(path, encoding="utf-8") as fh:
                doc = json.load(fh)
            changed = 0
            for p in doc.get("passages") or []:
                for q in p.get("quiz") or []:
                    e = q.get("explain")
                    if isinstance(e, str):
                        n = PREFIX.sub("", e)
                        while n != e and PREFIX.match(n):
                            e, n = n, PREFIX.sub("", n)
                        if n != e:
                            q["explain"] = n
                            changed += 1
            if changed:
                files += 1
                total += changed
                if not dry:
                    with open(path, "w", encoding="utf-8") as fh:
                        fh.write(json.dumps(doc, ensure_ascii=False, indent=2))
    print(("dry " if dry else "") + "清理前缀 %d 条，涉及 %d 个文件" % (total, files))


if __name__ == "__main__":
    main()
