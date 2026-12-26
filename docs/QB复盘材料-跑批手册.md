# AARTS-QB 复盘材料自动补全 · 跑批手册（给定时任务用）

> 每次触发都先读本文件，再动手。最新统计以脚本为准，不要相信记忆。

## 环境与仓库
- 机器：云主机（vm，Linux），`Bash` 工具。
- 仓库：`/home/user/Doubao/chats/38458788238670338/creativelearner`，只有 `main` 分支。
- 提交身份：`git -c user.name=carfox163 -c user.email=carfox163@users.noreply.github.com commit ...`
- **推送策略（用户 2026-12-24 指定）**：每批只 `git commit` 落本地，**不 push**；等全部 3651 篇补完后一次性 `git push origin main`。全部完成时再 push 一次并在提交信息里写总结。

## 数据结构契约（三重校验会拦）
单套 `passages[i]` 增加三个字段：
- `translation`：字符串数组，**段数 = 正文按换行切分去空行后的段数**。
  - 英文档：中文译文。
  - 中文档：**英文译文**（双语对照口径，2026-12-24 用户拍板）。
- `vocab`：3 条，`{term,pos,meaning,note,example}`。
  - 英文档：英文词条，`meaning` 中文释义。
  - 中文档：中文词条，`meaning` 中文释义。
- `analysis`：1 条，`{sentence,structure,translation,note}`。
  - `sentence` **必须逐字出现在 `passage.text` 中**（含 `___` 空格、引号、标点）。
  - 英文档：`structure` 中文析句、`translation` 中文译文；中文档：`sentence` 中文原句、`translation` 英文对应表达。

## 跑批步骤（每批）
```bash
cd /home/user/Doubao/chats/38458788238670338/creativelearner
# 1) 取待补篇目（file/pid/type/level/title/paras/text）
python3 tools/qb_review_next.py --root app/AARTS-QB/data --level <lv> --type <tp> --limit N
# 2) 读原文
python3 -c "import json;print(json.load(open('app/AARTS-QB/data/<file>.json'))['passages'][<pid>]['text'])"
# 3) 写批次包 tools/review_batches/batch-rNNN.json（勿撞号，现有最大 r024 → 下一批 r025 起）
# 4) 干跑校验
python3 tools/apply_review_batch.py tools/review_batches/batch-r024+.json --root app/AARTS-QB/data --dry
# 5) 正式写入
python3 tools/apply_review_batch.py tools/review_batches/batch-rNNN.json --root app/AARTS-QB/data
# 6) 本地提交（不 push）
git add -A && git -c user.name=carfox163 -c user.email=carfox163@users.noreply.github.com commit -q -m "题库复盘材料：<档位>/<题型> N 篇（编号，批 rNNN）"
```

写批次的生成脚本放 `/tmp/mk_rNNN.py`，复用辅助函数：
```python
def v(t,p,m,n,e): return {"term":t,"pos":p,"meaning":m,"note":n,"example":e}
def a(file,pid,key,given,st,tr,n):   # given=手写原句；若不在原文则用 find 切片兜底
```

## 缺口顺序（每批严格按此推进）
1. cet6 matching（60）
2. cet4 matching（47）
3. kaoyan_en：careful 75 → matching 42 → banked 40 → short 30 → tf 30 → conclude 25 → summary 25
4. gaokao_en / ielts / tem4 / tem8 / toefl / zhongkao_en 各 230
5. 中文类（英文译文）：daxue_zh → gaokao_zh → zhongkao_zh → hsk4 → hsk5 → hsk6 → mhk3 → mhk4 → xingce_zh，各 150

- 英文长篇（matching/长 careful）每批 2–4 篇；常规 careful/banked 每批 6–8 篇；中文短篇每批 10–14 篇。
- 单批上限按“单次触发能在 15 分钟内跑完”为准，宁少不超时。

## 每批后
- 更新 `docs/QB复盘材料补全进度.md`（批次表 + 累计数字 + 缺口矩阵），每 5 批提交一次台账，避免每批都改文档。
- 统计口径：
```bash
python3 - <<'PY'
import json,glob,collections
tot=0;done=0;gap=collections.Counter()
for f in glob.glob('app/AARTS-QB/data/*.json'):
    if f.endswith('index.json'):continue
    for p in json.load(open(f))['passages']:
        tot+=1
        if p.get('translation'):done+=1
        else:gap[(json.load(open(f))['meta']['level'],p['type'])]+=1
print('总',tot,'已补',done,'待补',tot-done)
for k,v in sorted(gap.items()):print(k,v)
PY
```

## 停止条件
- 待补 = 0 → 更新台账写“全部完成”，`git push origin main`，并在回复里报告总篇数与提交哈希。
- 若连续两批 dry 校验失败且无法定位，停止自动化，把失败篇目与原因写进 `docs/QB复盘材料-跑批手册.md` 末尾的“阻塞记录”并告知用户。

## 阻塞记录
（暂无）
