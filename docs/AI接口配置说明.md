# AI 接口配置说明（WorkBuddy 版）

> 适用项目：CreativeLearner 站点、金考帮（`app/jinbang`）及本地预览服务
> 版本：v1.0 · 2026-12-24
> 隐私声明：**本文件不含任何 API Key、口令或账号信息**，可安全纳入公开仓库。

## 一、模型与计费口径

| 项目 | 配置值 |
|---|---|
| 服务商 | 硅基流动中国站（SiliconFlow CN） |
| Base URL | `https://api.siliconflow.cn/v1` |
| 默认模型 | `THUDM/GLM-4-9B-0414` |
| 中国站价格 | 输入 / 输出 tokens 均为**免费 / M Tokens**（限速免费，以官方价格页为准） |
| 规格 | 9B 参数、32,768 Tokens 上下文、支持工具调用与 JSON 模式；不支持视觉与深度思考 |
| 口径差异 | 国际站 `siliconflow.com` 文档标价为 $0.086/M tokens，与本站使用的中国站不同 |

- 官方模型页：`https://www.siliconflow.cn/models/THUDM%2FGLM-4-9B-0414`
- 密钥管理页：`https://cloud.siliconflow.cn/me/account/ak`

## 二、环境变量

| 变量名 | 用途 | 适用环境 |
|---|---|---|
| `AI_PROVIDER` | 设为 `siliconflow`（本地服务默认已为该值） | 本地预览 / Netlify / Cloudflare Worker |
| `SILICONFLOW_API_KEY` | 硅基流动 API 密钥（`pk-` 开头），从控制台获取后填入平台环境变量 | 本地预览 / Netlify / Cloudflare Worker |

- `local-server.js`（本地与仓库版本一致）默认厂商为 `siliconflow`，默认模型为 `THUDM/GLM-4-9B-0414`，代理端点为 `/api/ai-proxy`；
- 密钥读取顺序：进程环境变量 → `SITE_ROOT` 目录下的 `local.env`；
- 请求体中 `model` 若未指定或不含厂商前缀，自动回落到默认模型。

## 三、本地预览安全配置（重要）

- **禁止把明文密钥写入静态站点目录内的 `local.env`**：`local-server.js` 的静态文件服务未屏蔽 `.env`，若置于 `C:\CreativeLearner\site\local.env`，可通过 `http://localhost:8000/local.env` 直接下载密钥；且该服务监听 `0.0.0.0:8000`，局域网内亦可访问。
- **推荐做法**：将 `SILICONFLOW_API_KEY` 与 `AI_PROVIDER` 设置为 Windows **用户级环境变量**，再重启本地预览服务。密钥不落盘到站点目录，也不进入公开仓库。
- 重启方式：双击 `停止预览.bat` 后运行 `启动预览.ps1 -NoUpdate`（加 `-NoUpdate` 可避免自动升级覆盖已同步的金考帮密文）。

## 四、金考帮与 AI 辅助的关系

- 金考帮访问壳 `app/jinbang/index.html` **不直连任何大模型 API**，仅完成口令解密（PBKDF2-SHA256 ×100000 + AES-GCM-256）并加载加密手册 `assets/jinbang-help.enc`；
- 手册 v1.6 内含「全量疑难问题速查」（585 条）与「AI 快速学习包」（11 阶段 SOP、决策表、一键学习指令），AI 辅助能力通过将该学习包提供给外部 AI 或站点 AI 代理实现；
- 本地站点 AI 代理现已配置新密钥并实测通过，可供站点内其他 AI 功能使用；金考帮页面本身无需改动。

## 五、上线前自检（由部署方执行）

1. 在 Netlify / Cloudflare Worker 环境变量中分别设置 `SILICONFLOW_API_KEY` 与 `AI_PROVIDER=siliconflow`；**不要将密钥提交到仓库或打包进静态站点**；
2. 部署后调用 `/api/ai-proxy`，确认返回 `model: THUDM/GLM-4-9B-0414` 且正常结束（SSE `data: [DONE]`）；
3. 账户信息端点 `GET /v1/user/info` 已下线（HTTP 410 / `code 20092`），余额请在控制台查看，勿以该端点报错判断密钥失效。

## 六、变更记录
- 2026-12-24：新增本说明；完成本地用户级环境变量配置与接口实测，同步金考帮 v1.6 密文至本地各副本与 GitHub `main`。
