# WorkBuddy修改说明：Netlify 标准发布途径固化（2026-12-27）

## 一、定位与边界

- **本目录性质**：独立新增的「WorkBuddy版」发布工具与台账，**未修改**桌面控制台脚本、原仓库 `carfox163/creativelearner`、`netlify.toml` 或任何线上配置；
- **当前状态**：脚本已通过 dry-run 验证，**未执行任何发布**，未触发 Cloudflare 或 Netlify 构建；
- **约束遵守**：`stop_builds=True` 保持不变，**不放开 Git 自动构建**，Cloudflare 与 Netlify 自动构建均保持关闭。

## 二、CreativeLearner 侧直传途径还原（依据仓库 `docs/发布流程.md` 4.1 节）

凭证：Netlify Personal Access Token `doubao-deploy 20261227`（**有效期至 2027-01-03**，仅存于CreativeLearner 侧环境变量，不写入仓库）。

关键命令：

```bash
rsync -a --exclude '.git' ./ /tmp/deploy-root/
npx --yes netlify-cli@latest deploy --prod --no-build \
  --dir=/tmp/deploy-root --functions=netlify/functions \
  --site "$NETLIFY_SITE_ID" --message "manual deploy $(git rev-parse --short HEAD)"
```

**三个关键点**：
1. **必须加 `--no-build`**：否则本地会执行 `netlify.toml` 的 `ignore-build.sh` 闸门脚本，报 `Error while running build` 并产生 canceled 记录；
2. **剔除 `.git` 的发布目录**：含 `.git` 约 204 MB，剔除后约 113 MB / 12,196 个文件；首次上传 10,535 文件 + 13 个函数约 25 分钟，后续增量约 9–18 秒；
3. **旧制与积分制口径差异**：仓库文档称「手动 CLI 部署同样计 1 次生产部署（15 credits）」，但该表述适用于 2025-09 后积分制账号；**本账户为旧制 Free（300 build_minutes/月）**，实测 CLI 直传 `build_id=null`、**0 构建分钟**，故在 12-17 超额后仍可成功发布。

## 三、WorkBuddy版改进点

| 项 | 改进内容 |
|---|---|
| 闸门预检 | 发布前读取 `stop_builds`、`usages_exceeded`、用量周期；若 `stop_builds=False` **直接拒绝执行**，防止误开自动构建 |
| 默认安全 | 默认 **dry-run**，仅打印预检结果与将执行命令；须显式 `--execute` 才上传 |
| 令牌管理 | 优先环境变量 `NETLIFY_AUTH_TOKEN`，未设时只读桌面控制台脚本，**不落盘、不回显明文** |
| SHA 来源降级 | 本机无 `.git` 时回退读取 GitHub `main` HEAD 并标注来源，避免登记空 SHA |
| 目录裁剪 | 剔除 `.git` / `node_modules` / `docs` / `tools` / `workers` / `supabase` 等，与 `.assetsignore` 精神一致，防止源码外发与体积膨胀 |
| 台账自动闭环 | 发布成功后自动读取最新部署 ID 与发布时间并追加到 `发布台账-Netlify直传.md` |
| 原版保护 | 桌面控制台脚本、原仓库、线上配置均未改动 |

## 四、标准发布流程（固化后）

```bash
# 1) 预检（只读，不发布）
python deploy_netlify_workbuddy.py

# 2) 确认发布责任人与 commit SHA 后执行
python deploy_netlify_workbuddy.py --execute --message "manual deploy <short_sha> <说明>"
```

**发布前必查**：本机 `C:/creativelearner/site` 无 `.git`，与 GitHub `main` 可能存在差异；若以本机目录发布，须先确认本机目录与拟登记 SHA 对应内容一致，否则台账 SHA 仅代表远端 main HEAD，不代表实际上传内容。

## 五、唯一发布责任人规则（已确认生效）

为避免本机与 CreativeLearner 侧双端覆盖，正式采用**单班制**：

1. **同一时间仅指定一名当班发布责任人**，由用户在会话中明确；另一方不得执行 `deploy --prod` 或控制台构建；
2. **当前当班责任人：CreativeLearner 侧**（云主机开发环境，负责账号体系与题库内容连续发布）；**本机 WorkBuddy 不执行任何发布**；
3. 每次发布前在台账「认领」当前 commit SHA，发布后补录部署 ID；脚本执行自动补录；
4. 2027-01-01 额度重置、切回控制台云端构建后，**控制台成为唯一发布入口**，CreativeLearner 侧停用 `doubao-deploy` 令牌（2027-01-03 到期前）。

## 六、2027-01-01 恢复计划

- **恢复动作**：额度重置后，用户通过桌面控制台「③ 只构建 Netlify」恢复真正的 Netlify 云端构建（`POST /sites/{id}/builds`，`build_id` 非空）；
- **不变约束**：Cloudflare `auto_build_enabled=false`、Netlify `stop_builds=True` 均**保持**，仍由用户手动构建，不放开 Git 自动构建；
- **台账衔接**：恢复后构建方式栏填写「Netlify 云端构建（控制台手动）」，直传脚本转作应急备用；
- **令牌收尾**：确认CreativeLearner 侧不再使用 `doubao-deploy` 令牌后，由用户在 Netlify 后台撤销。

## 七、主通道口径（已确认）

**确认采用等价口径：`creativelearner.org`（Netlify）定回主通道；Cloudflare `creativelearner.dpdns.org` 降为备用/镜像，暂不触发其构建。**

依据：
1. `creativelearner.org` 为**一级域名**，DNS 直接指向 Netlify（`A @ 75.2.60.5`、`CNAME www creativelearn.netlify.app`），适合正式分发与对外汇报；
2. 域名本身不决定构建能力，**主通道取决于发布途径是否稳定可复现**；等价口径已由 **9 次成功直传**验证，`redirects`、`headers`、Functions 均完整生效；
3. 当前 `creativelearner.org` 已承载「账号体系二期」最新代码与全套环境变量，而 Cloudflare 侧尚未同步，且其为免费二级域名 `dpdns.org` 子域；
4. 2027-01-01 后控制台云端构建可直接接管同一域名，**无需更换对外链接**，避免学生/教师侧链接变动；
5. 唯一前提是完成本目录的脚本+台账固化与唯一发布责任人约定，以消除双端覆盖风险。

## 八、已确认口径与待跟进事项

**已确认口径（2026-12-27）**：
1. 主通道：`creativelearner.org`（Netlify，等价口径）；`creativelearner.dpdns.org`（Cloudflare）为备用/镜像，**暂不触发其构建**；
2. 发布责任：**单班制**唯一发布责任人，当前当班为 CreativeLearner 侧，本机 WorkBuddy 不发布；
3. 自动构建：Cloudflare 与 Netlify 均不放开 Git 自动构建，由用户手动构建；
4. 2027-01-01 额度重置后：恢复控制台「③ 只构建 Netlify」云端构建，双站仍手动构建。

**待跟进事项**：
1. 本台账与说明文档同步进仓库 `docs/`（涉及 `main` 提交，**须单独确认后执行**）；
2. 1 月 1 日后按计划撤销 `doubao-deploy` 令牌（2027-01-03 到期前）。

**当前状态：脚本与台账已就绪、dry-run 通过；未发布、未推送、未改动任何线上配置。**
