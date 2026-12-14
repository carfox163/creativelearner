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
//   GET /api/tts-warm?wait=1   -> 阻塞轮询直到就绪（最多 10 秒）
//
// **重要**：Netlify Functions 有执行时长上限（免费版约 10 秒 / Pro 约 26 秒），
// 服务端阻塞太久会被平台强制中断。因此服务端最多只等 10 秒，更长的等待交给
// 前端轮询（见 assets/tts-studio.js 的 warm()），pending=true 表示让前端继续等。
//
// 无需鉴权、无副作用、纯只读探针。

const TTS_BASE = process.env.TTS_STUDIO_BASE || "https://aalts-tts-studio.app.workbuddy.host";
const SHARE_CODE = process.env.TTS_STUDIO_SHARECODE || "XMLV46MOHT";
const MAX_WAIT_MS = 10_000;   // 服务端最多阻塞 10 秒，留足余量不触发平台超时
const POLL_MS = 2_000;         // 每 2 秒探一次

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

  // 服务端只做短时轮询；超时则返回 pending=true，由前端继续轮询
  while (!last.ok && shouldWait && Date.now() - started < MAX_WAIT_MS) {
    await sleep(POLL_MS);
    last = await probe();
  }

  const waitedMs = Date.now() - started;
  const pending = !last.ok && shouldWait;

  return json(200, {
    ok: last.ok,
    pending,
    status: last.status,
    waitedMs,
    base: TTS_BASE,
    message: last.ok
      ? "配音坊已就绪"
      : (pending ? "配音坊仍在启动中，请继续等待" : "配音坊暂时无法连接")
  });
};
