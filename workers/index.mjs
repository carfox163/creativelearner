// =============================================================
// Cloudflare Workers 入口：静态站点 + /api/* 服务端函数，同一个 Worker 里跑
//
// 分工：
//   - 命中静态文件（/、/app/**、/assets/**、题库 JSON…）→ Cloudflare 直接回，免费且不限量，
//     请求根本不进 Worker 脚本（不消耗 10 万次/天的 Workers 额度）
//   - 未命中静态文件且路径是 /api/<name> → 交给原 Netlify 函数处理（同一份源码，两边共用）
//   - 其余 → 回退给静态资源，交给 not_found_handling 决定 404
//
// 兼容性要点：
//   1) 原函数都是标准 (Request) => Response，只读 process.env，开 nodejs_compat 后
//      Cloudflare 会把绑定（含加密变量）填进 process.env；这里再兜一层 Object.assign。
//   2) 函数模块用动态 import 且**字面量路径**（打包器要能静态解析，否则运行期找不到模块），
//      首次命中才加载执行，保证 process.env 已填充后再跑模块顶层常量。
//   3) ai-proxy 的 Blobs 缓存换成 Workers Cache API（见 workers/ai-cache.mjs）。
// =============================================================

import { installCacheBackend } from "./ai-cache.mjs";

installCacheBackend();

// 键必须与 netlify.toml 里的 /api/<name> 重写一致；值是字面量动态 import
const LOADERS = {
  "ai-proxy": () => import("../netlify/functions/ai-proxy.mjs"),
  "board-public": () => import("../netlify/functions/board-public.mjs"),
  "board-admin": () => import("../netlify/functions/board-admin.mjs"),
  "users-signup": () => import("../netlify/functions/users-signup.mjs"),
  "users-admin": () => import("../netlify/functions/users-admin.mjs"),
  "class-public": () => import("../netlify/functions/class-public.mjs"),
  "homework": () => import("../netlify/functions/homework.mjs"),
  "messages": () => import("../netlify/functions/messages.mjs"),
  "classroom": () => import("../netlify/functions/classroom.mjs"),
  "tts-warm": () => import("../netlify/functions/tts-warm.mjs"),
  "papers-public": () => import("../netlify/functions/papers-public.mjs"),
  "papers-admin": () => import("../netlify/functions/papers-admin.mjs"),
  "papers-submit": () => import("../netlify/functions/papers-submit.mjs"),
  "papers-fetch": () => import("../netlify/functions/papers-fetch.mjs"),
  // WorkBuddy 优化：与 netlify.toml 的 13 条 /api/* 重写对齐，补齐金考帮三条映射
  "shares-public": () => import("../netlify/functions/shares-public.mjs"),
  "shares-admin": () => import("../netlify/functions/shares-admin.mjs"),
  "qq-sync": () => import("../netlify/functions/qq-sync.mjs"),
  // A-18：题库一览门禁接口
  "qb-admin": () => import("../netlify/functions/qb-admin.mjs"),
  // v2.16–v2.30 新增：规则速评 / 给分通道状态 / 学生复盘状态同步
  // （漏登记时这两个平台都会回「未知接口」，本地 devsrv 直接按文件名映射所以看不出来）
  "ai-suggest": () => import("../netlify/functions/ai-suggest.mjs"),
  "ai-status": () => import("../netlify/functions/ai-status.mjs"),
  "review-state": () => import("../netlify/functions/review-state.mjs"),
  // 存量漏登记：写作页「生成一套」与教师端出题统计一直调 /api/awts-ai-bank，线上此前 404
  "awts-ai-bank": () => import("../netlify/functions/awts-ai-bank.mjs")
};

const FUNCTIONS = Object.keys(LOADERS);

function json(status, obj) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}

// 诊断用：只报「有没有配」，绝不回显密钥内容
// 别名组：同一个值在不同平台用过不同变量名（Netlify 用 SUPABASE_SECRET_KEY，
// Cloudflare 早期配的是 SUPABASE_SERVICE_ROLE_KEY），函数侧已全部兼容，
// 健康检查这里也按「任一存在即算已配」判断，避免误报没配。
const SECRET_ALIASES = {
  SUPABASE_SECRET_KEY: ["SUPABASE_SECRET_KEY", "SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_SERVICE_KEY"]
};

const SECRET_KEYS = [
  "SUPABASE_URL",
  "SUPABASE_SECRET_KEY",
  "ADMIN_PASS",
  "AI_PROVIDER",
  "SILICONFLOW_API_KEY",
  "ZHIPU_API_KEY",
  "ARK_API_KEY",
  "TTS_STUDIO_BASE",
  "TTS_STUDIO_SHARECODE"
];

// ---- 缺 Supabase 密钥时的兜底：转投主站（Netlify）同一份接口 ----
// Cloudflare 侧若只有 SUPABASE_URL、没有 service_role，需要读库的接口会整片 500
// （论文目录、留言板、班级、账号这些都读 Supabase）。主站 Netlify 环境变量是全的，
// 所以这里反向代理过去，页面先能用；等 Cloudflare 后台补上 SUPABASE_SECRET_KEY，
// 兜底自动失效，重新走本 Worker 内的函数，不需要再改代码。
const UPSTREAM_API = "https://creativelearner.org";
const SUPABASE_FUNCS = new Set([
  "board-public",
  "board-admin",
  "users-signup",
  "users-admin",
  "classroom",
  "papers-public",
  "papers-admin",
  "papers-submit",
  "shares-public",
  "shares-admin",
  "qq-sync"
]);

function hasSupabaseKey(env) {
  return !!(env && (env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_SERVICE_KEY));
}

async function proxyToUpstream(req, url, name) {
  const target = UPSTREAM_API + "/api/" + name + (url.search || "");
  const headers = new Headers(req.headers);
  headers.delete("host");
  const init = { method: req.method, headers, redirect: "manual" };
  if (req.method !== "GET" && req.method !== "HEAD") {
    init.body = await req.arrayBuffer();
  }
  let resp;
  try {
    resp = await fetch(target, init);
  } catch (e) {
    return json(502, {
      error: "主站接口不可达（Cloudflare 侧未配置 Supabase 密钥，兜底代理失败）",
      detail: (e && e.message) ? e.message : String(e)
    });
  }
  const out = new Headers(resp.headers);
  out.set("Cache-Control", "no-store");
  out.set("x-cl-api-via", "netlify-fallback");
  return new Response(resp.body, { status: resp.status, headers: out });
}

function applyEnvShim(env) {
  // process.env 垫片（nodejs_compat 已自动填充，这里只是兜底，值相同则无副作用）
  // 只搬字符串型绑定，避免把 ASSETS 之类的绑定对象塞进 process.env
  try {
    if (typeof process !== "undefined" && process.env && env) {
      for (const k of Object.keys(env)) {
        const v = env[k];
        if (typeof v === "string") process.env[k] = v;
      }
    }
  } catch (e) { /* 忽略 */ }
}

export default {
  // 每日定时：作业/考试截止前 24 小时给未交学生发站内私信（wrangler.jsonc triggers.crons）
  async scheduled(event, env, ctx) {
    applyEnvShim(env);
    const secret = env && (env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_SERVICE_KEY);
    if (!secret) { console.log("[cron] 缺少 Supabase 服务端密钥，跳过截止提醒"); return; }
    const load = LOADERS["homework"];
    if (!load) { console.log("[cron] homework 函数未注册"); return; }
    try {
      const mod = await load();
      const handler = mod.default || mod.handler;
      const req = new Request("https://creativelearner.internal/api/homework?action=remind-tick", {
        method: "POST",
        headers: { "content-type": "application/json", "x-cl-cron-key": secret },
        body: "{}"
      });
      const res = await handler(req, { env: env, waitUntil: (ctx && ctx.waitUntil) ? ctx.waitUntil.bind(ctx) : function (p) { return p; } });
      const d = await res.json().catch(function () { return {}; });
      console.log("[cron] 截止提醒：" + JSON.stringify(d));
    } catch (e) {
      console.log("[cron] 截止提醒失败：" + ((e && e.message) || String(e)));
    }
  },

  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    applyEnvShim(env);

    const m = url.pathname.match(/^\/api\/([a-z0-9_-]+)\/?$/i);
    if (m) {
      const name = m[1].toLowerCase();

      if (name === "__health") {
        const configured = {};
        for (const k of SECRET_KEYS) {
          const names = SECRET_ALIASES[k] || [k];
          configured[k] = names.some((n) => !!(env && env[n]));
        }
        return json(200, {
          ok: true,
          runtime: "cloudflare-workers",
          rev: "20261227-alias",
          functions: FUNCTIONS,
          cache: "workers-cache-api",
          supabaseFallback: !hasSupabaseKey(env),
          configured,
          // 只报「这几个常见命名有没有配」，绝不回显值，方便定位换平台后的变量名不一致
          candidates: {
            SUPABASE_SECRET_KEY: !!(env && env.SUPABASE_SECRET_KEY),
            SUPABASE_SERVICE_ROLE_KEY: !!(env && env.SUPABASE_SERVICE_ROLE_KEY),
            SUPABASE_SERVICE_KEY: !!(env && env.SUPABASE_SERVICE_KEY),
            SB_SECRET_KEY: !!(env && env.SB_SECRET_KEY),
            ADMIN_PASS: !!(env && env.ADMIN_PASS),
            ADMIN_PASSWORD: !!(env && env.ADMIN_PASSWORD)
          }
        });
      }

      const load = LOADERS[name];
      if (!load) return json(404, { error: "未知接口：" + name, available: FUNCTIONS });

      // 需要读库但本 Worker 没有 Supabase 密钥 → 转投主站同一份接口（见 proxyToUpstream）
      if (SUPABASE_FUNCS.has(name) && !hasSupabaseKey(env)) {
        return proxyToUpstream(req, url, name);
      }

      try {
        const mod = await load();
        const handler = mod.default || mod.handler;
        if (typeof handler !== "function") return json(500, { error: "接口未导出 default handler：" + name });
        const extra = { env, waitUntil: (ctx && ctx.waitUntil) ? ctx.waitUntil.bind(ctx) : (p) => p };
        return await handler(req, extra);
      } catch (e) {
        const msg = (e && e.message) ? e.message : String(e);
        return json(500, { error: "接口执行失败：" + name, detail: msg });
      }
    }

    // 非 /api：交回静态资源（正常情况下静态命中不会走到这里）
    if (env && env.ASSETS && typeof env.ASSETS.fetch === "function") {
      return env.ASSETS.fetch(req);
    }
    return json(404, { error: "Not Found" });
  }
};
