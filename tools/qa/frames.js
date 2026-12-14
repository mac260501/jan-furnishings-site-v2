// Performance recorder, injected before the page runs: node tools/qa/cdp.mjs <url> <w> <h> tools/qa/framesrep.js --pre tools/qa/frames.js
// Records every main-thread frame (requestAnimationFrame timestamps), every WebGL draw with its canvas and
// drawing-buffer size, long animation frames (with forced style and layout), LCP, live WebGL contexts, the
// transition layer's state each frame, and layout reads made inside requestAnimationFrame callbacks (with
// the script line that made them). framesrep.js turns it into numbers. Test tool only.
(() => {
  const now = () => performance.now();
  const P = (window.__perf = { frames: [], draws: [], loaf: [], lcp: 0, reads: {}, ctx: { made: 0, lost: 0 }, layer: [], marks: {} });
  const raf = window.requestAnimationFrame.bind(window);

  /* main-thread frames, and the transition layer's state in each */
  (function loop(t) {
    P.frames.push(t || now());
    const l = document.querySelector('[data-transition-layer]');
    P.layer.push(l && l.classList.contains('is-on') ? (l.dataset.kind || '?') + (l.querySelector('.pt-gl') ? ':gl' : ':css') : '');
    raf(loop);
  })();

  /* WebGL draws: which canvas, at what buffer size */
  const tag = (c) => (c.classList.contains('ph__gl') ? 'hero' : c.classList.contains('pt-gl') ? 'layer' : c.closest('[data-styles]') ? 'styles' : c.className || 'other');
  for (const G of [WebGL2RenderingContext, WebGLRenderingContext]) {
    const da = G.prototype.drawArrays;
    G.prototype.drawArrays = function (...a) { const c = this.canvas; P.draws.push([now(), tag(c), c.width, c.height]); return da.apply(this, a); };
  }
  const gc = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (t, ...a) {
    const g = gc.call(this, t, ...a);
    if (g && /webgl/.test(t) && !this.__counted) {
      this.__counted = 1; P.ctx.made++;
      const ext = g.getExtension('WEBGL_lose_context');
      if (ext) { const lc = ext.loseContext.bind(ext); ext.loseContext = () => { P.ctx.lost++; lc(); }; }
    }
    return g;
  };

  /* long animation frames and LCP */
  try {
    new PerformanceObserver((l) => l.getEntries().forEach((e) => P.loaf.push({ start: e.startTime, dur: e.duration, block: e.blockingDuration,
      layout: Math.round(e.scripts.reduce((s, x) => s + (x.forcedStyleAndLayoutDuration || 0), 0)),
      scripts: e.scripts.map((x) => `${(x.sourceURL || '').split('/').pop()}:${x.sourceFunctionName || x.invoker} ${Math.round(x.duration)}ms`).slice(0, 4) }))).observe({ type: 'long-animation-frame', buffered: true });
  } catch {}
  try { new PerformanceObserver((l) => { const e = l.getEntries().pop(); if (e) P.lcp = { t: e.startTime, el: e.element ? e.element.tagName + '.' + String(e.element.className).split(' ')[0] : e.url.split('/').pop() }; }).observe({ type: 'largest-contentful-paint', buffered: true }); } catch {}

  /* layout reads inside requestAnimationFrame callbacks */
  let inFrame = 0;
  window.requestAnimationFrame = (cb) => raf((t) => { inFrame++; try { cb(t); } finally { inFrame--; } });
  const where = () => {
    const line = (new Error().stack || '').split('\n').slice(3).find((l) => !l.includes('frames.js') && /https?:/.test(l)) || '?';
    const m = line.match(/at (?:(\S+) )?\(?(.*?):(\d+):\d+\)?$/);
    return m ? `${m[1] || 'anon'} ${m[2].split('/').pop().split('?')[0]}:${m[3]}` : line.trim();
  };
  const note = (what) => { if (!inFrame) return; const k = what + ' ← ' + where(); P.reads[k] = (P.reads[k] || 0) + 1; };
  const wrapGet = (proto, prop) => {
    const d = Object.getOwnPropertyDescriptor(proto, prop); if (!d || !d.get) return;
    Object.defineProperty(proto, prop, { ...d, get() { note(prop); return d.get.call(this); } });
  };
  ['offsetWidth', 'offsetHeight', 'offsetTop', 'offsetLeft'].forEach((p) => wrapGet(HTMLElement.prototype, p));
  ['clientWidth', 'clientHeight', 'scrollWidth', 'scrollHeight'].forEach((p) => wrapGet(Element.prototype, p));
  const gbr = Element.prototype.getBoundingClientRect;
  Element.prototype.getBoundingClientRect = function () { note('getBoundingClientRect'); return gbr.call(this); };
  const gcs = window.getComputedStyle;
  window.getComputedStyle = function (...a) { note('getComputedStyle'); return gcs.apply(this, a); };
})();
