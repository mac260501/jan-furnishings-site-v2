function jfRing(root) {
  var st = root.querySelector('.rc'), ring = st && st.querySelector('.rc__ring');
  if (!ring) return null;
  var c = JSON.parse(st.getAttribute('data-ring'));
  var caps = [].slice.call(root.querySelectorAll('.rc__cap'));
  var count = root.querySelector('.rc__n');
  var N = c.photos.length, S = N * c.reps, th = 360 / S, pitch = c.w + c.gap, K = c.k;
  var R = pitch * S / (2 * Math.PI), span = th * c.w / pitch, step = span / K;
  var sw = 2 * R * Math.tan(step * Math.PI / 360), groups = [];
  ring.textContent = '';
  for (var i = 0; i < S; i++) {
    var ph = c.photos[i % N], sc = Math.max(c.w / ph.iw, c.h / ph.ih), bw = ph.iw * sc, bh = ph.ih * sc, g = [];
    for (var j = 0; j < K; j++) {
      var el = document.createElement('div'), ang = i * th + (j - (K - 1) / 2) * step;
      el.className = 'rc__s'; el.setAttribute('data-i', i);
      el.style.width = (sw + 1).toFixed(2) + 'px'; el.style.marginLeft = (-(sw + 1) / 2).toFixed(2) + 'px';
      el.style.backgroundImage = 'url("' + ph.src + '")';
      el.style.backgroundSize = bw.toFixed(1) + 'px ' + bh.toFixed(1) + 'px';
      el.style.backgroundPosition = (-(bw - c.w) * ph.px - j * c.w / K).toFixed(1) + 'px ' + (-(bh - c.h) * ph.py).toFixed(1) + 'px';
      el.style.transform = c.concave
        ? 'rotateY(' + (-ang).toFixed(3) + 'deg) translateZ(' + (-R).toFixed(1) + 'px)'
        : 'rotateY(' + ang.toFixed(3) + 'deg) translateZ(' + R.toFixed(1) + 'px)';
      ring.appendChild(el); g.push(el);
    }
    groups.push({ els: g, hidden: null });
  }
  var first = groups[0].els[0];
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var pos = 0, target = 0, raf = 0, last = 0, drag = null, drift = false, entered = false, visible = false, front = null, wheelT = 0, idleT = 0;
  function wrap(d) { return ((d + S / 2) % S + S) % S - S / 2; }
  function draw() {
    ring.style.transform = c.concave
      ? 'translateZ(' + R.toFixed(1) + 'px) rotateY(' + (pos * th).toFixed(3) + 'deg)'
      : 'translateZ(' + (-R).toFixed(1) + 'px) rotateY(' + (-pos * th).toFixed(3) + 'deg)';
    for (var i = 0; i < S; i++) {
      var hide = Math.abs(wrap(i - pos) * th) > c.cut, gr = groups[i];
      if (gr.hidden !== hide) { gr.hidden = hide; for (var j = 0; j < K; j++) gr.els[j].style.visibility = hide ? 'hidden' : 'visible'; }
    }
    var f = Math.round(pos);
    if (f !== front) {
      front = f;
      var k = ((f % N) + N) % N;
      caps.forEach(function (el, i) { el.classList.toggle('is-on', i === k); el.setAttribute('aria-hidden', i === k ? 'false' : 'true'); });
      if (count) count.textContent = String(k + 1);
    }
  }
  function tick(now) {
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (drift && !drag && visible) target += dt * c.drift;
    if (!drag) pos += (target - pos) * (still ? 1 : 1 - Math.exp(-dt / 0.17));
    draw();
    if (drag || (drift && visible) || Math.abs(target - pos) > 0.0006) raf = requestAnimationFrame(tick);
    else { pos = target; draw(); raf = 0; }
  }
  function kick() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } }
  /* Any manual move pauses the drift; it picks up again once the ring has been left alone */
  function touch() {
    drift = false; clearTimeout(idleT);
    if (!still && c.drift > 0) idleT = setTimeout(function () { if (!drag) { drift = true; kick(); } else touch(); }, c.idle);
  }
  function go(k) { touch(); target = Math.round(target) + k; kick(); }
  st.addEventListener('pointerdown', function (e) {
    if (e.button) return;
    touch();
    drag = { x: e.clientX, p: pos, moved: 0, lx: e.clientX, lt: performance.now(), v: 0 };
    try { st.setPointerCapture(e.pointerId); } catch (err) {}
    st.classList.add('is-drag'); kick();
  });
  st.addEventListener('pointermove', function (e) {
    if (!drag) return;
    var dx = e.clientX - drag.x, now = performance.now(), dt = Math.max(1, now - drag.lt);
    drag.moved = Math.max(drag.moved, Math.abs(dx));
    drag.v = drag.v * 0.6 + (-(e.clientX - drag.lx) / pitch / dt * 1000) * 0.4;
    drag.lx = e.clientX; drag.lt = now;
    pos = target = drag.p - dx / pitch;
  });
  function end(e, cancelled) {
    if (!drag) return;
    var d = drag; drag = null; st.classList.remove('is-drag'); touch();
    if (!cancelled && d.moved < 6) {
      var hit = document.elementFromPoint(e.clientX, e.clientY), s = hit && hit.closest ? hit.closest('.rc__s') : null;
      target = Math.round(pos) + (s ? wrap(+s.getAttribute('data-i') - Math.round(pos)) : 0);
    } else {
      var idle = performance.now() - d.lt > 90;
      target = Math.round(pos + (idle ? 0 : Math.max(-2.5, Math.min(2.5, d.v * 0.22))));
    }
    kick();
  }
  st.addEventListener('pointerup', function (e) { end(e, false); });
  st.addEventListener('pointercancel', function (e) { end(e, true); });
  st.addEventListener('dragstart', function (e) { e.preventDefault(); });
  st.addEventListener('wheel', function (e) {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault(); touch();
    target += e.deltaX / pitch; kick();
    clearTimeout(wheelT); wheelT = setTimeout(function () { target = Math.round(target); kick(); }, 140);
  }, { passive: false });
  st.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
  });
  draw();
  return {
    go: go,
    alive: function () { return first.isConnected; },
    check: function (f) {
      var r = st.getBoundingClientRect();
      visible = r.bottom > f.top && r.top < f.top + f.height;
      if (!entered && r.top < f.top + f.height * 0.72) {
        entered = true; st.classList.add('is-in');
        if (!still) { pos = target - 1.5; drift = c.drift > 0; }
      }
      if (visible) kick();
    }
  };
}
