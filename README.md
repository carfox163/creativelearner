# CreativeLearner AI 数字化语言研学空间

<img src="assets/creativelearner-logo.webp" alt="CreativeLearner Logo" width="200">

> 面向全球中英文学习者的在线语言训练工具集合 · 公益教学交流用途
> 听力 · 阅读 · 词汇 · 听写 · 跨文化 · 测评 · 由 CreativeLearner & FarSeer 打造

[![在线主站](https://img.shields.io/badge/在线主站-creativelearner.org-1f7a8c)](https://creativelearner.org)
[![Netlify 镜像](https://img.shields.io/badge/镜像站-creativelearn.netlify.app-2e9e6b)](https://creativelearn.netlify.app)
[![TTS 配音坊](https://img.shields.io/badge/TTS-在线配音工坊-7a5af8)](https://aalts-tts-studio.app.workbuddy.host/?sharecode=XMLV46MOHT)

---

## 简介

CreativeLearner AI 数字化语言研学空间是一套面向教师与学生的在线语言训练工具集。它把听力、阅读、词汇、听写、跨文化交际与学习风格测评整合到同一入口，教师可用于课堂训练与课后练习，学生可按个人水平和目标自主使用。

- **纯静态前端**：HTML + 原生 JS + 内联 CSS，无需构建步骤。
- **AI 能力走服务端函数**：材料生成、出题、批阅经 Netlify Functions 转发到大模型，密钥不进前端。
- **可选云端同步**：登录账号后练习记录存入 Supabase，换设备可取回；不登录也能在本机正常使用。
- **数据默认留本机**：未登录时成绩与设置仅保存在访客浏览器，不上传。

建议使用 **Microsoft Edge / Chrome** 浏览器访问，发音依赖浏览器在线语音合成。

## 分支与发布（重要）

- 日常开发一律提交并推送到 **`dev`** 分支（分支部署不计费）。
- 只有明确要上线时才把 `dev` 合并到 **`main`** 并推送——一次 `main` 推送 = 1 次生产部署 = 15 credits。
- 详细流程、构建闸门、手动部署应急通道与额度预算见 **[docs/发布流程.md](docs/发布流程.md)**。

## 本地绿色便携版（Windows）

不装 Node、不写注册表、不需要管理员权限，整个文件夹可拷到 U 盘或任意 Windows 电脑双击运行。

| 文件 | 作用 |
|------|------|
| `启动预览.bat` | 双击即用：先对齐云端最新版本，再起本地服务并打开 http://localhost:8000/ |
| `停止预览.bat` | 释放 8000 端口 |
| `检查更新.bat` | 单独查看本机与云端版本，必要时手动升级 |
| `使用说明.txt` | 给使用者看的完整说明 |
| `node\node.exe` | 内置运行时（Node 20 LTS win-x64） |
| `site\` | 站点文件，与线上同一套代码 |
| `local.env` | 可选，AI 代理密钥（`SILICONFLOW_API_KEY=...`），升级不会覆盖 |

**三端版本对齐规则**：仓库根目录的 `release.json` 是唯一权威版本号，含版本、提交号、下载地址与 sha256。
任一机器启动或手动检查时——本机版本低则自动下载（校验 sha256）→ 停服务 → 备份 `site.bak` → 替换 `site\` → 写入新版本号；版本相同提示已最新；本机版本高则只提示不降级（说明该机有未发布改动）。

**发布一个新版本**（在云主机上执行）：

```bash
./tools/portable/build-release.sh 1.63.0      # 打包 + 输出 sha256/size
# 上传 zip 拿到 CDN 地址后，更新 release.json 的 version/download/sha256/size，提交推送即可
```

脚本与模板都在 `tools/portable/`，`local-server.js` 支持 `SITE_ROOT` 与目录索引，可直接被便携包复用。

## 在线访问

| 用途 | 地址 |
|------|------|
| 主站（总导航） | https://creativelearner.org |
| 镜像站 | https://creativelearn.netlify.app |
| AARTS 阅读训练 | https://creativelearner.org/app/AARTS/ |
| AALTS 听力训练 | https://creativelearner.org/app/AALTS/ |
| TTS 在线配音工坊 | https://aalts-tts-studio.app.workbuddy.host/?sharecode=XMLV46MOHT |

---

## 核心系统

### AARTS · AI 辅助阅读训练系统

在线入口：https://creativelearner.org/app/AARTS/

借助大模型按水平生成阅读材料与题目，提供交互式阅读训练与个性化反馈，而非单纯的阅读器。

- **难度覆盖（汉语 9 档 + 英语 9 档）**
  - 汉语：HSK4/5/6、MHK 三/四级、中考、高考、大学语文、行测言语理解
  - 英语：中考、高考、CET-4/6、考研、TEM-4/8、雅思、托福阅读
  - 相邻难度在词汇量、句法与思辨深度上平滑递进，内容原创。
- **题型与判分**：客观题（单选、判断、信息/标题匹配）自动判分；主观题（简答、摘要）由 AI 按要点覆盖、语言准确、连贯切题三维度百分制批阅，附遗漏要点与评语。
- **复盘**：重点词汇讲解与辨析 → 长难句解析 → 逐段对照阅读。
- **点读**：支持双语朗读（英文 Guy、中文及混合 Yunyang）、暂停/继续、0.8–1.2 倍速与音色切换。
- **导出**：一键 TXT，含【文章】【题目】【答案】【解析】【重点词汇】【长难句】【对照译文】【作答记录】八段。

### AALTS · AI 辅助听力训练系统

在线入口：https://creativelearner.org/app/AALTS/

与 AARTS 平行的听力训练工具：AI 按水平生成听力对话/独白与题目，先盲听作答，提交后显示听力稿、对照译文与解析复盘。

- **难度覆盖（汉语 7 档 + 英语 9 档）**：汉语 HSK3/4/5/6、HSK 七—九级、MHK 三/四级；英语中高考、四六级、考研、专四专八、雅思托福。
- **题型**：客观题（单选、判断、信息匹配）+ 主观题（听写、摘要、翻译、复述）；四级/六级/高考/托福真题板块可勾选，题量与篇数可 DIY。
- **盲听模式**：默认隐藏听力稿，只听作答；答题阶段可点标题「材料」临时展开、点「盲听」收起。
- **朗读**：按角色分配男女声（Guy / Aria / Yunyang / Xiaoxiao），支持暂停、重播、单句重听、题目连读、拖动进度跳转；含真题式 Directions、分句停顿与卷面分层朗读。
- **听写专项**：每句朗读两遍，中间留 8–15 秒书写间隔，提交后 AI 对照原文批阅。
- **导出**：两份 TXT——**试卷复盘**（八段结构，含作答记录）与**录音稿**（对话标 `[男]`/`[女]`、段末 `[停顿3秒]`、题干后 `[停顿10秒]`，可直接导入 TTS 配音坊生成 MP3）。

### TTS 在线配音工坊（联动项目）

AALTS 导出的录音稿可直接送入配音坊，选择音色、角色与停顿后导出 MP3，形成「AI 出题 → 盲听训练 → 定制配音」的完整闭环。

- **在线控制台**：https://aalts-tts-studio.app.workbuddy.host/?sharecode=XMLV46MOHT
- **绿色版下载**（免安装、双击即用）：https://github.com/carfox163/aalts-tts-studio/releases/latest
- **独立仓库**：https://github.com/carfox163/aalts-tts-studio
- 双引擎：Edge 在线神经语音 + 本机 SAPI / NaturalVoice；支持 8 角色标记、`[停顿N秒]`、语速/音调/音量调节，导出 MP3 / WAV / ZIP / SRT。
- 站内通过 `assets/tts-studio.js` 一键带文稿跳转控制台（云端优先、本地兜底）。

---

## 工具一览

| 模块 | 入口 | 说明 |
|------|------|------|
| 我的账号 · 云端同步 | `app/login/` | 注册登录后练习记录上云，未登录可本机使用 |
| AALTS 听力训练 | `app/AALTS/` | 分级听力 + 盲听 + AI 批阅 |
| AARTS 阅读训练 | `app/AARTS/` | 分级阅读 + AI 批阅 + 对照复盘 |
| TTS 配音工坊 | 外链 | 录音稿转 MP3，见上节 |
| 单词挑战 | 外链 | 生词/错词计时挑战 |
| 听写·跟读 | 外链 | 逐句听写跟读，导出配音文案 |
| 跨文化交际测试（ICCT） | 外链 | 情境化测评与能力报告 |
| 学习风格自测 | 外链 | 视觉/听觉/动觉倾向识别 |
| 研学资源目录 | 外链 | 飞书文档资源索引 |
| 留言板 | `app/board/` | 访客留言，管理员后台审核 |
| 音标·语音互动 | `app/phonetics/` | 音标学习 |
| 词汇关系图谱 | `app/vocab-graph/` | 词汇联想可视化 |
| 在建模板 | `app/` 下各编号目录 | 备课、看板、打卡、语料、成长档案等 |

## 技术架构

- **前端**：静态 HTML / 原生 JS / 内联 CSS，无框架、无构建步骤；`assets/cl-auth.js`、`assets/tts-studio.js` 提供账号与跳转公共能力。
- **服务端函数**（Netlify Functions，目录 `netlify/functions/`）：
  - `ai-proxy.mjs`——AI 解析代理，SSE 流式透传上游响应，避免边缘空闲超时；支持硅基流动 GLM-4-9B / 智谱 glm-4-plus，由主页加密开关选择。
  - `board-public.mjs` / `board-admin.mjs`——留言板公开端与管理端。
  - `users-admin.mjs`——用户管理后台（站主人 / 二级老师分权、学生管理、CSV 导出）。
- **数据库**：Supabase（`supabase/schema.sql`、`supabase/migration-20261211-admins.sql`），表 `profiles` / `activity_records` / `session_stats`；注册不依赖邮箱。
- **密钥安全**：API Key 只配在 Netlify 环境变量（`SILICONFLOW_API_KEY` / `ZHIPU_API_KEY`），不写入前端、不向访客展示。

## 目录结构

```text
creativelearner/
├── index.html                     # 站点总导航首页
├── netlify.toml                   # Netlify 部署配置（发布目录为根）
├── local-server.js                # 零依赖本地服务器 + AI 代理转发
├── assets/
│   ├── creativelearner-logo.webp  # 品牌 Logo
│   ├── creativelearner-farseer.png
│   ├── cl-auth.js                 # 账号公共层
│   ├── tts-studio.js              # TTS 配音坊跳转公共层
│   └── jinbang-help.enc
├── app/
│   ├── login/  AALTS/  AARTS/
│   ├── board/  admin/  jinbang/   # 留言板、管理后台、榜单
│   ├── assessment-loop/  intensive-reading/  phonetics/
│   ├── link-ledger/  topic-board/  pwa-demo/
│   ├── writing-selfcheck/  speaking-roleplay/  reading-speed/
│   └── ai-lesson-prep/ … vocab-graph/   # 在建模板
├── netlify/functions/             # AI 代理、留言板、用户管理
├── supabase/                      # 数据库 schema 与迁移
└── docs/                          # AALTS 规划、账号体系方案
```

首页分两组：**已上线 · 在线工具**（账号、AALTS、AARTS、TTS 配音坊、单词挑战、听写跟读、ICCT、学习风格、资源目录、留言板等，卡片直接跳转）与**在建 · 本地模板**（备课教研、班级看板、打卡激励、语料台账等）。

## 本地运行

```bash
# 只预览静态页面
python3 -m http.server 8000
# 浏览器打开 http://localhost:8000

# 要在本机跑通 AI 解析 / 出题
node local-server.js
# 访问 http://localhost:8000/app/AARTS/ 或 http://localhost:8000/app/AALTS/
```

`local-server.js` 零依赖，同时托管静态页面并把 `/api/ai-proxy` 流式转发到上游模型；密钥从同目录 `local.env`（已 gitignore）或环境变量读取。直接用 `file://` 打开 HTML 时代理不可用。语音合成、录音等能力建议在 HTTPS 环境（Netlify 默认提供）或本地服务器下使用。

## 部署

1. 静态部分直接由 Netlify 从仓库根目录发布（`netlify.toml` 中 `publish = "."`）。
2. 在 Netlify 后台 **Site configuration → Environment variables** 新增 `SILICONFLOW_API_KEY`、`ZHIPU_API_KEY`（完整密钥），保存后重新发布。
3. Supabase 按 `supabase/schema.sql` 初始化，再按需执行迁移脚本。

## 维护指南

- **新增工具**：在 `app/` 下新建目录并放入 `index.html`，再到根 `index.html` 对应分组补一张导航卡片，链接写 `app/<目录名>/index.html`。
- **替换题目 / 词表 / 课文**：进入对应工具页，在文件顶部「数据区」直接修改内置内容。
- **规划文档**：`docs/AALTS-规划.md`、`docs/账号体系方案.md` 记录了设计决策与改造清单，改动前先查阅。
- **TTS 联动**：录音稿格式须保留 `[男]`/`[女]`、`[停顿N秒]` 标记，才能被配音坊正确解析。

## 相关链接

- 研学空间旧入口：http://2006b.ys168.com
- 飞书研学资源目录：https://ocng7yjui0em.feishu.cn/wiki/Devzwr1sJicKEVkmXHTctAnUnAg
- TTS 配音坊仓库：https://github.com/carfox163/aalts-tts-studio

## 说明

本站点为公益教学交流用途，内置示例题目仅供演示，可按教学需要替换为公开篇目与自编材料。AI 生成内容请在使用前人工核对。
