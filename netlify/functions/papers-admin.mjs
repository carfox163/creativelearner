// 科研成果论文板块 · 管理员端（serverless function）
// 浏览器 → 本站 /api/papers-admin → Supabase（service_role key 只存 Netlify 环境变量，不下发前端）
// 鉴权：统一账号体系（2026-12-27 起）—— 请求头 Authorization: Bearer <access_token>，
//       由 /auth/v1/user 校验后读 profiles.role，仅 owner（管理员/一级管理员）可进入；
//       不再使用 x-admin-pass 明文口令门。
//   GET    : 列出全部论文（含待上架 / 已下架）+ 全部评论（含待审 / 已公开 / 已驳回）
//            + 待审的作者修改稿（paper_revisions.status=pending）
//   POST   : body { action, ... }
//              条目：paper-create / paper-update / paper-delete / paper-pin / paper-unpin
//                    paper-approve / paper-reject（人工复核：通过上线 / 驳回）
//              修改稿：revision-approve（通过并覆盖原条目 → 直接上线）/ revision-reject
//              评论：comment-approve / comment-reject / comment-delete
// 说明（2026-12-31）：审稿编辑时「网址」改为选填（可与正文二选一）；新增置顶 / 取消置顶。
// 说明（2027-01-01）：管理员编辑全部结构化字段（题目/摘要/关键字/正文/参考文献/备注/项目说明），
//   保存即上线（status=approved，首次上线写入 published_at=now）；作者修改稿通过后覆盖原条目。
// 说明（2027-01-01 第三十六轮）：审核结果（paper-approve / paper-reject / revision-approve / revision-reject）
//   自动写入 paper_notifications，作者在「我的投稿」与账号条看到未读红点；修改稿可带 ai_status/ai_score/ai_feedback（AI 预审建议）。
// 管理员口令不写进前端页面、不进入公开仓库；只配置在 Netlify 后台环境变量。

const SUPABASE_URL = process.env.SUPABASE_URL;
// 服务端密钥：Netlify 用 SUPABASE_SECRET_KEY，Cloudflare Worker 历史上用的是
// SUPABASE_SERVICE_ROLE_KEY（同一个 service_role 值），这里两种命名都认，避免换平台就报「未配置」。
const SUPABASE_KEY =
  process.env.SUPABASE_SECRET_KEY ||
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SERVICE_KEY;
import { resolveActor as baseResolveActor } from "./_actor.mjs";

const CATEGORIES = ["论文", "讲座", "讲义", "概念"];
const PAPER_STATUS = ["pending", "approved", "rejected"];

function json(status, obj) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" }
  });
}

function supabaseHeaders(extra) {
  return {
    "Content-Type": "application/json",
    apikey: SUPABASE_KEY,
    Authorization: "Bearer " + SUPABASE_KEY,
    ...(extra || {})
  };
}

// 统一使用 _actor.mjs 的角色鉴权，避免分叉实现
function resolveActor(req) {
  return baseResolveActor(req, {
    roles: ["owner"],
    denyText: "论文审核后台仅限管理员使用"
  });
}

function clean(s, max) {
  return String(s == null ? "" : s).trim().slice(0, max);
}
// 多行字段：保留换行，统一 CRLF → LF
function txt(s, max) {
  return String(s == null ? "" : s).replace(/\r\n?/g, "\n").trim().slice(0, max);
}

// 审核结果站内通知（写入 paper_notifications；失败不影响主流程）
async function pushNotification(n) {
  try {
    const rec = {
      user_id: n.user_id,
      paper_id: n.paper_id == null ? null : Number(n.paper_id),
      revision_id: n.revision_id == null ? null : Number(n.revision_id),
      kind: clean(n.kind, 30) || "info",
      title: clean(n.title, 120),
      body: clean(n.body, 500)
    };
    if (!rec.user_id) return false;
    const up = await fetch(SUPABASE_URL + "/rest/v1/paper_notifications", {
      method: "POST", headers: supabaseHeaders(), body: JSON.stringify(rec)
    });
    return !!up.ok;
  } catch (e) { return false; }
}

export default async (req) => {
  if (!SUPABASE_URL || !SUPABASE_KEY) {
    return json(500, { error: "服务端尚未配置 Supabase 环境变量" });
  }
  // 「我是谁」只判登录、不判角色：教师/学生打开本页也能拿到身份，前端据此提示
  // “仅管理员可进入”，避免先抛一个 403 让页面卡在“已登录，重试”。
  const url0 = new URL(req.url, "http://localhost");
  if (req.method === "GET" && url0.searchParams.get("action") === "me") {
    let who;
    try {
      who = await baseResolveActor(req, { roles: ["owner", "teacher", "student"] });
    } catch (e) {
      return json(502, { error: "鉴权服务暂不可用：" + e.message });
    }
    if (!who.ok) return json(who.status, { error: who.error, needLogin: !!who.needLogin });
    return json(200, {
      ok: true,
      actor: who.actor,                       // 兼容前端读 d.actor.role
      role: who.actor.role,
      is_owner: who.actor.role === "owner",
      name: who.actor.real_name || who.actor.nickname || who.actor.student_no || ""
    });
  }
  let resolved;
  try {
    resolved = await resolveActor(req);
  } catch (e) {
    return json(502, { error: "鉴权服务暂不可用：" + e.message });
  }
  if (!resolved.ok) {
    return json(resolved.status, { error: resolved.error, needLogin: !!resolved.needLogin });
  }
  const actor = resolved.actor;


  // ---------- 列出全部论文 + 全部评论 + 待审作者修改稿 ----------
  if (req.method === "GET") {
    let papersUp, commentsUp, revisionsUp;
    try {
      papersUp = await fetch(
        SUPABASE_URL +
          "/rest/v1/papers?status=neq.draft&select=*" +
          "&order=pinned.desc,published_at.desc.nullslast,created_at.desc,id.desc",
        { headers: supabaseHeaders() }
      );
      commentsUp = await fetch(
        SUPABASE_URL +
          "/rest/v1/paper_comments?select=id,paper_id,guest_name,content,status,approved_at,moderated_by,created_at" +
          "&order=created_at.desc&limit=1000",
        { headers: supabaseHeaders() }
      );
      revisionsUp = await fetch(
        SUPABASE_URL +
          "/rest/v1/paper_revisions?status=eq.pending&select=*&order=created_at.desc&limit=500",
        { headers: supabaseHeaders() }
      );
    } catch (e) {
      return json(502, { error: "读取失败：" + e.message });
    }
    if (!papersUp.ok) {
      const data = await papersUp.json().catch(() => ({}));
      return json(papersUp.status, { error: "读取论文失败", detail: data });
    }
    const papers = await papersUp.json();
    const comments = commentsUp.ok ? await commentsUp.json().catch(() => []) : [];
    const revisions = revisionsUp.ok ? await revisionsUp.json().catch(() => []) : [];

    const titleMap = {};
    (Array.isArray(papers) ? papers : []).forEach((p) => { titleMap[p.id] = p.title; });
    const commentsWithTitle = (Array.isArray(comments) ? comments : []).map((c) => ({
      ...c,
      paper_title: titleMap[c.paper_id] || "（条目已删除）"
    }));
    const revisionsWithTitle = (Array.isArray(revisions) ? revisions : []).map((r) => ({
      ...r,
      paper_title: titleMap[r.paper_id] || "（条目已删除）"
    }));

    return json(200, { papers, comments: commentsWithTitle, revisions: revisionsWithTitle });
  }

  // ---------- 增删改 / 评论审核 ----------
  if (req.method === "POST") {
    let body = {};
    try {
      body = await req.json();
    } catch (e) {
      return json(400, { error: "请求体不是合法 JSON" });
    }
    const action = String(body.action || "");

    // ---- 评论：通过 / 驳回 / 删除 ----
    if (["comment-approve", "comment-reject", "comment-delete"].includes(action)) {
      const id = Number(body.id);
      if (!id) return json(400, { error: "缺少评论标识" });
      const target = SUPABASE_URL + "/rest/v1/paper_comments?id=eq." + id;

      if (action === "comment-delete") {
        const upstream = await fetch(target, { method: "DELETE", headers: supabaseHeaders() });
        if (!upstream.ok) {
          const data = await upstream.json().catch(() => ({}));
          return json(upstream.status, { error: "删除失败", detail: data });
        }
        return json(200, { ok: true, message: "评论已删除" });
      }

      const patch =
        action === "comment-approve"
          ? { status: "approved", approved_at: new Date().toISOString(), moderated_by: "admin" }
          : { status: "rejected" };

      const upstream = await fetch(target, {
        method: "PATCH",
        headers: supabaseHeaders({ Prefer: "return=representation" }),
        body: JSON.stringify(patch)
      });
      if (!upstream.ok) {
        const data = await upstream.json().catch(() => ({}));
        return json(upstream.status, { error: "操作失败", detail: data });
      }
      return json(200, { ok: true, message: action === "comment-approve" ? "已通过并公开" : "已驳回" });
    }

    // ---- 条目：人工复核（通过上线 / 驳回） ----
    if (["paper-approve", "paper-reject"].includes(action)) {
      const id = Number(body.id);
      if (!id) return json(400, { error: "缺少条目标识" });
      const approved = action === "paper-approve";
      const feedback = clean(body.feedback, 300);
      const nowIso = new Date().toISOString();
      const patch = {
        status: approved ? "approved" : "rejected",
        reviewer: "admin",
        reviewed_at: nowIso,
        updated_at: nowIso
      };
      if (feedback) patch.ai_feedback = feedback;
      // 先取当前状态 / 作者 / 标题：既用于判断发布时间，也用于给作者发审核结果站内通知
      const curUp = await fetch(SUPABASE_URL + "/rest/v1/papers?id=eq." + id + "&select=id,status,published_at,author_id,title", { headers: supabaseHeaders() });
      const curRows = curUp.ok ? await curUp.json().catch(() => []) : [];
      const cur = Array.isArray(curRows) ? curRows[0] : null;
      if (approved) {
        // 首次上线 / 下架后重新上架 → 发布时间记为现在；已在公开状态则保留原发布时间（不打乱排序）
        patch.published_at = (cur && cur.status === "approved" && cur.published_at) ? cur.published_at : nowIso;
        if (cur && cur.status !== "approved") { patch.ai_status = "approved"; patch.ai_feedback = feedback || "管理员复核通过，已上线"; }
      }
      const upstream = await fetch(SUPABASE_URL + "/rest/v1/papers?id=eq." + id, {
        method: "PATCH",
        headers: supabaseHeaders({ Prefer: "return=representation" }),
        body: JSON.stringify(patch)
      });
      if (!upstream.ok) {
        const data = await upstream.json().catch(() => ({}));
        return json(upstream.status, { error: "复核失败", detail: data });
      }
      // 审核结果站内通知（作者端「我的投稿」+ 账号条红点）
      let notified = false;
      if (cur && cur.author_id && (approved ? cur.status !== "approved" : cur.status !== "rejected")) {
        const ptitle = clean(cur.title, 40);
        if (approved) {
          notified = await pushNotification({
            user_id: cur.author_id, paper_id: id, kind: "paper_approved",
            title: "您的稿件已通过审核并上线",
            body: "《" + ptitle + "》已发布到论文板块公开页。" + (feedback ? ("审核意见：" + feedback) : "可到论文板块查看。")
          });
        } else {
          notified = await pushNotification({
            user_id: cur.author_id, paper_id: id, kind: "paper_rejected",
            title: "您的稿件未通过审核",
            body: "《" + ptitle + "》未通过审核：" + (feedback || "未填写理由") + "。可在「我的投稿」里修改后重新提交。"
          });
        }
      }
      return json(200, { ok: true, message: approved ? "已通过并公开" : "已驳回", notified });
    }

    // ---- 作者修改稿：管理员先在后台微调修改稿内容（仍留在待审队列，随后再点「通过并覆盖上线」） ----
    if (action === "revision-update") {
      const rid = Number(body.id);
      if (!rid) return json(400, { error: "缺少修改稿标识" });
      const patch = {};
      if (body.title !== undefined) patch.title = clean(body.title, 120);
      if (body.url !== undefined) patch.url = clean(body.url, 500);
      if (body.summary !== undefined) patch.summary = clean(body.summary, 1000);
      if (body.keywords !== undefined) patch.keywords = clean(body.keywords, 300);
      if (typeof body.content === "string") patch.content = txt(body.content, 120000);
      if (body.refs !== undefined) patch.refs = txt(body.refs, 20000);
      if (body.remarks !== undefined) patch.remarks = txt(body.remarks, 2000);
      if (body.project_desc !== undefined) patch.project_desc = txt(body.project_desc, 2000);
      if (body.author_name !== undefined) patch.author_name = clean(body.author_name, 30);
      if (body.category !== undefined) patch.category = CATEGORIES.includes(body.category) ? body.category : "论文";
      if (!patch.title) return json(400, { error: "请填写文章标题" });
      if (patch.url && !/^https?:\/\//i.test(patch.url)) return json(400, { error: "链接需以 http(s):// 开头（也可留空）" });
      const ru = await fetch(SUPABASE_URL + "/rest/v1/paper_revisions?id=eq." + rid + "&status=eq.pending", {
        method: "PATCH",
        headers: supabaseHeaders({ Prefer: "return=representation" }),
        body: JSON.stringify(patch)
      });
      if (!ru.ok) {
        const data = await ru.json().catch(() => ({}));
        return json(ru.status, { error: "修改稿保存失败", detail: data });
      }
      const rows = await ru.json().catch(() => []);
      if (!Array.isArray(rows) || !rows.length) return json(409, { error: "该修改稿已处理过，不能再修改" });
      return json(200, { ok: true, message: "修改稿已更新", row: rows[0] });
    }

    // ---- 作者修改稿：通过并覆盖原条目（直接上线）/ 驳回 ----
    if (["revision-approve", "revision-reject"].includes(action)) {
      const rid = Number(body.id);
      if (!rid) return json(400, { error: "缺少修改稿标识" });
      const revUp = await fetch(SUPABASE_URL + "/rest/v1/paper_revisions?id=eq." + rid + "&select=*", { headers: supabaseHeaders() });
      const revRows = revUp.ok ? await revUp.json().catch(() => []) : [];
      const rev = Array.isArray(revRows) ? revRows[0] : null;
      if (!rev) return json(404, { error: "修改稿不存在" });
      if (rev.status !== "pending") return json(409, { error: "该修改稿已处理过（" + rev.status + "）" });
      const nowIso = new Date().toISOString();

      if (action === "revision-reject") {
        const feedback = clean(body.feedback, 500);
        const rj = await fetch(SUPABASE_URL + "/rest/v1/paper_revisions?id=eq." + rid, {
          method: "PATCH",
          headers: supabaseHeaders({ Prefer: "return=representation" }),
          body: JSON.stringify({ status: "rejected", feedback: feedback || "管理员未通过本次修改，请修改后重新提交", reviewer: "admin", reviewed_at: nowIso })
        });
        if (!rj.ok) {
          const data = await rj.json().catch(() => ({}));
          return json(rj.status, { error: "驳回修改稿失败", detail: data });
        }
        // 站内通知：作者端红点
        let notified = false;
        const prUp = await fetch(SUPABASE_URL + "/rest/v1/papers?id=eq." + rev.paper_id + "&select=author_id,title", { headers: supabaseHeaders() });
        const prRows = prUp.ok ? await prUp.json().catch(() => []) : [];
        const paperR = Array.isArray(prRows) ? prRows[0] : null;
        if (paperR && paperR.author_id) {
          notified = await pushNotification({
            user_id: paperR.author_id, paper_id: rev.paper_id, revision_id: rid, kind: "revision_rejected",
            title: "您的修改稿未通过审核",
            body: "《" + clean(paperR.title, 40) + "》的修改稿被驳回：" + (feedback || "管理员未通过本次修改，请修改后重新提交") + "。原条目保持原样，可修改后重新提交。"
          });
        }
        return json(200, { ok: true, message: "修改稿已驳回，原条目保持原样", notified });
      }

      // 通过：把修改稿内容覆盖到原条目（旧版被覆盖），重新上线 → published_at=now
      const patch = {
        title: clean(rev.title, 120) || undefined,
        url: clean(rev.url, 500),
        category: CATEGORIES.includes(rev.category) ? rev.category : "论文",
        summary: clean(rev.summary, 1000),
        keywords: clean(rev.keywords, 300),
        content: txt(rev.content, 120000),
        refs: txt(rev.refs, 20000),
        remarks: txt(rev.remarks, 2000),
        project_desc: txt(rev.project_desc, 2000),
        author_name: clean(rev.author_name, 30),
        status: "approved",
        published_at: nowIso,
        updated_at: nowIso,
        reviewer: "admin",
        reviewed_at: nowIso,
        ai_status: "approved",
        ai_feedback: "作者修改稿经管理员审核通过，已覆盖旧版上线"
      };
      if (!patch.title) delete patch.title;
      const upd = await fetch(SUPABASE_URL + "/rest/v1/papers?id=eq." + rev.paper_id, {
        method: "PATCH",
        headers: supabaseHeaders({ Prefer: "return=representation" }),
        body: JSON.stringify(patch)
      });
      if (!upd.ok) {
        const data = await upd.json().catch(() => ({}));
        return json(upd.status, { error: "覆盖原条目失败", detail: data });
      }
      const mk = await fetch(SUPABASE_URL + "/rest/v1/paper_revisions?id=eq." + rid, {
        method: "PATCH",
        headers: supabaseHeaders({ Prefer: "return=representation" }),
        body: JSON.stringify({ status: "approved", reviewer: "admin", reviewed_at: nowIso })
      });
      if (!mk.ok) {
        const data = await mk.json().catch(() => ({}));
        return json(mk.status, { error: "原条目已更新，但修改稿状态回写失败", detail: data });
      }
      // 站内通知：作者端红点
      let notified = false;
      const prUp2 = await fetch(SUPABASE_URL + "/rest/v1/papers?id=eq." + rev.paper_id + "&select=author_id,title", { headers: supabaseHeaders() });
      const prRows2 = prUp2.ok ? await prUp2.json().catch(() => []) : [];
      const paperA = Array.isArray(prRows2) ? prRows2[0] : null;
      if (paperA && paperA.author_id) {
        notified = await pushNotification({
          user_id: paperA.author_id, paper_id: rev.paper_id, revision_id: rid, kind: "revision_approved",
          title: "您的修改稿已通过审核并上线",
          body: "《" + clean(paperA.title, 40) + "》的修改稿已通过审核，并已覆盖旧版上线（发布时间更新为审核通过时间）。"
        });
      }
      return json(200, { ok: true, message: "修改稿已通过，已覆盖旧版并上线", notified });
    }

    // ---- 条目：新增（管理员保存即上线） ----
    if (action === "paper-create") {
      const title = clean(body.title, 120);
      const url = clean(body.url, 500);
      const summary = clean(body.summary, 1000);
      const keywords = clean(body.keywords, 300);
      const content = typeof body.content === "string" ? txt(body.content, 120000) : "";
      const refs = txt(body.refs, 20000);
      const remarks = txt(body.remarks, 2000);
      const project_desc = txt(body.project_desc, 2000);
      const author_name = clean(body.author_name, 30);
      const category = CATEGORIES.includes(body.category) ? body.category : "论文";
      const sort = Number(body.sort) || 0;
      const pinned = !!body.pinned;
      const status = PAPER_STATUS.includes(body.status) ? body.status : "approved";
      const nowIso = new Date().toISOString();

      if (!title) return json(400, { error: "请填写文章标题" });
      // 网址选填：但「网址 / 正文 / 摘要」不能全空，否则公开页是一张空卡
      if (!url && !content && !summary) {
        return json(400, { error: "请至少填写网址、正文或摘要中的一项" });
      }
      if (url && !/^https?:\/\//i.test(url)) return json(400, { error: "链接需以 http(s):// 开头（也可留空）" });

      const record = {
        title, url, summary, keywords, content, refs, remarks, project_desc, author_name,
        category, sort, pinned, status,
        updated_at: nowIso,
        published_at: status === "approved" ? nowIso : null
      };
      if (pinned) record.pinned_at = nowIso;
      if (status === "approved") { record.reviewer = "admin"; record.reviewed_at = nowIso; }
      const upstream = await fetch(SUPABASE_URL + "/rest/v1/papers", {
        method: "POST",
        headers: supabaseHeaders({ Prefer: "return=representation" }),
        body: JSON.stringify(record)
      });
      if (!upstream.ok) {
        const data = await upstream.json().catch(() => ({}));
        return json(upstream.status, { error: "新增失败", detail: data });
      }
      const row = await upstream.json().catch(() => ({}));
      return json(200, { ok: true, message: "条目已新增并上线", row });
    }

    // ---- 条目：更新（管理员直接改全部字段，保存即上线，无需审核） ----
    if (action === "paper-update") {
      const id = Number(body.id);
      if (!id) return json(400, { error: "缺少条目标识" });
      const title = clean(body.title, 120);
      const url = clean(body.url, 500);
      const summary = clean(body.summary, 1000);
      const category = CATEGORIES.includes(body.category) ? body.category : "论文";
      const sort = Number(body.sort) || 0;
      const status = PAPER_STATUS.includes(body.status) ? body.status : "approved";

      if (!title) return json(400, { error: "请填写文章标题" });
      if (url && !/^https?:\/\//i.test(url)) return json(400, { error: "链接需以 http(s):// 开头（也可留空）" });

      const nowIso = new Date().toISOString();
      const patch = {
        title, url, summary, category, sort, status,
        updated_at: nowIso
      };
      // 结构化字段：明确传入才改（避免「上架 / 下架」这类局部操作把它们清空）
      if (typeof body.content === "string") patch.content = txt(body.content, 120000);
      if (body.keywords !== undefined) patch.keywords = clean(body.keywords, 300);
      if (body.refs !== undefined) patch.refs = txt(body.refs, 20000);
      if (body.remarks !== undefined) patch.remarks = txt(body.remarks, 2000);
      if (body.project_desc !== undefined) patch.project_desc = txt(body.project_desc, 2000);
      if (body.author_name !== undefined) patch.author_name = clean(body.author_name, 30);

      // 发布时间：保存即上线；原本未公开（待审/下架/首次）→ published_at=now；已在公开状态 → 保留原发布时间
      const curUp = await fetch(SUPABASE_URL + "/rest/v1/papers?id=eq." + id + "&select=id,status,published_at", { headers: supabaseHeaders() });
      const curRows = curUp.ok ? await curUp.json().catch(() => []) : [];
      const cur = Array.isArray(curRows) ? curRows[0] : null;
      if (status === "approved") {
        patch.published_at = (cur && cur.status === "approved" && cur.published_at) ? cur.published_at : nowIso;
        if (cur && cur.status !== "approved") { patch.reviewer = "admin"; patch.reviewed_at = nowIso; }
      }

      const upstream = await fetch(SUPABASE_URL + "/rest/v1/papers?id=eq." + id, {
        method: "PATCH",
        headers: supabaseHeaders({ Prefer: "return=representation" }),
        body: JSON.stringify(patch)
      });
      if (!upstream.ok) {
        const data = await upstream.json().catch(() => ({}));
        return json(upstream.status, { error: "更新失败", detail: data });
      }
      const row = await upstream.json().catch(() => ({}));
      return json(200, { ok: true, message: status === "approved" ? "条目已更新并上线" : "条目已更新", row });
    }

    // ---- 条目：置顶 / 取消置顶（管理员专属，公开端置顶优先） ----
    if (["paper-pin", "paper-unpin"].includes(action)) {
      const id = Number(body.id);
      if (!id) return json(400, { error: "缺少条目标识" });
      const pin = action === "paper-pin";
      const upstream = await fetch(SUPABASE_URL + "/rest/v1/papers?id=eq." + id, {
        method: "PATCH",
        headers: supabaseHeaders({ Prefer: "return=representation" }),
        body: JSON.stringify({
          pinned: pin,
          pinned_at: pin ? new Date().toISOString() : null,
          updated_at: new Date().toISOString()
        })
      });
      if (!upstream.ok) {
        const data = await upstream.json().catch(() => ({}));
        return json(upstream.status, { error: pin ? "置顶失败" : "取消置顶失败", detail: data });
      }
      return json(200, { ok: true, message: pin ? "已置顶" : "已取消置顶" });
    }

    // ---- 条目：删除（连带其评论级联删除） ----
    if (action === "paper-delete") {
      const id = Number(body.id);
      if (!id) return json(400, { error: "缺少条目标识" });
      const upstream = await fetch(SUPABASE_URL + "/rest/v1/papers?id=eq." + id, {
        method: "DELETE",
        headers: supabaseHeaders()
      });
      if (!upstream.ok) {
        const data = await upstream.json().catch(() => ({}));
        return json(upstream.status, { error: "删除失败", detail: data });
      }
      return json(200, { ok: true, message: "条目已删除" });
    }

    return json(400, { error: "不支持的操作：" + action });
  }

  return json(405, { error: "仅支持 GET / POST 请求" });
};
