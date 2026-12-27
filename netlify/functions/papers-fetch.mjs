// 投稿辅助：抓取外部文章正文，供前端填入稿件框预览
export const config = { path: "/api/papers-fetch" };

const json = (status, obj) =>
  new Response(JSON.stringify(obj), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });

function stripHtml(html) {
  let t = String(html || "");
  t = t.replace(/<script[\s\S]*?<\/script>/gi, " ")
       .replace(/<style[\s\S]*?<\/style>/gi, " ")
       .replace(/<!--[\s\S]*?-->/g, " ");
  t = t.replace(/<(br|\/p|\/div|\/li|\/h[1-6]|\/tr)[^>]*>/gi, "\n");
  t = t.replace(/<[^>]+>/g, " ");
  t = t.replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
       .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&ldquo;|&rdquo;/g, '"');
  t = t.replace(/[ \t\u00a0]+/g, " ").replace(/\n{2,}/g, "\n").trim();
  return t;
}

export default async (req) => {
  if (req.method !== "GET" && req.method !== "POST") return json(405, { error: "仅支持 GET / POST" });
  let target = "";
  if (req.method === "GET") {
    target = new URL(req.url).searchParams.get("url") || "";
  } else {
    let body = {};
    try { body = await req.json(); } catch (e) { return json(400, { error: "请求体不是合法 JSON" }); }
    target = String(body.url || "");
  }
  target = target.trim().slice(0, 500);
  if (!/^https?:\/\//i.test(target)) return json(400, { error: "请填写以 http(s):// 开头的链接" });

  let parsed;
  try { parsed = new URL(target); } catch (e) { return json(400, { error: "链接格式不正确" }); }
  // 基本 SSRF 防护：拒内网 / 本机地址
  const host = (parsed.hostname || "").toLowerCase();
  if (/^(localhost|127\.|0\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host) || /\.local$/.test(host) || host.endsWith(".internal")) {
    return json(400, { error: "不支持抓取内网地址" });
  }

  try {
    const up = await fetch(parsed.toString(), {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
        "Accept": "text/html,application/xhtml+xml,*/*"
      },
      redirect: "follow"
    });
    if (!up.ok) {
      return json(200, { ok: false, error: "对方站点返回 " + up.status + "，请手动复制正文投稿", url: parsed.toString() });
    }
    const ct = up.headers.get("content-type") || "";
    const raw = (await up.text()).slice(0, 500000);
    if (!/html|text|json/i.test(ct)) {
      return json(200, { ok: false, error: "这个链接不是网页（可能是文件下载），请手动粘贴正文", url: parsed.toString() });
    }
    let title = "";
    const mt = raw.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    if (mt) title = stripHtml(mt[1]).slice(0, 120);

    let text = "";
    const cands = [
      /<article[^>]*>([\s\S]*?)<\/article>/i,
      /<div[^>]+class="[^"]*(article|content|doc-content|post-body|rich-text)[^"]*"[^>]*>([\s\S]*?)<\/div>/i
    ];
    for (const re of cands) {
      const m = raw.match(re);
      if (m) {
        const piece = stripHtml(m[m.length - 1] || "");
        if (piece.length > text.length) text = piece;
      }
    }
    if (text.length < 120) text = stripHtml(raw);
    text = text.slice(0, 120000);

    if (text.length < 30) {
      return json(200, { ok: false, error: "没能从该链接读到正文（可能需要登录），请手动粘贴", url: parsed.toString(), title });
    }
    return json(200, { ok: true, url: parsed.toString(), title, text, length: text.length });
  } catch (e) {
    return json(200, { ok: false, error: "抓取失败：" + ((e && e.message) || "网络异常") + "，请手动粘贴正文", url: parsed.toString() });
  }
};
