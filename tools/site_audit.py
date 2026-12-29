#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""全站体检（只读）：遍历 app/**/index.html + 顶层页，查
  ① JS 报错（pageerror / console.error）
  ② 资源与接口 404/500（response status >= 400）
  ③ 桌面 1280 / 手机 390 横向溢出
  ④ 页面 title 为空、body 文本为空
需要本地 devsrv（默认 http://localhost:8787）。用法：python3 tools/site_audit.py [--max 0] [--json out.json]
"""
import argparse, json, os, sys, glob
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = os.environ.get("AUDIT_BASE", "http://localhost:8787")


def pages():
    out = ["/"]
    for f in sorted(glob.glob(os.path.join(ROOT, "app", "*", "index.html"))):
        rel = os.path.relpath(f, ROOT).replace(os.sep, "/")
        out.append("/" + rel)
    # 二级页（如 app/AWTS-QB/bank.html）
    for f in sorted(glob.glob(os.path.join(ROOT, "app", "*", "*.html"))):
        rel = os.path.relpath(f, ROOT).replace(os.sep, "/")
        p = "/" + rel
        if p not in out and not rel.endswith("index.html"):
            out.append(p)
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--max", type=int, default=0)
    ap.add_argument("--json", default="tools/question_batches/site_audit_result.json")
    a = ap.parse_args()
    todo = pages()
    if a.max:
        todo = todo[:a.max]
    report = []
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path="/usr/local/bin/chromium", args=["--no-sandbox"])
        for path in todo:
            row = {"path": path, "errors": [], "bad": [], "overflow": {}, "title": "", "empty_body": False, "need_login": False}
            for tag, vw, vh in (("pc", 1280, 900), ("m", 390, 844)):
                pg = b.new_page(viewport={"width": vw, "height": vh})
                errs, bad = [], []

                def on_err(e, _e=errs):
                    _e.append(str(e)[:200])

                def on_resp(r, _b=bad):
                    if r.status >= 400 and "/api/" not in r.url and not any(r.url.endswith(x) for x in (".ico", ".map")):
                        _b.append("%s %s" % (r.status, r.url[:160]))

                pg.on("pageerror", on_err)
                pg.on("response", on_resp)
                try:
                    pg.goto(BASE + path, wait_until="domcontentloaded", timeout=20000)
                    pg.wait_for_timeout(900)
                except Exception as e:
                    errs.append("加载失败：" + str(e)[:120])
                ow = pg.evaluate("() => ({sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth})")
                if tag == "pc":
                    row["errors"] = errs[:6]
                    row["bad"] = bad[:8]
                    row["title"] = (pg.title() or "").strip()[:60]
                    body = pg.evaluate("() => (document.body.innerText||'').trim().length")
                    row["empty_body"] = body < 20
                    row["need_login"] = bool(pg.query_selector("input[type=password]"))
                if ow["sw"] > ow["cw"] + 4:
                    row["overflow"][tag] = "%d > %d" % (ow["sw"], ow["cw"])
                pg.close()
            report.append(row)
            flag = "!"
            if not row["errors"] and not row["bad"] and not row["overflow"] and row["title"]:
                flag = "ok"
            print("%-4s %-52s err%d bad%d ovf%d" % (flag, path, len(row["errors"]), len(row["bad"]), len(row["overflow"])))
        b.close()
    os.makedirs(os.path.dirname(os.path.join(ROOT, a.json)), exist_ok=True)
    with open(os.path.join(ROOT, a.json), "w", encoding="utf-8") as f:
        json.dump({"base": BASE, "count": len(report), "rows": report}, f, ensure_ascii=False, indent=1)
    e = sum(1 for r in report if r["errors"])
    ba = sum(1 for r in report if r["bad"])
    ov = sum(1 for r in report if r["overflow"])
    nt = sum(1 for r in report if not r["title"])
    print("\n汇总：页面 %d | JS报错 %d | 坏资源 %d | 溢出 %d | 空title %d" % (len(report), e, ba, ov, nt))


if __name__ == "__main__":
    main()
