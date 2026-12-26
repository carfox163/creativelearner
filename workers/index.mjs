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
  "classroom": () => import("../netlify/functions/classroom.mjs"),
  "tts-warm": () => import("../netlify/functions/tts-warm.mjs"),
  "papers-public": () => import("../netlify/functions/papers-public.mjs"),
  "papers-admin": () => import("../netlify/functions/papers-admin.mjs"),
  "papers-submit": () => import("../netlify/functions/papers-submit.mjs"),
  // WorkBuddy 优化：与 netlify.toml 的 13 条 /api/* 重写对齐，补齐金考帮三条映射
  "shares-public": () => import("../netlify/functions/shares-public.mjs"),
  "shares-admin": () => import("../netlify/functions/shares-admin.mjs"),
  "qq-sync": () => import("../netlify/functions/qq-sync.mjs")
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

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);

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
