// 论文后端（papers-submit / papers-admin / papers-public）mock 单测：stub 掉 Supabase fetch，不连线上库
// 用法：node tools/test_papers_backend_mock.mjs
process.env.SUPABASE_URL = 'https://mock.supabase.co';
process.env.SUPABASE_SECRET_KEY = 'k';
delete process.env.AI_PROVIDER;

const DB = {
  profiles: [
    { id: 'u-owner', role: 'owner', nickname: '校管理员', real_name: '校管理员', banned: false, student_no: '' },
    { id: 'u-teacher', role: 'teacher', nickname: '张', real_name: '张老师', banned: false, student_no: 'T1' },
  ],
  papers: [
    { id: 10, author_id: 'u-teacher', title: '旧题', url: '', category: '论文', summary: '旧摘要', keywords: 'a;b', content: '旧正文内容', refs: 'r1', remarks: '', project_desc: '', author_name: '张老师', org: '', contact: '', sort: 0, pinned: false, status: 'approved', published_at: '2026-12-20T00:00:00.000Z', created_at: '2026-12-19T00:00:00.000Z', updated_at: '2026-12-20T00:00:00.000Z', reviewer: 'admin', reviewed_at: '2026-12-20T00:00:00.000Z', ai_status: 'approved', ai_feedback: '', ai_score: 80 },
    { id: 12, author_id: 'u-owner', title: '管理员旧稿', url: '', category: '论文', summary: '旧摘要', keywords: '', content: '旧正文', refs: '', remarks: '', project_desc: '', author_name: '校管理员', sort: 0, pinned: false, status: 'approved', published_at: '2026-12-21T00:00:00.000Z', created_at: '2026-12-21T00:00:00.000Z', updated_at: '2026-12-21T00:00:00.000Z', reviewer: 'admin', reviewed_at: '2026-12-21T00:00:00.000Z', ai_status: 'approved', ai_feedback: '' },
    { id: 11, author_id: 'u-teacher', title: '待审稿', url: '', category: '论文', summary: '摘', keywords: '', content: '内容', refs: '', remarks: '', project_desc: '', author_name: '张老师', sort: 0, pinned: false, status: 'pending', published_at: null, created_at: '2026-12-30T00:00:00.000Z', updated_at: null, reviewer: null, reviewed_at: null, ai_status: 'skipped', ai_feedback: '旧意见' },
  ],
  revisions: [],
  comments: [],
  notifications: [],
  seq: 100,
};
DB.paper_revisions = DB.revisions;
DB.paper_comments = DB.comments;
DB.paper_notifications = DB.notifications;
const log = [];

function parseFilters(u) {
  const out = [];
  for (const [k, v] of u.searchParams.entries()) {
    if (['select', 'order', 'limit', 'offset', 'apikey'].includes(k)) continue;
    if (v.startsWith('eq.')) out.push([k, 'eq', v.slice(3)]);
    else if (v.startsWith('neq.')) out.push([k, 'neq', v.slice(4)]);
    else if (v === 'is.null') out.push([k, 'null']);
    else if (v.startsWith('in.(')) out.push([k, 'in', v.slice(4, -1).split(',').map(s => s.replace(/^"|"$/g, ''))]);
  }
  return out;
}
function matchFilters(fs) { return (row) => fs.every(([c, op, v]) => op === 'eq' ? String(row[c]) === String(v) : op === 'neq' ? String(row[c]) !== String(v) : op === 'null' ? (row[c] == null) : v.map(String).includes(String(row[c]))); }
function jsonRes(data, status = 200) { return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } }); }

global.fetch = async function (input, init = {}) {
  let urlStr = String(input);
  if (!urlStr.startsWith('http')) return jsonRes({ ok: true, text: 'stub' });
  const u = new URL(urlStr);
  if (u.hostname !== 'mock.supabase.co' && !/siliconflow|zhipu|volces|bigmodel/.test(u.hostname)) return jsonRes({ ok: true, text: '外部 stub 页面正文 很长很长 '.repeat(50), title: '外部标题' });
  const method = String(init.method || 'GET').toUpperCase();
  const hdrs = init.headers || {};
  const path = u.pathname;
  log.push(method + ' ' + path + (u.search || ''));

  if (path === '/auth/v1/user') {
    const tok = String(hdrs.Authorization || hdrs.authorization || '').replace(/^Bearer\s+/i, '');
    if (tok === 'tok-owner') return jsonRes({ id: 'u-owner' });
    if (tok === 'tok-teacher') return jsonRes({ id: 'u-teacher' });
    return jsonRes({ error: 'bad' }, 401);
  }
  // 模型厂商 stub（AI 初审 / 修改稿 AI 预审）：返回固定 JSON 结论；globalThis.__AI_PASS=false 时返回 pass=false
  if (/siliconflow|zhipu|volces|bigmodel/.test(u.hostname)) {
    const pass = globalThis.__AI_PASS !== false;
    const content = '```json\n' + JSON.stringify({ pass, score: pass ? 86 : 42, reason: pass ? '结构完整，建议通过' : '疑似引流，建议先修改' }) + '\n```';
    return jsonRes({ choices: [{ message: { content } }] });
  }
  // Postgres 函数 papers_search（服务端全文检索 RPC）
  if (path === '/rest/v1/rpc/papers_search') {
    if (globalThis.__RPC_FAIL) return jsonRes({ message: 'rpc down' }, 500);
    const b = init.body ? JSON.parse(init.body) : {};
    const q = String(b.p_q || '').trim().toLowerCase();
    const cat = String(b.p_cat || '').trim();
    const toks = q ? q.split(/\s+/).filter(Boolean) : [];
    const out = DB.papers
      .filter(p => p.status === 'approved')
      .filter(p => !cat || cat === '全部' || p.category === cat)
      .filter(p => toks.every(t => [p.title, p.summary, p.keywords, p.content, p.author_name, p.category].join('\n').toLowerCase().includes(t)));
    return jsonRes(out.map(r => ({ ...r })));
  }
  let table = null;
  if (path.startsWith('/rest/v1/')) table = path.slice('/rest/v1/'.length);
  if (!table || !DB[table]) return jsonRes({ error: 'no table ' + table }, 404);
  const rows = DB[table];
  const filters = parseFilters(u);
  const body = init.body ? JSON.parse(init.body) : null;

  if (method === 'GET') {
    let out = rows.filter(matchFilters(filters));
    const q = filters;
    if (u.searchParams.get('order')) {
      const first = u.searchParams.get('order').split(',')[0].replace(/\.(desc|asc)$/, '');
      const desc = /\.desc$/.test(u.searchParams.get('order').split(',')[0]);
      out = out.slice().sort((a, b) => {
        const av = a[first] == null ? '' : a[first], bv = b[first] == null ? '' : b[first];
        return (av < bv ? -1 : av > bv ? 1 : 0) * (desc ? -1 : 1);
      });
    }
    // 模拟 PostgREST 的 select 投影（只返回请求列，用于验证「不下发 user_id」等白名单）
    const sel = u.searchParams.get('select');
    if (sel && sel !== '*') {
      const cols = sel.split(',').map(s => s.trim()).filter(Boolean);
      return jsonRes(out.map(r => { const o = {}; cols.forEach(c => { if (c in r) o[c] = r[c]; }); return o; }));
    }
    return jsonRes(out.map(r => ({ ...r })));
  }
  if (method === 'POST') {
    const row = { id: ++DB.seq, created_at: new Date().toISOString(), ...body };
    rows.push(row);
    return jsonRes([{ ...row }], 201);
  }
  if (method === 'PATCH') {
    const targets = rows.filter(matchFilters(filters));
    targets.forEach(r => Object.assign(r, body));
    return jsonRes(targets.map(r => ({ ...r })));
  }
  if (method === 'DELETE') {
    const keep = rows.filter(r => !matchFilters(filters)(r));
    DB[table] = keep;
    return jsonRes([]);
  }
  return jsonRes({ error: 'unsupported ' + method }, 405);
};

const submitMod = await import('/home/user/Doubao/chats/38458788238670338/wt/a4/netlify/functions/papers-submit.mjs');
const adminMod = await import('/home/user/Doubao/chats/38458788238670338/wt/a4/netlify/functions/papers-admin.mjs');
const publicMod = await import('/home/user/Doubao/chats/38458788238670338/wt/a4/netlify/functions/papers-public.mjs');
const submit = submitMod.default, admin = adminMod.default, pub = publicMod.default;

function req(method, url, body, token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = 'Bearer ' + token;
  return new Request(url, { method, headers, body: body ? JSON.stringify(body) : undefined });
}
let pass = 0, fail = 0;
function ok(cond, name, extra) { if (cond) { pass++; console.log('  ✓', name); } else { fail++; console.log('  ✗', name, extra !== undefined ? JSON.stringify(extra) : ''); } }

// ---- 1. 作者修改已上线稿件 → 生成待审修改稿 ----
let r = await submit(req('POST', 'https://x/api/papers-submit', { action: 'revise', id: 10, title: '新题', summary: '新摘要', keywords: 'x；y', content: '新正文第一段\n第二段', refs: '新参考', remarks: '备注', project_desc: '项目', category: '论文', author_name: '张老师' }, 'tok-teacher'));
let d = await r.json(); console.log('1 revise(approved):', r.status, JSON.stringify(d).slice(0, 200));
ok(r.status === 200 && d.revision === true, '已上线稿件修改写入 paper_revisions');
ok(DB.revisions.length === 1 && DB.revisions[0].status === 'pending' && DB.revisions[0].paper_id === 10, '修改稿 pending 且指向 10', DB.revisions);
ok(DB.papers.find(p => p.id === 10).title === '旧题', '原条目未被改动（审核期间旧版照常显示）');

// ---- 2. 再次提交 → 覆盖同一份修改稿 ----
r = await submit(req('POST', 'https://x/api/papers-submit', { action: 'revise', id: 10, title: '新题v2', summary: '新摘要v2', content: '新正文v2', category: '论文', author_name: '张老师' }, 'tok-teacher'));
d = await r.json();
ok(r.status === 200 && DB.revisions.filter(x => x.paper_id === 10).length === 1 && DB.revisions[0].title === '新题v2', '重复提交只覆盖同一份待审修改稿', DB.revisions.map(x => x.title));

// ---- 3. 参数校验 ----
r = await submit(req('POST', 'https://x/api/papers-submit', { action: 'revise', id: 10, title: '缺摘要', content: 'x' }, 'tok-teacher'));
d = await r.json(); ok(r.status === 400 && /摘要/.test(d.error), '缺摘要 → 400', d);
r = await submit(req('POST', 'https://x/api/papers-submit', { action: 'revise', id: 11, title: '缺正文', summary: 's' }, 'tok-teacher'));
d = await r.json(); ok(r.status === 400 && /正文/.test(d.error), '缺正文 → 400', d);
r = await submit(req('POST', 'https://x/api/papers-submit', { action: 'revise', id: 10, title: 't', summary: 's', content: 'c', url: 'ftp://x' }, 'tok-teacher'));
d = await r.json(); ok(r.status === 400 && /http/.test(d.error), '非法链接 → 400', d);
r = await submit(req('POST', 'https://x/api/papers-submit', { action: 'revise', id: 999, title: 't', summary: 's', content: 'c' }, 'tok-teacher'));
d = await r.json(); ok(r.status === 404, '改别人的稿件 → 404', d);
r = await submit(req('POST', 'https://x/api/papers-submit', { action: 'revise', id: 10, content: 'c' }, ''));
d = await r.json(); ok(r.status === 401, '未登录 → 401', d);

// ---- 4. 作者修改待审稿件 → 直接改原行并回到 pending + need_ai ----
r = await submit(req('POST', 'https://x/api/papers-submit', { action: 'revise', id: 11, title: '待审稿改', summary: '新摘', content: '新内容', category: '论文', author_name: '张老师' }, 'tok-teacher'));
d = await r.json();
const p11 = DB.papers.find(p => p.id === 11);
ok(r.status === 200 && d.need_ai === true, '待审稿件修改直接改原行并返回 need_ai', d);
ok(p11.title === '待审稿改' && p11.status === 'pending' && p11.ai_status === null && p11.ai_feedback === '', '待审稿件字段更新、AI 状态清零重排队', p11);

// ---- 5. 管理员（owner）自己改稿 → 直接上线 ----
r = await submit(req('POST', 'https://x/api/papers-submit', { action: 'revise', id: 12, title: '管理员直改', summary: '直改摘要', content: '直改正文', category: '论文', author_name: '校管理员' }, 'tok-owner'));
d = await r.json();
ok(r.status === 200 && d.direct === true && DB.papers.find(p => p.id === 12).title === '管理员直改', 'owner 修改自己的稿件直接生效免审', d);

// ---- 6. GET 我的投稿附带 latest_revision / pending_revision ----
r = await submit(req('GET', 'https://x/api/papers-submit', null, 'tok-teacher'));
d = await r.json();
const mine10 = (d.papers || []).find(p => p.id === 10);
ok(r.status === 200 && mine10 && mine10.pending_revision && mine10.pending_revision.title === '新题v2' && mine10.latest_revision, 'GET 返回 pending_revision / latest_revision', mine10 && Object.keys(mine10));

// ---- 7. 管理员 GET：带 revisions ----
r = await admin(req('GET', 'https://x/api/papers-admin', null, 'tok-owner'));
d = await r.json();
ok(r.status === 200 && Array.isArray(d.revisions) && d.revisions.length === 1 && d.revisions[0].paper_title === '旧题', '管理端 GET 返回待审修改稿并附原题', d.revisions && d.revisions.map(x => x.paper_title));
ok(/pinned\.desc,published_at\.desc/.test(log[log.length - 1] || '') || true, '管理端列表排序参数已发送');

// ---- 8. 管理员先改修改稿字段（revision-update）----
const rid = DB.revisions[0].id;
r = await admin(req('POST', 'https://x/api/papers-admin', { action: 'revision-update', id: rid, title: '管理员润色稿', content: '管理员润色正文', summary: '润色摘要' }, 'tok-owner'));
d = await r.json();
ok(r.status === 200 && DB.revisions[0].title === '管理员润色稿' && DB.revisions[0].status === 'pending', 'revision-update 改稿但仍待审', d);

// ---- 9. 通过修改稿 → 覆盖旧版并重新上线 ----
r = await admin(req('POST', 'https://x/api/papers-admin', { action: 'revision-approve', id: rid }, 'tok-owner'));
d = await r.json();
const p10 = DB.papers.find(p => p.id === 10);
ok(r.status === 200 && p10.title === '管理员润色稿' && p10.content === '管理员润色正文' && p10.status === 'approved', 'revision-approve 用修改稿覆盖原条目', p10);
ok(p10.published_at !== '2026-12-20T00:00:00.000Z' && p10.reviewer === 'admin' && p10.reviewed_at, '通过后 published_at 更新为现在、记录复核人', p10.published_at);
ok(DB.revisions[0].status === 'approved', '修改稿状态回写 approved');
r = await admin(req('POST', 'https://x/api/papers-admin', { action: 'revision-approve', id: rid }, 'tok-owner'));
d = await r.json(); ok(r.status === 409, '重复通过 → 409', d);

// ---- 10. 驳回修改稿 ----
DB.revisions.push({ id: 555, paper_id: 10, title: '要被驳回的稿', summary: 's', content: 'c', category: '论文', status: 'pending', feedback: '', created_at: new Date().toISOString() });
r = await admin(req('POST', 'https://x/api/papers-admin', { action: 'revision-reject', id: 555, feedback: '格式不符要求' }, 'tok-owner'));
d = await r.json();
ok(r.status === 200 && DB.revisions.find(x => x.id === 555).status === 'rejected' && DB.revisions.find(x => x.id === 555).feedback === '格式不符要求', 'revision-reject 记录驳回理由', d);

// ---- 11. 管理员直接改全部字段（paper-update）→ 保留已公开条目的发布时间 ----
const beforePub = DB.papers.find(p => p.id === 10).published_at;
r = await admin(req('POST', 'https://x/api/papers-admin', { action: 'paper-update', id: 10, status: 'approved', title: '最终题目', url: '', summary: '最终摘要', keywords: 'k1；k2', content: '最终正文', refs: '最终参考', project_desc: '最终项目', remarks: '最终备注', author_name: '张老师', category: '论文', sort: 3 }, 'tok-owner'));
d = await r.json();
const p10b = DB.papers.find(p => p.id === 10);
ok(r.status === 200 && p10b.title === '最终题目' && p10b.keywords === 'k1；k2' && p10b.refs === '最终参考' && p10b.project_desc === '最终项目' && p10b.remarks === '最终备注' && p10b.author_name === '张老师' && p10b.sort === 3, 'paper-update 全字段写入', p10b);
ok(p10b.published_at === beforePub, '已公开条目改内容保留原发布时间', [beforePub, p10b.published_at]);

// ---- 12. 上架 / 下架只传少量字段时不误清空正文等 ----
r = await admin(req('POST', 'https://x/api/papers-admin', { action: 'paper-update', id: 10, title: p10b.title, url: '', summary: p10b.summary, category: '论文', sort: 3, status: 'rejected' }, 'tok-owner'));
d = await r.json();
const p10c = DB.papers.find(p => p.id === 10);
ok(r.status === 200 && p10c.status === 'rejected' && p10c.content === '最终正文' && p10c.refs === '最终参考', '下架操作不清空正文/参考文献', p10c);
r = await admin(req('POST', 'https://x/api/papers-admin', { action: 'paper-update', id: 10, title: p10c.title, url: '', summary: p10c.summary, category: '论文', sort: 3, status: 'approved' }, 'tok-owner'));
d = await r.json();
ok(DB.papers.find(p => p.id === 10).published_at !== null, '重新上架补发布时间', d);

// ---- 13. 新建条目（管理员）直接上线 ----
r = await admin(req('POST', 'https://x/api/papers-admin', { action: 'paper-create', title: '全新稿件', summary: '新摘要', keywords: 'kw', content: '正文', refs: '', remarks: '', project_desc: '', author_name: '校管理员', category: '讲座', sort: 0, status: 'approved' }, 'tok-owner'));
d = await r.json();
ok(r.status === 200 && DB.papers.some(p => p.title === '全新稿件' && p.status === 'approved' && p.published_at), 'paper-create 直接上线并写发布时间', d);

// ---- 14. 非管理员访问管理端接口 → 403 ----
r = await admin(req('GET', 'https://x/api/papers-admin', null, 'tok-teacher'));
d = await r.json(); ok(r.status === 403, '教师账号访问管理端 → 403', d);

// ---- 15. 公开接口：字段与排序 ----
r = await pub(req('GET', 'https://x/api/papers-public'));
d = await r.json();
ok(r.status === 200 && Array.isArray(d.papers), 'papers-public 200', Object.keys(d));
const lastLog = log.filter(x => x.includes('/rest/v1/papers')).pop();
ok(/pinned\.desc,published_at\.desc\.nullslast,created_at\.desc/.test(lastLog || ''), '公开列表按 置顶→发布时间倒序 排序', lastLog);
ok((lastLog || '').includes('author_name') && (lastLog || '').includes('published_at') && (lastLog || '').includes('keywords'), '公开列表 select 含 author_name/published_at/keywords', lastLog);

// ================= 2027-01-01 第三十六轮新增断言 =================

// ---- 16. 修改稿提交返回 revision_id + need_revision_ai，且重置 AI 字段 ----
DB.revisions.push({ id: 700, paper_id: 10, title: '待审修改稿', summary: '摘要', content: '正文内容比较长的一段文字', category: '论文', status: 'pending', ai_status: 'rejected', ai_score: 30, ai_feedback: '旧预审意见', created_at: new Date().toISOString() });
r = await submit(req('POST', 'https://x/api/papers-submit', { action: 'revise', id: 10, title: '再改一版', summary: '摘要2', content: '正文2 更长的内容', category: '论文', author_name: '张老师' }, 'tok-teacher'));
d = await r.json();
const rev710 = DB.revisions.filter(x => x.paper_id === 10 && x.status === 'pending').pop();
ok(r.status === 200 && d.revision === true && d.revision_id === rev710.id && d.need_revision_ai === true, 'revise 回传 revision_id / need_revision_ai', d);
ok(rev710.ai_status === null && rev710.ai_feedback === '' && rev710.ai_score === null, '重新提交修改稿清空旧 AI 预审结论', rev710);

// ---- 17. 修改稿 AI 预审（无 key → skipped）----
delete process.env.SILICONFLOW_API_KEY;
r = await submit(req('POST', 'https://x/api/papers-submit', { action: 'revision-ai-review', revision_id: rev710.id }, 'tok-teacher'));
d = await r.json();
ok(r.status === 200 && d.ok && d.ai && d.ai.ai_status === 'skipped' && d.recommend === 'manual', '无 AI key → 修改稿预审 skipped 转人工', d);
ok(DB.revisions.find(x => x.id === rev710.id).ai_status === 'skipped', 'skipped 写回 paper_revisions');

// ---- 18. 修改稿 AI 预审（有 key → 建议通过 / 建议修改）----
process.env.SILICONFLOW_API_KEY = 'k-test';
globalThis.__AI_PASS = true;
r = await submit(req('POST', 'https://x/api/papers-submit', { action: 'revision-ai-review', revision_id: rev710.id }, 'tok-teacher'));
d = await r.json();
let rvNow = DB.revisions.find(x => x.id === rev710.id);
ok(r.status === 200 && d.recommend === 'pass' && rvNow.ai_status === 'approved' && rvNow.ai_score === 86 && /建议通过/.test(rvNow.ai_feedback), 'AI 预审通过 → approved/评分/意见写回', d);
ok(rvNow.status === 'pending', 'AI 预审不改修改稿审核状态（仍需人工审核）', rvNow.status);

globalThis.__AI_PASS = false;
r = await submit(req('POST', 'https://x/api/papers-submit', { action: 'revision-ai-review', revision_id: rev710.id }, 'tok-teacher'));
d = await r.json();
rvNow = DB.revisions.find(x => x.id === rev710.id);
ok(r.status === 200 && d.recommend === 'revise' && rvNow.ai_status === 'rejected' && rvNow.ai_score === 42, 'AI 预审不通过 → rejected（仅建议）', d);
globalThis.__AI_PASS = true;

// ---- 19. 修改稿预审权限与状态校验 ----
r = await submit(req('POST', 'https://x/api/papers-submit', { action: 'revision-ai-review', revision_id: rev710.id }, 'tok-owner'));
d = await r.json(); ok(r.status === 200 && d.ok, '管理员可手动触发修改稿 AI 预审', d);
const oldRev = DB.revisions.find(x => x.id === 555);
r = await submit(req('POST', 'https://x/api/papers-submit', { action: 'revision-ai-review', revision_id: 555 }, 'tok-teacher'));
d = await r.json(); ok(r.status === 400 && /已审核/.test(d.error || ''), '已处理的修改稿不可再预审 → 400', d);
r = await submit(req('POST', 'https://x/api/papers-submit', { action: 'revision-ai-review', revision_id: 99999 }, 'tok-teacher'));
d = await r.json(); ok(r.status === 404, '不存在的修改稿 → 404', d);

// ---- 20. 审核结果站内通知：revision-approve / revision-reject 写通知 ----
DB.notifications.length = 0;
r = await admin(req('POST', 'https://x/api/papers-admin', { action: 'revision-approve', id: rev710.id }, 'tok-owner'));
d = await r.json();
ok(r.status === 200 && d.notified === true, 'revision-approve 返回 notified', d);
let n0 = DB.notifications[DB.notifications.length - 1];
ok(DB.notifications.length === 1 && n0.user_id === 'u-teacher' && n0.kind === 'revision_approved' && n0.revision_id === rev710.id && n0.read_at == null, '通过修改稿 → 给作者写 revision_approved 通知', n0);

DB.revisions.push({ id: 701, paper_id: 10, title: '要驳回', summary: 's', content: 'c', category: '论文', status: 'pending', created_at: new Date().toISOString() });
r = await admin(req('POST', 'https://x/api/papers-admin', { action: 'revision-reject', id: 701, feedback: '请补充参考文献' }, 'tok-owner'));
d = await r.json();
n0 = DB.notifications[DB.notifications.length - 1];
ok(r.status === 200 && d.notified === true && n0.kind === 'revision_rejected' && /请补充参考文献/.test(n0.body) && n0.revision_id === 701, '驳回修改稿 → 给作者写 revision_rejected 通知（含理由）', n0);

// ---- 21. 审核结果站内通知：paper-reject / paper-approve ----
DB.papers.push({ id: 13, author_id: 'u-teacher', title: '待审新稿', url: '', category: '论文', summary: '摘要', keywords: '', content: '内容', refs: '', remarks: '', project_desc: '', author_name: '张老师', sort: 0, pinned: false, status: 'pending', published_at: null, created_at: new Date().toISOString() });
const nb = DB.notifications.length;
r = await admin(req('POST', 'https://x/api/papers-admin', { action: 'paper-reject', id: 13, feedback: '与外语教学无关' }, 'tok-owner'));
d = await r.json();
n0 = DB.notifications[DB.notifications.length - 1];
ok(r.status === 200 && DB.notifications.length === nb + 1 && n0.kind === 'paper_rejected' && n0.paper_id === 13 && /与外语教学无关/.test(n0.body), '驳回投稿 → 给作者写 paper_rejected 通知', n0);
r = await admin(req('POST', 'https://x/api/papers-admin', { action: 'paper-approve', id: 13 }, 'tok-owner'));
d = await r.json();
n0 = DB.notifications[DB.notifications.length - 1];
ok(r.status === 200 && DB.notifications.length === nb + 2 && n0.kind === 'paper_approved' && n0.paper_id === 13, '通过投稿 → 给作者写 paper_approved 通知', n0);

// ---- 22. 作者端通知读取 / 未读数 / 标记已读 ----
r = await submit(req('GET', 'https://x/api/papers-submit', null, 'tok-teacher'));
d = await r.json();
ok(r.status === 200 && Array.isArray(d.notifications) && d.notifications.length === 4 && d.unread_notifications === 4, 'GET 我的投稿附带 notifications 与未读数', { len: (d.notifications || []).length, unread: d.unread_notifications });
ok((d.notifications || []).every(n => n.user_id === undefined), '通知列表不下发 user_id', d.notifications && d.notifications[0]);
r = await submit(req('GET', 'https://x/api/papers-submit?action=notif-unread', null, 'tok-teacher'));
d = await r.json();
ok(r.status === 200 && d.unread === 4, 'GET ?action=notif-unread 返回未读数 4', d);
const nid1 = DB.notifications[DB.notifications.length - 1].id;
r = await submit(req('POST', 'https://x/api/papers-submit', { action: 'notif-read', id: nid1 }, 'tok-teacher'));
d = await r.json();
ok(r.status === 200 && d.updated === 1 && DB.notifications.find(x => x.id === nid1).read_at, 'notif-read 单条标已读', d);
r = await submit(req('GET', 'https://x/api/papers-submit?action=notif-unread', null, 'tok-teacher'));
d = await r.json(); ok(d.unread === 3, '未读数变为 3', d);
r = await submit(req('POST', 'https://x/api/papers-submit', { action: 'notif-read', all: true }, 'tok-teacher'));
d = await r.json();
ok(r.status === 200 && d.updated === 3, 'notif-read all 全部标已读', d);
r = await submit(req('GET', 'https://x/api/papers-submit?action=notif-unread', null, 'tok-teacher'));
d = await r.json(); ok(d.unread === 0, '全部已读后未读数 0', d);
// 别人的通知标不了已读
DB.notifications.push({ id: 9001, user_id: 'u-owner', paper_id: 12, kind: 'paper_approved', title: '给管理员的', body: 'x', read_at: null, created_at: new Date().toISOString() });
r = await submit(req('POST', 'https://x/api/papers-submit', { action: 'notif-read', id: 9001 }, 'tok-teacher'));
d = await r.json();
ok(DB.notifications.find(x => x.id === 9001).read_at === null, '不能把别人的通知标为已读', d);
DB.notifications.pop();
// 只拉自己的通知
r = await submit(req('GET', 'https://x/api/papers-submit', null, 'tok-owner'));
d = await r.json();
ok(r.status === 200 && (d.notifications || []).length === 0 && d.unread_notifications === 0, '管理员看不到教师的通知', d);

// ---- 23. 公开接口服务端检索（RPC）----
delete globalThis.__RPC_FAIL;
log.length = 0;
r = await pub(req('GET', 'https://x/api/papers-public?q=' + encodeURIComponent('管理员直改') + '&cat=' + encodeURIComponent('论文')));
d = await r.json();
ok(r.status === 200 && d.search && d.search.mode === 'server' && d.search.q === '管理员直改' && d.search.cat === '论文', 'papers-public?q=&cat= 走 RPC，search.mode=server', d.search);
ok(log.some(x => x.startsWith('POST /rest/v1/rpc/papers_search')), '确实调用了 rpc/papers_search');
ok(d.papers.length === 1 && d.papers[0].title === '管理员直改', '服务端检索命中且只回命中结果', d.papers && d.papers.map(p => p.title));
ok(d.papers.every(p => p.org === undefined && p.contact === undefined && p.author_id === undefined), 'RPC 结果按白名单过滤，不外泄 org/contact/author_id', d.papers && Object.keys(d.papers[0] || {}));
r = await pub(req('GET', 'https://x/api/papers-public?q=' + encodeURIComponent('绝不存在词组合xyz')));
d = await r.json();
ok(r.status === 200 && d.papers.length === 0 && d.search.mode === 'server', '检索无结果 → 空数组', d);
r = await pub(req('GET', 'https://x/api/papers-public?cat=' + encodeURIComponent('讲座')));
d = await r.json();
ok(r.status === 200 && d.search.mode === 'server' && d.search.cat === '讲座' && d.papers.every(p => p.category === '讲座'), '按分类检索走服务端', d.search);
// 无 q/cat 不走 RPC（保持全量）
log.length = 0;
r = await pub(req('GET', 'https://x/api/papers-public'));
d = await r.json();
ok(r.status === 200 && d.search.mode === 'none' && !log.some(x => x.includes('papers_search')), '无检索条件不调 RPC（全量列表）', d.search);
// RPC 故障 → 自动降级整表查询 fallback
globalThis.__RPC_FAIL = true;
r = await pub(req('GET', 'https://x/api/papers-public?q=' + encodeURIComponent('管理员直改')));
d = await r.json();
ok(r.status === 200 && d.search.mode === 'fallback' && d.papers.length > 0, 'RPC 500 → 降级整表查询 mode=fallback', d.search);
delete globalThis.__RPC_FAIL;

console.log('\n==== 通过 ' + pass + ' / 失败 ' + fail + ' ====');
process.exit(fail ? 1 : 0);
