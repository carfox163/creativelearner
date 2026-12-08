# CreativeLearner 外语研学空间（静态站点）

## <a href="https://creativelearn.netlify.app" target="_blank">在线版  https://creativelearn.netlify.app

## <a href="http://2006b.ys168.com" target="_blank"> CreativeLearner 外语研学空间 http://2006b.ys168.com 登录密码： 2006b

面向大学英语教学与自主学习的一组在线小工具集合，纯静态页面（HTML + 原生 JS + 内联 CSS），无后端、无数据库依赖，核心功能可离线使用，数据仅保存在访问者本机浏览器。

## AI 辅助阅读训练系统 · AI-Assisted Reading Training System（AARTS）· By CreativeLearner

在线入口：https://creativelearn.netlify.app/app/AARTS/

AARTS 是面向阅读学习的**交互式训练工具**，区别于单纯的阅读器，核心重点在交互式训练、反馈与个性化学习。它借助 AI 能力，为学习者提供阅读方面的辅助训练：按水平适配阅读材料、实时生词解释、阅读理解提问、批改答题、分析阅读薄弱点，帮助循序渐进提升阅读能力。

### 覆盖难度（中文 4 档 + 英语 5 档）

- **中文**：HSK4、中考语文、高考语文、大学语文
- **英语**：中考英语、高考英语、CET-4、CET-6、考研英语

每档均严格贴合对应考试的命题风格、词汇大纲、句子复杂度与字数区间生成材料与题目；相邻难度在词汇量、句法与思辨深度上平滑递进，不出现难度断层；全部内容为原创，适配日常应试训练。

### 使用流程

1. 选择中文 / 英语难度，粘贴文章或拖入 `.txt`（留空则以系统介绍文作为默认材料）；
2. 点「开始阅读并计时」，AI 按该难度的语言、字数与题型规则调教文章并自动出题；
3. 在线作答后提交判分，复盘依次展示：**重点词汇讲解与辨析 → 长难句 / 关键句解析 → 逐段对照阅读**；
4. 支持双语点读（英文 Ryan，中文及混合 Yunyang），点喇叭朗读、再点暂停、再点继续；成绩暂存本机，后续接入 Supabase 提供在线储存。

## 目录结构

```
creativelearner-site/
├── index.html                      # 站点总导航首页
├── netlify.toml                    # Netlify 部署配置（发布目录为根）
├── .gitignore
└── app/
    ├── 01-词汇复习中心/index.html
    ├── 02-测评闭环/index.html
    ├── 03-听力精听跟读/index.html
    ├── 04-精读互动课件/index.html
    ├── 05-考试题库自测/index.html
    ├── 06-音标语音练习/index.html
    ├── 07-链接备份台账/index.html
    ├── 08-需求选题看板/index.html
    ├── 09-移动端PWA样板/index.html
    ├── 10-写作翻译自评/index.html
    ├── 11-口语情景陪练/index.html
    ├── AARTS/index.html（AI辅助阅读训练系统）
    ├── 13-AI备课助手/index.html
    ├── 14-同伴互评量规/index.html
    ├── 15-语料小库/index.html
    ├── 16-个人成长档案/index.html
    ├── 17-班级薄弱看板/index.html
    ├── 18-打卡成就徽章/index.html
    ├── 19-影视歌曲互动/index.html
    ├── 20-跨文化情境模拟/index.html
    ├── 21-离线音频导出/index.html
    └── 22-词汇关系图谱/index.html
```

共 22 个工具 / 模板页，分组见首页导航：词汇与复习、听力阅读精读、输出练习、题库与测评、备课教研互评、班级激励、趣味情境、资源管理与样板。

## AI 解析代理（服务端函数）

AARTS 阅读训练系统的文章调教、阅读理解出题、重点词汇辨析、长难句解析与逐段对照，均经本站 Netlify 函数 `netlify/functions/ai-proxy.js` 转发到接入的大模型（硅基流动 GLM-4-9B / 智谱 glm-4-plus，由主页加密开关选择）。

- API Key **只**配置在 Netlify 环境变量 `ZHIPU_API_KEY`，不写入前端代码、不对访客展示。
- 部署后在 Netlify 后台：Site configuration → Environment variables → 新增变量名 `ZHIPU_API_KEY`，值为完整密钥（`ID.secret`），保存后重新发布。
- 本地调试：在仓库根目录运行 `node local-server.js`（零依赖 Node），它同时托管静态页面并把 `/api/ai-proxy` 转发到智谱；密钥从同目录 `local.env`（已 gitignore）或环境变量读取。直接用 `file://` 打开 HTML 时代理不可用。

## 本地预览

- 仅看静态页面：浏览器直接打开根目录 `index.html`，或 `python3 -m http.server 8000` 后访问 http://localhost:8000 。
- 要在本机跑通 AI 解析/出题：运行 `node local-server.js`，再访问 http://localhost:8000/app/AARTS/index.html 。

> 发音功能建议在 Microsoft Edge / Chrome 中体验（依赖浏览器语音合成 SpeechSynthesis）。

## 一、推送到 GitHub

1. 在 GitHub 上新建一个空仓库（例如 `creativelearner-site`，不要勾选初始化 README）。
2. 在本目录初始化并提交：

```bash
git init
git add .
git commit -m "CreativeLearner 外语研学空间静态站点"
git branch -M main
git remote add origin https://github.com/<你的用户名>/creativelearner-site.git
git push -u origin main
```

## 二、后续维护

- 新增工具：在 `app/` 下新建目录并放入 `index.html`，再到根 `index.html` 的对应分组里补一张导航卡片，链接写 `app/<目录名>/index.html`。
- 替换题目 / 词表 / 课文：进入对应工具页，在文件顶部“数据区”直接修改内置内容即可。
- 浏览器录音、语音合成等能力需在 HTTPS 环境（Netlify 默认提供）下使用。

## 说明

本站点为公益教学交流用途，内置示例题目仅供演示，可按教学需要替换为真题与自编材料。
