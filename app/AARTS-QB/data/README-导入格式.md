# AARTS 题库精练版 · 导入格式规范（QB 题库）

> 用途：WorkBuddy 找题、录入后，按本规范整理成标准 JSON，放入 `app/AARTS-QB/data/`，并在 `index.json` 登记一行即可增量入库。
> 题库版与线上动态版并行：**文章与题目全部静态录入，不调用模型生成长文和出题**；仅保留生词释义、长难句、逐段对照与主观题 AI 批阅等轻量辅助。
> 字段名、取值与现有 AARTS 前端严格对齐，请勿自造字段。

## 1. 文件存放与命名

- 每一篇（或一套）题存为一个独立 JSON 文件，放 `app/AARTS-QB/data/`。
- 命名：`{level}-{序号}.json`，例：`cet4-01.json`、`cet6-03.json`、`kaoyan_en-02.json`。
- 每新增一个文件，必须在同目录 `index.json` 的 `items` 数组里登记一条（见第 5 节）。
- 编码 UTF-8；JSON 必须合法（双引号、逗号规范、无注释、无尾逗号）。

## 2. 顶层结构

```json
{
  "meta": { "...": "..." },
  "passages": [ { "...": "..." } ]
}
```

- `meta`：题目元信息（第 3 节）。
- `passages`：篇目数组，一套题可含多篇（选词 1 篇 + 匹配 1 篇 + 仔细 1–2 篇）。

## 3. meta 字段

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `id` | string | 是 | 题库唯一编号，与文件名主干一致，例 `cet4-01` |
| `level` | string | 是 | 难度代号，取值见第 6 节 |
| `lang` | string | 是 | 文章语言：`en` 英文 / `zh` 中文 |
| `title` | string | 是 | 套题标题，展示在题库目录 |
| `source` | string | 否 | 出处：年份 / 真题卷名 / 教材篇目 / 自编；便于追溯与版权核对 |
| `tags` | string[] | 否 | 题材标签，例 `["校园", "科技", "环境"]`，用于以后筛选 |
| `year` | string | 否 | 真题年份，例 `"2023"`；自编可留空 |
| `note` | string | 否 | 备注：改编说明、删减情况、版权提示等 |

## 4. passage（篇目）字段

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `type` | string | 是 | 篇目题型：`banked` 选词填空 / `matching` 段落匹配 / `careful` 仔细阅读 / `tf` 判断正误 / `short` 简答 / `summary` 摘要 / `conclude` 总结 |
| `title` | string | 否 | 篇目小标题，例 `Passage One`；留空则不显示 |
| `text` | string | 是 | 文章正文。选词篇用 `___`（至少 3 个下划线）标出空位；匹配篇各段段首标 `A.` `B.` `C.` …… 标号 |
| `words` | string[] | 条件必填 | 仅 `banked` 篇：15 个备选词（或真题给定词数），不重复、不改写 |
| `answers` | string[] | 否 | 仅 `banked` 篇：按空位顺序的正确词（供人工核对用；前端以 `quiz[].ans` 为准） |
| `quiz` | object[] | 是 | 本篇题目数组，字段见第 4.1 节 |

### 4.1 题目（quiz[]）字段

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `type` | string | 是 | 题型取值同上，与篇目 `type` 一致 |
| `q` | string | 是 | 题干。选词题题干须保留所在句的 `___` 空格，不要把答案词填进去 |
| `options` | string[] | 客观题必填 | 选项数组。客观题至少 2 项；选词题等于 `words` 全量词；匹配题覆盖全部段落标号；主观题留空数组 `[]` |
| `ans` | number / string | 是 | 客观题：正确项在 `options` 中的下标（0 起，数字）；主观题：参考答案 / 评分要点字符串 |
| `explain` | string | 否 | 解析。客观题解析以 A/B/C/D 字母指代选项；主观题写评分要点。留空前端显示默认提示 |
| `layer` | string | 否 | 仅 `careful`/推断类：`detail` 细节 / `infer` 推理 / `mainidea` 主旨标题 / `attitude` 态度目的或词义；不填默认 `detail` |
| `score` | number | 否 | 分值，缺省按题型默认（选词 0.5、匹配 1、仔细 2、判断 1） |

### 4.2 各题型录入规则

- **careful 仔细阅读（四选一）**：`options` 恰好 4 项；`ans` 为 0–3 下标；一篇建议 5 题，层次覆盖细节/推理/主旨/态度，`layer` 据实标注。
- **tf 判断正误**：`options` 固定 `["正确","错误"]`；`ans` 为 `0`（正确）或 `1`（错误）。
- **banked 选词填空**：`words` 存备选词；`options` 直接等于 `words`；`ans` 为正确词下标；题目按空位在文中出现先后排列；`text` 空位用 `___`。
- **matching 段落匹配**：`text` 段首依次 `A.` `B.` ……；`options` 为全部标号（`["A","B",…]`）；`ans` 为匹配标号下标；题干用同义改写，不照抄原句；允许一段多配、个别段漏配。
- **short 简答 / summary 摘要 / conclude 总结（主观题）**：`options: []`；`ans` 写参考答案或评分要点；`explain` 列得分要点；前端提交后走 AI 批阅，`ans` 作为对照基准。

## 5. index.json 清单格式

每新增一个题库文件，在 `index.json` 的 `items` 登记一条：

```json
{
  "file": "cet4-01.json",
  "level": "cet4",
  "type": "careful",
  "title": "样题标题",
  "tags": ["校园"],
  "count": 5,
  "source": "人工录入 / 某年真题"
}
```

| 字段 | 说明 |
|---|---|
| `file` | 数据文件名（相对 `data/` 目录） |
| `level` | 难度代号 |
| `type` | 主题型；一套多题型可填主导题型 |
| `title` | 与 `meta.title` 一致 |
| `tags` | 题材标签 |
| `count` | 题目总数 |
| `source` | 出处 |

## 6. level 难度代号对照表

| `level` | 名称 | `lang` |
|---|---|---|
| `cet4` | CET-4 四级 | en |
| `cet6` | CET-6 六级 | en |
| `zhongkao_en` | 中考英语 | en |
| `gaokao_en` | 高考英语 | en |
| `kaoyan_en` | 考研英语 | en |
| `tem4` | 专四 | en |
| `tem8` | 专八 | en |
| `ielts` | 雅思阅读 | en |
| `toefl` | 托福阅读 | en |
| `hsk4` | HSK4 汉语 | zh |
| `hsk5` | HSK5 汉语 | zh |
| `hsk6` | HSK6 汉语 | zh |
| `mhk3` | MHK 三级 | zh |
| `mhk4` | MHK 四级 | zh |
| `zhongkao_zh` | 中考语文 | zh |
| `gaokao_zh` | 高考语文 | zh |
| `daxue_zh` | 大学语文 | zh |
| `xingce_zh` | 行测·言语理解 | zh |

## 7. 录入后自查清单

1. JSON 能被 `JSON.parse` 正常解析，无注释、无尾逗号。
2. 客观题 `ans` 是数字下标，且落在 `options` 范围内；主观题 `ans` 是文字参考答案。
3. `options` 无重复项、无 `A.` `B.` 这类前缀（前端会自动剥离，但录入时尽量干净）。
4. 选词篇 `words` 与题内 `options` 一致；匹配篇标号连续、`options` 全覆盖。
5. 文章正文与题目答案对位：每题正确项确有原文依据，避免双答案歧义。
6. 已在 `index.json` 登记；`meta.id` 与文件名一致。
7. 真题注意版权：优先选用公开真题、教材公开篇目；自编练习注明 `自编`。

## 8. 完整最小样例

见同目录 `sample-cet4-01.json`（1 篇仔细阅读占位样例，链路跑通用，后续替换为真题）。
空白骨架见 `template.json`。
