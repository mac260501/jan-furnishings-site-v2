// Eval for --trace: marks m0 as soon as the hero has drawn its first frame and m1 2.5 s later (the cloth moving).
(async () => { const w = (ms) => new Promise((r) => setTimeout(r, ms)); for (let i = 0; i < 300 && !window.__perf.draws.some((d) => d[1] === 'hero'); i++) await w(20);
  performance.mark('m0'); await w(2500); performance.mark('m1'); await w(200); return 'marked'; })()
