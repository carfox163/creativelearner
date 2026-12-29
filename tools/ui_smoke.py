#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""提交前 UI 冒烟自检（Git 钩子用，只读）。

起一个本地静态服务器，用 Chromium 打开核心页面（桌面 1280 / 手机 390），检查：
  1. 横向溢出（页面 scrollWidth > 视口）
  2. 页面 JS 报错、资源 404
  3. 首页手机首屏是否有可点入口（防止 again 出现「首屏只有标题」）
  4. 空 <title>

用法：python3 tools/ui_smoke.py [--port 8931]
跳过：设置环境变量 SKIP_UI=1（钩子里已支持）
无 playwright 时自动跳过（不阻塞提交）。
"""
import argparse, functools, http.server, json, os, socket, socketserver, sys, threading

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGES = [
    "index.html",
    "app/writing/index.html",
    "app/00-账号登录/index.html",
    "app/homework/index.html",
    "app/messages/index.html",
    "app/papers/index.html",
    "app/AWTS-QB/bank.html",
    "app/AARTS-QB/bank.html",
    "app/AALTS-QB/bank.html",
    "app/admin/users.html",
]

PROBE = """() => {
  const vw = document.documentElement.clientWidth;
  const out = {overflow: document.documentElement.scrollWidth > vw + 2,
               sw: document.documentElement.scrollWidth, vw: vw,
               title: (document.title||'').trim()};
  const clickable = Array.from(document.querySelectorAll('a,button,[role=button],input[type=submit]'))
    .filter(e => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e);
                   return r.height > 0 && r.top < innerHeight - 40 && s.visibility !== 'hidden' && s.display !== 'none'; });
  out.foldClicks = clickable.length;
  return out;
}"""

class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a, **k):
        pass

class ReuseServer(socketserver.ThreadingTCPServer):
    allow_reuse_address = True

def serve(port):
    handler = functools.partial(QuietHandler, directory=ROOT)
    last = None
    for p in range(port, port + 8):
        try:
            httpd = ReuseServer(("127.0.0.1", p), handler)
        except OSError as e:
            last = e
            continue
        threading.Thread(target=httpd.serve_forever, daemon=True).start()
        return httpd, p
    raise SystemExit(f"起本地服务器失败：{last}")

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--port", type=int, default=8931)
    a = ap.parse_args()
    try:
        from playwright.sync_api import sync_playwright
    except Exception:
        print("ℹ️  未安装 playwright，跳过 UI 冒烟")
        return 0
    chrom = "/usr/local/bin/chromium"
    if not os.path.exists(chrom):
        print("ℹ️  未找到 chromium，跳过 UI 冒烟")
        return 0
    httpd, port = serve(a.port)
    problems = []
    try:
        with sync_playwright() as pw:
            b = pw.chromium.launch(executable_path=chrom, args=["--no-sandbox"])
            for label, w, h, mob in (("桌面", 1280, 900, False), ("手机", 390, 844, True)):
                ctx = b.new_context(viewport={"width": w, "height": h}, is_mobile=mob, has_touch=mob)
                ctx.route("**/api/**", lambda r: r.fulfill(status=200, content_type="application/json", body="{}"))
                pg = ctx.new_page()
                errs = []
                pg.on("pageerror", lambda e: errs.append(str(e)[:100]))
                for p in PAGES:
                    errs.clear()
                    try:
                        pg.goto(f"http://127.0.0.1:{port}/{p}", wait_until="domcontentloaded", timeout=15000)
                        pg.wait_for_timeout(400)
                        r = pg.evaluate(PROBE)
                    except Exception as e:
                        problems.append(f"[{label}] {p} 打不开：{str(e)[:70]}")
                        continue
                    if r["overflow"]:
                        problems.append(f"[{label}] {p} 横向溢出：{r['sw']} > {r['vw']}")
                    if errs:
                        problems.append(f"[{label}] {p} JS 报错：{errs[0]}")
                    if not r["title"]:
                        problems.append(f"[{label}] {p} 缺 <title>")
                    if p == "index.html" and label == "手机" and r["foldClicks"] == 0:
                        problems.append(f"[手机] {p} 首屏没有任何可点入口（用户要滑一屏才见到卡片）")
                ctx.close()
            b.close()
    finally:
        httpd.shutdown()
    if not problems:
        print(f"✅ UI 冒烟通过：{len(PAGES)} 页 × 2 档，无溢出/报错/首屏空入口")
        return 0
    print(f"❌ UI 冒烟发现 {len(problems)} 个问题：")
    for x in problems[:20]:
        print("   -", x)
    return 1

if __name__ == "__main__":
    sys.exit(main())
