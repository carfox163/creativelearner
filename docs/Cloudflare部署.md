# Cloudflare Workers 部署（静态站 + /api 函数同源）

> 定位：Netlify 免费额度（300 credits/月，1 次生产部署 = 15 credits）之外的**零额度托管通道**。
> Cloudflare Workers 免费版：**静态资源请求免费且不限次数**，带宽也免费；
> 只有真正执行 Worker 脚本的请求（本站就是 `/api/*`）才计入 10 万次/天。

## 1. 仓库里已固化的东西

| 文件 | 作用 |
| --- | --- |
| `wrangler.jsonc` | Worker 名 `creativelearner`、入口 `workers/index.mjs`、静态资源目录 `.`、`nodejs_compat`、目录索引行为 |
| `workers/index.mjs` | 路由：`/api/<name>` → 原 `netlify/functions/<name>.mjs`，其余交回静态资源 |
| `workers/ai-cache.mjs` | ai-proxy 的第二级缓存，换成 Workers Cache API（不需要 KV/R2） |
| `.assetsignore` | 只发布站点内容：`docs/ tools/ netlify/ workers/ supabase/ release.json README.md` 等一律不发 |

以前 wrangler 在构建容器里**自动脚手架**生成配置（日志里 `? Proceed with setup? → fallback yes`，还顺手改了 `.gitignore`/`.assetsignore`），
配置不可复现、还会把整个仓库暴露成静态文件。现在改成仓库里写死。

## 2. 必须在 Cloudflare 控制台做的一次性配置

### 2.1 环境变量（Workers → creativelearner → Settings → Variables and Secrets）

加密变量（Secret）：

- `SUPABASE_URL`
- `SUPABASE_SECRET_KEY`（service_role，只给服务端）
- `ADMIN_PASS`（后台口令）
- `SILICONFLOW_API_KEY`（默认厂商）/ `ZHIPU_API_KEY` / `ARK_API_KEY`（按需）
- `TTS_STUDIO_BASE`、`TTS_STUDIO_SHARECODE`（配音坊唤醒用）

普通变量：`AI_PROVIDER`（`siliconflow` 默认，可选 `zhipu` / `volcengine`）

配置完访问 `https://<域名>/api/__health` 自检，返回体里的 `configured` 全是 `true` 即到位（只报有没有配，不回显值）。


> **2026-12-27 变量已补齐（终态）**：Worker 生产环境现有 **8 条绑定**：`ADMIN_PASS`、`AI_PROVIDER`、`ARK_API_KEY`、
> `SILICONFLOW_API_KEY`、`SUPABASE_SECRET_KEY`、`SUPABASE_URL`、`TTS_STUDIO_BASE`、`TTS_STUDIO_SHARECODE`。
> `/api/__health` 的 `configured` 全部为 `true`、`supabaseFallback=false`。补齐方式已改为 Cloudflare API
> （`PUT /accounts/{account_id}/workers/scripts/creativelearner/secrets`，令牌要有 Workers Scripts 编辑权；
> `secrets-bulk` 对只读令牌返回 10405，单条 PUT 可用）。

#### 2.1.1 现状（2026-12-27 复测，重要）

`https://creativelearner.dpdns.org/api/__health` 实测只有 `SUPABASE_URL / AI_PROVIDER / SILICONFLOW_API_KEY / ZHIPU_API_KEY` 为 `true`，
**`SUPABASE_SECRET_KEY`（service_role）与 `ADMIN_PASS` 在 Worker 侧并未配置**（早期记录写的 `SUPABASE_SERVICE_ROLE_KEY` 也不存在）。

> **2026-12-27 已补齐（本段保留历史，供以后排查对照）**：Cloudflare 控制台 → Workers → creativelearner →
> 设置 → 运行时变量和密钥，已新增两条加密变量 `SUPABASE_SECRET_KEY`（service_role）与 `ADMIN_PASS`。
> 复测 `/api/__health`：`configured.SUPABASE_SECRET_KEY=true`、`configured.ADMIN_PASS=true`、`supabaseFallback=false`，
> 读库接口已回 Worker 本地执行（响应头不再出现 `x-cl-api-via`）；`/api/papers-public` 返回 29 篇，
> `/api/shares-public` 由原来的 404 变为 200（Cloudflare 侧代码本就包含 shares 系列，只差密钥）。
后果：`/api/papers-public` 等一切读库接口整片报「服务端尚未配置 Supabase 环境变量」，论文目录打不开。

已经做的两层处理：

1. **函数侧认别名**：`netlify/functions/*.mjs` 现在按 `SUPABASE_SECRET_KEY → SUPABASE_SERVICE_ROLE_KEY → SUPABASE_SERVICE_KEY` 顺序取值，
   以后不管在哪个平台按哪个名字配，都能直接用。
2. **缺密钥时兜底转投主站**：`workers/index.mjs` 检测到读库类接口（board / classroom / papers / shares / users / qq-sync）
   在 Worker 侧没有 Supabase 密钥时，直接反向代理到 `https://creativelearner.org/api/<name>`（Netlify 那份环境变量是全的），
   响应头带 `x-cl-api-via: netlify-fallback`，`/api/__health` 里 `supabaseFallback: true`。
   **在 Cloudflare 后台补上 `SUPABASE_SECRET_KEY` 后兜底自动失效**，接口回到 Worker 本地执行，不用改代码。

想彻底不再依赖主站，就去 Workers → creativelearner → Settings → Variables and Secrets 补两个加密变量：

- `SUPABASE_SECRET_KEY`（service_role，值与 Netlify 同名变量一致）
- `ADMIN_PASS`（后台口令，与 Netlify 一致）

补完刷新 `/api/__health`，看到 `supabaseFallback: false` 且 `configured.SUPABASE_SECRET_KEY: true` 即完成切换。


### 2.2 自定义域名（关键，绕开国内封锁）

`*.workers.dev` 在中国大陆直连不通：`creativelearner.carter1343.workers.dev` 解析到 `69.197.153.180`，
本机实测 TCP 443 直接失败（云主机侧被出口代理回 503）。所以这个地址只能自己挂代理看，学生打不开。

两条路（都要把域名接进 Cloudflare）：

1. **整域迁 NS**：GoDaddy 把 `creativelearner.org` 的 NS 从 `ns47/ns48.domaincontrol.com` 改成 Cloudflare 给的
   两个 NS，然后 Workers → creativelearner → Settings → Domains & Routes → Add custom domain。
   迁移后需在 CF DNS 里补回原有记录（`A @ 75.2.60.5`、`CNAME www creativelearn.netlify.app`），
   2027 年若还想用 Netlify 随时可切回。
2. **只委派一个子域**（不动主域）：在 GoDaddy 给 `q.creativelearner.org` 建 NS 记录指向 Cloudflare，
   在 CF 里按 subdomain 方式接入该子域，再把 `q.creativelearner.org` 绑到 Worker。

绑好后 `https://<域名>/` 走 Cloudflare 边缘，全球（含国内）可达性明显好于 workers.dev。

### 2.3 构建触发

- 生产构建跟随 `main`：与现有「dev 迭代、合并 main 才发布」规则一致，一次发布 = 1 次 CF 构建（CF 不限额）。
- 需要预览时可在 Workers Builds 里给 `dev` 开非生产分支，产出独立预览 URL，不影响生产。

## 3. 与 Netlify 的分工

| 通道 | 承担 | 额度影响 |
| --- | --- | --- |
| Cloudflare Workers | 全部静态页面（`.html`、题库 JSON、素材）+ `/api/*` 函数 | 静态 0 消耗；`/api` 走 10 万次/天 |
| Netlify | 保留为备份/回滚通道，构建闸门仍在 | 只有你主动发版才消耗 |

切过去之后，Netlify 侧的带宽（20 credits/GB）与 web 请求（2 credits/万次）基本不再产生，
等于把「额度焦虑」从根上去掉，而不只是省几次部署。

## 4. 本机验证清单

```bash
# 语法与路由（不需要联网、不需要 wrangler）
node --check workers/index.mjs
node --check workers/ai-cache.mjs
node --check netlify/functions/ai-proxy.mjs

# 本地起 Worker（需要 wrangler，可选）
npx wrangler dev --local
# 然后访问 http://127.0.0.1:8787/app/aalts-qb/ 与 /api/__health
```

已验证：`/api/__health` → 200；未知接口 → 404 且列出可用接口；`/api/ai-proxy` GET → 405；
静态路径回退正常；ai-proxy 在「新 isolate、L1 为空」的情况下仍能从 Cache API 命中（上游只调 1 次）。

## 5. 免费版硬限制对照

| 项 | 免费额度 | 本站现状 |
| --- | --- | --- |
| 静态文件数 | 20,000 / 版本 | 约 8,300（已排除源码后更少） |
| 单文件大小 | 25 MiB | 最大约 1 MB 级 |
| Worker 脚本 | 64 MiB | < 100 KB |
| 脚本请求 | 100,000 / 天（账号内共享） | 只有 `/api/*`，量级很低 |
| 带宽 | 免费，不限 | — |
