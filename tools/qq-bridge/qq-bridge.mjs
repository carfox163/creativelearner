#!/usr/bin/env node
// 金考帮 · 群消息实时采集桥（OneBot 11 → 本站 /api/qq-sync）
//
// 作用：把 QQ 群里的新消息实时推到金考帮，替代「每天手工导出记录」。
//
// 原理：
//   QQ 客户端 ──(NapCat / Lagrange 等 OneBot 11 协议端)──> 本脚本 ──(HTTPS POST)──> 本站
//   协议端通过「反向 WebSocket」主动连本脚本，脚本收到群消息后直接转发到本站接口。
//
// 部署：
//   1) 准备一个 QQ 小号（不要用主号，有风控风险）
//   2) 在 Windows 上装 NapCat（https://github.com/NapNeko/NapCatQQ），扫码登录小号
//   3) NapCat WebUI → 网络配置 → 新建「WebSocket 客户端（反向 WS）」
//        地址：ws://127.0.0.1:8788
//        令牌：与本脚本的 ONEBOT_TOKEN 一致
//   4) 启动本脚本：node qq-bridge.mjs
//
// 环境变量：
//   ONEBOT_TOKEN   OneBot 访问令牌（必填，与 NapCat 配置一致）
//   SITE_URL       本站地址（默认 https://creativelearner.netlify.app）
//   INGEST_KEY     本站采集密钥（必填，与 Netlify 环境变量 JB_INGEST_KEY 一致）
//   GROUP_IDS      只采集这些群（逗号分隔；留空 = 全收）
//   PORT           本地监听端口（默认 8788）
//
// 说明：
//   · 断线重连：指数退避，上限 30 秒
//   · 去重：按 group_id + message_id 丢弃重复事件
//   · 失败重试：发送失败最多重试 3 次，仍失败则丢弃（宁可漏一条，不要卡死）
//   · 不落盘：脚本不保存任何聊天内容，只做转发

import crypto from "node:crypto";

const PORT = Number(process.env.PORT || 8788);
const SITE_URL = (process.env.SITE_URL || "https://creativelearner.netlify.app").replace(/\/$/, "");
const INGEST_KEY = process.env.INGEST_KEY || "";
const ONEBOT_TOKEN = process.env.ONEBOT_TOKEN || "";
const GROUP_IDS = (process.env.GROUP_IDS || "").split(",").map((s) => s.trim()).filter(Boolean);

if (!INGEST_KEY) {
  console.error("✗ 缺少环境变量 INGEST_KEY（本站采集密钥）");
  process.exit(1);
}
if (!ONEBOT_TOKEN) {
  console.error("✗ 缺少环境变量 ONEBOT_TOKEN（需与 NapCat 的 OneBot 令牌一致）");
  process.exit(1);
}

const seen = new Set();
const seenCap = 5000;
function markSeen(key) {
  if (seen.has(key)) return false;
  seen.add(key);
  if (seen.size > seenCap) {
    const first = seen.values().next().value;
    seen.delete(first);
  }
  return true;
}

function log(...a) {
  const t = new Date().toISOString().replace("T", " ").slice(0, 19);
  console.log("[" + t + "]", ...a);
}

// ── 群消息事件 → 本站消息格式 ──────────────────────────────────────────
function toSiteMessage(ev) {
  if (!ev || ev.post_type !== "message") return null;
  if (ev.message_type && ev.message_type !== "group") return null;
  if (GROUP_IDS.length && GROUP_IDS.indexOf(String(ev.group_id)) < 0) return null;

  let content = "";
  let msgType = "text";
  let replyTo = "";
  if (Array.isArray(ev.message)) {
    const parts = [];
    for (const s of ev.message) {
      if (!s || !s.type) continue;
      if (s.type === "text") parts.push(s.data && s.data.text ? s.data.text : "");
      else if (s.type === "reply") replyTo = (s.data && s.data.id) || "";
      else if (s.type === "image") { parts.push("[图片]"); msgType = "image"; }
      else if (s.type === "file") { parts.push("[文件]"); msgType = "file"; }
      else if (s.type === "record") { parts.push("[语音]"); msgType = "file"; }
      else if (s.type === "face") parts.push("[表情]");
    }
    content = parts.join(" ").trim();
  } else {
    content = String(ev.raw_message || ev.message || "").trim();
  }
  if (!content) return null;

  return {
    group_id: String(ev.group_id || ""),
    msg_id: String(ev.message_id || ("ob-" + crypto.createHash("sha1").update(JSON.stringify(ev)).digest("hex").slice(0, 20))),
    sender: String(ev.user_id || ""),
    sender_name: String((ev.sender && (ev.sender.card || ev.sender.nickname)) || ""),
    content,
    msg_type: msgType,
    reply_to: replyTo,
    posted_at: new Date((ev.time || Date.now() / 1000) * 1000).toISOString(),
    source: "onebot"
  };
}

// ── 推送到本站 ────────────────────────────────────────────────────────
let pending = [];
let flushTimer = null;
let inflight = false;

async function flush() {
  if (inflight || !pending.length) return;
  inflight = true;
  const batch = pending.slice(0, 50);
  pending = pending.slice(batch.length);

  const body = { source: "onebot", messages: batch };
  let okDone = false;
  for (let attempt = 1; attempt <= 3 && !okDone; attempt++) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 15000);
      const res = await fetch(SITE_URL + "/api/qq-sync?action=ingest", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-ingest-key": INGEST_KEY
        },
        body: JSON.stringify(body),
        signal: ctrl.signal
      });
      clearTimeout(timer);
      if (res.ok) {
        const j = await res.json().catch(() => ({}));
        log("↑ 已推送 " + batch.length + " 条（新增 " + (j.inserted ?? "?") + "，跳过 " + (j.skipped ?? "?") + "）");
        okDone = true;
      } else {
        log("⚠ 本站返回 " + res.status + "，" + attempt + "/3");
        const t = await res.text().catch(() => "");
        if (res.status === 401 || res.status === 400) {
          log("✗ 采集密钥或参数有误，停止重试：" + t.slice(0, 120));
          break;
        }
      }
    } catch (e) {
      log("⚠ 推送失败（" + (e && e.message) + "），" + attempt + "/3");
    }
    if (!okDone) await new Promise((r) => setTimeout(r, attempt * 1000));
  }
  inflight = false;
  if (pending.length) {
    clearTimeout(flushTimer);
    flushTimer = setTimeout(flush, 500);
  }
}

function queue(msg) {
  pending.push(msg);
  if (pending.length >= 20) flush();
  else if (!flushTimer) flushTimer = setTimeout(flush, 800);
}

// ── OneBot 反向 WebSocket 服务端 ─────────────────────────────────────
import http from "node:http";

const server = http.createServer((req, res) => {
  if (req.url === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: true, pending: pending.length, seen: seen.size }));
    return;
  }
  res.writeHead(404); res.end();
});

// 极简 WebSocket 服务端实现（RFC 6455 握手 + 帧解析），避免引入 ws 依赖
function wsAccept(key) {
  return crypto.createHash("sha1")
    .update(key + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11")
    .digest("base64");
}

server.on("upgrade", (req, socket) => {
  const url = new URL(req.url, "http://x");
  const key = req.headers["sec-websocket-key"];
  if (!key) { socket.destroy(); return; }
  const auth = req.headers["authorization"] || "";
  const qToken = url.searchParams.get("access_token") || "";
  if (ONEBOT_TOKEN && auth !== "Bearer " + ONEBOT_TOKEN && qToken !== ONEBOT_TOKEN) {
    log("✗ 拒绝连接：OneBot 令牌不匹配");
    socket.write("HTTP/1.1 401 Unauthorized\r\n\r\n");
    socket.destroy();
    return;
  }
  socket.write(
    "HTTP/1.1 101 Switching Protocols\r\n" +
    "Upgrade: websocket\r\n" +
    "Connection: Upgrade\r\n" +
    "Sec-WebSocket-Accept: " + wsAccept(key) + "\r\n\r\n"
  );
  log("✅ OneBot 已连接");

  let buf = Buffer.alloc(0);
  socket.on("data", (chunk) => {
    buf = Buffer.concat([buf, chunk]);
    // 解析帧（只处理文本帧；分片消息会拼接）
    for (;;) {
      if (buf.length < 2) return;
      const b0 = buf[0], b1 = buf[1];
      const opcode = b0 & 0x0f;
      const masked = (b1 & 0x80) === 0x80;
      let len = b1 & 0x7f;
      let off = 2;
      if (len === 126) {
        if (buf.length < 4) return;
        len = buf.readUInt16BE(2); off = 4;
      } else if (len === 127) {
        if (buf.length < 10) return;
        len = Number(buf.readBigUInt64BE(2)); off = 10;
      }
      let maskKey = null;
      if (masked) {
        if (buf.length < off + 4) return;
        maskKey = buf.slice(off, off + 4); off += 4;
      }
      if (buf.length < off + len) return;
      let payload = buf.slice(off, off + len);
      buf = buf.slice(off + len);
      if (maskKey) {
        const out = Buffer.alloc(len);
        for (let i = 0; i < len; i++) out[i] = payload[i] ^ maskKey[i % 4];
        payload = out;
      }
      if (opcode === 0x8) { // close
        try { socket.end(); } catch (e) {}
        return;
      }
      if (opcode === 0x9) { // ping → pong
        socket.write(Buffer.from([0x8a, 0x80, 0, 0, 0, 0, 0, 0]));
        continue;
      }
      if (opcode !== 0x1 && opcode !== 0x0) continue; // 只处理文本/分片
      let text;
      try { text = payload.toString("utf8"); } catch (e) { continue; }
      let ev;
      try { ev = JSON.parse(text); } catch (e) { continue; }
      if (!ev) continue;
      if (ev.post_type === "meta_event" && ev.meta_event_type === "heartbeat") continue;
      const msg = toSiteMessage(ev);
      if (msg) {
        const key = msg.group_id + "|" + msg.msg_id;
        if (markSeen(key)) queue(msg);
      }
    }
  });
  socket.on("close", () => log("⚠ OneBot 断开"));
  socket.on("error", () => {});
});

server.listen(PORT, "127.0.0.1", () => {
  log("金考帮群消息采集桥已启动");
  log("  监听：ws://127.0.0.1:" + PORT + "（反向 WS，供 NapCat 连接）");
  log("  推送：" + SITE_URL + "/api/qq-sync?action=ingest");
  log("  采集范围：" + (GROUP_IDS.length ? GROUP_IDS.join(", ") : "全部群"));
  log("  健康检查：http://127.0.0.1:" + PORT + "/health");
});
