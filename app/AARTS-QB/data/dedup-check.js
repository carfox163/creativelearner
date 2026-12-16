#!/usr/bin/env node
/*
 * 题库查重脚本（无外部依赖，Node 内置模块）
 *
 * 用法（在仓库根目录）：
 *   node app/AARTS-QB/data/dedup-check.js                全库查重报告
 *   node app/AARTS-QB/data/dedup-check.js cet4-23.json   单文件预检：与库内现有篇目/题干比对
 *
 * 查重维度：
 *   1. 清单 file 重复（硬错误）
 *   2. 标题重复（同库内规范化标题相同；同套卷拆分多文件属结构约定，仅提醒）
 *   3. 篇目正文重复（跨文件正文指纹完全相同；空骨架占位卷不计）
 *   4. 跨文件长题干重复（短模板套话不计）
 *   5. 同文件内题干自重复（数据结构复核）
 *   6. 空骨架占位卷（正文仅 ___ 模板、无实质内容）
 *   7. 磁盘已存在但未登记进 index.json 的题目文件
 *
 * 退出码：存在 file 重复或跨文件正文重复 → 1；其余仅提醒 → 0。
 * 补题生成器在写入新批次前可先跑本脚本预检，命中重复的篇目/题干应跳过或重写。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const lib = require('./dedup-lib');

const dir = __dirname;
const SKIP_FILES = new Set(['index.json', 'template.json', 'sample-cet4-01.json']);

function loadIndex() {
  const idxPath = path.join(dir, 'index.json');
  const idx = JSON.parse(fs.readFileSync(idxPath, 'utf8'));
  return Array.isArray(idx.items) ? idx.items : [];
}

function fmtEntries(arr) {
  return arr.map(e => e.file + (e.pi != null ? '#p' + e.pi : '') + (e.q ? '：' + e.q : '')).join('， ');
}

function reportFull() {
  const items = loadIndex();
  const r = lib.detect(items, dir);
  let hard = 0;

  console.log('清单条目 ' + items.length + ' 条，开始查重…');

  if (r.fileDup.length) {
    hard += r.fileDup.length;
    console.log('✗ 清单 file 重复：' + r.fileDup.join('， '));
  }

  if (r.titleDup.length) {
    console.log('⚠ 标题重复 ' + r.titleDup.length + ' 组（同套卷拆分多文件，仅提醒）：');
    r.titleDup.forEach(g => console.log('   · ' + g.entries.join('， ')));
  }

  if (r.textDup.length) {
    hard += r.textDup.length;
    console.log('✗ 跨文件篇目正文重复 ' + r.textDup.length + ' 组：');
    r.textDup.forEach(g => console.log('   · ' + fmtEntries(g.entries)));
  }

  if (r.qDup.length) {
    console.log('⚠ 跨文件长题干重复 ' + r.qDup.length + ' 组：');
    r.qDup.forEach(g => console.log('   · ' + fmtEntries(g.entries)));
  }

  if (r.qSelfDup.length) {
    console.log('⚠ 同文件内题干自重复 ' + r.qSelfDup.length + ' 组（复核数据结构）：');
    r.qSelfDup.forEach(g => console.log('   · ' + g.self.map(s => s.file + '×' + s.count).join('， ') + '：' + g.entries[0].q));
  }

  if (r.skeletons.length) {
    console.log('⚠ 空骨架占位卷 ' + r.skeletons.length + ' 篇（正文无实质内容）：');
    r.skeletons.forEach(s => console.log('   · ' + s.file + '#p' + s.pi + '（' + s.type + '）'));
  }

  // 磁盘未登记文件
  const disk = fs.readdirSync(dir).filter(f => f.endsWith('.json') && !SKIP_FILES.has(f));
  const unregistered = disk.filter(f => !r.fileSet.has(f));
  if (unregistered.length) {
    console.log('⚠ 磁盘存在但未登记 index.json：' + unregistered.join('， '));
  }

  const clean = !r.fileDup.length && !r.textDup.length && !r.qDup.length && !r.titleDup.length
    && !r.qSelfDup.length && !r.skeletons.length && !unregistered.length;
  if (clean) console.log('✅ 未发现重复篇目 / 题干 / 标题。');
  else console.log('查重完成：标题 ' + r.titleDup.length + ' 组、正文 ' + r.textDup.length + ' 组、跨文件题干 ' + r.qDup.length + ' 组、同文件自重复 ' + r.qSelfDup.length + ' 组、空骨架 ' + r.skeletons.length + ' 篇。');
  process.exit(hard ? 1 : 0);
}

function reportOne(fileArg) {
  const fp = path.resolve(dir, fileArg);
  if (!fs.existsSync(fp)) { console.log('✗ 文件不存在：' + fileArg); process.exit(1); }
  const items = loadIndex();
  const agg = lib.collect(items, dir);
  const paper = lib.readPaper(fp);
  if (!paper) { console.log('✗ JSON 解析失败：' + fileArg); process.exit(1); }

  const self = path.basename(fp);
  let hit = 0;
  paper.passages.forEach(pg => {
    if (pg.skeleton) { console.log('⚠ 空骨架占位卷：' + pg.file + '#p' + pg.pi); return; }
    const sameText = (agg.textMap.get(pg.textFp) || []).filter(e => e.file !== self);
    if (sameText.length) { hit++; console.log('✗ 正文与已有篇目重复：' + pg.file + '#p' + pg.pi + ' ↔ ' + fmtEntries(sameText)); }
    pg.questions.forEach(qq => {
      if (!qq.q.trim() || lib.isShortTemplate(qq.q)) return;
      const sameQ = (agg.qMap.get(qq.fp) || []).filter(e => e.file !== self);
      if (sameQ.length) { hit++; console.log('⚠ 题干与已有题目重复：' + qq.q + ' ↔ ' + fmtEntries(sameQ)); }
    });
  });

  if (!hit) console.log('✅ 该文件未与库内现有篇目 / 题干重复。');
  process.exit(0);
}

const arg = process.argv[2];
if (arg) reportOne(arg); else reportFull();
