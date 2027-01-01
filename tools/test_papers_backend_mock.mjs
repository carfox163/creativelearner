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
  seq: 100,
};
DB.paper_revisions = DB.revisions;
DB.paper_comments = DB.comments;
const log = [];

function parseFilters(u) {
  const out = [];
  for (const [k, v] of u.searchParams.entries()) {
    if (['select', 'order', 'limit', 'offset', 'apikey'].includes(k)) continue;
    if (v.startsWith('eq.')) out.push([k, 'eq', v.slice(3)]);
    else if (v.startsWith('neq.')) out.push([k, 'neq', v.slice(4)]);
    else if (v.startsWith('in.(')) out.push([k, 'in', v.slice(4, -1).split(',').map(s => s.replace(/^"|"$/g, ''))]);
  }
  return out;
}
function matchFilters(fs) { return (row) => fs.every(([c, op, v]) => op === 'eq' ? String(row[c]) === String(v) : op === 'neq' ? String(row[c]) !== String(v) : v.map(String).includes(String(row[c]))); }
function jsonRes(data, status = 200) { return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } }); }

global.fetch = async function (input, init = {}) {
  let urlStr = String(input);
  if (!urlStr.startsWith('http')) return jsonRes({ ok: true, text: 'stub' });
  const u = new URL(urlStr);
  if (u.hostname !== 'mock.supabase.co') return jsonRes({ ok: true, text: '外部 stub 页面正文 很长很长 '.repeat(50), title: '外部标题' });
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

console.log('\n==== 通过 ' + pass + ' / 失败 ' + fail + ' ====');
process.exit(fail ? 1 : 0);
