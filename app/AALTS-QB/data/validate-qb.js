#!/usr/bin/env node
/*
 * 听力题库录入自检脚本（无外部依赖，Node 内置模块）
 *
 * 用法（在仓库根目录）：
 *   node app/AALTS-QB/data/validate-qb.js              校验清单 index.json 与全部已登记题目
 *   node app/AALTS-QB/data/validate-qb.js cet6-l46.json   单独校验 data 目录下某个题目文件
 *
 * 校验口径与前端 AALTS-QB/index.html 的读取字段一一对应：
 *   - 清单 index.json：items[] 的 file / level / type / title / tags / count / source
 *   - 题目 data/<file>：meta + passages[]，passage.type/title/text/words/answers/quiz[]
 *   - quiz[]：type / q / options / ans / explain / score
 *
 * 题型：
 *   客观 sdialog / ldialog / single / match / tf
 *   主观 dictation / summary / translation / retelling / short
 */
'use strict';
const fs = require('fs');
const path = require('path');
const lib = require('./dedup-lib');

const dir = __dirname;
const TYPES = ['sdialog', 'ldialog', 'single', 'match', 'tf', 'dictation', 'summary', 'translation', 'retelling', 'short'];
const SUBJ = ['dictation', 'summary', 'translation', 'retelling', 'short'];
/* 基线标配（题型口径，旧标配 +10）：各题型目标套卷数；低于此记缺口提醒 */
const TARGET = { sdialog: 40, ldialog: 40, single: 40, match: 30, tf: 30, short: 25, summary: 25, translation: 25, retelling: 25, dictation: 25 };
const FOUR_CHOICE = ['sdialog', 'ldialog', 'single'];
const LEVELS = ['hsk3', 'hsk4', 'hsk5', 'hsk6', 'hsk7_9', 'zhongkao_en', 'gaokao_en', 'cet4', 'cet6', 'kaoyan_en', 'tem4', 'tem8', 'ielts', 'toefl', 'mhk3', 'mhk4'];

// 兜底项：不建议出现「以上都对 / 都不对 / 以上全部 / all of the above / none of the above」等泄题式选项
const BANK_RE = /以上都对|以上都不对|以上全部|以上皆是|两者皆是|all of the above|none of the above|both A and B|both B and A/i;

const errors = [];
const warns = [];

function quizAnsIndex(q) {
  let a = Array.isArray(q.ans) ? q.ans[0] : q.ans;
  if (typeof a === 'string') {
    const L = a.trim().toUpperCase();
    if (/^[A-P]$/.test(L)) return L.charCodeAt(0) - 65;
    const n = parseInt(a, 10);
    return Number.isNaN(n) ? null : n;
  }
  return Number.isInteger(a) ? a : null;
}

function checkQuiz(q, where) {
  if (!q || typeof q !== 'object') { errors.push(where + ' 题目为空对象'); return; }
  if (!TYPES.includes(q.type)) errors.push(where + ' 未知题型: ' + q.type);
  if (!q.q || !String(q.q).trim()) errors.push(where + ' 题干 q 为空');
  const opts = Array.isArray(q.options) ? q.options.map(String) : [];
  const subj = SUBJ.includes(q.type);

  if (subj) {
    if (opts.length) warns.push(where + ' 主观题 options 应为空数组 []，当前 ' + opts.length + ' 项');
    if (typeof q.ans !== 'string' || !q.ans.trim()) errors.push(where + ' 主观题 ans 应为参考答案 / 评分要点字符串');
    if (q.score != null && Number(q.score) !== 0) errors.push(where + ' 主观题 score 应为 0，当前 ' + q.score);
  } else {
    if (opts.length < 2) errors.push(where + ' 客观题选项不足 2 项');
    const seen = new Set();
    opts.forEach(o => { const k = o.trim().toLowerCase(); if (seen.has(k)) warns.push(where + ' 选项重复: ' + o); seen.add(k); });
    const n = quizAnsIndex(q);
    if (n === null) errors.push(where + ' ans 无法解析为下标: ' + JSON.stringify(q.ans));
    else if (n < 0 || n >= opts.length) errors.push(where + ' ans=' + n + ' 越界（options=' + opts.length + '）');
    if (q.type === 'tf' && JSON.stringify(opts) !== JSON.stringify(['正确', '错误'])) {
      warns.push(where + ' tf 选项建议固定为 ["正确","错误"]');
    }
    if (FOUR_CHOICE.includes(q.type) && opts.length !== 4) {
      errors.push(where + ' 四选一选项应为 4 项，当前 ' + opts.length + ' 项');
    }
    if (q.type === 'match' && opts.length !== 4) {
      warns.push(where + ' match 选项建议 4 项，当前 ' + opts.length + ' 项');
    }
  }

  // —— 出题质量规则（参考 quiz-generator 质量清单）——
  const explain = q.explain == null ? '' : String(q.explain).trim();
  if (!explain) warns.push(where + ' 缺解析 explain（客观题应逐项说明，主观题写评分要点）');
  else if (explain.replace(/[，。、；：！？\s\.\,\;\:\!\?\(\)（）]/g, '').length < 6) {
    warns.push(where + ' 解析偏薄，建议补充干扰项为何错 / 评分要点');
  }
  opts.forEach(o => { if (BANK_RE.test(o)) warns.push(where + ' 兜底项不建议使用: ' + o); });
}

function checkPaper(fp, entry) {
  const fi = entry ? entry.file : path.basename(fp);
  let data;
  try { data = JSON.parse(fs.readFileSync(fp, 'utf8')); }
  catch (e) { errors.push(fi + ' JSON 解析失败: ' + e.message); return; }

  const base = path.basename(fp, '.json');
  const meta = data.meta || {};
  if (meta.id != null && meta.id !== base) errors.push(fi + ' meta.id=' + meta.id + ' 与文件名主干 ' + base + ' 不符');
  if (!meta.level) errors.push(fi + ' meta.level 缺失');
  else if (!LEVELS.includes(meta.level)) warns.push(fi + ' meta.level 不在常用表内: ' + meta.level);
  if (!meta.lang) errors.push(fi + ' meta.lang 缺失（en/zh）');
  if (!meta.title) errors.push(fi + ' meta.title 缺失');

  const passages = Array.isArray(data.passages) ? data.passages : [];
  if (!passages.length) errors.push(fi + ' passages 为空');
  let cnt = 0;
  passages.forEach((p, pi) => {
    const where = fi + ' p' + pi;
    if (!TYPES.includes(p.type)) errors.push(where + ' 篇目题型未知: ' + p.type);
    if (!p.text || !String(p.text).trim()) errors.push(where + ' 正文 text 为空');
    const quiz = Array.isArray(p.quiz) ? p.quiz : [];
    if (!quiz.length) warns.push(where + ' 无题目');
    quiz.forEach((q, qi) => { checkQuiz(q, where + ' q' + (qi + 1)); cnt++; });
  });
  if (entry && entry.count != null && entry.count !== cnt) {
    errors.push(fi + ' 清单 count=' + entry.count + '，实际题数=' + cnt);
  }
  return cnt;
}

function main() {
  const arg = process.argv[2];
  if (arg) {
    const fp = path.resolve(dir, arg);
    if (!fs.existsSync(fp)) { errors.push('文件不存在: ' + arg); }
    else checkPaper(fp, null);
  } else {
    const idxPath = path.join(dir, 'index.json');
    if (!fs.existsSync(idxPath)) { errors.push('清单 index.json 不存在'); finish(); return; }
    let idx;
    try { idx = JSON.parse(fs.readFileSync(idxPath, 'utf8')); }
    catch (e) { errors.push('index.json 解析失败: ' + e.message); finish(); return; }
    const items = Array.isArray(idx.items) ? idx.items : [];
    if (!items.length) warns.push('清单 items 为空，题库尚未登记');
    let total = 0;
    items.forEach(it => {
      if (!it.file) { errors.push('清单条目缺 file: ' + JSON.stringify(it)); return; }
      if (!LEVELS.includes(it.level)) warns.push(it.file + ' level 不在常用表内: ' + it.level);
      if (!it.type) errors.push(it.file + ' 缺 type 题型字段');
      const fp = path.join(dir, it.file);
      if (!fs.existsSync(fp)) { errors.push(it.file + ' 清单登记但文件不存在'); return; }
      const cnt = checkPaper(fp, it);
      if (typeof cnt === 'number') total += cnt;
    });
    console.log('清单条目 ' + items.length + ' 条，题目总数 ' + total + ' 道。');
    reportGap(items);
    runDedup(items);
  }
  finish();
}

/* 基线缺口矩阵：按题型口径标配统计各档套卷缺口（提醒级，不阻断校验） */
function reportGap(items) {
  const by = {};
  items.forEach(it => { if (it.level && it.type) { (by[it.level] = by[it.level] || {})[it.type] = (by[it.level][it.type] || 0) + 1; } });
  let miss = 0;
  Object.keys(by).sort().forEach(lv => {
    const row = by[lv];
    Object.entries(TARGET).forEach(([t, goal]) => {
      const n = row[t] || 0;
      if (n < goal) { miss += goal - n; warns.push('基线缺口 ' + lv + '/' + t + ': ' + n + '/' + goal + '（缺 ' + (goal - n) + ' 套）'); }
    });
  });
  console.log('基线目标（题型口径）：' + JSON.stringify(TARGET) + '；合计缺口 ' + miss + ' 套。');
}

/* 入库查重：file / 跨文件正文重复为硬错误，其余为提醒 */
function runDedup(items) {
  const r = lib.detect(items, dir);
  r.fileDup.forEach(f => errors.push('清单 file 重复: ' + f));
  r.textDup.forEach(g => errors.push('跨文件篇目正文重复: ' + g.entries.map(e => e.file + '#p' + e.pi).join('， ')));
  r.qDup.forEach(g => warns.push('跨文件题干重复(' + g.entries.length + '): ' + g.entries[0].q.slice(0, 40) + ' ↔ ' + g.entries.map(e => e.file).slice(0, 3).join('， ')));
  r.qSelfDup.forEach(g => g.self.forEach(s => warns.push('同文件内题干自重复(' + s.count + '): ' + s.file + '：' + g.entries[0].q.slice(0, 30))));
  r.skeletons.forEach(s => warns.push('空骨架占位卷: ' + s.file + '#p' + s.pi + '（' + s.type + '）'));
  const disk = fs.readdirSync(dir).filter(f => f.endsWith('.json') && f !== 'index.json');
  disk.filter(f => !r.fileSet.has(f)).forEach(f => warns.push('磁盘存在但未登记 index.json: ' + f));
}

function finish() {
  warns.forEach(w => console.log('⚠  ' + w));
  if (errors.length) {
    console.log('❌ 校验未通过，共 ' + errors.length + ' 项：');
    errors.forEach(e => console.log('✗  ' + e));
    process.exit(1);
  }
  console.log('✅ 校验通过' + (warns.length ? '（' + warns.length + ' 条提醒）' : ''));
}

main();
