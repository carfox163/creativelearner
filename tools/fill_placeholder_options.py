#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""把直写的占位题选项批次包写入题库 JSON（替换 A-D 字母占位 options）。

批次包格式（tools/placeholder_batches/ph-XXX.json）：
{
  "<题库文件名>.json": {
    "<passage 下标>": [
      {"qidx": 0, "ans": 0, "options": ["...", "...", "...", "..."]},
      ...
    ]
  }
}

校验：4 选项非空、无重复、ans 合法；正确项文本由人工/模型据解析保证。
默认根目录 AALTS；--root 切换。用法：
  python3 tools/fill_placeholder_options.py tools/placeholder_batches/ph-001.json [--dry] [--root app/AALTS-QB/data]
"""
import json, os, sys, glob

ROOT = "app/AALTS-QB/data"


def check(q, item):
    opts = item.get("options") or []
    ans = item.get("ans")
    if len(opts) != 4:
        return "选项数不是 4：%d" % len(opts)
    if any(not str(o).strip() for o in opts):
        return "存在空选项"
    if len(set(map(str, opts))) != 4:
        return "选项重复"
    if not isinstance(ans, int) or ans < 0 or ans >= 4:
        return "ans 非法：%r" % ans
    if ans != q.get("ans"):
        return "ans 与原值不一致：原 %r，新 %r" % (q.get("ans"), ans)
    return None


def main():
    if len(sys.argv) < 2:
        raise SystemExit("用法: fill_placeholder_options.py <batch.json> [--dry]")
    dry = "--dry" in sys.argv
    global ROOT
    if "--root" in sys.argv:
        ROOT = sys.argv[sys.argv.index("--root") + 1]
    batch_path = sys.argv[1]
    batch = json.load(open(batch_path, encoding="utf-8"))

    ok = 0; errs = []
    for fn, passages in batch.items():
        fp = os.path.join(ROOT, fn)
        if not os.path.exists(fp):
            errs.append("文件不存在：%s" % fn); continue
        d = json.load(open(fp, encoding="utf-8"))
        changed = False
        for pi_str, items in passages.items():
            pi = int(pi_str)
            passage = d["passages"][pi]
            for it in items:
                q = passage["quiz"][it["qidx"]]
                err = check(q, it)
                if err:
                    errs.append("%s p%s q%s：%s" % (fn, pi, it["qidx"], err)); continue
                if not dry:
                    q["options"] = it["options"]
                    q["ans"] = it["ans"]
                ok += 1; changed = True
        if changed and not dry:
            json.dump(d, open(fp, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print("写入题数: %d  错误: %d  dry=%s" % (ok, len(errs), dry))
    for e in errs[:30]:
        print("  ", e)
    if errs:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
