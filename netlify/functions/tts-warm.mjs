// 配音坊唤醒等待（serverless function）
//
// 背景：AALTS-TTS-Studio 运行在沙箱里，闲置后休眠。此时网关对请求直接
// 返回 502（响应体为空），而不是等容器启动完再返回页面 —— 所以用户点开
// 链接只会看到白屏，必须刷新第二次。
//
// 本函数在服务端轮询 /health 探针，直到沙箱醒来（返回 200）为止，
// 前端据此给出「正在唤醒配音坊…」的提示，避免用户以为页面坏了。
//
//   GET /api/tts-warm          -> 立即探测一次，返回 { ok, status, waitedMs }
//   GET /api/tts-warm?wait=1   -> 阻塞轮询直到就绪（最长约 60 秒）
//
// 无需鉴权、无副作用、纯只读探针。

const TTS_BASE = process.env.TTS_STUDIO_BASE || "https://aalts-tts-studio.app.workbuddy.host";
const SHARE_CODE = process.env.TTS_STUDIO_SHARECODE || "XMLV46MOHT";
const MAX_WAIT_MS = 60_000;   // 最长等待 60 秒
const POLL_MS = 3_000;         // 每 3 秒探一次

function json(status, obj) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}

function healthUrl() {
  return TTS_BASE + "/health?sharecode=" + encodeURIComponent(SHARE_CODE);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function probe() {
  try {
    const res = await fetch(healthUrl(), {
      method: "GET",
      cache: "no-store",
      headers: { "User-Agent": "CreativeLearner-TTSWarm/1.0" }
    });
    if (!res.ok) return { ok: false, status: res.status };
    const body = await res.json().catch(() => ({}));
    return { ok: true, status: res.status, health: body };
  } catch (e) {
    return { ok: false, status: 0, error: e.message };
  }
}

export default async (req) => {
  const url = new URL(req.url);
  const shouldWait = url.searchParams.get("wait") === "1";

  const started = Date.now();
  let last = await probe();

  if (!last.ok && shouldWait) {
    while (Date.now() - started < MAX_WAIT_MS) {
      await sleep(POLL_MS);
      last = await probe();
      if (last.ok) break;
    }
  }

  const waitedMs = Date.now() - started;
  return json(200, {
    ok: last.ok,
    status: last.status,
    waitedMs,
    base: TTS_BASE,
    message: last.ok
      ? "配音坊已就绪"
      : "配音坊仍在启动中，请稍候再试一次"
  });
};
