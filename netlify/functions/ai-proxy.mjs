// Netlify 服务端代理（serverless function，ESM 流式）
// 浏览器 → 本站 /api/ai-proxy → 大模型厂商
// API Key 只存放在 Netlify 环境变量，不进入前端代码、不暴露给访客。
//
// 厂商选择（一键切换，无需改前端/重新发版）：
//   环境变量 AI_PROVIDER = "siliconflow"（默认） | "zhipu" | "volcengine"
//   - siliconflow 硅基流动，Key 环境变量 SILICONFLOW_API_KEY，默认 GLM-4-9B-0414（免费档）
//   - zhipu      智谱，Key 环境变量 ZHIPU_API_KEY，默认 glm-4-plus（备选；后台设 AI_PROVIDER=zhipu 即切回）
//   - volcengine 火山方舟（豆包），Key 环境变量 ARK_API_KEY，默认 doubao-seed-2-1-lite（免费额度）
//
// 流式说明：上游以 stream:true 返回 SSE（text/event-stream），本函数把上游 ReadableStream
// 直接透传给浏览器，逐 token 下发，避免缓冲式等待期间边缘收不到字节而触发 Inactivity Timeout。

const DEFAULT_PROVIDER = "siliconflow";

const PROVIDERS = {
  zhipu: {
    url: "https://open.bigmodel.cn/api/paas/v4/chat/completions",
    envKey: "ZHIPU_API_KEY",
    defaultModel: "glm-4-plus",
    modelPrefix: "glm-"
  },
  siliconflow: {
    url: "https://api.siliconflow.cn/v1/chat/completions",
    envKey: "SILICONFLOW_API_KEY",
    defaultModel: "THUDM/GLM-4-9B-0414",
    modelPrefix: "/"
  },
  volcengine: {
    // 火山方舟（字节·豆包），OpenAI 兼容接口；免费额度走协作奖励计划资源包抵扣。
    url: "https://ark.cn-beijing.volces.com/api/v3/chat/completions",
    envKey: "ARK_API_KEY",
    defaultModel: "doubao-seed-2-1-lite-260915",
    modelPrefix: "doubao-"
  }
};

function json(status, obj) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" }
  });
}

// ───────────────────────────── 同源与限流（防盗刷额度） ─────────────────────────────
// ───────────────────────────── 档位（免费档 / 增强档） ─────────────────────────────
// 前端只传 tier="fast"|"smart"（默认 fast）；真正用哪个模型由服务端环境变量决定：
//   AI_MODEL_FAST  免费/低成本模型（默认取各厂商 defaultModel）
//   AI_MODEL_SMART 付费增强模型（例如 GLM-4.6、doubao-pro）；未配置时自动回落 fast，
//                  并在响应头 X-AI-Tier 标注 "fast(fallback)"，前端可据此提示"增强档未开通"。
const TIERS = { fast: "AI_MODEL_FAST", smart: "AI_MODEL_SMART" };

// 每日调用配额（按天内存计数）：防收费模型上线后被刷爆。0 或未设置＝不限。
const DAILY_ANON = Number(process.env.AI_DAILY_ANON || 60);
const DAILY_USER = Number(process.env.AI_DAILY_USER || 300);
const dailyBuckets = new Map();   // key -> { d:"2026-12-28", n:1 }

const RATE_WINDOW_MS = 60000;
const RATE_LIMIT_ANON = 12;      // 匿名访客每分钟 12 次（保留公开体验，阻断批量盗刷）
const RATE_LIMIT_USER = 60;      // 携带登录令牌每分钟 60 次
const rateBuckets = new Map();

function hashShort(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0;
  }
  return h.toString(16);
}
function rateKey(req) {
  const auth = String(req.headers.get("authorization") || "");
  if (/^Bearer\s+\S+/i.test(auth)) return "u:" + hashShort(auth);
  const ip = req.headers.get("cf-connecting-ip")
    || String(req.headers.get("x-forwarded-for") || "").split(",")[0].trim()
    || req.headers.get("x-nf-client-connection-ip")
    || "";
  return "ip:" + hashShort(ip || String(req.headers.get("user-agent") || ""));
}
function allowRate(req) {
  const key = rateKey(req);
  const limit = key.startsWith("u:") ? RATE_LIMIT_USER : RATE_LIMIT_ANON;
  const now = Date.now();
  const b = rateBuckets.get(key);
  if (!b || now - b.t > RATE_WINDOW_MS) {
    rateBuckets.set(key, { t: now, n: 1 });
    if (rateBuckets.size > 5000) {
      for (const [k, v] of rateBuckets) if (now - v.t > RATE_WINDOW_MS) rateBuckets.delete(k);
    }
    return true;
  }
  b.n += 1;
  return b.n <= limit;
}
function dayKey() {
  const d = new Date(Date.now() + 8 * 3600 * 1000);   // 按北京时间切日
  return d.toISOString().slice(0, 10);
}
function allowDaily(req) {
  const limit = rateKey(req).startsWith("u:") ? DAILY_USER : DAILY_ANON;
  if (!limit || limit <= 0) return { ok: true, used: 0, limit: 0 };
  const key = rateKey(req), today = dayKey();
  const b = dailyBuckets.get(key);
  const used = (b && b.d === today) ? b.n : 0;
  if (used >= limit) return { ok: false, used, limit };
  dailyBuckets.set(key, { d: today, n: used + 1 });
  if (dailyBuckets.size > 20000) {
    for (const [k, v] of dailyBuckets) if (v.d !== today) dailyBuckets.delete(k);
  }
  return { ok: true, used: used + 1, limit };
}

function sameOrigin(req) {
  const host = String(req.headers.get("host") || "");
  let origin = String(req.headers.get("origin") || "");
  if (!origin) {
    const ref = String(req.headers.get("referer") || "");
    if (ref) { try { origin = new URL(ref).origin; } catch (e) { return false; } }
  }
  if (!origin) return true;   // 无浏览器来源头（非浏览器客户端）交由限流控制
  try {
    const h = new URL(origin).host;
    return !host || h === host;
  } catch (e) { return false; }
}


// ───────────────────────────── 结果缓存（省额度） ─────────────────────────────
// 目的：同一份材料重复"解析/对照/出题"时不再调用上游模型，直接回放上次的 SSE。
// 存储：优先 Netlify Blobs（同站点内置，无需额外账号）；不可用时自动降级为仅进程内缓存。
// 开关：请求体 cache:false 可绕过缓存；temperature 固定 0.4，故同输入即同结果，语义安全。
const CACHE_STORE = "ai-cache";
const CACHE_TTL_MS = 7 * 24 * 3600 * 1000;   // 7 天
const CACHE_MAX_CHARS = 400000;
// 单次输出上限：免费档模型对 max_tokens 大值会直接 429，这里统一夹紧
const TOKEN_CAP = Number(process.env.AI_MAX_TOKENS_CAP || 1200);
const L1_MAX = 40;                            // 进程内一级缓存条数
const l1 = new Map();

// 用变量形式做 import()，避免打包到 Cloudflare Workers 时被静态解析（那边没有这个包）；
// 运行期 Netlify 上正常拿到 Blobs，Workers 上抛错 → 走上面的 __AI_CACHE_BACKEND。
const BLOBS_SPEC = "@netlify/blobs";
let storePromise;
function getStore() {
  if (!storePromise) {
    storePromise = import(BLOBS_SPEC)
      .then(m => m.getStore(CACHE_STORE))
      .catch(() => null);
  }
  return storePromise;
}

function l1Set(key, body, t) {
  l1.set(key, { body, t });
  if (l1.size > L1_MAX) l1.delete(l1.keys().next().value);
}

function cacheKey(parts) {
  // 轻量哈希：FNV-1a 32 位 + 长度，避免引入 crypto 依赖，键冲突概率对缓存场景足够低
  const str = JSON.stringify(parts);
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0;
  }
  return "k" + h.toString(16) + "-" + str.length;
}

async function cacheGet(key) {
  const hit = l1.get(key);
  if (hit && Date.now() - hit.t < CACHE_TTL_MS) return hit.body;

  // 外部后端（Cloudflare Workers 用 Cache API，见 workers/ai-cache.mjs）
  const backend = globalThis.__AI_CACHE_BACKEND;
  if (backend && typeof backend.get === "function") {
    try {
      const body = await backend.get(key, CACHE_TTL_MS);
      if (body) l1Set(key, body, Date.now());
      return body || null;
    } catch (e) {
      return null;
    }
  }

  const store = await getStore();
  if (!store) return null;
  try {
    const r = await store.getWithMetadata(key);
    if (!r || !r.data) return null;
    const t = Number((r.metadata && r.metadata.t) || 0);
    if (!t || Date.now() - t > CACHE_TTL_MS) { store.delete(key).catch(() => {}); return null; }
    l1Set(key, r.data, t);
    return r.data;
  } catch (e) {
    return null;
  }
}

function cachePut(key, body) {
  if (!body || body.length > CACHE_MAX_CHARS) return;
  const t = Date.now();
  l1Set(key, body, t);

  const backend = globalThis.__AI_CACHE_BACKEND;
  if (backend && typeof backend.put === "function") {
    try { backend.put(key, body, t); } catch (e) { /* 缓存失败不影响主流程 */ }
    return;
  }

  getStore().then(store => {
    if (store) store.set(key, body, { metadata: { t } }).catch(() => {});
  }).catch(() => {});
}

function sseResponse(body, cacheState, meta) {
  const h = {
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache, no-transform",
    "X-Accel-Buffering": "no",
    "X-AI-Cache": cacheState
  };
  if (meta) {
    if (meta.provider) h["X-AI-Provider"] = meta.provider;
    if (meta.model) h["X-AI-Model"] = encodeURIComponent(meta.model);
    if (meta.tier) h["X-AI-Tier"] = meta.tier;
  }
  return new Response(body, { headers: h });
}

export default async (req) => {
  // 管理端状态查询：只回公开元信息（厂商、档位、模型名、今日配额用量），绝不回密钥
  if (req.method === "GET") {
    const url = new URL(req.url);
    if (url.searchParams.get("status") === "1") {
      const pn = process.env.AI_PROVIDER || DEFAULT_PROVIDER;
      const pv = PROVIDERS[pn] || PROVIDERS[DEFAULT_PROVIDER];
      const hasKey = !!process.env[pv.envKey];
      const q = allowDaily(req);
      return json(200, {
        provider: pn,
        providerLabel: pn === "volcengine" ? "火山方舟（豆包）" : pn === "zhipu" ? "智谱 GLM" : "硅基流动",
        hasKey,
        tier: {
          fast: process.env.AI_MODEL_FAST || pv.defaultModel,
          smart: process.env.AI_MODEL_SMART || "",
          smartReady: !!process.env.AI_MODEL_SMART
        },
        quota: { used: q.used, limit: q.limit, day: dayKey() },
        cache: { store: CACHE_STORE, ttlDays: Math.round(CACHE_TTL_MS / 86400000) }
      });
    }
    return json(405, { error: "仅支持 POST 请求" });
  }
  if (!sameOrigin(req)) {
    return json(403, { error: "仅本站页面可调用 AI 服务" });
  }
  if (!allowRate(req)) {
    return json(429, { error: "请求过于频繁，请稍后再试", code: "AI_RATE" });
  }
  const quota = allowDaily(req);
  if (!quota.ok) {
    return json(429, {
      error: "今日 AI 调用额度已用完（" + quota.used + "/" + quota.limit + "），明天自动恢复；可先手动批阅",
      code: "AI_QUOTA"
    });
  }

  let payload = {};
  try {
    payload = await req.json();
  } catch (e) {
    return json(400, { error: "请求体不是合法 JSON" });
  }

  const explicitProvider = payload.provider || process.env.AI_PROVIDER;
  const providerName = explicitProvider || DEFAULT_PROVIDER;
  let provider = PROVIDERS[providerName] || PROVIDERS[DEFAULT_PROVIDER];
  let key = process.env[provider.envKey];
  // 容错：未显式指定厂商时，若当前厂商密钥缺失，自动回退到智谱兜底，避免部署空窗 500。
  if (!key && !explicitProvider && process.env[PROVIDERS.zhipu.envKey]) {
    provider = PROVIDERS.zhipu;
    key = process.env[PROVIDERS.zhipu.envKey];
  }
  if (!key) {
    return json(500, { error: `服务端尚未配置 ${provider.envKey} 环境变量` });
  }

  // 档位：fast（默认，免费/低成本）| smart（付费增强，未配置时回落 fast 并在头里标注）
  const wantTier = String(payload.tier || "fast").toLowerCase() === "smart" ? "smart" : "fast";
  const tierModel = wantTier === "smart" ? process.env.AI_MODEL_SMART : process.env.AI_MODEL_FAST;
  const tierFallback = wantTier === "smart" && !tierModel;

  // 前端传来的 model 若不属于当前厂商（例如切到硅基后仍带智谱模型名），回退到当前厂商默认模型。
  const incomingModel = payload.model || "";
  let model = tierModel
    || (incomingModel && incomingModel.includes(provider.modelPrefix) ? incomingModel : provider.defaultModel);
  const tierHeader = tierFallback ? "fast(fallback)" : wantTier;

  // A-18：上游限流自动降级链——主模型被限流/不可用时，按序试备选模型，避免整站 AI 一起不可用。
  const modelChain = [model];
  // 备选顺序：环境变量指定 → 厂商默认 → 内置免费备胎（长输入/限流时自动切换，避免整站 AI 不可用）
  [process.env.AI_MODEL_FALLBACK, provider.defaultModel].forEach(function (m) {
    if (m && modelChain.indexOf(m) < 0) modelChain.push(m);
  });
  if (providerName === "siliconflow") {
    // 备胎优先选「非推理」模型：推理模型会先吐大段思考，拖慢响应且挤占 token
    ["Qwen/Qwen2.5-7B-Instruct", "Qwen/Qwen2.5-14B-Instruct"].forEach(function (m) {
      if (modelChain.indexOf(m) < 0) modelChain.push(m);
    });
  }

  // —— 命中缓存则直接回放，零上游调用、零算力消耗 ——
  const useCache = payload.cache !== false;
  const cKey = useCache
    ? cacheKey([providerName, model, payload.messages || [], payload.maxTokens || 4000, payload.forceJson !== false])
    : "";
  if (useCache) {
    const cached = await cacheGet(cKey);
    if (cached) return sseResponse(cached, "hit", { provider: providerName, model, tier: tierHeader });
  }

  let ctrl = new AbortController();
  let timer = setTimeout(() => ctrl.abort(), 50000);
  let upstream = null;
  let lastBusy = false;
  let lastErrMsg = "";
  let lastStatus = 0;

  async function callOnce(modelName) {
    ctrl = new AbortController();
    timer = setTimeout(() => ctrl.abort(), 50000);
    try {
      return await fetch(provider.url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + key
        },
        signal: ctrl.signal,
        body: JSON.stringify({
          model: modelName,
          messages: payload.messages || [],
          temperature: 0.4,
          // 免费档模型对大输出会直接限流：统一夹紧上限（可用 AI_MAX_TOKENS_CAP 调整）
          max_tokens: Math.min(Number(payload.maxTokens) || 4000, TOKEN_CAP),
          stream: true,
          // Qwen3 这类推理模型默认会先输出大段思考，评阅场景统一关闭以提速
          ...(/qwen3/i.test(modelName) ? { enable_thinking: false } : {}),
          ...(payload.forceJson === false ? {} : { response_format: { type: "json_object" } })
        })
      });
    } catch (e) {
      return null;
    }
  }

  for (const cand of modelChain) {
    const r = await callOnce(cand);
    if (!r) {
      clearTimeout(timer);
      lastErrMsg = "网络或超时";
      continue;
    }
    if (r.ok) { upstream = r; model = cand; break; }
    const body = await r.json().catch(() => ({}));
    clearTimeout(timer);
    lastStatus = r.status;
    lastErrMsg = (body && (body.error?.message || body.message)) || "";
    lastBusy = r.status === 429 || /RPM|rate.?limit|too many|concurren/i.test(lastErrMsg);
    // 可换候选的情形：限流、服务端错误、以及"该模型不支持长输入/不支持 json_object/模型名无效"这类 400
    const modelUnfit = r.status === 400 && /json|response_format|model|token|length|context/i.test(lastErrMsg);
    if (!(lastBusy || r.status >= 500 || modelUnfit)) {
      const hint401 = (r.status === 402 || r.status === 403)
        ? "上游额度不足或密钥失效，可稍后再试或手动批阅"
        : "上游模型返回错误";
      return json(r.status === 402 ? 429 : r.status, {
        error: lastErrMsg || hint401,
        code: "AI_UPSTREAM",
        upstreamStatus: r.status
      });
    }
  }

  if (!upstream) {
    // 链中只要有模型被限流，就按"繁忙"返回（这类才是用户真正需要等待的情形）
    if (/disabled|not.?found|invalid model/i.test(lastErrMsg)) lastBusy = lastBusy || false;
    return new Response(JSON.stringify({
      error: lastBusy
        ? "AI 服务繁忙（上游限流），请 30 秒后再试；可先用规则自检或手动方式"
        : ("AI 服务暂时不可用" + (lastErrMsg ? "：" + lastErrMsg : "") + "，可先用规则自检或手动方式"),
      code: lastBusy ? "AI_BUSY" : "AI_UNAVAILABLE",
      upstreamStatus: lastStatus || 0,
      tried: modelChain
    }), {
      status: lastStatus || 503,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        ...(lastBusy ? { "Retry-After": "30" } : {})
      }
    });
  }

  // 兜底：理论上到不了这里（上面的循环已覆盖错误分支）
  // 选中的模型可能与初始候选不同（降级链），缓存键按实际模型重算，避免不同模型的结果串味
  const finalKey = useCache
    ? cacheKey([providerName, model, payload.messages || [], payload.maxTokens || 4000, payload.forceJson !== false])
    : "";

  // 正常：逐字节流式透传上游 SSE；同时把全文攒下来写入缓存，供下次直接回放。
  let acc = "";
  const tap = new TransformStream({
    transform(chunk, controller) {
      controller.enqueue(chunk);
      if (useCache && acc.length <= CACHE_MAX_CHARS) {
        try { acc += new TextDecoder().decode(chunk, { stream: true }); } catch (e) { acc = ""; }
      }
    },
    flush() {
      clearTimeout(timer);
      if (useCache && acc) cachePut(finalKey, acc);
    }
  });

  return new Response(upstream.body.pipeThrough(tap), {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
      "X-AI-Cache": useCache ? "miss" : "off",
      "X-AI-Provider": providerName,
      "X-AI-Model": encodeURIComponent(model),
      "X-AI-Tier": tierHeader
    }
  });
};
