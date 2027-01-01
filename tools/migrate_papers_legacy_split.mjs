// 历史旧稿「正文内嵌结构」一次性拆分回填（2027-01-01 第三十六轮 · 遗留事项 2）
// 背景：id 30/31/32/43/44/45 这 6 条早期投稿把 题目行 / 副标题行 / 摘要 / 关键词 / 中图分类号 全写在 content 里，
//       结构化列 keywords / refs / remarks / project_desc 全为空；公开页只能靠渲染层「剥离重复标题」兼容。
// 本脚本用与前端同一套解析器（app/papers/papers-core.js 的 CLPaper.parse）把老正文拆成结构化字段：
//   · 去掉正文开头与库内 title 重复的标题行、（——副标题行 / 英文标题行）
//   · 有「摘要：/关键词：」标注的老稿 → 走 CLPaper.parse 拆出 summary / keywords / content（并保留 中图分类号 等刊头行）
//   · 没有标注的老稿（如随笔/双语摘要稿）→ 只去重标题行，摘要/关键词沿用库内现值，正文原样保留
//   · refs / remarks / project_desc 仅在解析到非空值时写入（6 条老稿都没有参考文献，不会被改动）
// 用法：
//   node tools/migrate_papers_legacy_split.mjs <线上导出的 papers.json> <输出 patch.json> [输出 .sql]
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ROOT = '/home/user/Doubao/chats/38458788238670338/wt/a4';
require(ROOT + '/app/papers/papers-core.js');
const P = globalThis.CLPaper;

const [, , inFile, outJson, outSql] = process.argv;
if (!inFile || !outJson) { console.error('用法: node tools/migrate_papers_legacy_split.mjs <papers.json> <patch.json> [out.sql]'); process.exit(1); }
const rows = JSON.parse(readFileSync(inFile, 'utf8'));

function norm(s) {
  return String(s || '').replace(/[\s\u3000]+/g, '').replace(/[—–－-]+/g, '-').toLowerCase();
}
const META_RE = /^(中图分类号|文献标识码|文章编号|DOI|doi\s*[:：]|收稿日期|修回日期|作者简介|作者单位|责任编辑|开放科学|基金项目编号)\s*[:：]?/;
function cjkRatio(s) {
  const t = String(s || '').replace(/\s+/g, '');
  if (!t) return 0;
  const n = (t.match(/[\u2e80-\u9fff]/g) || []).length;
  return n / t.length;
}
const HAS_ABS_RE = /^(?:【\s*(?:摘\s*要|内容摘\s*要|内容提\s*要|Abstract)\s*】|(?:摘\s*要|内容摘\s*要|内容提\s*要|中文摘\s*要)\s*[:：]|(?:abstract|summary)\b\s*[:：])/i;
const HAS_KEY_RE = /^(?:【\s*关\s*键\s*[词字]\s*】|(?:关\s*键\s*[词字])\s*[:：]|(?:keywords?|key\s*words?)\b\s*[:：]?)/i;

function splitLegacy(row) {
  const raw = String(row.content || '').replace(/\r\n?/g, '\n');
  if (!raw.trim()) return null;
  // 只处理「结构化列为空」的老稿；已有结构化字段的条目跳过
  if (String(row.keywords || '').trim() || String(row.refs || '').trim() || String(row.remarks || '').trim() || String(row.project_desc || '').trim()) return null;
  const lines = raw.split('\n');
  let i = 0;
  const titleN = norm(row.title);
  // 1) 去掉与库里 title 重复的首行（允许其一为另一方前缀：如 title 含副标题、正文拆成两行）
  if (i < lines.length) {
    const n0 = norm(lines[i]);
    if (n0 && n0.length >= 2 && (n0 === titleN || titleN.startsWith(n0) || n0.startsWith(titleN) || titleN.includes(n0))) i++;
  }
  // 2) 副标题行（——xxx）/ 英文标题行（非中文、20~220 字的标题行）
  while (i < lines.length) {
    const L = lines[i].trim();
    if (!L) { i++; continue; }
    if (/^[—–-]{1,2}\s*\S/.test(L) && L.length <= 120) { i++; continue; }
    if (L.length >= 20 && L.length <= 220 && cjkRatio(L) < 0.05 && !/[。.!?！？]$/.test(L)) { i++; continue; }
    break;
  }
  const rest = lines.slice(i).join('\n').replace(/^\n+/, '');
  if (!rest.trim()) return null;

  const restLines = rest.split('\n');
  const hasAbs = restLines.some((l) => HAS_ABS_RE.test(l.trim()));
  const hasKey = restLines.some((l) => HAS_KEY_RE.test(l.trim()));
  const metaLines = restLines.map((l) => l.trim()).filter((l) => META_RE.test(l));

  if (!hasAbs && !hasKey) {
    // 无「摘要/关键词」标注的老稿：只去重标题，摘要/关键词沿用库内现值
    return { id: row.id, mode: 'strip-title-only', summary: null, keywords: null, refs: null, remarks: null, project_desc: null, content: rest };
  }
  const d = P.parse(rest);
  let content = String(d.content || '').trim();
  if (metaLines.length) content = metaLines.join('\n') + '\n' + content;
  return {
    id: row.id, mode: 'parsed',
    summary: (d.summary || '').trim() || null,
    keywords: (d.keywords || '').trim() || null,
    refs: (d.refs || '').trim() || null,
    remarks: (d.remarks || '').trim() || null,
    project_desc: (d.project_desc || '').trim() || null,
    content,
    _stats: d._stats
  };
}

const patches = [];
for (const r of rows) {
  const p = splitLegacy(r);
  if (p) patches.push(p);
}
writeFileSync(outJson, JSON.stringify(patches, null, 2));

if (outSql) {
  const q = (s) => "'" + String(s).replace(/'/g, "''") + "'";
  const sql = [];
  sql.push('-- 2027-01-01 第三十六轮 · 历史旧稿正文内嵌结构一次性拆分回填（生成：tools/migrate_papers_legacy_split.mjs）');
  sql.push('-- 执行前备份：backups/papers-backup-20270101-prelegacy-<时间>.json；只更新 content / summary / keywords（refs/remarks/project_desc 无值不改）');
  for (const p of patches) {
    const sets = [];
    if (p.summary !== null && p.summary !== undefined) sets.push('summary = ' + q(p.summary));
    if (p.keywords !== null && p.keywords !== undefined) sets.push('keywords = ' + q(p.keywords));
    if (p.content !== null && p.content !== undefined) sets.push('content = ' + q(p.content));
    if (sets.length) sql.push('update public.papers set ' + sets.join(', ') + ' where id = ' + Number(p.id) + ';');
  }
  writeFileSync(outSql, sql.join('\n') + '\n');
}
for (const p of patches) {
  console.log(`id=${p.id} [${p.mode}] content ${p.content.replace(/\s+/g, '').length} 字 · keywords=${p.keywords ? p.keywords.slice(0, 30) : '(不变)'} · summary=${p.summary ? p.summary.length + '字' : '(不变)'} · head=${JSON.stringify(p.content.slice(0, 36))}`);
}
console.log('共 ' + patches.length + ' 条待回填 → ' + outJson);
