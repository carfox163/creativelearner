# CreativeLearner Netlify 发布台账（直传期）

- **站点**：`https://creativelearner.org`（Site ID `8a2d0aa5-c564-4644-a7e0-ef7e051827e8`）
- **适用期**：2026-12-26 23:01 UTC — 2027-01-01 额度重置前
- **构建方式**：本地完整构建 + `netlify-cli deploy --prod --no-build` 直传（**0 构建分钟**；`stop_builds=True`、`build_id=null`）
- **发起方**：CreativeLearner 侧云主机开发环境（Owner 令牌 `doubao-deploy 20261227`，有效期至 **2027-01-03**）
- **关联依据说明**：标注「精确」者为部署标题内显式携带的 8 位 commit SHA；标注「时间邻近推断」者为部署标题与 GitHub `main` 提交主题一致、时间差 **≤ 2 分钟**，但 Netlify API 未记录 `commit_ref`，故不作为官方映射；「未匹配」者暂不编造 SHA。

## 一、成功发布记录（9 次）

| GitHub commit SHA | 构建方式 | 部署 ID | 发布时间（UTC / 北京时间） | 状态 | 部署标题 |
|---|---|---|---|---|---|
| `afbdc4328f8f28f360d0b5d99d398e40c003b5f3`（精确） | CLI `--no-build` 直传 | `6b30474d817aad262fe94f86` | `2026-12-26T23:16:59Z` / **12-27 07:16:59** | ready（926 s） | `manual deploy afbdc432 修 shares/qq-sync 与后台口令` |
| `76c63b155aca7c837d9b382ac3bf63bc4abd33cd`（精确） | CLI `--no-build` 直传 | `6b30514528eaf78bbbbfb5cc` | `2026-12-26T23:44:24Z` / **12-27 07:44:24** | ready（18 s） | `manual deploy 76c63b15 登录页支持老师账号` |
| `bb9b34800bc9752a4d555381d9b28609ef2c10cc`（时间邻近推断） | CLI `--no-build` 直传 | `6b305d1c96bfa6442fda331d` | `2026-12-27T00:34:52Z` / **12-27 08:34:52** | ready（16 s） | `账号体系升级：Auth统一登录+owner/teacher/student三级权限+批量导入+短效令牌` |
| 未匹配（主题暂未见于 main 近 60 条提交） | CLI `--no-build` 直传 | `6b3062e00ded8c658f3adea7` | `2026-12-27T00:59:29Z` / **12-27 08:59:29** | ready（16 s） | `账号体系优化：全站右上角账号条+登录注册体验+论文后台接入Bearer鉴权` |
| 未匹配（同上） | CLI `--no-build` 直传 | `6b3065fdd970d9ce74cec1b4` | `2026-12-27T01:12:44Z` / **12-27 09:12:44** | ready（15 s） | `账号体系二期：论文/留言后台改为令牌鉴权，账号条与登录页优化` |
| 未匹配（同上） | CLI `--no-build` 直传 | `6b3066e5181eb9d3f671f052` | `2026-12-27T01:16:31Z` / **12-27 09:16:31** | ready（10 s） | `账号体系二期补齐：修改密码、账号条覆盖留言板与题库入口` |
| `412a70699e3daa67dac59e460459044f5cc84776`（时间邻近推断） | CLI `--no-build` 直传 | `6b3067f15087627526c4e999` | `2026-12-27T01:20:58Z` / **12-27 09:20:58** | ready（9 s） | `账号体系：用户后台自动令牌探测、登录页去闪烁` |
| `627451475c464110f06adec6dc5a8ad01f5401af`（时间邻近推断） | CLI `--no-build` 直传 | `6b306982d873fa08713468df` | `2026-12-27T01:27:47Z` / **12-27 09:27:47** | ready（16 s） | `fix: 校管理员计数误判(删除owner被误拦)` |
| `0be48791f16fa2051af50df76d49e799e27568d7`（时间邻近推断） | CLI `--no-build` 直传 | `6b306d4f984d5b8ca1b689d3` | `2026-12-27T01:43:59Z` / **12-27 09:43:59** | ready（16 s） | `feat: 留言校管理员回复 + 登录页页签保留 + 清理` |

## 二、异常 / 未发布记录（2 次）

| GitHub commit SHA | 构建方式 | 部署 ID | 发布时间（UTC） | 状态 | 说明 |
|---|---|---|---|---|---|
| `afbdc4328f`（精确） | CLI `--no-build` 直传 | `6b304734f71ee0103b3dd1a8` | 创建 `2026-12-26T23:01:08Z` | error | `Deploy canceled`，同 SHA 于 23:01:33 重试成功 |
| `bf7406c3`（标题内） | 手工/脚本直传 | `6b2cb7661ec780050b05b928` | 创建 `2026-12-24T06:10:46Z` | uploading | 长期停滞未发布，标题含 `[skip]` |

## 三、被拦截的云端构建记录（对照）

- 12-21、12-23 共 8 条 `/builds` 记录（`build_id` 非空）全部为 `error: Skipped due to account builds usage exceeded`；
- 账户超额记录：`usages_exceeded = [{usage_type: build_minutes, limit_type: enforced, exceeded_at: 2026-12-17T02:07:01.534Z}]`；
- 用量周期：`2026-12-01 → 2027-01-01`，**额度未提前恢复**。

## 四、后续登记规则

1. 每次发布后由**当班发布责任人**在本表追加一行，字段顺序固定为：`SHA | 构建方式 | 部署 ID | 发布时间 | 状态 | 部署标题`；
2. 标准脚本 `deploy_netlify_workbuddy.py --execute` 会自动追加一行，无需手工补录；
3. 2027-01-01 额度重置后改走控制台「③ 只构建 Netlify」，构建方式栏填写「Netlify 云端构建（控制台手动）」。
