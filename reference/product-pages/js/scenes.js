/* Pricing cards: one live window scene per card, all drawn by the same shader */
function jfScenes(sc) {
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches, list = [];
  function tw(v) { return { from: v, to: v, t0: 0, dur: 0, delay: 0 }; }
  function val(t) {
    var x = t.dur <= 0 ? 1 : Math.min(1, Math.max(0, ((performance.now() - t.t0) / 1000 - t.delay) / t.dur));
    x = x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    return t.from + (t.to - t.from) * x;
  }
  function go(t, to, delay, dur) {
    if (t.to === to) return;
    t.from = val(t); t.to = to; t.t0 = performance.now(); t.delay = still ? 0 : delay; t.dur = still ? 0 : dur;
  }
  [].forEach.call(sc.querySelectorAll('canvas.pw__gl'), function (cv) {
    var s = { cv: cv, card: cv.closest('[data-rv]'), kind: +cv.getAttribute('data-kind'), delay: +cv.getAttribute('data-delay') || 0, a: tw(0), b: tw(0), peek: tw(0), on: false };
    var proxy = {
      view: { current: cv }, error: null,
      setState: function () { if (proxy.error) cv.style.display = 'none'; },
      uniforms: function () {
        var k = val(s.peek), a = val(s.a), b = val(s.b);
        return {
          uKind: s.kind, uClose: a * (1 - (s.kind === 2 ? 0.44 : s.kind === 3 ? 0.0 : 0.36) * k), uClose2: b * (1 + 0.55 * k), uBreeze: 0.22 + 0.9 * k,
          uWall: '#E6DED0', uFloor: '#CBBDA6', uDay: '#FFF1D2', uCloth: '#F3EADB', uCurtain: '#57514A', uBlind: '#4F4A44', uFrame: '#6B6152'
        };
      }
    };
    try { s.stage = shaderStage(proxy, PRICE_FRAG); } catch (e) { cv.style.display = 'none'; }
    if (s.card) {
      s.card.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') go(s.peek, 1, 0, 0.7); });
      s.card.addEventListener('pointerleave', function () { go(s.peek, 0, 0, 0.9); });
    }
    list.push(s);
  });
  return {
    alive: function () { return !list.length || list[0].cv.isConnected; },
    sync: function (els, m) {
      list.forEach(function (s) {
        var on = !!(m & (1 << els.indexOf(s.card)));
        if (on === s.on) return;
        s.on = on;
        if (s.kind === 3) { go(s.a, on ? 1 : 0, on ? 0.5 : 0, on ? 1.6 : 0.8); go(s.b, on ? 1 : 0, on ? 1.5 : 0, on ? 1.5 : 0.8); }
        else go(s.a, on ? 1 : 0, on ? s.delay : 0, on ? (s.kind === 0 ? 2.0 : 1.8) : 0.9);
      });
    }
  };
}
