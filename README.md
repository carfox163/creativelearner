# CreativeLearner 外语研学空间 
## <a href="http://2006b.ys168.com" target="_blank"> CreativeLearner 外语研学空间 http://2006b.ys168.com 登录密码： 2006b

## <a href="https://creativelearn.netlify.app" target="_blank">在线版工具集  https://creativelearn.netlify.app
研学空间在线版工具集是面向全世界语言教学与自主学习的一组在线工具集合项目，纯静态页面（HTML + 原生 JS + 内联 CSS，部分内置大模型API接口实现互交式教学项目）。无后端、无数据库依赖，核心功能可离线使用，数据仅保存在访问者本机浏览器。

<img src="assets/creativelearner-logo.webp" alt="CreativeLearner Logo" width="175">

## AI 辅助阅读训练系统 · AI-Assisted Reading Training System（AARTS）· By CreativeLearner

在线入口：https://creativelearn.netlify.app/app/AARTS/

AARTS（AI-Assisted Reading Training System）是面向全球跨文化阅读学习者的工具，由 CreativeLearner 团队开发。它借助 AI 大模型的文本处理能力，给学习者提供阅读方面的智能辅助训练：按水平适配阅读材料、实时生词解释、阅读理解提问、批改答题、分析阅读薄弱点，帮助循序渐进提升阅读能力；区别于单纯的阅读器，核心重点在交互式训练、反馈与个性化学习。

### 覆盖难度（汉语 9 档 + 英语 9 档）

- **汉语**：HSK4、HSK5、HSK6、MHK 三级、MHK 四级、中考语文、高考语文、大学语文、行测·言语理解
- **英语**：中考英语、高考英语、CET-4、CET-6、考研英语、TEM-4 专四、TEM-8 专八、雅思阅读、托福阅读

每档均严格贴合对应考试的命题风格、词汇大纲、句子复杂度与字数区间生成材料与题目；相邻难度在词汇量、句法与思辨深度上平滑递进，不出现难度断层；全部内容为原创，适配日常应试训练。

### 题型与导出

- 题型按考试真题对应：客观题 **单选题、判断正误、信息 / 标题匹配**，主观题 **简答、摘要**；按所选难度自动勾选默认可作题型与题量，可在页面勾选题型并分别调整各题型数量，客观题在前、主观题在后。
- 客观题自动判分；主观题由 AI 按百分制（0–100）批阅，从**要点覆盖、语言准确、连贯切题**三个维度打分，附遗漏要点清单与评语；主观题单列得分，不计入客观题正确率。
- 复盘生成完毕后，可一键导出 TXT，分区为：**【文章】【题目】【答案】【解析】【重点词汇】【长难句】【对照译文】【作答记录】**；【答案】客观题列正确选项字母、主观题列参考答案；【作答记录】记录我的作答与 AI 批阅得分、评语、遗漏要点（未作答时标注「本次未作答」）。
- 历次成绩暂存本机，可在「历次成绩」旁一键清空；后续计划接入 Supabase 后端提供在线储存。

### 使用流程

1. 选择中文 / 英语难度，粘贴文章或拖入 `.txt`（留空则以系统介绍文作为默认材料）；
2. 点「开始阅读并计时」，AI 按该难度的语言、字数与题型规则调教文章并自动出题；
3. 在线作答后提交判分，复盘依次展示：**重点词汇讲解与辨析 → 长难句 / 关键句解析 → 逐段对照阅读**；
4. 支持双语点读（英文 Ryan，中文及混合 Yunyang），点喇叭朗读、再点暂停、再点继续；成绩暂存本机，后续计划接入 Supabase 后端提供在线储存。

## AI 辅助听力训练系统 · AI-Assisted Listening Training System（AALTS）· By CreativeLearner

在线入口：https://creativelearn.netlify.app/app/AALTS/

AALTS（AI-Assisted Listening Training System）是与 AARTS 平行的听力训练工具：由 AI 按水平生成听力对话 / 独白与题目，先盲听作答，提交后再显示听力稿、对照译文与解析复盘；发音由浏览器自带 TTS 在线朗读，不生成、不上传音频文件。

### 覆盖难度（汉语 7 档 + 英语 9 档）

- **汉语**：HSK3、HSK4、HSK5、HSK6、HSK 七—九级、MHK 三级、MHK 四级
- **英语**：中考英语、高考英语、CET-4、CET-6、考研英语 / 复试、TEM-4 专四、TEM-8 专八、雅思听力、托福听力

### 题型 · 遍数 · 音色

- **题型**：客观题 **单选题、判断正误、信息匹配**；主观题 **听写、摘要、翻译、复述**；按所选难度默认勾选题型与题量，可分别调整，客观题在前、主观题在后。
- **真题板块（四六级 / 高考 / 托福）**：CET-4 短篇新闻 3 篇共 7 题（每题 1 分）、长对话 2 篇共 8 题（每题 1 分）、听力篇章 3 篇共 10 题（每题 2 分）；CET-6 长对话 2 篇共 8 题（每题 1 分）、听力篇章 2 篇共 7 题（每题 1 分）、讲话 / 报道 / 讲座 3 篇共 10 题（每题 2 分）；高考英语短对话 5 段各 1 题共 5 题、长对话 / 独白 4 段共 15 题（每题 1.5 分）；托福听力校园对话 2 段各 5 题共 10 题、学术讲座 3 段各 6 题共 18 题（每题 1 分）。各板块篇数与题量可在面板 DIY，默认对齐真题；单选题数量由各板块题量之和锁定、不可手改，某板块篇数设 0 即视为不选该子题型，单次篇数上限 10 篇；录音只播放一遍，卷面给出题干与选项；四级语速 120–140 词/分钟、六级 140–160 词/分钟，整套约 25 / 30 分钟。
- **盲听模式**：默认隐藏听力稿，只听作答；提交后再显文稿与对照译文。隐藏技能：答题阶段点标题中的「材料」可提前强制展开文稿（不提交、不判分），点「盲听」收起文稿，可反复展开 / 收起。
- **Directions 与播放（真题式朗读）**：每题题干旁有单独小喇叭，大标题旁有整套连读按钮；两种按钮均支持「开始朗读并打断其他朗读 → 再点暂停本朗读 → 再点继续并顺读其余」。整套按真题卷面分层展示并朗读：一级板块大标题 → 该组 Directions → 二级篇标题 → Questions 范围句 → 材料稿 → 该篇题干。大标题按板块顺序编号，语种与考试一致——英文作 `Section One. News Report`、`Section Two. Long Conversation`…，二级篇标题作 `News Report 1`、`Long Conversation 1`…；中文作 `第一大题：短篇新闻`、`短篇新闻 1`…。每篇篇标题后附 Questions 范围句：两题作 `Questions 1 and 2 are based on the news report you have just heard.`，三题及以上作 `Questions 5 to 7 are based on the news report you have just heard.`（题号按全局连续编号，篇名随板块取 news report / conversation / passage / lecture；中文考试中译为「第 X 至 Y 题基于你刚听到的…」）。Directions 英文读真题模板正文（篇目数量、录音一遍/两遍为配置变量），中文读「第N大题：」。标题 / Directions / 篇标题后各停 1 秒，材料读完停 2 秒再出题干；题间统一停 10 秒；材料稿只朗读不展示（盲听），题干展示并朗读，选项只展示不朗读。题干朗读前缀为 `Question 1，Question 2…`；材料稿行首角色标记（W:/M:/男:/女: 等）仅在文字稿显示、不读出；朗读进度条实时显示「Question x / 共 y」，进度条可拖动 / 点击跳转指定题目。导出的录音稿按「板块大标题 → Directions → 篇标题 → Questions 范围句 → 材料台词 → 该篇 Question 题干」分层（小题紧跟所属篇目，不把材料连读、小题连排），题间停顿统一 10 秒；顶部 Directions 框仅展示答题说明文案，不挂「Directions：」字样。
- **听写编排**：听写专项每句朗读两遍，两遍之间按句子长短留 8–15 秒书写间隔；提交后 AI 对照原文批阅。
- **材料遍数**：默认播一遍，勾选「精听模式」可听两遍；任意单句可单独重听，不计入遍数。
- **音色**：默认四音色——英语男声 Ryan、英语女声 Sonia、中文男声 Yunyang、中文女声 Xiaoxiao；对话按角色分配男女声，独白按语言选默认音色。
- 客观题自动判分；主观题由 AI 按百分制批阅（要点覆盖 / 语言准确 / 连贯切题三维度 + 遗漏要点 + 评语），单列得分；复盘依次展示重点词汇、关键句解析、听力稿对照译文。导出拆为两个 TXT：**试卷复盘**（同 AARTS 八段结构，含作答记录）与**录音稿**（朗读女格式：对话标 `[男]`/`[女]`、独白不加标签，插入 `[停顿1秒]`/`[停顿3秒]`/`[停顿6/10秒]` 停顿符号，可直接导入 TTS 软件生成 MP3）。

### 使用流程

1. 选择中文 / 英语难度，粘贴素材或拖入 `.txt`（留空则 AI 原创生成）；
2. 点「开始听力训练」，AI 先准备听力稿分段与题目；材料就绪后不自动朗读，点「播放听力材料」再开始播放；
3. 盲听作答后提交判分：客观题自动判分，主观题由 AI 百分制批阅并回填三维度得分、遗漏要点与评语；复盘依次展示：重点词汇讲解与辨析 → 关键句 / 信息点解析 → 听力稿对照译文；
4. 支持暂停 / 继续 / 重播、单句重听、题目连读；成绩暂存本机，可一键清空；后续计划接入 Supabase 后端提供在线储存。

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
    ├── 12-阅读速度训练/index.html
    ├── AARTS/index.html（AI辅助阅读训练系统）
    ├── AALTS/index.html（AI辅助听力训练系统）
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

共 24 个工具 / 模板页，分组见首页导航：词汇与复习、听力阅读精读、输出练习、题库与测评、备课教研互评、班级激励、趣味情境、资源管理与样板。

## AI 解析代理（服务端函数）

AARTS 阅读与 AALTS 听力系统的材料生成、出题、重点词汇辨析、关键句解析与对照译文，均经本站 Netlify 函数 `netlify/functions/ai-proxy.mjs` 转发到接入的大模型（硅基流动 GLM-4-9B / 智谱 glm-4-plus，由主页加密开关选择）。代理以 SSE 流式逐 token 透传上游响应，避免缓冲等待期间边缘收不到字节而触发空闲超时。

- API Key **只**配置在 Netlify 环境变量（`SILICONFLOW_API_KEY` / `ZHIPU_API_KEY`），不写入前端代码、不对访客展示。
- 部署后在 Netlify 后台：Site configuration → Environment variables → 分别新增 `SILICONFLOW_API_KEY`（硅基流动）与 `ZHIPU_API_KEY`（智谱），值为完整密钥，保存后重新发布。
- 本地调试：在仓库根目录运行 `node local-server.js`（零依赖 Node），它同时托管静态页面并把 `/api/ai-proxy` 流式转发到上游模型；密钥从同目录 `local.env`（已 gitignore）或环境变量读取。直接用 `file://` 打开 HTML 时代理不可用。

## 本地预览

- 仅看静态页面：浏览器直接打开根目录 `index.html`，或 `python3 -m http.server 8000` 后访问 http://localhost:8000 。
- 要在本机跑通 AI 解析/出题：运行 `node local-server.js`，再访问 http://localhost:8000/app/AARTS/index.html 或 http://localhost:8000/app/AALTS/index.html 。

> 发音功能建议在 Microsoft Edge / Chrome 中体验（依赖浏览器语音合成 SpeechSynthesis）。

## 后续维护及增量计划

- 新增工具：在 `app/` 下新建目录并放入 `index.html`，再到根 `index.html` 的对应分组里补一张导航卡片，链接写 `app/<目录名>/index.html`。
- 替换题目 / 词表 / 课文：进入对应工具页，在文件顶部“数据区”直接修改内置内容即可。
- 浏览器录音、语音合成等能力需在 HTTPS 环境（Netlify 默认提供）下使用。
- CreativeLearner 团队将持续投入，推进长期项目增量建设，补充完善上文所列全部计划项目框架，包括后续计划接入Supabase 后端提供在线储存等。

## 说明

本站点为公益教学交流用途，内置示例题目仅供演示，可按教学需要替换为真题与自编材料。
