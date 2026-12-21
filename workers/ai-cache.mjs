// =============================================================
// Cloudflare Workers 侧的 AI 结果缓存后端（ai-proxy 的第二级缓存）
//
// Netlify 版用 Blobs 存；Workers 版换成本地 Cache API：
//   - 零配置，不需要 KV/R2 命名空间，也不占 Workers 每日请求额度（不进 fetch 计数）
//   - 作用域是「单个 Cloudflare 数据中心」，比进程内 L1 大得多，弱于全局 KV，但对
//     「同一份材料重复解析/对照/出题」这类集中在同一时段同一地区的重复请求足够用
//   - 写入时自带 max-age（默认 7 天），并用 X-Ai-Ts 记录落库时间，过期即视为未命中
//
// 用法：模块加载时 installCacheBackend() 一次，ai-proxy 通过 globalThis.__AI_CACHE_BACKEND 取用。
// =============================================================

const ORIGIN = "https://ai-cache.creativelearner.internal/";
const DEFAULT_TTL_MS = 7 * 24 * 3600 * 1000;

function cacheOf() {
  if (typeof caches === "undefined") return null;
  const c = caches.default || caches;
  return c && typeof c.match === "function" ? c : null;
}

function reqOf(key) {
  return new Request(ORIGIN + encodeURIComponent(key), { method: "GET" });
}

export const cfCacheBackend = {
  name: "workers-cache-api",

  async get(key, ttlMs) {
    const c = cacheOf();
    if (!c) return null;
    try {
      const hit = await c.match(reqOf(key));
      if (!hit || !hit.ok) return null;
      const ts = Number(hit.headers.get("X-Ai-Ts") || 0);
      const ttl = Number(ttlMs) || DEFAULT_TTL_MS;
      if (!ts || Date.now() - ts > ttl) {
        if (typeof c.delete === "function") c.delete(reqOf(key)).catch(() => {});
        return null;
      }
      return await hit.text();
    } catch (e) {
      return null;
    }
  },

  put(key, body, ts) {
    const c = cacheOf();
    if (!c || !body) return;
    const t = Number(ts) || Date.now();
    const maxAge = Math.floor(DEFAULT_TTL_MS / 1000);
    try {
      // 异步落盘，不阻塞 SSE 回包
      c.put(reqOf(key), new Response(body, {
        status: 200,
        headers: {
          "Content-Type": "text/event-stream; charset=utf-8",
          "Cache-Control": "public, max-age=" + maxAge,
          "X-Ai-Ts": String(t)
        }
      })).catch(() => {});
    } catch (e) {
      /* 缓存失败不影响主流程 */
    }
  }
};

export function installCacheBackend() {
  globalThis.__AI_CACHE_BACKEND = cfCacheBackend;
  return cfCacheBackend.name;
}
