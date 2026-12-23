# QB 两库三方合并工具（2026-12-23 方案A）

同一批题库 JSON 被两处分别修改后，**不要整文件覆盖**：用本工具按「基线 + 两侧」做字段级三方合并。

## 为什么需要
2026-12-23 实测：本机侧 124 个 AALTS 文件的 `translation / vocab / analysis` 被重写脚本清空（152 段复盘材料消失），而云端侧缺另一批清洗成果。整文件任选一侧都会丢数据。

## 用法
```bash
# 1) 取基线（例：合并前的提交）
git archive <commit> app/AALTS-QB/data app/AARTS-QB/data | tar -x -C /tmp/base

# 2) 三方合并（base/site/repo 下均需有 <LIB>/data/）
python3 tools/qb_merge/qb_merge_3way.py \
  --base /tmp/base/app --site /path/site/app --repo ./app \
  --out /tmp/merged

# 3) 看 residual.json 的「待人工裁决」项，逐条定夺
```

## 规则摘要
1. 两侧相同 → 取该值；
2. 一侧为空、另一侧有值 → **取有值**（防脚本重写误删，本条最关键）；
3. 一侧等于基线 → 取另一侧；
4. 两侧都改：字典递归；列表长度不同取更长；字符串按脏词（`中文解析：`/`&lt;`/`[旁白]`…）少者优先，并列记入 `residual.json`；
5. 输出前统一剥离解析前缀，2 空格缩进、不补结尾换行（与库内既有格式一致）。

## 合并后必做
- `node app/AALTS-QB/data/validate-qb.js` / `node app/AARTS-QB/data/validate-qb.js`
- 抽查：`index.json` 项数与 data 目录文件数一致；被清空字段的文件已恢复；解析前缀=0。
