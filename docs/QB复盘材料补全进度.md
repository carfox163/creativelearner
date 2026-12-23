# AARTS 阅读题库 · 复盘材料补全进度（云端跑批）

> 机制：Agent 直写（不用用户的免费 API key）→ 写入 `tools/review_batches/batch-rNNN.json` → `python3 tools/apply_review_batch.py tools/review_batches/batch-rXXX.json --root app/AARTS-QB/data` 校验并落盘 → 提交 main。
> 断点续跑清单：`python3 tools/qb_review_next.py --root app/AARTS-QB/data --level cet6 --type careful --limit 20`

## 字段契约（前端直接读取，不再运行时调 AI）
- `translation`：逐段译文，**段数必须等于 material 按换行切分的段数**
- `vocab`：`{term,pos,meaning,note,example}`，每篇 3 条
- `analysis`：`{sentence,structure,translation,note}`，`sentence` **必须与原文逐字一致**

## 本轮已完成（2026-12-24，云主机）

| 批次 | 内容 | 篇数 |
|---|---|---|
| batch-r001 | cet6 conclude 全 6 篇 | 6 |
| batch-r002 | cet6 tf 全 8 篇 | 8 |
| batch-r003 / r004 | cet6 short 全 22 篇 | 22 |
| batch-r005 / r006 | cet6 summary 全 22 篇 | 22 |
| batch-r007 | cet6 careful 短篇 5 篇（10/18/19/20/21） | 5 |
| **合计** | 阅读复盘材料 | **63 篇** |

累计（含此前批次）：阅读库 3651 篇中 **461 篇已补**，**3190 篇待补**。

## 缺口矩阵（剩余）

| 档位 | 缺口 |
|---|---|
| cet6 | banked 64、matching 64、careful 18（均为长篇真题式，单篇 440–1200 词） |
| cet4 | matching 47 |
| kaoyan_en | banked 40、careful 75、conclude 25、matching 42、short 30、summary 25、tf 30 |
| gaokao_en / ielts / tem4 / tem8 / toefl / zhongkao_en | 每档 230 篇（banked/careful/conclude/matching/short/summary/tf 全缺） |
| 中文类（daxue_zh、gaokao_zh、hsk4-6、mhk3-4、xingce_zh、zhongkao_zh） | 每档 150 篇 |

## 跑批顺序（既定优先级）
1. cet6 收尾：careful 18 → banked 64 → matching 64
2. cet4 matching 47（四级清零）
3. kaoyan_en 全档 → gaokao_en → ielts/tem4/tem8/toefl/zhongkao_en
4. 中文类各档 150 篇

## 注意
- 中文材料的译文按惯例译为**英文**；英文材料译为中文。
- 部分源文里混有中文词（如「老师们」「故宫」），译文按语义处理，不改原文。
- 每批写完立刻 `--dry` 试跑，通过才正式写入；每批提交一次 git，push 前 `git pull --rebase`。
- 线上发布不在本流程内：Cloudflare / Netlify 自动构建均为停止状态，需用户手动触发。
