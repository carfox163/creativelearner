#!/usr/bin/env python3
"""
本地 PostgREST 兼容层（最小实现）—— 把 PostgREST 的 REST 语义映射到真实 PostgreSQL。

用途：让 netlify/functions/qq-sync.mjs 原封不动地跑在真实的 Postgres 上，
      而不是跑在 mock 上，从而验证 SQL / 约束 / 幂等 / 状态机 / 检索 的真实行为。

支持范围（覆盖 qq-sync.mjs 实际用到的全部）：
  GET    /rest/v1/<table>?select=a,b&<col>=eq.<v>&<col>=in.(a,b)&<col>=ilike.*x*
         &<col>=gt.<n>&order=col.desc,col2.asc&limit=N&offset=N
  POST   /rest/v1/<table>            （单对象或数组，批量插入）
  PATCH  /rest/v1/<table>?<filters>  （更新命中行）
  DELETE /rest/v1/<table>?<filters>
  返回：PostgREST 风格 JSON（数组 / 对象），支持 Prefer: return=minimal
"""
import json
import re
import sys
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse, parse_qs, unquote

import psycopg2
import psycopg2.extras

DSN = "dbname=jinbang_test user=postgres password=jblocal123 host=127.0.0.1 port=5432"
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8891

IDENT = re.compile(r"^[A-Za-z_][A-Za-z0-9_]*$")
# 允许的排序列方向
ORDER_RE = re.compile(r"^([A-Za-z_][A-Za-z0-9_]*)(\.(asc|desc))?$")

lock = threading.Lock()


def conn():
    c = psycopg2.connect(DSN)
    c.autocommit = False
    return c


def q_ident(name: str) -> str:
    if not IDENT.match(name or ""):
        raise ValueError("非法标识符: %r" % name)
    return '"%s"' % name


def split_top_level(s: str, sep=","):
    """按顶层分隔符切分（忽略括号内与引号内的分隔符）。"""
    out, buf, depth, quote = [], [], 0, False
    for ch in s:
        if quote:
            buf.append(ch)
            if ch == '"':
                quote = False
            continue
        if ch == '"':
            quote = True
            buf.append(ch)
        elif ch == "(":
            depth += 1
            buf.append(ch)
        elif ch == ")":
            depth -= 1
            buf.append(ch)
        elif ch == sep and depth == 0:
            out.append("".join(buf))
            buf = []
        else:
            buf.append(ch)
    out.append("".join(buf))
    return [x.strip() for x in out if x.strip() != ""]


def parse_filters(qs):
    """把 query string 解析成 (where_sql, params, order_sql, limit, offset)。"""
    where = []
    params = []
    order = []
    limit = None
    offset = 0
    for k, vs in qs.items():
        if k in ("select",):
            continue
        # PostgREST 专有参数（upsert / 列映射），不是过滤列
        if k in ("on_conflict", "columns", "missing", "included"):
            continue
        if k == "order":
            for part in split_top_level(vs[0]):
                m = ORDER_RE.match(part.strip())
                if not m:
                    continue
                order.append("%s %s" % (q_ident(m.group(1)), (m.group(3) or "asc").upper()))
            continue
        if k == "limit":
            try:
                limit = int(vs[0])
            except ValueError:
                pass
            continue
        if k == "offset":
            try:
                offset = int(vs[0])
            except ValueError:
                pass
            continue
        for v in vs:
            col = q_ident(k)
            # in.(a,b,c)
            if v.startswith("in.(") and v.endswith(")"):
                inner = v[4:-1]
                items = [unquote(x.strip().strip('"')) for x in split_top_level(inner)]
                if not items:
                    where.append("FALSE")
                    continue
                where.append(col + " IN (" + ",".join(["%s"] * len(items)) + ")")
                params.extend(items)
                continue
            # eq.xxx / gt.xxx / lt.xxx / gte / lte / neq / like / ilike
            OP_SQL = {
                "eq.": "=", "neq.": "<>", "gt.": ">", "gte.": ">=",
                "lt.": "<", "lte.": "<=",
            }
            for op in ("eq.", "neq.", "gt.", "gte.", "lt.", "lte.", "ilike.", "like.", "is."):
                if v.startswith(op):
                    raw = v[len(op):]
                    if op in ("ilike.", "like."):
                        # PostgREST: *foo* → %foo%
                        pat = raw.replace("*", "%")
                        where.append(col + " " + op[:-1].upper() + " %s")
                        params.append(pat)
                    elif op == "is.":
                        where.append(col + " IS " + raw.upper())
                    else:
                        where.append(col + " " + OP_SQL[op] + " %s")
                        params.append(raw)
                    break
            else:
                # 裸值 → eq
                where.append(col + " = %s")
                params.append(v)
    where_sql = (" WHERE " + " AND ".join(where)) if where else ""
    order_sql = (" ORDER BY " + ",".join(order)) if order else ""
    return where_sql, params, order_sql, limit, offset


def do_select(cur, table, qs):
    where, params, order, limit, offset = parse_filters(qs)
    sel = qs.get("select")
    cols = "*"
    if sel:
        names = []
        for part in split_top_level(sel[0]):
            part = part.strip()
            if part == "*":
                names = []
                break
            if ":" in part:  # alias:col —— 取原列
                part = part.split(":", 1)[1]
            names.append(q_ident(part))
        if names:
            cols = ",".join(names)
    sql = "SELECT " + cols + " FROM " + q_ident(table) + where + order
    if limit is not None:
        sql += " LIMIT %d" % limit
    if offset:
        sql += " OFFSET %d" % offset
    cur.execute(sql, params)
    rows = cur.fetchall()
    return [dict(r) for r in rows]


def do_insert(cur, table, payload, ignore_conflicts=False):
    is_list = isinstance(payload, list)
    items = payload if is_list else [payload]
    if not items:
        return []
    cols = list(items[0].keys())
    for it in items:
        if list(it.keys()) != cols:
            raise ValueError("批量插入的列不一致")
    # 多行 VALUES：每行一组占位符（PostgREST 的批量 POST 语义）
    row_ph = "(" + ",".join(["%s"] * len(cols)) + ")"
    values_sql = ",".join([row_ph] * len(items))
    sql = ("INSERT INTO " + q_ident(table) + " (" + ",".join(q_ident(c) for c in cols)
           + ") VALUES " + values_sql)
    # Prefer: resolution=ignore-duplicates → ON CONFLICT DO NOTHING
    if ignore_conflicts:
        sql += " ON CONFLICT DO NOTHING"
    sql += " RETURNING *"
    params = []
    for it in items:
        for c in cols:
            params.append(it.get(c))
    cur.execute(sql, params)
    rows = [dict(r) for r in cur.fetchall()]
    return rows


def do_update(cur, table, qs, payload):
    where, params, order, limit, offset = parse_filters(qs)
    cols = list(payload.keys())
    if not cols:
        return 0
    setclause = ",".join(q_ident(c) + " = %s" for c in cols)
    sql = "UPDATE " + q_ident(table) + " SET " + setclause + where + " RETURNING id"
    p2 = [payload[c] for c in cols] + params
    cur.execute(sql, p2)
    return len(cur.fetchall())


def do_delete(cur, table, qs):
    where, params, order, limit, offset = parse_filters(qs)
    sql = "DELETE FROM " + q_ident(table) + where
    cur.execute(sql, params)
    return cur.rowcount


class Handler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, fmt, *args):
        if os.environ.get("PGREST_VERBOSE"):
            sys.stderr.write("[pgrest] " + fmt % args + "\n")

    def _send(self, code, body, prefer_minimal=False):
        data = b"" if prefer_minimal else json.dumps(body, ensure_ascii=False, default=str).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        if data:
            self.wfile.write(data)

    def _route(self):
        u = urlparse(self.path)
        if not u.path.startswith("/rest/v1/"):
            return None
        rest = u.path[len("/rest/v1/"):]
        table = rest.split("/")[0]
        return table, parse_qs(u.query, keep_blank_values=True)

    def _handle(self, method):
        r = self._route()
        length = int(self.headers.get("Content-Length") or 0)
        raw = self.rfile.read(length) if length else b""
        if not r:
            self._send(404, {"message": "not found"})
            return
        table, qs = r
        if os.environ.get("PGREST_VERBOSE"):
            sys.stderr.write("[pgrest] %s %s\n" % (method, self.path))
        payload = None
        if raw:
            try:
                payload = json.loads(raw.decode("utf-8"))
            except Exception:
                self._send(400, {"message": "invalid json"})
                return
        prefer = (self.headers.get("Prefer") or "").lower()
        minimal = "return=minimal" in prefer
        c = conn()
        try:
            with c.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
                if method == "GET":
                    rows = do_select(cur, table, qs)
                    self._send(200, rows)
                elif method == "POST":
                    rows = do_insert(cur, table, payload,
                                     ignore_conflicts=("resolution=ignore-duplicates" in prefer))
                    c.commit()
                    if minimal:
                        self._send(201, None, prefer_minimal=True)
                    else:
                        self._send(201, rows)
                elif method == "PATCH":
                    n = do_update(cur, table, qs, payload or {})
                    c.commit()
                    self._send(200, [] if minimal else [{"updated": n}])
                elif method == "DELETE":
                    n = do_delete(cur, table, qs)
                    c.commit()
                    self._send(200, [] if minimal else [{"deleted": n}])
                else:
                    self._send(405, {"message": "method not allowed"})
        except Exception as e:
            c.rollback()
            msg = str(e)
            code = 400
            if "duplicate key" in msg:
                code = 409
            if os.environ.get("PGREST_VERBOSE"):
                sys.stderr.write("[pgrest] ERROR %s %s -> %s\n" % (method, self.path, msg[:400]))
            self._send(code, {"message": msg, "code": getattr(e, "pgcode", None)})
        finally:
            c.close()

    def do_GET(self):
        self._handle("GET")

    def do_POST(self):
        self._handle("POST")

    def do_PATCH(self):
        self._handle("PATCH")

    def do_DELETE(self):
        self._handle("DELETE")


import os  # noqa: E402

if __name__ == "__main__":
    srv = ThreadingHTTPServer(("127.0.0.1", PORT), Handler)
    print("pgrest-lite listening on 127.0.0.1:%d" % PORT, flush=True)
    srv.serve_forever()
