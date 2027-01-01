// 论文板块本地 e2e 回归（Playwright，全部 API 用桩数据，不连线上库）
// 用法：node tools/e2e_papers_local.mjs   （脚本自动起 python3 http.server 在 8137 端口）
// 覆盖：公开页渲染/检索(服务端+本地兜底)/阅读器/评论、投稿表单自动识别（粘贴/导入txt/剪贴板）/预览/提交、我的投稿-修改稿/审核通知红点、管理后台全字段编辑/修改稿审核/AI 预审、移动端 390px
import { createRequire } from 'node:module';
const require2 = createRequire('/opt/vm/preinstall/npm-global/lib/node_modules/');
const { chromium } = require2('playwright');
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';

const ROOT = '/home/user/Doubao/chats/38458788238670338/wt/a4';
const PORT = 8137;
const srv = spawn('python3', ['-m', 'http.server', String(PORT), '-d', ROOT], { stdio: 'ignore' });
await new Promise(r => setTimeout(r, 1200));

const rows = JSON.parse(readFileSync('/home/user/Doubao/chats/38458788238670338/backups/papers-backup-20270101.json', 'utf8'));
function rowOf(id) { const r = rows.find(x => x.id === id); return { ...r, published_at: r.published_at || r.created_at, keywords: r.keywords || '', refs: r.refs || '', remarks: r.remarks || '', project_desc: r.project_desc || '' }; }
const sample = [
  {
    id: 501, title: '生成式人工智能赋能大学英语写作教学的实践探索——基于某应用型高校的实证研究', category: '论文',
    author_name: '张老师', published_at: '2027-01-01T02:00:00.000Z', created_at: '2027-01-01T02:00:00.000Z', updated_at: '2027-01-01T02:00:00.000Z',
    summary: '本文以某应用型高校为例，采用问卷调查与访谈相结合的方法，探讨人工智能工具在写作教学中的应用效果。',
    keywords: '生成式人工智能；大学英语；写作教学', url: '', pinned: true, sort: 0,
    content: '一、引言\n近年来，人工智能技术在外语教育领域的应用日益广泛。\n（一）研究背景\n写作是语言输出的重要形式。\n2. 研究方法\n2.1 研究对象\n本研究选取 120 名本科生。',
    refs: '[1] 张三. 人工智能与外语教学[J]. 外语电化教学, 2023(2): 45-50.', remarks: '曾在全国外语教学研讨会宣讲。', project_desc: '2026 年度校级教改项目（JY2026-18）阶段性成果。',
    comments: []
  },
  {
    id: 502, title: '课堂已死，教育永生', category: '讲座', author_name: '李同学', published_at: '2026-12-30T08:00:00.000Z', created_at: '2026-12-30T08:00:00.000Z', updated_at: null,
    summary: '当人工智能可以随时回答学生的问题时，课堂还有存在的必要吗？', keywords: '', url: 'https://example.com/x', pinned: false, sort: 0,
    content: '最近我一直在思考一个问题：当人工智能可以随时回答学生的问题时，课堂还有存在的必要吗？\n当然，这并不意味着课堂可以一成不变。', refs: '', remarks: '', project_desc: '', comments: []
  },
  rowOf(30), rowOf(44), rowOf(1),
];
sample[2].comments = [];
sample[3].comments = [];
sample[4].comments = [];

const adminPapers = sample.map(p => ({ ...p, status: p.id === 504 ? 'pending' : 'approved', ai_status: p.id === 504 ? 'skipped' : 'approved', org: p.id === 501 ? '成都工业学院' : '', contact: p.id === 501 ? 't@example.com' : '', reviewer: 'admin', reviewed_at: p.published_at }));
const adminRevs = [{
  id: 91, paper_id: 501, title: '生成式人工智能赋能大学英语写作教学的实践探索（修订版）', summary: '修订后的摘要', keywords: '生成式人工智能；写作教学',
  content: '一、引言\n修订后的正文内容。', refs: '[1] 新文献.', remarks: '', project_desc: '', category: '论文', url: '', author_name: '张老师',
  status: 'pending', feedback: '', created_at: '2027-01-01T05:00:00.000Z', paper_title: '生成式人工智能赋能大学英语写作教学的实践探索——基于某应用型高校的实证研究',
  ai_status: 'approved', ai_score: 88, ai_feedback: '结构完整，建议通过'
}];

let postLog = [];
const browser = await chromium.launch({ executablePath: '/opt/vm/preinstall/ms-playwright/chromium-1169/chrome-linux/chrome', args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await ctx.newPage();
const errors = [];
page.on('dialog', d => d.accept());
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });

await ctx.route('**/assets/cl-auth.js*', r => r.fulfill({ contentType: 'application/javascript', body: `
  window.CLAuth = {
    getSession: async () => ({ access_token: 'tok-test' }),
    getAccessToken: async () => 'tok-test',
    getProfile: async () => ({ role: 'owner', real_name: '校管理员', nickname: '校管理员' })
  };` }));
await ctx.route('**/assets/cl-account-bar.js*', r => r.fulfill({ contentType: 'application/javascript', body: '' }));
await ctx.route('**/assets/cl-ui.js*', r => r.fulfill({ contentType: 'application/javascript', body: '' }));
// 公开接口桩：带 q / cat 时模拟服务端 papers_search 过滤并回 mode=server；不带则全量 mode=none
await ctx.route('**/api/papers-public**', async r => {
  const req = r.request();
  if (req.method() === 'POST') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, message: '评论已提交，等待审核。' }) });
  const u = new URL(req.url());
  const q = (u.searchParams.get('q') || '').trim();
  const cat = (u.searchParams.get('cat') || '').trim();
  if (!q && !cat) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ papers: sample, search: { q: '', cat: '全部', mode: 'none' } }) });
  const toks = q ? q.toLowerCase().split(/\s+/).filter(Boolean) : [];
  const out = sample
    .filter(p => !cat || cat === '全部' || p.category === cat)
    .filter(p => toks.every(t => [p.title, p.author_name, p.summary, p.keywords, p.category, p.content].join('\n').toLowerCase().includes(t)));
  return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ papers: out, search: { q, cat: cat || '全部', mode: 'server' } }) });
});
await ctx.route('**/api/papers-submit**', async r => {
  if (r.request().method() !== 'POST') {
    if (r.request().url().includes('action=notif-unread')) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, unread: 2 }) });
    return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ papers: [] }) });
  }
  const body = r.request().postDataJSON();
  postLog.push(body);
  if (body.action === 'revision-ai-review') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, recommend: 'pass', message: 'AI 预审已完成' }) });
  if (body.action === 'notif-read') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, updated: 1 }) });
  if (body.action === 'revise') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, revision: true, revision_id: 91, need_revision_ai: true, message: '修改稿已提交审稿；管理员审核通过后覆盖旧版上线。', paper: { id: 501, status: 'approved' } }) });
  if (body.draft) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, paper: { id: 777, status: 'draft' }, message: '已存草稿' }) });
  return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, message: '投稿已提交，等待审核', paper: { id: 888, status: 'pending' }, need_ai: false }) });
});
await ctx.route('**/api/papers-admin**', async r => {
  const req = r.request();
  if (req.url().includes('action=me')) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, is_owner: true, role: 'owner', name: '校管理员' }) });
  if (req.method() === 'POST') {
    const b = req.postDataJSON(); postLog.push(b);
    return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, message: '操作成功' }) });
  }
  return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ papers: adminPapers, comments: [{ id: 1, paper_id: 501, guest_name: '访客', content: '写得好', status: 'pending', created_at: '2027-01-01T03:00:00.000Z', paper_title: sample[0].title }], revisions: adminRevs }) });
});

let pass = 0, fail = 0;
const ok = (c, name, extra) => { if (c) { pass++; console.log('  ✓', name); } else { fail++; console.log('  ✗', name, extra === undefined ? '' : JSON.stringify(extra)); } };

// ================= 公开页 =================
await page.goto(`http://127.0.0.1:${PORT}/app/papers/index.html`, { waitUntil: 'networkidle' });
await page.waitForTimeout(400);
let cards = await page.locator('#paperList .card').count();
ok(cards === 5, '公开页渲染 5 张卡片', cards);
const firstMeta = await page.locator('#paperList .card').first().locator('.paper-meta').innerText();
ok(/作者：张老师/.test(firstMeta) && /发布时间：2027-01-01/.test(firstMeta), '卡片显示 作者（投稿人）+ 发布时间', firstMeta);
const cnt = await page.locator('#count').innerText();
ok(/共 5 篇/.test(cnt) && /当前显示 5 篇/.test(cnt), '计数条正确', cnt);
// 2027-01-01 第三十六轮：进页面即拉未读审核通知，我的投稿按钮出红点
const dotTxt = await page.locator('#mineDot').innerText();
ok((await page.locator('#mineDot').isVisible()) && dotTxt === '2', '我的投稿按钮显示未读通知红点 2', dotTxt);

// 检索（服务端 papers_search：带 q 请求，返回 mode=server）
let lastPubSearch = '';
await page.route('**/api/papers-public**', async route => { lastPubSearch = route.request().url(); await route.fallback(); });
await page.fill('#q', '张老师');
await page.waitForTimeout(500);
cards = await page.locator('#paperList .card').count();
ok(cards === 1, '按作者检索命中 1 篇', cards);
ok(/q=/.test(lastPubSearch) && (await page.locator('#count').innerText()).includes('服务端全文检索'), '检索走服务端接口并显示「服务端全文检索」', [lastPubSearch, await page.locator('#count').innerText()]);
await page.unroute('**/api/papers-public**');
await page.fill('#q', '写作教学 实证');
await page.waitForTimeout(300);
cards = await page.locator('#paperList .card').count();
ok(cards === 1, '多关键词 AND 检索命中 1 篇', cards);
await page.fill('#q', '不存在的词xyz');
await page.waitForTimeout(300);
ok((await page.locator('#paperList').innerText()).includes('没有匹配'), '无结果时给出提示');
await page.click('#qClear');
await page.waitForTimeout(300);
ok((await page.locator('#paperList .card').count()) === 5, '清空检索恢复 5 篇');
// 分类 + 检索联动
await page.click('.filters button[data-cat="讲座"]');
await page.waitForTimeout(200);
ok((await page.locator('#paperList .card').count()) === 1, '分类筛选：讲座 1 篇');
await page.click('.filters button[data-cat="全部"]');

// 站内阅读器
await page.locator('#paperList .card .paper-title').first().click();
await page.waitForSelector('.reader', { timeout: 4000 });
const rText = await page.locator('.reader-body').innerText();
ok(rText.includes('摘　要') || rText.includes('摘 要'), '阅读器显示摘要块');
ok(/作者：张老师/.test(rText) && /发布时间：2027-01-01/.test(rText), '阅读器作者栏含 作者 + 发布时间', rText.slice(0, 120));
ok((await page.locator('.reader-body h2').count()) >= 3, '正文小标题渲染为 h2/h3', await page.locator('.reader-body h2').count());
ok(rText.includes('参考文献') && rText.includes('项目说明') && rText.includes('备注'), '参考文献 / 项目说明 / 备注 分节渲染');
ok(rText.includes('生成式人工智能；大学英语；写作教学'), '关键词行渲染');
await page.locator('.reader-fs button').last().click();
ok((await page.locator('.reader-fs .fs-val').innerText()) !== '100%', '字号调节生效', await page.locator('.reader-fs .fs-val').innerText());
await page.locator('.reader-x').click();
ok((await page.locator('.reader').count()) === 0, '阅读器关闭');
// 旧稿（id 30）渲染不重复标题
await page.locator('#paperList .card .paper-title').nth(2).click();
await page.waitForSelector('.reader');
const oldHtml = await page.locator('.reader-body').innerHTML();
ok((oldHtml.match(/<h1>/g) || []).length === 1, '旧稿只渲染一个 h1（不重复标题）', (oldHtml.match(/<h1>/g) || []).length);
ok((oldHtml.match(/pp-abs/g) || []).length === 1, '旧稿摘要块不重复', (oldHtml.match(/pp-abs/g) || []).length);
await page.locator('.reader-x').click();
// 评论
await page.locator('.comment-toggle').first().click();
await page.locator('.comments form input').first().fill('访客甲');
await page.locator('.comments form textarea').first().fill('很有启发');
await page.locator('.comments form button[type=submit]').first().click();
await page.waitForTimeout(400);
ok((await page.locator('.comments form .msg').first().innerText()).includes('评论已提交'), '评论提交成功提示', await page.locator('.comments form .msg').first().innerText());

// ================= 投稿表单 =================
await page.click('#submitBtn');
await page.waitForTimeout(300);
ok(await page.locator('#submitForm').isVisible(), '点击「我要投稿」打开表单');
ok((await page.locator('#ownerTip').getAttribute('class') || '').includes('hidden') === false, 'owner 账号显示免审提示');
const labels = await page.locator('#paperForm label').allInnerTexts();
const allLabels = labels.join('|');
ok(['题目', '摘要', '关键字', '正文', '参考文献', '项目说明', '备注'].every(k => allLabels.includes(k)), '表单包含全部字段：题目/摘要/关键字/正文/参考文献/项目说明/备注', allLabels);
ok((await page.locator('#fAuthor').inputValue()) === '校管理员', '署名自动带入登录账号');

// 粘贴整篇 → 自动识别排版
const article = `生成式人工智能赋能大学英语写作教学的实践探索
——基于某应用型高校的实证研究
摘  要：随着生成式人工智能的快速发展，大学英语写作教学面临新的机遇与挑战。本文以某应用型
高校为例，探讨人工智能工具在写作教学中的应用效果。研究发现，合理使用能够提升写作兴趣。
关 键 词：生成式人工智能；大学英语；写作教学
中图分类号：G642
一、引言
近年来，人工智能技术在外语教育领域的应用日益广泛。国内外学者围绕人工智能辅助写作
教学开展了大量研究。
（一）研究背景
写作是语言输出的重要形式，传统的写作教学方法存在反馈周期长的问题。
参考文献
[1] 张三. 人工智能与外语教学[J]. 外语电化教学, 2023(2): 45-50.
项目说明：本文为 2026 年度校级教学改革研究项目阶段性成果。
备  注：本文曾在研讨会宣讲。`;
await page.fill('#fContent', article);
await page.dispatchEvent('#fContent', 'paste');
await page.waitForTimeout(500);
const fv = async id => await page.locator('#' + id).inputValue();
ok((await fv('fTitle')).includes('生成式人工智能') && (await fv('fTitle')).includes('——基于某应用型高校'), '自动识别题目+副标题', await fv('fTitle'));
ok((await fv('fSummary')).startsWith('随着生成式人工智能'), '自动识别摘要', (await fv('fSummary')).slice(0, 30));
ok((await fv('fKeywords')) === '生成式人工智能；大学英语；写作教学', '自动识别关键字', await fv('fKeywords'));
ok((await fv('fRefs')).includes('[1] 张三'), '自动识别参考文献');
ok((await fv('fProject')).includes('校级教学改革研究项目'), '自动识别项目说明');
ok((await fv('fRemarks')).includes('研讨会宣讲'), '自动识别备注');
const bodyAfter = await fv('fContent');
ok(!bodyAfter.includes('中图分类号') && bodyAfter.includes('一、引言') && !bodyAfter.includes('参考文献'), '正文去掉刊头信息与已拆出字段（不重复）', bodyAfter.slice(0, 80));
ok(bodyAfter.includes('大学英语写作教学面临新的机遇与挑战。本文以某应用型\n高校为例') === false, 'PDF 硬换行已并回同一段', bodyAfter);

// 预览
await page.click('#formPreview');
await page.waitForSelector('.reader', { timeout: 4000 });
const pv = await page.locator('.reader-body').innerText();
ok(pv.includes('摘　要') && pv.includes('关键词') && pv.includes('参考文献'), '预览按结构化排版渲染', pv.slice(0, 80));
await page.locator('.reader-x').click();

// 导入 txt
await page.locator('#txtFile').setInputFiles({ name: '论文.txt', mimeType: 'text/plain', buffer: Buffer.from('另一篇论文题目\n摘要：这是导入文档的摘要内容，说明测试用途。\n关键词：导入；测试\n正文第一段很长很长，用来测试导入。\n参考文献\n[1] 导入文献.\n', 'utf8') });
await page.waitForTimeout(500);
ok((await fv('fTitle')) === '另一篇论文题目' && (await fv('fSummary')).includes('导入文档的摘要'), '导入 txt 覆盖并识别字段', await fv('fTitle'));

// 一键粘贴（stub clipboard）
await page.evaluate(() => { Object.defineProperty(navigator, 'clipboard', { value: { readText: async () => '剪贴板文章标题\n摘要：来自剪贴板的摘要内容。\n关键词：剪贴板\n正文段落。' }, configurable: true }); });
await page.click('#btnPaste');
await page.waitForTimeout(400);
ok((await fv('fTitle')) === '剪贴板文章标题', '一键粘贴并自动排版', await fv('fTitle'));

// 必填校验：清空摘要
await page.fill('#fSummary', '');
await page.click('#formSave');
await page.waitForTimeout(200);
ok((await page.locator('#formMsg').innerText()).includes('摘要'), '缺摘要客户端拦截', await page.locator('#formMsg').innerText());
await page.fill('#fSummary', '补齐摘要');
await page.fill('#fTitle', '待提交稿件');
await page.fill('#fContent', '正文内容');
await page.click('#formSave');
await page.waitForTimeout(600);
const lastPost = postLog[postLog.length - 1];
ok(lastPost && lastPost.title === '待提交稿件' && lastPost.summary === '补齐摘要' && lastPost.keywords !== undefined && lastPost.refs !== undefined && lastPost.project_desc !== undefined && lastPost.remarks !== undefined, '提交 payload 携带全部新字段', lastPost);
ok((await page.locator('#mineMsg').innerText()).includes('投稿已提交'), '提交成功在「我的投稿」顶部提示', await page.locator('#mineMsg').innerText());

// 我的投稿（返回 GET papers 列表）
await ctx.unroute('**/api/papers-submit**');
const mine = [
  { id: 501, author_id: 'u', title: sample[0].title, summary: sample[0].summary, content: sample[0].content, keywords: sample[0].keywords, refs: sample[0].refs, remarks: '', project_desc: '', category: '论文', url: '', author_name: '张老师', status: 'approved', ai_status: 'approved', created_at: '2026-12-31T00:00:00.000Z', published_at: '2027-01-01T02:00:00.000Z', updated_at: '2027-01-01T02:00:00.000Z', org: '成都工业学院', contact: 't@example.com',
    latest_revision: adminRevs[0], pending_revision: adminRevs[0] },
  { id: 660, title: '待审稿件', summary: 's', content: 'c', category: '论文', status: 'pending', ai_status: 'skipped', created_at: '2026-12-30T00:00:00.000Z', latest_revision: null, pending_revision: null },
  { id: 777, title: '草稿标题', summary: '', content: '草稿内容', category: '论文', status: 'draft', created_at: '2027-01-01T00:00:00.000Z', latest_revision: null, pending_revision: null },
];
const mineNotifs = [
  { id: 301, paper_id: 501, revision_id: 91, kind: 'revision_rejected', title: '您的修改稿未通过审核', body: '《测试》的修改稿被驳回：请补充参考文献。原条目保持原样。', read_at: null, created_at: '2027-01-01T06:00:00.000Z' },
  { id: 302, paper_id: 501, revision_id: null, kind: 'paper_approved', title: '您的稿件已通过审核并上线', body: '《测试》已发布到论文板块公开页。', read_at: null, created_at: '2027-01-01T01:00:00.000Z' }
];
await ctx.route('**/api/papers-submit**', r => {
  if (r.request().method() === 'GET') {
    if (r.request().url().includes('action=notif-unread')) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, unread: 2 }) });
    return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ papers: mine, notifications: mineNotifs, unread_notifications: 2 }) });
  }
  const b = r.request().postDataJSON();
  postLog.push(b);
  if (b.action === 'revision-ai-review') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, recommend: 'pass', message: 'AI 预审已完成' }) });
  if (b.action === 'notif-read') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, updated: 1 }) });
  if (b.action === 'revise') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, revision: true, revision_id: 91, need_revision_ai: true, message: '修改稿已提交审稿；管理员审核通过后覆盖旧版上线。', paper: { id: 501, status: 'approved' } }) });
  return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, message: '投稿已提交', paper: { id: 501, status: 'approved' } }) });
});
await page.click('#mineBtn');
await page.waitForTimeout(500);
const mineText = await page.locator('#mineList').innerText();
ok(mineText.includes('修改稿待审') && mineText.includes('覆盖旧版上线'), '我的投稿显示修改稿待审说明', mineText.slice(0, 200));
ok(mineText.includes('✎ 修改稿件') && mineText.includes('✎ 继续编辑'), '我的投稿提供 修改稿件 / 继续编辑 入口');
// 2027-01-01 第三十六轮：审核通知面板
ok(await page.locator('#notifBox').isVisible(), '我的投稿顶部显示审核通知面板');
const notifText = await page.locator('#notifList').innerText();
ok(notifText.includes('您的修改稿未通过审核') && notifText.includes('您的稿件已通过审核并上线'), '通知面板列出两条审核结果', notifText.slice(0, 120));
ok((await page.locator('#notifList .notif-item.unread').count()) === 2, '未读通知带 unread 标记');
await page.locator('#notifList .notif-item').first().click();
await page.waitForTimeout(300);
ok(postLog.some(x => x.action === 'notif-read' && x.id === 301), '点击单条通知 → 调 notif-read 单条标已读', postLog.slice(-1));
await page.click('#notifReadAll');
await page.waitForTimeout(300);
ok(postLog.some(x => x.action === 'notif-read' && x.all === true), '点「全部标为已读」→ 调 notif-read all', postLog.slice(-1));
// #mine 锚点自动展开
await page.evaluate(() => { document.getElementById('mineBox').classList.add('hidden'); location.hash = '#mine'; });
await page.waitForTimeout(400);
ok(await page.locator('#mineBox').isVisible(), 'hash 变为 #mine 自动展开我的投稿');

// 作者修改已上线稿件
const revBtn = page.locator('.mine-item').first().locator('button', { hasText: '修改稿件' });
await revBtn.click();
await page.waitForTimeout(400);
ok(await page.locator('#submitForm').isVisible(), '点「修改稿件」打开修改表单');
ok((await page.locator('#formSave').innerText()).includes('提交修改稿'), '按钮文案变为「提交修改稿审稿」', await page.locator('#formSave').innerText());
ok((await page.locator('#editBanner').innerText()).includes('覆盖旧版'), '显示「审核通过后覆盖旧版」提示', await page.locator('#editBanner').innerText());
ok((await fv('fTitle')).includes('修订版'), '预填待审修改稿内容（而非旧版）', await fv('fTitle'));
await page.fill('#fTitle', '作者再改一版');
await page.fill('#fSummary', '作者再改摘要');
await page.click('#formSave');
await page.waitForTimeout(600);
const rp = postLog.filter(x => x.action === 'revise').pop();
ok(rp && rp.id === 501 && rp.title === '作者再改一版' && rp.summary === '作者再改摘要' && rp.content, '修改稿提交走 action=revise 并带全字段', rp);
const mineMsgAfter = await page.locator('#mineMsg').innerText();
ok(/修改稿已提交/.test(mineMsgAfter), '修改稿提交成功提示', mineMsgAfter);
await page.waitForTimeout(500);
ok(postLog.some(x => x.action === 'revision-ai-review' && x.revision_id === 91), '修改稿提交后自动触发 revision-ai-review', postLog.slice(-2));
ok(/AI 预审建议通过/.test(await page.locator('#mineMsg').innerText()), 'AI 预审回执提示「AI 预审建议通过」', await page.locator('#mineMsg').innerText());

ok(errors.length === 0, '公开页全程无 JS 报错', errors);
await page.screenshot({ path: '/tmp/shot_index.png', fullPage: false });

// ================= 管理后台 =================
const errs2 = [];
const page2 = await ctx.newPage();
page2.on('dialog', d => d.accept());
page2.on('pageerror', e => errs2.push('pageerror: ' + e.message));
page2.on('console', m => { if (m.type() === 'error') errs2.push('console: ' + m.text()); });
await page2.goto(`http://127.0.0.1:${PORT}/app/papers/admin.html`, { waitUntil: 'networkidle' });
await page2.waitForTimeout(600);
ok(await page2.locator('#panel').isVisible(), '管理员鉴权通过，面板显示');
const items = await page2.locator('#paperList .item').count();
ok(items === 5, '条目列表 5 条', items);
const it0 = await page2.locator('#paperList .item').first().innerText();
ok(it0.includes('作者（投稿人）：张老师') && it0.includes('单位：成都工业学院') && it0.includes('发布时间') && it0.includes('更新 ') && it0.includes('录入') && it0.includes('复核人'), '条目显示 作者/单位/发布时间/更新/录入/复核人', it0.slice(0, 300));
const revItems = await page2.locator('#revList .item').count();
ok(revItems === 1, '待审修改稿 1 份', revItems);
const revText = await page2.locator('#revList .item').first().innerText();
ok(revText.includes('修改稿待审') && revText.includes('相对当前线上版改动'), '修改稿卡片显示改动字段', revText.slice(0, 200));
ok(revText.includes('AI 预审：建议通过') && revText.includes('88') && revText.includes('结构完整，建议通过'), '修改稿卡片显示 AI 预审结论/评分/意见', revText.slice(0, 300));
const aiRowCls = await page2.locator('#revList .item .rev-ai').first().getAttribute('class');
ok(/\bapproved\b/.test(aiRowCls || ''), 'AI 预审行按结论着色（approved）', aiRowCls);
// 手动点「AI 预审」
await page2.locator('#revList .item button', { hasText: 'AI 预审' }).click();
await page2.waitForTimeout(400);
ok(postLog.some(x => x.action === 'revision-ai-review' && x.revision_id === 91), '管理员手动「AI 预审」按钮触发 revision-ai-review', postLog.slice(-1));
// 预览修改稿
await page2.locator('#revList .item button', { hasText: '预览修改稿' }).click();
await page2.waitForSelector('.reader');
const rv = await page2.locator('.reader-body').innerText();
ok(rv.includes('修订后的摘要'), '管理端预览修改稿', rv.slice(0, 80));
await page2.locator('.reader-x').click();
// 编辑条目：全部字段
await page2.locator('#paperList .item').first().locator('button', { hasText: '编辑全部内容' }).click();
await page2.waitForTimeout(300);
ok(await page2.locator('#paperForm').isVisible(), '打开编辑表单');
ok((await page2.locator('#fKeywords').inputValue()).includes('生成式人工智能') && (await page2.locator('#fRefs').inputValue()).includes('[1] 张三') && (await page2.locator('#fContent').inputValue()).includes('一、引言') && (await page2.locator('#fProject').inputValue()).includes('教改项目') && (await page2.locator('#fRemarks').inputValue()).includes('研讨会') && (await page2.locator('#fAuthorName').inputValue()) === '张老师', '编辑表单载入 关键字/正文/参考文献/项目说明/备注/署名');
ok((await page2.locator('#fStatus').count()) === 0, '表单无状态下拉（保存即上线）');
await page2.fill('#fTitle', '管理员改后的题目');
await page2.click('#formSave');
await page2.waitForTimeout(600);
const ap = postLog[postLog.length - 1];
ok(ap.action === 'paper-update' && ap.status === 'approved' && ap.title === '管理员改后的题目' && ap.content && ap.keywords !== undefined && ap.refs !== undefined && ap.project_desc !== undefined && ap.remarks !== undefined && ap.author_name === '张老师' && ap.category === '论文', '管理员保存走 paper-update + status=approved 且带全字段', ap);
// 通过修改稿
await page2.locator('#revList .item button', { hasText: '通过并覆盖上线' }).click();
await page2.waitForTimeout(500);
const ap2 = postLog[postLog.length - 1];
ok(ap2.action === 'revision-approve' && ap2.id === 91, '通过修改稿走 revision-approve', ap2);
// 编辑修改稿并上线
await page2.locator('#revList .item button', { hasText: '编辑修改稿并上线' }).click();
await page2.waitForTimeout(300);
ok((await page2.locator('#fRevId').inputValue()) === '91' && (await page2.locator('#fTitle').inputValue()).includes('修订版'), '编辑修改稿载入修改稿内容');
await page2.click('#formSave');
await page2.waitForTimeout(800);
const a1 = postLog[postLog.length - 2], a2 = postLog[postLog.length - 1];
ok(a1.action === 'revision-update' && a1.id === 91 && a2.action === 'revision-approve' && a2.id === 91, '编辑修改稿保存 = revision-update → revision-approve', [a1 && a1.action, a2 && a2.action]);
// 评论审核区
ok((await page2.locator('#commentList .post').count()) === 1, '评论审核列表 1 条');
ok((await page2.locator('#countMeta').innerText()).includes('待审修改稿 1 份'), '顶部统计含待审修改稿', await page2.locator('#countMeta').innerText());
ok(errs2.length === 0, '管理页全程无 JS 报错', errs2);
await page2.screenshot({ path: '/tmp/shot_admin.png', fullPage: false });

// 移动端宽度下的公开页
const page3 = await ctx.newPage();
await page3.setViewportSize({ width: 390, height: 780 });
await page3.route('**/assets/cl-auth.js*', r => r.fulfill({ contentType: 'application/javascript', body: 'window.CLAuth={getSession:async()=>null,getAccessToken:async()=>"",getProfile:async()=>null};' }));
await page3.route('**/assets/cl-account-bar.js*', r => r.fulfill({ contentType: 'application/javascript', body: '' }));
await page3.route('**/api/papers-public', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ papers: sample }) }));
await page3.goto(`http://127.0.0.1:${PORT}/app/papers/index.html`, { waitUntil: 'networkidle' });
await page3.waitForTimeout(400);
ok((await page3.locator('#paperList .card').count()) === 5, '移动端 390px 正常渲染');
const sw = await page3.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
ok(sw <= 2, '移动端无横向溢出', sw);
await page3.locator('#paperList .card .paper-title').first().click();
await page3.waitForSelector('.reader');
const rect = await page3.locator('.reader').boundingBox();
ok(rect && rect.width <= 400, '移动端阅读器铺满屏幕', rect);
await page3.screenshot({ path: '/tmp/shot_mobile.png' });

console.log('\n==== 通过 ' + pass + ' / 失败 ' + fail + ' ====');
if (errors.length || errs2.length) console.log('errors:', errors, errs2);
await browser.close();
srv.kill();
process.exit(fail ? 1 : 0);
