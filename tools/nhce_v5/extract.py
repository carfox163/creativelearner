#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""从旧版（v4）单文件课件中拆出 src/ 与 data/ 底稿，供 enhance.py + build.py 重出 v5。

用法（在 git 历史版本上取旧页面）：
  git show 83b7876b:app/nhcerw1/student.html > /tmp/old_rw1.html
  python3 extract.py /tmp/old_rw1.html
产物：
  src/head.tpl.html、src/app.js、src/tail.html（仅首次写，若已存在则跳过）
  data/listen.base.json（全四册 listen-data 合并：rw1 为底，其余只补块）
  data/{rw1,rw2,ls1,ls2}.course.json
"""
import json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "src"); DATA = os.path.join(HERE, "data")
BOOKS = ["rw1", "rw2", "ls1", "ls2"]

def split_page(html):
    m1 = re.search(r'<script id="course-data"[^>]*>', html)
    m2 = re.search(r'<script id="listen-data"[^>]*>', html)
    m3 = re.search(r'</script>\s*<script>', html[m2.end():])
    course_txt = html[m1.end():html.index('</script>', m1.end())]
    listen_txt = html[m2.end():html.index('</script>', m2.end())]
    app_start = m2.end() + m3.end()
    app_end = html.index('</script>', app_start)
    head = html[:m1.start()]
    js = html[app_start:app_end]
    tail = html[app_end + len('</script>'):]
    return head, course_txt, listen_txt, js, tail

def main(old_root):
    os.makedirs(SRC, exist_ok=True); os.makedirs(DATA, exist_ok=True)
    base = None
    for b in BOOKS:
        path = os.path.join(old_root, f"app/nhce{b}/student.html") if os.path.isdir(old_root) else old_root
        if os.path.isdir(old_root):
            html = open(path, encoding="utf-8").read()
        else:
            html = open(old_root, encoding="utf-8").read()
        head, course_txt, listen_txt, js, tail = split_page(html)
        if b == "rw1":
            if not os.path.exists(os.path.join(SRC, "head.tpl.html")):
                open(os.path.join(SRC, "head.tpl.html"), "w", encoding="utf-8").write(head)
            if not os.path.exists(os.path.join(SRC, "app.js")):
                open(os.path.join(SRC, "app.js"), "w", encoding="utf-8").write(js)
            if not os.path.exists(os.path.join(SRC, "tail.html")):
                open(os.path.join(SRC, "tail.html"), "w", encoding="utf-8").write(tail)
        open(os.path.join(DATA, b + ".course.json"), "w", encoding="utf-8").write(course_txt)
        lj = json.loads(listen_txt)
        if base is None:
            base = lj
        else:
            for k, v in lj["blocks"].items():
                base["blocks"].setdefault(k, v)
        print(b, "course", len(course_txt), "listen blocks", len(lj.get("blocks") or {}))
    json.dump(base, open(os.path.join(DATA, "listen.base.json"), "w", encoding="utf-8"), ensure_ascii=False)
    print("listen.base blocks", len(base["blocks"]))

if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, "..", ".."))
