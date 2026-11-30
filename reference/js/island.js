function jfIsland(frame, sc) {
  var isl = frame.querySelector('.is');
  if (!isl) return { alive: function () { return true; }, check: function () {} };
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches, canHover = matchMedia('(hover: hover)').matches;
  var main = isl.querySelector('.is__main'), label = isl.querySelector('.is__label'), go = isl.querySelector('.is__go'), daysEl = isl.querySelector('.is__days'), face = isl.querySelector('.pk, .ob');
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var state = 'hidden', shown = false, picked = null, openT = 0, closeT = 0, busy = 0;
  var today = new Date(); today.setHours(0, 0, 0, 0);
  function fit() { isl.style.setProperty('--w', Math.ceil(6 + 42 + 12 + label.offsetWidth + 16 + 42 + 6 + 2) + 'px'); }
  function say(text) {
    if (label.textContent === text) return;
    label.textContent = text;
    if (!still) { label.classList.remove('is-pop'); void label.offsetWidth; label.classList.add('is-pop'); }
    fit();
  }
  function rest() { return picked ? 'Book ' + DAY[picked.getDay()] + ' ' + picked.getDate() + ' ' + MON[picked.getMonth()] : 'Book a free visit'; }
  function set(s) {
    if (s === state) return;
    state = s; isl.setAttribute('data-state', s);
    main.setAttribute('aria-expanded', s === 'open' ? 'true' : 'false');
    if (!busy) say(s === 'open' ? 'Or go straight to the form' : rest());
  }
  function open() { clearTimeout(closeT); if (shown) set('open'); }
  function close() { clearTimeout(openT); if (shown) set('pill'); }
  function flash(cls, ms) { isl.classList.add(cls); setTimeout(function () { isl.classList.remove(cls); }, ms); }
  for (var k = 1; k <= 3; k++) (function (d) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'is__day'; b.setAttribute('aria-pressed', 'false');
    b.innerHTML = '<small>' + (k === 1 ? 'Tomorrow' : DAY[d.getDay()]) + '</small><b>' + d.getDate() + ' ' + MON[d.getMonth()] + '</b>';
    b.addEventListener('click', function () {
      picked = picked && +picked === +d ? null : d;
      [].forEach.call(daysEl.children, function (c) { c.setAttribute('aria-pressed', c === b && picked ? 'true' : 'false'); });
      if (picked) { flash('is-happy', 1300); setTimeout(close, 380); }
    });
    daysEl.appendChild(b);
  })(new Date(today.getFullYear(), today.getMonth(), today.getDate() + k));
  var later = document.createElement('button');
  later.type = 'button'; later.className = 'is__day'; later.innerHTML = '<small>Another</small><b>Later</b>';
  later.addEventListener('click', function () { leave(); });
  daysEl.appendChild(later);
  function leave() {
    /* In the real site this scrolls to the booking form with the day filled in */
    busy = 1; set('pill'); flash('is-happy', 1500);
    label.textContent = ''; say(picked ? 'Opening the form for ' + DAY[picked.getDay()] + ' ' + picked.getDate() + ' ' + MON[picked.getMonth()] : 'Opening the booking form');
    setTimeout(function () { busy = 0; say(state === 'open' ? 'Or go straight to the form' : rest()); }, 1900);
  }
  go.addEventListener('click', function (e) { e.preventDefault(); leave(); });
  main.addEventListener('click', function () { if (state === 'open') close(); else open(); });
  if (canHover) {
    isl.addEventListener('mouseenter', function () { clearTimeout(closeT); openT = setTimeout(open, 160); });
    isl.addEventListener('mouseleave', function () { clearTimeout(openT); closeT = setTimeout(close, 420); });
  }
  frame.addEventListener('pointerdown', function (e) { if (state === 'open' && !isl.contains(e.target)) close(); });
  isl.addEventListener('keydown', function (e) { if (e.key === 'Escape') { close(); main.focus(); } });

  /* The character: eyes follow the pointer, blink, and now and then ask for attention */
  var lookT = 0;
  frame.addEventListener('pointermove', function (e) {
    if (still || lookT) return;
    lookT = requestAnimationFrame(function () {
      lookT = 0;
      var r = face.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), d = Math.sqrt(dx * dx + dy * dy) || 1, m = Math.min(1, d / 160);
      face.style.setProperty('--ex', (dx / d * 3.5 * m).toFixed(2) + 'px'); face.style.setProperty('--ey', (dy / d * 2.5 * m).toFixed(2) + 'px');
    });
  });
  frame.addEventListener('pointerleave', function () { face.style.setProperty('--ex', '0px'); face.style.setProperty('--ey', '0px'); });
  if (!still) {
    (function blink() { setTimeout(function () { if (face.isConnected) { if (shown) flash('is-blink', 130); blink(); } }, 2400 + Math.random() * 3600); })();
    (function nudge() { setTimeout(function () { if (face.isConnected) { if (shown && state === 'pill' && !busy) flash('is-hide', 950); nudge(); } }, 9000 + Math.random() * 5000); })();
  }
  fit();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  return {
    alive: function () { return face.isConnected; },
    check: function () {
      var f = frame === document.documentElement ? { bottom: innerHeight } : frame.getBoundingClientRect(), stop = sc.querySelector('[data-island-stop]'), y = f.bottom - 52, dark = false;
      var want = sc.scrollTop > 240 && !(stop && stop.getBoundingClientRect().top < f.bottom - 140);
      [].forEach.call(sc.querySelectorAll('[data-island-dark]'), function (el) { var r = el.getBoundingClientRect(); if (r.top < y && r.bottom > y) dark = true; });
      isl.setAttribute('data-theme', dark ? 'paper' : 'charcoal');
      if (want !== shown) { shown = want; set(want ? 'pill' : 'hidden'); }
    }
  };
}
