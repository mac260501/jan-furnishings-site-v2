// Report for a product hero recorded by frames.js: load, the cloth's motion (first 3 s after the first frame
// drawn) and rest (5 to 10 s after). Run as the eval file of cdp.mjs with --pre tools/qa/frames.js. Test tool only.
(async () => {
  const P = window.__perf, wait = (ms) => new Promise((r) => setTimeout(r, ms));
  for (let i = 0; i < 300; i++) { const h = P.draws.find((d) => d[1] === 'hero'); if (h && performance.now() - h[0] > 10500) break; await wait(100); }
  const hero = P.draws.filter((d) => d[1] === 'hero'), f0 = hero.length ? hero[0][0] : NaN;
  const win = (a, b) => {
    const fr = P.frames.filter((t) => t >= a && t < b), iv = fr.slice(1).map((t, i) => t - fr[i]), dr = hero.filter((d) => d[0] >= a && d[0] < b);
    const sizes = {}; dr.forEach((d) => { const k = d[2] + 'x' + d[3]; sizes[k] = (sizes[k] || 0) + 1; });
    return { frames_s: +(iv.length / ((b - a) / 1000)).toFixed(1), draws_s: +(dr.length / ((b - a) / 1000)).toFixed(1), max_ms: Math.round(Math.max(0, ...iv)), over50: iv.filter((x) => x > 50).length,
      buffer: Object.entries(sizes).sort((x, y) => y[1] - x[1]).slice(0, 3).map(([k, n]) => `${k}×${n}`).join(' ') || '-' };
  };
  const longs = P.loaf.filter((e) => e.dur > 50).map((e) => `${Math.round(e.start)}ms +${Math.round(e.dur)} (layout ${e.layout}) ${e.scripts.join(', ')}`);
  return {
    firstDraw_ms: Math.round(f0), lcp: P.lcp && { ms: Math.round(P.lcp.t), el: P.lcp.el },
    load: win(0, f0), motion: win(f0, f0 + 3000), rest: win(f0 + 5000, f0 + 10000),
    longFrames: longs.slice(0, 6), longCount: longs.length,
    contexts: P.ctx.made - P.ctx.lost,
    readsInFrames: Object.entries(P.reads).sort((x, y) => y[1] - x[1]).slice(0, 8).map(([k, n]) => `${n}× ${k}`),
  };
})()
