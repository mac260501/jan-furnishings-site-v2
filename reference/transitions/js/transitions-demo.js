/* The mockup around it: four page tops, a header that stays put, and links that play the transition. */
function jfTransitions(root) {
  var frame = root.querySelector('.ptd__frame'), layer = jfTransitionLayer(frame.querySelector('.pt'));
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var KIND = { home: 'house', sheers: 'sheer', curtains: 'curtains', blinds: 'blinds' };
  var THEME = { home: 'paper', sheers: 'paper', curtains: 'charcoal', blinds: 'charcoal' };
  var top = root.querySelector('.ptd__top'), mn = root.querySelector('.mn'), here = 'home', busy = false, next = null, speed = 1, raf = 0, settle = 0;
  function each(sel, fn) { Array.prototype.forEach.call(root.querySelectorAll(sel), fn); }
  function mark(dest) {
    each('[data-go]', function (a) { if (a.hasAttribute('data-nav')) { if (a.getAttribute('data-go') === dest) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); } });
    each('.ptd__go', function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-go') === dest ? 'true' : 'false'); });
  }
  function menu(open) {
    if (!mn) return; var btn = mn.querySelector('.mn-btn');
    if (open) mn.setAttribute('data-open', ''); else mn.removeAttribute('data-open');
    btn.setAttribute('aria-expanded', open ? 'true' : 'false'); btn.setAttribute('aria-label', open ? 'Close menu' : 'Menu');
  }
  function swap(dest) {
    here = dest; clearTimeout(settle);
    each('.ptd__page', function (p) {
      var on = p.getAttribute('data-page') === dest; p.classList.toggle('is-on', on); p.classList.remove('is-settling');
      /* stand-in for the hero: it opens on the first frame, then plays */
      if (on && p.querySelector('.ptd__early') && !still) settle = setTimeout(function () { p.classList.add('is-settling'); }, 300 / speed);
      if (on && still) p.classList.add('is-settling');
    });
    top.setAttribute('data-theme', THEME[dest]); if (mn) mn.setAttribute('data-theme', THEME[dest]);
  }
  function go(dest) {
    if (busy) { next = dest; mark(dest); return; }
    if (dest === here) { menu(false); return; }
    mark(dest); menu(false);
    if (still) { swap(dest); return; }
    var k = KIND[dest], t = layer.time(k), t0 = performance.now(), done = false;
    busy = true; layer.open(k); layer.draw(0);
    (function tick() {
      var T = (performance.now() - t0) * speed;
      if (!done && T >= t.swap) { done = true; if (next) { dest = next; next = null; } swap(dest); }
      layer.draw(T);
      if (T < t.total) raf = requestAnimationFrame(tick);
      else { layer.close(); busy = false; if (next && next !== here) { var n = next; next = null; go(n); } next = null; }
    })();
  }
  root.addEventListener('click', function (e) {
    var a = e.target.closest('[data-go]'), s = e.target.closest('[data-speed]'), l = e.target.closest('a');
    if (a && root.contains(a)) { e.preventDefault(); go(a.getAttribute('data-go')); return; }
    if (s) { speed = parseFloat(s.getAttribute('data-speed')); each('[data-speed]', function (b) { b.setAttribute('aria-pressed', b === s ? 'true' : 'false'); }); return; }
    if (l && root.contains(l)) e.preventDefault();
  });
  if (mn) {
    mn.querySelector('.mn-btn').addEventListener('click', function () { menu(!mn.hasAttribute('data-open')); });
    mn.querySelector('.mn__dim').addEventListener('click', function () { menu(false); });
  }
  ['pointerenter', 'touchstart', 'focusin'].forEach(function (ev) { root.addEventListener(ev, layer.warm, { passive: true }); });
  mark('home');
  return {
    shader: layer.shader,
    alive: function () { return frame.isConnected; },
    /* for checking single frames */
    seek: function (dest, T) { var k = KIND[dest], t = layer.time(k); layer.open(k); if (T >= t.swap) swap(dest); layer.draw(T); return t; },
    reset: function (dest) { cancelAnimationFrame(raf); layer.close(); busy = false; swap(dest); mark(dest); each('.ptd__page.is-on', function (p) { p.classList.add('is-settling'); }); clearTimeout(settle); }
  };
}
