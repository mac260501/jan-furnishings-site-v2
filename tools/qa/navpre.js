(() => {
  const ctx = window.__ctx = { made: 0, lost: 0 };
  const gc = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (t, ...a) { const g = gc.call(this, t, ...a); if (g && (t === 'webgl2' || t === 'webgl') && !this.__counted) { this.__counted = 1; ctx.made++; const ext = g.getExtension('WEBGL_lose_context'); if (ext) { const lc = ext.loseContext.bind(ext); ext.loseContext = () => { ctx.lost++; lc(); }; } } return g; };
  const log = window.__log = []; const T = () => Math.round(performance.now());
  for (const n of ['astro:before-preparation', 'astro:after-preparation', 'astro:before-swap', 'astro:after-swap', 'astro:page-load', 'jf:reveal', 'jf:hero-ready']) document.addEventListener(n, () => log.push(T() + ' ' + n + ' ' + location.pathname));
  const frames = window.__frames = [];
  (function loop() { const l = document.querySelector('[data-transition-layer]'); if (l) frames.push([T(), l.classList.contains('is-on') ? (l.dataset.kind || '?') : '-', location.pathname]); requestAnimationFrame(loop); })();
})();
