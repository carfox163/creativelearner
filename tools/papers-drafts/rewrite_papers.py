#!/usr/bin/env python3
# 把三篇扩写稿回写到 Supabase papers 表（Management API SQL）。
# 凭证：环境变量 SBP_TOKEN（Supabase personal access token）；REF 固定。
# 仅更新 content / summary / updated_at，其余字段不动。
import json, os, re, sys, urllib.request

REF = "svjhgnjldbnxhzgarahn"
DRAFT_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)))
IDS = [30, 31, 32]
DRY = "--dry" in sys.argv

def sql(query):
    token = os.environ["SBP_TOKEN"]
    req = urllib.request.Request(
        f"https://api.supabase.com/v1/projects/{REF}/database/query",
        data=json.dumps({"query": query}).encode(),
        headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"},
    )
    return json.load(urllib.request.urlopen(req))

def esc(s):
    return str(s or "").replace("'", "''")

def load(n):
    txt = open(os.path.join(DRAFT_DIR, f"draft{n}.txt"), encoding="utf-8").read().strip()
    summary = ""
    for line in txt.splitlines():
        m = re.match(r"^\s*摘\s*要\s*[:：]\s*(.+)$", line)
        if m:
            summary = m.group(1).strip()
            break
    return txt, summary

for n in IDS:
    content, summary = load(n)
    clen = len(re.sub(r"\s", "", content))
    print(f"id={n} 全文去空白={clen} 摘要长度={len(summary)}")
    if not (2500 <= clen <= 4000):
        print(f"  ✗ 字数越界，跳过 id={n}")
        continue
    if DRY:
        continue
    q = (
        "UPDATE papers SET content = '" + esc(content) + "', "
        "summary = '" + esc(summary) + "', updated_at = now() WHERE id = " + str(n) + ";"
    )
    sql(q)
    print(f"  ✓ 已回写 id={n}")

# 回读校验
if not DRY:
    rows = sql("select id, length(content) clen, status, length(summary) slen from papers where id in (30,31,32) order by id")
    for r in rows:
        print("回读:", r)
