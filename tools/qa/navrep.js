// Ten client-side navigations through every kind of transition, recorded by frames.js: for each, the frames while
// the layer is showing, then live WebGL contexts at the end. Run from / with --pre tools/qa/frames.js. Test tool only.
(async () => {
  const P = window.__perf, wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const route = ['/sheers', '/blackout-curtains', '/blackout-blinds', '/contact', '/partners', '/', '/blackout-blinds', '/sheers', '/blackout-curtains', '/'];
  const out = [];
  await wait(2500); // the layer compiles on idle after load
  for (const to of route) {
    const a = [...document.querySelectorAll(`a[href="${to}"]`)].find((x) => x.getClientRects().length) || document.querySelector(`a[href="${to}"]`);
    const i0 = P.frames.length, d0 = P.draws.length;
    a.click();
    await wait(3200);
    const fr = P.frames.slice(i0), ly = P.layer.slice(i0), on = fr.filter((_, i) => ly[i]);
    const iv = on.slice(1).map((t, i) => t - on[i]).filter((x) => x < 400);
    const dr = P.draws.slice(d0).filter((d) => d[1] === 'layer');
    out.push(`${to.padEnd(19)} ${(ly.find(Boolean) || 'none').padEnd(13)} ${String(Math.round(on.length ? (iv.length / ((on[on.length - 1] - on[0]) / 1000)) : 0)).padStart(3)} frames/s  max ${String(Math.round(Math.max(0, ...iv))).padStart(3)} ms  over 50 ms: ${iv.filter((x) => x > 50).length}  layer draws ${dr.length}${dr[0] ? ' at ' + dr[0][2] + 'x' + dr[0][3] : ''}  at ${location.pathname}`);
  }
  return { navigations: out, contextsMade: P.ctx.made, contextsLost: P.ctx.lost, liveContexts: P.ctx.made - P.ctx.lost,
    longFrames: P.loaf.filter((e) => e.dur > 50).map((e) => `${Math.round(e.dur)}ms (layout ${e.layout}) ${e.scripts.slice(0, 2).join(', ')}`).slice(0, 8),
    readsInFrames: Object.entries(P.reads).sort((x, y) => y[1] - x[1]).slice(0, 10).map(([k, n]) => `${n}× ${k}`) };
})()
