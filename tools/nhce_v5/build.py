#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""新视野四册单文件课件 v5 构建脚本。

数据：data/{book}.course.json（讲义） + data/listen.v5.json（全四册题库，构建时按册切子集）
模板：src/head.tpl.html（页面骨架+样式） / src/app.js（v4 引擎） / src/app_v5.js（v5 交互层） / src/tail.html

用法：
  python3 build.py            # 输出到 out/nhce*/student.html（试跑）
  python3 build.py --apply    # 写回 app/nhce*/student.html
"""
import argparse, gzip, json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "src")
DATA = os.path.join(HERE, "data")
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
BOOKS = ["rw1", "rw2", "ls1", "ls2"]


def jdump(o):
    s = json.dumps(o, ensure_ascii=False, separators=(",", ":"))
    return s.replace("</", "<\\/")


def build(book, listen_all, apply=False):
    head = open(os.path.join(SRC, "head.tpl.html"), encoding="utf-8").read()
    app = open(os.path.join(SRC, "app.js"), encoding="utf-8").read()
    app5 = open(os.path.join(SRC, "app_v5.js"), encoding="utf-8").read()
    tail = open(os.path.join(SRC, "tail.html"), encoding="utf-8").read()
    course = json.load(open(os.path.join(DATA, book + ".course.json"), encoding="utf-8"))
    title_full = course["meta"]["title"]
    tail_title = title_full.split("）")[-1] if "）" in title_full else title_full
    # 模板按 rw1 的「读写教程1」书写
    if head.count("读写教程1") != 2:
        raise SystemExit("head.tpl.html 占位异常：读写教程1 应出现 2 次")
    head_b = head.replace("读写教程1", tail_title)
    blocks = {k: v for k, v in listen_all["blocks"].items() if v.get("book") == book}
    meta = dict(listen_all["meta"])
    meta["book_scope"] = book
    meta["blocks_total"] = len(blocks)
    listen_b = {"meta": meta, "blocks": blocks}
    html = (head_b
            + jdump(course)
            + '</script>\n<script id="listen-data" type="application/json">'
            + jdump(listen_b)
            + '</script>\n<script>' + app + '</script>\n<script>' + app5 + '</script>'
            + tail)
    raw = html.encode("utf-8")
    outdir = os.path.join(ROOT, "app", "nhce" + book) if apply else os.path.join(HERE, "out", "nhce" + book)
    os.makedirs(outdir, exist_ok=True)
    with open(os.path.join(outdir, "student.html"), "wb") as f:
        f.write(raw)
    gz = len(gzip.compress(raw, 6))
    return len(raw), gz, len(blocks)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--apply", action="store_true")
    args = ap.parse_args()
    listen_all = json.load(open(os.path.join(DATA, "listen.v5.json"), encoding="utf-8"))
    print("book   raw(MB)  gzip(MB)  blocks")
    for b in BOOKS:
        raw, gz, nb = build(b, listen_all, apply=args.apply)
        print(f"{b:5s}  {raw/1048576:6.2f}   {gz/1048576:6.2f}   {nb}")
    print("written to:", "app/nhce*/student.html" if args.apply else "tools/nhce_v5/out/nhce*/student.html")


if __name__ == "__main__":
    main()
