(() => {
  const P = WebGL2RenderingContext.prototype, names = new WeakMap(); let cur = {}, gl = { draws: 0 };
  const gul = P.getUniformLocation; P.getUniformLocation = function (p, n) { const l = gul.call(this, p, n); if (l) names.set(l, n); return l; };
  const u1 = P.uniform1f; P.uniform1f = function (l, x) { const n = names.get(l); if (n) cur[n] = x; return u1.call(this, l, x); };
  const da = P.drawArrays; P.drawArrays = function (...a) { if ('uClose' in cur || 'uD0' in cur) { gl.draws++; gl.first ??= performance.now(); Object.assign(gl, cur); } cur = {}; return da.apply(this, a); };
  const rows = window.__tl = [];
  (function loop() {
    const ph = document.querySelector('.ph');
    if (ph) { const h1 = ph.querySelector('h1'), cs = getComputedStyle(ph), hs = h1 && getComputedStyle(h1);
      rows.push({ t: Math.round(performance.now()), lit: ph.classList.contains('is-lit') ? 1 : 0, set: ph.classList.contains('is-set') ? 1 : 0,
        scrim: cs.getPropertyValue('--scrim').trim(), tone: cs.getPropertyValue('--tone').trim(), e: hs && hs.getPropertyValue('--e').trim(), r: hs && hs.getPropertyValue('--r').trim(),
        copy: (+getComputedStyle(ph.querySelector('.ph__copy')).opacity).toFixed(2), draws: gl.draws, first: gl.first ? Math.round(gl.first) : null,
        close: gl.uClose != null ? +gl.uClose.toFixed(3) : null, d0: gl.uD0 != null ? +gl.uD0.toFixed(3) : null, d1: gl.uD1 != null ? +gl.uD1.toFixed(3) : null });
    }
    requestAnimationFrame(loop);
  })();
})();
