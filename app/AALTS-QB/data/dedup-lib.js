#!/usr/bin/env node
/*
 * 题库查重公共模块（无外部依赖，Node 内置模块）
 *
 * 供 validate-qb.js（入库校验）与 dedup-check.js（补题前预检）复用：
 *   - 文本归一化与指纹
 *   - 全库篇目 / 题干 / 标题 / 文件名指纹聚合
 *   - 重复分组检测（区分跨文件与同文件内自重复）
 *
 * 指纹口径：归一化后做 djb2 哈希，跨文件完全相同即判为重复；
 * 轻微改写（同义替换 / 微调语序）不会命中，属预期——查重只拦截整段照搬与撞篇目。
 *
 * 降噪规则：
 *   - 空骨架篇目（归一化后实词词数 <10，如仅含 ___ 占位）不参与正文重复判定；
 *   - 短模板题干（归一化后词数 <6，如主旨套话 "What is the main message?"）不参与跨文件题干重复判定；
 *   - 同文件内题干自重复单独聚合，供数据结构复核。
 */
'use strict';
const fs = require('fs');
const path = require('path');

/** 归一化文本：小写、只留字母数字、合并空白 */
function normText(s) {
  return String(s == null ? '' : s)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

/** 有效长度：西文按词、中文按字数（中文无空格分词，逐字计数） */
function effLen(s) {
  const n = normText(s);
  if (!n) return 0;
  let len = 0;
  for (const t of n.split(' ')) {
    const cn = (t.match(/[\u4e00-\u9fa5]/g) || []).length;
    len += cn > 0 ? cn : 1;
  }
  return len;
}

/** djb2 哈希 → 16 位 hex */
function hashFp(str) {
  let h = 5381;
  for (let i = 0; i < str.length; i++) {
    h = ((h << 5) + h + str.charCodeAt(i)) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

/** 篇目正文指纹（归一化全文哈希） */
function passageTextFp(text) { return hashFp(normText(text)); }

/** 题干指纹（归一化题干哈希） */
function questionFp(q) { return hashFp(normText(q)); }

/** 标题指纹（归一化标题哈希） */
function titleFp(title) { return hashFp(normText(title)); }

/** 空骨架：有效长度不足 10（仅占位空行 / 下划线 / 符号） */
function isSkeleton(text) { return effLen(text) < 10; }

/** 通用题型套话题干（推断 / 主旨固定句式），不参与跨文件重复判定 */
const TEMPLATE_Q_RE = /it can be (inferred|concluded|learned|learned from|seen|known|seen from) from the passage|what is the (passage )?(mainly about|main idea|main message|main subject|main topic)|we can (infer|learn|conclude) from the passage|we learn from the passage|it can be learned from the passage|what is the author'?s (attitude|main purpose)|the passage is mainly (about|concerned with)|主要观点|主要想表达|主要讨论|主要讲述|主要内容|主要问题|主要信息|概括文章|概括本文|总结本文|总结一下|归纳本文|文章主要|短文主要|作者对.{0,12}的态度|请概括|请总结|归纳要点|写出文章要点|文章的主旨|主旨是什么|根据所听内容|根据短文内容|根据文章内容|请根据.{0,8}作答|所听内容作答/i;

/** 短模板题干：有效长度不足 6，或命中通用套话句式，不参与跨文件重复判定 */
function isShortTemplate(q) {
  if (effLen(q) < 6) return true;
  return TEMPLATE_Q_RE.test(normText(q));
}

/** 读取一份题目文件，返回结构化聚合项；解析失败返回 null */
function readPaper(fp) {
  let data;
  try { data = JSON.parse(fs.readFileSync(fp, 'utf8')); }
  catch (e) { return null; }
  const meta = data.meta || {};
  const passages = Array.isArray(data.passages) ? data.passages : [];
  const items = [];
  passages.forEach((p, pi) => {
    const text = String(p.text || '');
    const quiz = Array.isArray(p.quiz) ? p.quiz : [];
    items.push({
      file: path.basename(fp),
      pi,
      type: p.type,
      text,
      skeleton: isSkeleton(text),
      textFp: passageTextFp(text),
      title: meta.title || p.title || '',
      questions: quiz.map(q => ({ q: String(q.q || ''), fp: questionFp(q.q), short: isShortTemplate(q.q) })),
    });
  });
  return { meta, passages: items };
}

/**
 * 扫描全库（清单已登记文件），聚合指纹。
 * 返回：
 *   fileSet  Set<file>
 *   titleMap Map<titleFp, Array<file>>
 *   textMap  Map<textFp, Array<{file, pi, type, skeleton}>>
 *   qMap     Map<qFp, Array<{file, pi, q, short}>>
 *   skeletons Array<{file, pi, type}>  空骨架占位卷
 */
function collect(items, dir) {
  const fileSet = new Set();
  const titleMap = new Map();
  const textMap = new Map();
  const qMap = new Map();
  const skeletons = [];

  (items || []).forEach(it => {
    if (!it.file || fileSet.has(it.file)) return;
    fileSet.add(it.file);
    const fp = path.join(dir, it.file);
    if (!fs.existsSync(fp)) return;
    const paper = readPaper(fp);
    if (!paper) return;
    const tf = titleFp(paper.meta.title || '');
    if (!titleMap.has(tf)) titleMap.set(tf, []);
    titleMap.get(tf).push(it.file);
    paper.passages.forEach(pg => {
      if (pg.skeleton) { skeletons.push({ file: pg.file, pi: pg.pi, type: pg.type }); }
      else {
        if (!textMap.has(pg.textFp)) textMap.set(pg.textFp, []);
        textMap.get(pg.textFp).push({ file: pg.file, pi: pg.pi, type: pg.type });
      }
      pg.questions.forEach(qq => {
        if (!qq.q.trim() || qq.short) return;
        if (!qMap.has(qq.fp)) qMap.set(qq.fp, []);
        qMap.get(qq.fp).push({ file: pg.file, pi: pg.pi, q: qq.q });
      });
    });
  });

  return { fileSet, titleMap, textMap, qMap, skeletons };
}

/** 取出 Map 中长度 >1 的重复分组 */
function dupGroups(map) {
  const out = [];
  map.forEach((arr, fp) => { if (arr.length > 1) out.push({ fp, entries: arr }); });
  return out;
}

/** 分组内是否跨文件 */
function crossFile(entries) { return new Set(entries.map(e => e.file)).size > 1; }

/** 分组内同文件自重复明细：file → 出现次数 */
function selfRepeat(entries) {
  const c = {};
  entries.forEach(e => { c[e.file] = (c[e.file] || 0) + 1; });
  return Object.keys(c).filter(f => c[f] > 1).map(f => ({ file: f, count: c[f] }));
}

/**
 * 全量查重检测，返回报告：
 *   fileDup   清单内重复 file
 *   titleDup  标题重复分组
 *   textDup   篇目正文重复分组（跨文件）
 *   qDup      跨文件长题干重复分组
 *   qSelfDup  同文件内题干自重复分组
 *   skeletons 空骨架占位卷
 */
function detect(items, dir) {
  const agg = collect(items, dir);
  const seenFile = new Set();
  const fileDup = [];
  (items || []).forEach(it => {
    if (!it.file) return;
    if (seenFile.has(it.file)) fileDup.push(it.file);
    seenFile.add(it.file);
  });

  const textDup = dupGroups(agg.textMap).filter(g => crossFile(g.entries));
  const qAll = dupGroups(agg.qMap);
  const qDup = qAll.filter(g => crossFile(g.entries));
  const qSelfDup = qAll.map(g => ({ fp: g.fp, entries: g.entries, self: selfRepeat(g.entries) }))
    .filter(g => g.self.length);

  return {
    fileSet: agg.fileSet,
    fileDup,
    titleDup: dupGroups(agg.titleMap),
    textDup,
    qDup,
    qSelfDup,
    skeletons: agg.skeletons,
  };
}

module.exports = {
  normText, effLen, hashFp, passageTextFp, questionFp, titleFp,
  isSkeleton, isShortTemplate, readPaper, collect, dupGroups, crossFile, selfRepeat, detect,
};
