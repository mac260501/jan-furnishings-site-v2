/* Product page behaviour. Plain JavaScript; each block is independent. */
function jfFlip(fb) {
  var book = fb.querySelector('.fb__book'), leaves = [].slice.call(fb.querySelectorAll('.fb__leaf')), N = leaves.length;
  var single = fb.getAttribute('data-mode') === 'single', total = +fb.getAttribute('data-pages'), max = single ? N - 1 : N;
  var count = fb.querySelector('.fb__count'), prev = fb.querySelector('.fb__btn--prev'), next = fb.querySelector('.fb__btn--next');
  var k = 0, drag = null;
  function pw() { return leaves[0].offsetWidth; }
  function place() {
    leaves.forEach(function (l, i) {
      var flipped = i < k;
      l.style.setProperty('--a', flipped ? '-180deg' : '0deg');
      l.style.setProperty('--z', ((flipped ? i + 1 : N - i) * 0.5) + 'px');
      if (single) l.classList.toggle('is-gone', flipped);
    });
    fb.setAttribute('data-at', k === 0 ? 'start' : (!single && k === N ? 'end' : 'mid'));
    count.textContent = single ? 'Page ' + (k + 1) + ' of ' + total : (k === 0 ? 'Front cover' : k === N ? 'Back cover' : 'Pages ' + (2 * k) + ' and ' + (2 * k + 1) + ' of ' + total);
    prev.disabled = k === 0; next.disabled = k === max;
  }
  function shade(leaf) { leaf.classList.remove('is-turning'); void leaf.offsetWidth; leaf.classList.add('is-turning'); setTimeout(function () { leaf.classList.remove('is-turning'); }, 950); }
  function turn(dir) {
    var nk = k + dir;
    if (nk < 0 || nk > max) return;
    var leaf = leaves[dir > 0 ? k : k - 1];
    leaf.classList.remove('is-gone');
    k = nk; shade(leaf); place();
  }
  prev.addEventListener('click', function () { turn(-1); });
  next.addEventListener('click', function () { turn(1); });
  book.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') { e.preventDefault(); turn(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); turn(-1); }
  });
  book.addEventListener('pointerdown', function (e) {
    if (e.button) return;
    var r = book.getBoundingClientRect(), right = e.clientX > r.left + r.width / 2, dir = right ? 1 : -1;
    if ((dir > 0 && k >= max) || (dir < 0 && k <= 0)) { if (!single && k === 0) dir = 1; else if (!single && k === N) dir = -1; else return; }
    drag = { x: e.clientX, dir: dir, leaf: leaves[dir > 0 ? k : k - 1], moved: false, a: dir > 0 ? 0 : 180 };
    try { book.setPointerCapture(e.pointerId); } catch (err) {}
  });
  book.addEventListener('pointermove', function (e) {
    if (!drag) return;
    var dx = e.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) < 6) return;
    if (!drag.moved) { drag.moved = true; drag.leaf.classList.remove('is-gone'); drag.leaf.classList.add('is-drag'); drag.leaf.style.setProperty('--z', ((N + 4) * 0.5) + 'px'); }
    var t = Math.min(1, Math.max(0, (drag.dir > 0 ? -dx : dx) / (pw() * 1.5)));
    drag.a = drag.dir > 0 ? t * 180 : 180 - t * 180;
    drag.leaf.style.setProperty('--a', (-drag.a).toFixed(1) + 'deg');
  });
  function end(cancel) {
    if (!drag) return;
    var d = drag; drag = null;
    if (!d.moved) { if (!cancel) turn(d.dir); return; }
    d.leaf.classList.remove('is-drag');
    if (!cancel && d.dir > 0 && d.a > 60) k += 1;
    else if (!cancel && d.dir < 0 && d.a < 120) k -= 1;
    place();
  }
  book.addEventListener('pointerup', function () { end(false); });
  book.addEventListener('pointercancel', function () { end(true); });
  place();
}

function jfProduct(frame) {
  var sc = frame.querySelector('.pd__scroll');
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function tw(v) { return { from: v, to: v, t0: 0, dur: 0, delay: 0 }; }
  function ease(x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function val(t) { var x = t.dur <= 0 ? 1 : Math.min(1, Math.max(0, ((performance.now() - t.t0) / 1000 - t.delay) / t.dur)); return t.from + (t.to - t.from) * ease(x); }
  function go(t, to, dur) { if (t.to === to) return; t.from = val(t); t.to = to; t.t0 = performance.now(); t.dur = still ? 0 : dur; }
  function stage(cv, frag, uniforms) {
    if (!cv) return;
    var proxy = { view: { current: cv }, error: null, setState: function () { if (proxy.error) cv.style.display = 'none'; }, uniforms: uniforms };
    try { shaderStage(proxy, frag); } catch (e) { cv.style.display = 'none'; }
  }

  /* Hero: the words come first, within a second, and never wait for the shader. The cloth draws across once behind them
     and has landed about two and a half seconds after its first frame. Then: look outside, or let a breeze in. */
  var ph = sc.querySelector('.ph');
  if (ph) (function () {
    var kind = ph.getAttribute('data-hero'), sheer = kind === 'sheers', blinds = kind === 'blinds';
    var t0 = 0, born = performance.now(), WAIT = 0.3, DROP = 1.5, GAP = 0.35, SECS = sheer ? 2.4 : (blinds ? DROP + 2 * GAP : 2.2), peek = tw(0), peeking = false, timer = 0, set = false;
    // three blinds, each on its own spring: they come down one after another and the bar settles as it lands
    var bd = [0, 0, 0], bv = [0, 0, 0], moving = 0;
    var btn = ph.querySelector('.ph__peek'), label = btn.querySelector('span');
    // the hems hang from the tops: they trail while the cloth moves and swing once as it stops
    var hem = still ? 1 : 0, hemV = 0, last = performance.now(), look = 0, lookTo = 0;
    var base = JSON.parse(ph.getAttribute('data-uniforms'));
    /* Blackout heroes open in daylight, so the type starts in ink and ends in paper, and nothing darkens ahead of the room.
       dusk is how dark the room behind the copy is (0 day, 1 blackout), fitted to the renders. From it:
       --scrim brings the dark backing in only once the room is already dark, and --tone flips the type (blinds).
       On the curtains page the cloth itself passes behind the words, so the type changes along the curtain's edge instead. */
    var dusk = -1, inks = null, wiped = [-1, 0];
    function step(a, b, x) { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
    function paint(d) {
      d = Math.min(1, Math.max(0, d)); if (Math.abs(d - dusk) < 0.003) return false; dusk = d;
      ph.style.setProperty('--scrim', step(0.5, 1, d).toFixed(3)); ph.style.setProperty('--tone', step(0.44, 0.56, d).toFixed(3));
      return true;
    }
    function measure() {
      var r = ph.getBoundingClientRect(), z = r.width / ph.offsetWidth || 1;
      inks = [].map.call(ph.querySelectorAll('.ph__copy > .jf-label, .ph__copy > h1, .ph__copy > .jf-lead, .ph__price, .ph__copy .jf-btn--secondary'), function (el) {
        var b = el.getBoundingClientRect();
        return { el: el, left: (b.left - r.left) / z, cx: (b.left + b.width / 2 - r.left) / z, mid: (b.top + b.height / 2 - r.top) / r.height, btn: el.classList.contains('jf-btn') };
      });
    }
    /* Where the left curtain's leading edge crosses each line of type, from the same geometry the shader uses
       (room.frag: XO, stack, lead(y)). The right curtain mirrors it. Left of the edge the type is paper, right of it ink. */
    function wipe(c, lag) {
      if (!inks) measure();
      var W = ph.offsetWidth, asp = W / ph.offsetHeight, ext = asp >= 1 ? 3.62 : 3.62 + 1.08 * Math.min(1, (1 - asp) / 0.55), XO = 0.5 * ext * asp;
      var open = XO - (Math.floor(XO * 2.25 / 0.37 + 0.5) * 0.031 + 0.06);
      inks.forEach(function (k) {
        var y = 1.31 + (0.5 - k.mid) * ext * 0.95, ld = open + (0.010 - open) * c + lag * Math.pow(Math.min(1, Math.max(0, 1 - y / 2.92)), 1.7);
        var e = (0.5 - 0.526 * ld / XO) * W, r = W - e, soft = Math.min(44, Math.max(6, (r - e) * 0.5));      /* the change softens over the first fold; less as the gap narrows */
        if (c > 0.97 || r - e < 6) { e = 99999; r = 99999; }
        if (k.btn) k.el.style.setProperty('--k', Math.max(step(k.cx, k.cx + soft, e), step(k.cx, k.cx - soft, r)).toFixed(3));
        else { k.el.style.setProperty('--e', (e - k.left).toFixed(1) + 'px'); k.el.style.setProperty('--r', (r - k.left).toFixed(1) + 'px'); k.el.style.setProperty('--w', soft.toFixed(1) + 'px'); }
      });
    }
    window.addEventListener('resize', function () { inks = null; dusk = -1; });
    stage(ph.querySelector('canvas'), HERO_FRAG, function () {
      var now = performance.now(), dt = Math.min(1.5, (now - last) / 1000), steps = Math.max(1, Math.ceil(dt / 0.012)), h = dt / steps; last = now;
      if (!t0) t0 = now;      /* the clock starts at the first frame drawn, so a slow compile never eats the motion */
      var x = still ? 1 : ease(Math.min(1, Math.max(0, ((now - t0) / 1000 - WAIT) / SECS)));
      if (x >= 1 && !set) landed();
      if (blinds) {
        var s = (now - t0) / 1000 - WAIT, pk = val(peek), sp = 0;
        for (var k = 0; k < 3; k++) {
          var down = still ? 1 : ease(Math.min(1, Math.max(0, (s - k * GAP) / DROP)));
          var up = ease(Math.min(1, Math.max(0, pk * 1.5 - k * 0.25)));
          var target = down * (1 - 0.72 * up);
          for (var m = 0; m < steps; m++) { bv[k] += (70 * (target - bd[k]) - 12 * bv[k]) * h; bd[k] += bv[k] * h; if (bd[k] > 1) { bd[k] = 1; bv[k] = -bv[k] * 0.28; } if (bd[k] < 0) { bd[k] = 0; bv[k] = 0; } }
          if (still) { bd[k] = target; bv[k] = 0; }
          sp = Math.max(sp, Math.abs(bv[k]));
        }
        moving += (Math.min(1, sp * 4) - moving) * (1 - Math.exp(-dt * (sp > 0.02 ? 6 : 0.9)));
        look += (lookTo - look) * (1 - Math.exp(-dt * 2.2));
        var ub = {}; for (var kb in base) ub[kb] = base[kb];
        ub.uD0 = bd[0]; ub.uD1 = bd[1]; ub.uD2 = bd[2]; ub.uMove = moving; ub.uLook = look; ub.uLive = still ? 0 : 1;
        paint(Math.pow(ph.offsetWidth < ph.offsetHeight ? bd[0] : (bd[0] + bd[1]) / 2, 3.2));      /* the copy sits in front of the first two windows; a phone has one */
        ub.fast = !still && (sp > 0.004 || s < SECS + 0.4);
        return ub;
      }
      var close = sheer ? x : x * (1 - 0.66 * val(peek)), u = {}, key;
      for (var n = 0; n < steps; n++) { hemV += (34 * (close - hem) - 7.5 * hemV) * h; hem += hemV * h; }
      if (still) { hem = close; hemV = 0; }
      look += (lookTo - look) * (1 - Math.exp(-dt * 2.2));
      for (key in base) u[key] = base[key];
      var r = { width: ph.offsetWidth, height: ph.offsetHeight };
      u.uClose = close; u.uLag = Math.max(-0.26, Math.min(0.26, (close - hem) * 1.5 * Math.min(1, r.width / r.height / 1.6)));
      u.uLook = look; u.uLive = still ? 0 : 1;
      u.fast = !still && (x < 1 || Math.abs(hemV) > 0.004 || Math.abs(val(peek) - peek.to) > 0.001);
      if (!sheer) {
        paint(r.width < r.height ? Math.pow(close, 1.55) : Math.pow(Math.min(1, close / 0.86), 1.1));
        if (!inks || Math.abs(close - wiped[0]) > 0.0015 || Math.abs(u.uLag - wiped[1]) > 0.003) { wiped = [close, u.uLag]; wipe(close, u.uLag); }
      }
      if (sheer) {
        // the air is never quite still; the button opens the door for a while
        var s = (now - born) / 1000, idle = 0.20 + 0.07 * Math.sin(s * 0.23) + 0.05 * Math.sin(s * 0.61 + 1.3);
        u.uWind = still ? 0.15 : Math.min(1, idle * (0.5 + 0.5 * x) + 0.80 * val(peek));
      }
      return u;
    });
    if (!still && matchMedia('(hover: hover)').matches) {
      ph.addEventListener('pointermove', function (e) { var r = ph.getBoundingClientRect(); lookTo = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2)); });
      ph.addEventListener('pointerleave', function () { lookTo = 0; });
    }
    /* the button to play with the cloth waits until the cloth has landed; the timer covers a hero with no shader */
    function landed() { set = true; ph.classList.add('is-set'); }
    setTimeout(function () { ph.classList.add('is-lit'); }, still ? 0 : WAIT * 1000);
    setTimeout(function () { if (!set) landed(); }, still ? 0 : (WAIT + SECS + 1.2) * 1000);
    function shut() { peeking = false; clearTimeout(timer); go(peek, 0, sheer ? 3.4 : (blinds ? 2.6 : 1.9)); label.textContent = btn.getAttribute('data-open'); btn.setAttribute('aria-pressed', 'false'); setTimeout(function () { if (!peeking) ph.classList.remove('is-peek'); }, still ? 0 : 1100); }
    btn.setAttribute('aria-pressed', 'false');
    if (sheer && still) btn.hidden = true;
    btn.addEventListener('click', function () {
      if (peeking) return shut();
      peeking = true; go(peek, 1, sheer ? 2.2 : (blinds ? 2.4 : 1.7)); if (!sheer) ph.classList.add('is-peek'); label.textContent = btn.getAttribute('data-close'); btn.setAttribute('aria-pressed', 'true');
      timer = setTimeout(shut, sheer ? 9000 : 5200);
    });
  })();

  /* Styles: three headings, one drawing */
  var st = sc.querySelector('.st');
  if (st) (function () {
    var w = [tw(1), tw(0), tw(0)], tabs = [].slice.call(st.querySelectorAll('.st__tab')), panels = [].slice.call(st.querySelectorAll('.st__panel'));
    var list = st.querySelector('.st__tabs'), view = st.querySelector('.st__view'), at = 0, N = tabs.length;
    var base = JSON.parse(st.getAttribute('data-uniforms'));
    stage(st.querySelector('canvas'), HEADING_FRAG, function () {
      var a = val(w[0]), b = val(w[1]), c = val(w[2]), s = a + b + c || 1, u = {};
      for (var key in base) u[key] = base[key];
      u.uPleat = u.uA = a / s; u.uWave = u.uB = b / s; u.uEyelet = u.uC = c / s;
      u.fast = !still && (Math.abs(a - w[0].to) + Math.abs(b - w[1].to) + Math.abs(c - w[2].to) > 0.002);
      return u;
    });
    function pick(i, focus) {
      at = (i + N) % N;
      tabs.forEach(function (o, k) { o.setAttribute('aria-selected', k === at ? 'true' : 'false'); o.tabIndex = k === at ? 0 : -1; go(w[k], k === at ? 1 : 0, 0.9); });
      panels.forEach(function (p, k) { p.classList.toggle('is-on', k === at); if (k === at) p.removeAttribute('aria-hidden'); else p.setAttribute('aria-hidden', 'true'); });
      list.style.setProperty('--at', at);
      if (focus) tabs[at].focus();
    }
    tabs.forEach(function (o, i) {
      o.addEventListener('click', function () { pick(i); });
      o.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); pick(i + 1, true); }
        if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); pick(i - 1, true); }
      });
    });
    [].forEach.call(st.querySelectorAll('.st__arrow'), function (b) { b.addEventListener('click', function () { pick(at + (b.classList.contains('st__arrow--prev') ? -1 : 1)); }); });
    // the picture itself: click for the next one, or swipe it sideways
    var sx = null;
    view.style.cursor = 'pointer';
    view.addEventListener('pointerdown', function (e) { sx = e.target.closest('.st__arrow') ? null : e.clientX; });
    view.addEventListener('pointerup', function (e) { if (sx === null) return; var dx = e.clientX - sx; sx = null; if (Math.abs(dx) < 8) pick(at + 1); else if (Math.abs(dx) > 30) pick(at + (dx < 0 ? 1 : -1)); });
    view.addEventListener('pointercancel', function () { sx = null; });
  })();

  /* Brochure */
  var fb = sc.querySelector('.fb'); if (fb) jfFlip(fb);

  /* Installs: filter, and a larger view */
  var gl = sc.querySelector('.gl'), lb = frame.querySelector('.lb');
  if (gl && lb) (function () {
    var tiles = [].slice.call(gl.querySelectorAll('.gl__tile')), chips = [].slice.call(sc.querySelectorAll('.gl-chip')), filter = 'all', at = 0;
    var img = lb.querySelector('img'), cap = lb.querySelector('.lb__cap');
    function shown() { return tiles.filter(function (t) { return filter === 'all' || t.getAttribute('data-kind') === filter; }); }
    chips.forEach(function (c) {
      c.addEventListener('click', function () {
        filter = c.getAttribute('data-filter');
        chips.forEach(function (o) { o.setAttribute('aria-pressed', o === c ? 'true' : 'false'); });
        tiles.forEach(function (t) { var on = filter === 'all' || t.getAttribute('data-kind') === filter; t.classList.toggle('is-dim', !on); t.tabIndex = on ? 0 : -1; });
      });
    });
    function show(t) {
      at = shown().indexOf(t);
      img.src = t.querySelector('img').src; img.alt = t.querySelector('img').alt;
      cap.innerHTML = ''; var b = document.createTextNode(t.getAttribute('data-title')), s = document.createElement('small'); s.textContent = t.getAttribute('data-sub'); cap.appendChild(b); cap.appendChild(s);
      lb.setAttribute('data-kind', t.getAttribute('data-kind')); lb.setAttribute('data-open', '');
    }
    function step(d) { var list = shown(); if (list.length) show(list[(at + d + list.length) % list.length]); }
    tiles.forEach(function (t) { t.addEventListener('click', function () { if (!t.classList.contains('is-dim')) show(t); }); });
    lb.querySelector('.lb__close').addEventListener('click', function () { lb.removeAttribute('data-open'); });
    lb.querySelector('.lb__btn--prev').addEventListener('click', function () { step(-1); });
    lb.querySelector('.lb__btn--next').addEventListener('click', function () { step(1); });
    lb.addEventListener('click', function (e) { if (e.target === lb) lb.removeAttribute('data-open'); });
    frame.addEventListener('keydown', function (e) {
      if (!lb.hasAttribute('data-open')) return;
      if (e.key === 'Escape') lb.removeAttribute('data-open');
      if (e.key === 'ArrowRight') step(1);
      if (e.key === 'ArrowLeft') step(-1);
    });
  })();

  /* Shared pieces from the home page */
  var live = jfClose(sc), scenes = jfScenes(sc), pair = [].slice.call(sc.querySelectorAll('.pp[data-rv]'));
  var island = jfIsland(frame, sc), head = frame.querySelector('.hx-head');
  var photos = [].slice.call(sc.querySelectorAll('.jf-photo[data-rv]'));
  if (frame.querySelector('.mn')) jfMenu(frame);
  var queued = false;
  function check() {
    queued = false;
    var a = sc.getBoundingClientRect();
    if (head) head.classList.toggle('is-compact', sc.scrollTop > 40);
    live.check({ top: a.top, height: a.height });
    photos.forEach(function (el) { el.classList.toggle('is-in', el.classList.contains('is-on')); });
    var m = 0; pair.forEach(function (c, i) { if (c.classList.contains('is-on')) m |= 1 << i; });
    scenes.sync(pair, m);
    island.check();
  }
  sc.addEventListener('scroll', function () { if (!queued) { queued = true; requestAnimationFrame(check); } }, { passive: true });
  check();
  return { alive: function () { return sc.isConnected; } };
}
