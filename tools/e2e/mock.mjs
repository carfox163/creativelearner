// 本地 mock：模拟 PostgREST（share_experiences / share_votes）与站内 /api/ai-proxy
import http from "node:http";

export const state = {
  tables: {
    share_experiences: [],
    share_votes: []
  },
  failTable: new Set(),   // 模拟「表不存在」→ PGRST205
  aiOk: true,
  aiResponse: null
};

let nextId = 1;

function err(code, message, status) {
  return { code, message, details: null, hint: null };
}

function eqFilter(rows, url) {
  let out = rows;
  for (const [k, v] of url.searchParams.entries()) {
    if (!v.startsWith("eq.")) continue;
    const want = decodeURIComponent(v.slice(3));
    out = out.filter((r) => String(r[k]) === want);
  }
  return out;
}

function send(res, status, body, headers) {
  const h = Object.assign({ "Content-Type": "application/json; charset=utf-8" }, headers || {});
  const text = typeof body === "string" ? body : JSON.stringify(body);
  res.writeHead(status, h);
  res.end(text);
}

export function start(port) {
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, "http://127.0.0.1");
    const path = url.pathname;

    // ---------- mock ai-proxy（SSE）----------
    if (path === "/api/ai-proxy") {
      if (!state.aiOk) { send(res, 500, { error: "mock ai 失败" }); return; }
      const chunks = [];
      for await (const c of req) chunks.push(c);
      let payload = null;
      try { payload = JSON.parse(Buffer.concat(chunks).toString("utf8")); } catch (e) { /* ignore */ }
      const reply = state.aiResponse || {
        action: "merge",
        target: "scan",
        title: "扫描分辨率的实战取值",
        html: '<div class="callout tip"><b>扫描分辨率的实战取值</b><br>现场按 300dpi 扫描即可，200dpi 会漏字。</div>',
        conflicts: [{ chapter: "扫描与识别", detail: "手册《扫描与识别》写的是 200dpi，这条经验写的是 300dpi" }],
        quality_score: 8,
        quality_note: "含具体参数与操作路径"
      };
      const full = JSON.stringify(reply);
      const parts = [];
      for (let i = 0; i < full.length; i += 40) parts.push(full.slice(i, i + 40));
      res.writeHead(200, { "Content-Type": "text/event-stream; charset=utf-8" });
      for (const p of parts) {
        res.write("data: " + JSON.stringify({ choices: [{ delta: { content: p } }] }) + "\n\n");
      }
      res.write("data: [DONE]\n\n");
      res.end();
      return;
    }

    // ---------- mock PostgREST ----------
    if (path.startsWith("/rest/v1/")) {
      const table = path.slice("/rest/v1/".length).split("/")[0];
      if (!state.tables[table]) { send(res, 404, err("PGRST205", "Could not find the table 'public." + table + "' in the schema cache", 404)); return; }
      if (state.failTable.has(table)) { send(res, 404, err("PGRST205", "Could not find the table 'public." + table + "' in the schema cache", 404)); return; }

      const rows = state.tables[table];

      if (req.method === "GET") {
        let out = eqFilter(rows.slice(), url);
        const order = url.searchParams.get("order");
        if (order) {
          const parts = order.split(",").map((s) => s.trim()).filter(Boolean);
          out.sort((a, b) => {
            for (const p of parts) {
              const desc = p.endsWith(".desc");
              const col = desc ? p.slice(0, -5) : p;
              const av = a[col], bv = b[col];
              if (av === bv) continue;
              const r = av > bv ? 1 : -1;
              return desc ? -r : r;
            }
            return 0;
          });
        }
        const limit = Number(url.searchParams.get("limit"));
        if (limit) out = out.slice(0, limit);
        send(res, 200, out);
        return;
      }

      if (req.method === "POST") {
        const chunks = [];
        for await (const c of req) chunks.push(c);
        let body = {};
        try { body = JSON.parse(Buffer.concat(chunks).toString("utf8")); } catch (e) { send(res, 400, err("22P02", "invalid json", 400)); return; }
        if (table === "share_votes") {
          const dup = rows.find((r) => String(r.share_id) === String(body.share_id) && r.ip_hash === body.ip_hash);
          if (dup) { send(res, 409, err("23505", "duplicate key value violates unique constraint", 409)); return; }
        }
        const now = new Date().toISOString();
        const rec = Object.assign({
          id: nextId++,
          title: "", content: "", guest_name: "", topic: "其他", contact: null,
          ip_hash: "", status: "approved",
          chapter_ref: "", chapter_title: "", vote_up: 0, quality_score: 0, quality_note: "",
          adopted: false, adopted_at: null, conflict_flag: false, conflict_note: "",
          draft_action: "", draft_title: "", draft_html: "", draft_target: "",
          created_at: now
        }, body);
        rows.push(rec);
        send(res, 201, [rec], { Prefer: "return=representation" });
        return;
      }

      if (req.method === "PATCH") {
        const chunks = [];
        for await (const c of req) chunks.push(c);
        let body = {};
        try { body = JSON.parse(Buffer.concat(chunks).toString("utf8")); } catch (e) { send(res, 400, err("22P02", "invalid json", 400)); return; }
        const hit = eqFilter(rows.slice(), url);
        for (const r of hit) Object.assign(r, body);
        send(res, 200, hit, { Prefer: "return=representation" });
        return;
      }

      if (req.method === "DELETE") {
        const hit = eqFilter(rows.slice(), url);
        for (const r of hit) { const i = rows.indexOf(r); rows.splice(i, 1); }
        send(res, 200, []);
        return;
      }

      send(res, 405, err("42601", "method not allowed", 405));
      return;
    }

    send(res, 404, { message: "not found", path });
  });

  return new Promise((resolve) => server.listen(port, "127.0.0.1", () => resolve(server)));
}
