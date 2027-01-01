/* CreativeLearner 百分制成绩转换 · 公共算法模块
   与 app/grade-converter 完全同口径（线性标准化 + 端点平滑压缩 + 二维反解校准 + 保序取整，STDEV.S 口径）
   暴露：window.CLGrade.convert(flat, tm, ts, dec) / .defaultParams() / .paramsKey          */
(function () {
  "use strict";
  var PARAMS_KEY = "cl_conv_params";

  function statsOf(arr, sample = true) {
    const n = arr.length;
    if (!n) return null;
    const mean = arr.reduce((a, b) => a + b, 0) / n;
    const ss = arr.reduce((a, b) => a + (b - mean) ** 2, 0);
    const sd = Math.sqrt(ss / (sample ? Math.max(1, n - 1) : n));
    const s = [...arr].sort((a, b) => a - b);
    const mid = n >> 1;
    return {
      n, mean, sd, min: s[0], max: s[n - 1],
      median: n % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2
    };
  }

  function tailCompress(y, lo, hi, beta) {
    const cHi = hi - beta, cLo = lo + beta;
    if (y >= cHi) return hi - beta * Math.exp(-(y - cHi) / beta);
    if (y <= cLo) return lo + beta * Math.exp(-(cLo - y) / beta);
    return y;
  }

  function calibrate(z, tm, ts, lo, hi, beta) {
    const F = (a, b) => {
      const y = new Array(z.length);
      for (let i = 0; i < z.length; i++) y[i] = tailCompress(a * z[i] + b, lo, hi, beta);
      const s = statsOf(y, true);
      return [s.mean - tm, s.sd - ts];
    };
    const norm = f => Math.abs(f[0]) + Math.abs(f[1]);
    let a = Math.max(1e-6, ts), b = tm, f = F(a, b);
    if (!isFinite(norm(f))) return { a, b, resid: f, err: Infinity };
  
    for (let it = 0; it < 300; it++) {
      if (norm(f) < 1e-11) break;
      const ea = Math.max(1e-9, a * 1e-7);
      const eb = Math.max(1e-9, Math.abs(b) * 1e-7);
      const fa = F(a + ea, b), fb = F(a, b + eb);
      const j11 = (fa[0] - f[0]) / ea, j12 = (fb[0] - f[0]) / eb;
      const j21 = (fa[1] - f[1]) / ea, j22 = (fb[1] - f[1]) / eb;
      const det = j11 * j22 - j12 * j21;
      if (!isFinite(det) || Math.abs(det) < 1e-18) break;
      const da = (-f[0] * j22 + f[1] * j12) / det;
      const db = (-f[1] * j11 + f[0] * j21) / det;
  
      let st = 1, ok = false;
      for (let k = 0; k < 60; k++) {
        const a2 = a + da * st, b2 = b + db * st;
        if (isFinite(a2) && isFinite(b2) && a2 > 0) {
          const f2 = F(a2, b2);
          if (isFinite(norm(f2)) && norm(f2) < norm(f) - 1e-16) {
            a = a2; b = b2; f = f2; ok = true; break;
          }
        }
        st *= 0.5;
      }
      if (!ok) break;
    }
    return { a, b, resid: f, err: norm(f) };
  }

  function roundPreserve(rawVals, yVals, tm, dec) {
    const q = Math.pow(10, -dec);
    const groups = new Map();
    rawVals.forEach((x, i) => {
      if (!groups.has(x)) groups.set(x, []);
      groups.get(x).push(yVals[i]);
    });
    const keys = [...groups.keys()].sort((a, b) => a - b);
    const cnt = keys.map(k => groups.get(k).length);
    const rep = keys.map(k => {
      const g = groups.get(k);
      return g.reduce((a, b) => a + b, 0) / g.length;
    });
  
    const base = rep.map(v => Math.floor(v / q + 1e-9) * q);
    let sum = keys.reduce((s, k, i) => s + base[i] * cnt[i], 0);
    const target = tm * rawVals.length;
  
    // 余数大的整组先 +q，直到再加会更偏离目标
    const order = rep.map((v, i) => i).sort((i, j) => (rep[j] - base[j]) - (rep[i] - base[i]));
    for (const i of order) {
      const d = q * cnt[i];
      if (Math.abs(sum + d - target) < Math.abs(sum - target) - 1e-12) { base[i] += q; sum += d; }
    }
    // 若仍偏大，反向微调
    for (const i of [...order].reverse()) {
      const d = q * cnt[i];
      if (Math.abs(sum - d - target) < Math.abs(sum - target) - 1e-12) { base[i] -= q; sum -= d; }
    }
  
    const map = new Map();
    keys.forEach((k, i) => map.set(k, Math.round(base[i] / q) * q));
    return rawVals.map(x => map.get(x));
  }

  function convert(flat, tm, ts, dec) {
    const o = statsOf(flat, true);
  
    // —— 退化情形显式处理（原版会输出 NaN）——
    if (flat.length === 1) {
      return { ok: true, y: [tm], rounded: [tm], rawStats: o,
        warn: '仅 1 个成绩，标准差无定义；已直接赋为目标均分。',
        contStats: statsOf([tm], true), roundStats: statsOf([tm], true),
        beta: 0, monoBreak: 0, reachable: true, inverted: false,
        cal: { a: 0, b: tm, err: 0, resid: [0, 0] } };
    }
    if (!(o.sd > 0)) {
      return { ok: true, y: flat.map(() => tm), rounded: flat.map(() => tm), rawStats: o,
        warn: '全部成绩相同（原始标准差为 0），无法拉开差距；已全员赋为目标均分，标准差为 0。',
        contStats: statsOf(flat.map(() => tm), true), roundStats: statsOf(flat.map(() => tm), true),
        beta: 0, monoBreak: 0, reachable: true, inverted: false,
        cal: { a: 0, b: tm, err: 0, resid: [0, 0] }, degenerate: true };
    }
  
    const z = flat.map(v => (v - o.mean) / o.sd);
    const beta = Math.min(20, Math.max(2, 0.6 * ts));
    let cal = calibrate(z, tm, ts, 0, 100, beta);
  
    // 极端参数不可达时的兜底：放宽尾部带宽再试一次
    if (!(cal.err < 1e-3)) {
      for (const b2 of [beta * 1.6, beta * 2.4, 25, 35]) {
        const c2 = calibrate(z, tm, ts, 0, 100, b2);
        if (c2.err < cal.err) { cal = c2; if (c2.err < 1e-3) break; }
      }
    }
  
    const y = z.map(v => tailCompress(cal.a * v + cal.b, 0, 100, beta));
    const rounded = roundPreserve(flat, y, tm, dec);
  
    // 保序自检（同原始分必同结果，故按原始值归并后比较）
    const pairs = flat.map((x, i) => [x, y[i]]).sort((p, q2) => p[0] - q2[0]);
    let monoBreak = 0;
    for (let i = 1; i < pairs.length; i++) if (pairs[i][1] < pairs[i - 1][1] - 1e-9) monoBreak++;
  
    return {
      ok: true, y, rounded, rawStats: o, cal, beta, monoBreak,
      reachable: cal.err < 1e-3,
      inverted: cal.a < 0,
      contStats: statsOf(y, true),
      roundStats: statsOf(rounded, true),
      warn: ''
    };
  }

  function defaultParams() { return { tm: 85, ts: 15, dec: 1 }; }
  function loadParams() {
    var p = defaultParams();
    try {
      var raw = localStorage.getItem(PARAMS_KEY);
      if (raw) {
        var o = JSON.parse(raw) || {};
        if (isFinite(o.tm)) p.tm = Math.min(100, Math.max(0, Number(o.tm)));
        if (isFinite(o.ts)) p.ts = Math.min(35, Math.max(0.1, Number(o.ts)));
        if (isFinite(o.dec)) p.dec = Math.min(2, Math.max(0, Number(o.dec)));
      }
    } catch (e) {}
    return p;
  }
  function saveParams(p) {
    try { localStorage.setItem(PARAMS_KEY, JSON.stringify({ tm: p.tm, ts: p.ts, dec: p.dec })); } catch (e) {}
  }
  function convertScores(vals, opt) {
    var p = Object.assign(loadParams(), opt || {});
    var flat = (vals || []).map(Number).filter(function (v) { return isFinite(v); });
    if (!flat.length) return { ok: false, error: "没有可换算的成绩" };
    return convert(flat, p.tm, p.ts, p.dec);
  }
  window.CLGrade = { convert: convert, convertScores: convertScores, defaultParams: defaultParams,
    loadParams: loadParams, saveParams: saveParams, paramsKey: PARAMS_KEY };
})();
