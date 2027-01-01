# tools/nhce_v5 · 新视野四册课件 v5 构建管线

单文件课件（`app/nhce{rw1,rw2,ls1,ls2}/student.html`）的结构/交互升级工程：把旧 v4 页面的练习改造成
AALTS-QB 模式的「逐题交互 + 即时判分 + 完形多空 + 学情中心 + 随机组卷 + 全库搜索」引擎（v5）。

## 目录
- `extract.py`：从旧版（git 历史 `83b7876b` 的四册页面）拆出 `src/{head.tpl.html,app.js,tail.html}` 与 `data/{book}.course.json`、`data/listen.base.json`。
- `enhance.py`：数据增强 → `data/listen.v5.json`
  - 题型原子化 `t`：cloze / mcq / multi / banked / fill / words / wordbuild / expressions / spell / qa / translate
  - 完形归位：逐句完形保留整句；篇章选词完形按 `p.text` 含空段落重建整段（一段多空），并从材料里剔除含空行去重
  - 答案统一（字母串 / 文本）、空壳块删除（ls1-u3-g7、ls2-u3-g7、ls2-u4-g7）
  - 规则解析：缺失解析的客观题按原文最相邻句自动生成「X 正确。依据：…」，打 `exAuto=1`（页面标注仅供参考）
- `build.py [--apply]`：`head(册名替换)+course+listen(按册子集)+app.js+app_v5.js+tail` → `out/nhce*/student.html`；`--apply` 写回 `app/nhce*/student.html`。
- `p2.py` + `p2_zh.json`：P2 内容补齐合并（题目译文 2471 题 → 解析末尾追加「题目译文：…」；24 篇 ls2 核心听力篇目的译文/词汇/长难句解析；ls1 24 篇解析由占位升级为真实意群拆解）。`p2.py` 幂等合并进 `data/listen.v5.json`。
- `src/app.js`：v4 原引擎（原样保留，便于回退/对照）。
- `src/app_v5.js`：v5 追加层（覆盖 `qbItems/qbScore/qbSubmit/qbRedo/qbInlineHtml/qbRedraw/qbQueue/qbExportPaper/renderUnit/renderSidebar`；新增学情中心抽屉、随机组卷、题库搜索、键盘无障碍、打印样式、hash 深链）。

## 复现步骤
```bash
git show 83b7876b:app/nhcerw1/student.html > /tmp/old_rw1.html
python3 extract.py /tmp/old_rw1.html   # 需要四册旧页面时，把 old_root 指向含 app/nhce*/ 的目录
python3 enhance.py
python3 p2.py
python3 build.py --apply
```
数据快照（`data/`、`out/`）不入库，可由上面三步重建（`p2_zh.json` 为 P2 补齐数据，已入库）。

## v5 数据口径
- 块 95（rw1/rw2 各 24、ls1 25、ls2 22）；篇 477；题 2903；自动判分 2702、自评 201。
- `exAuto` 解析 648 条（系统按原文自动匹配生成，仅供参考）。
- 页面数据按册切分：每册只内嵌本册块（原 2.3–2.5 MB → 0.8–1.6 MB）。
