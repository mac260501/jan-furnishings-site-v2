/* Reference wiring for the home page mockup. Plain JavaScript, no framework.
   In the real build each block becomes its own island or script; this file only shows the behaviour. */
(function () {
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root = document.querySelector('.home');

  /* Header: tightens once the page has moved */
  var head = document.querySelector('.hx-head');

  /* Hero: three panes, one wide at a time. Cycles on its own, stops while a pane is hovered. */
  var hx = document.querySelector('.hx'), panes = [].slice.call(document.querySelectorAll('.hx-pane')), trio = document.querySelector('.hx-trio');
  var active = 0, hold = false;
  function pane(i) { active = i; panes.forEach(function (p, k) { p.classList.toggle('is-on', k === i); }); }
  pane(0);
  panes.forEach(function (p, i) {
    p.addEventListener('mouseenter', function () { hold = true; pane(i); });
    p.addEventListener('focus', function () { hold = true; pane(i); });
  });
  trio.addEventListener('mouseleave', function () { hold = false; });
  if (!still) setInterval(function () { if (!hold) pane((active + 1) % 3); }, 2500);
  hx.classList.add('js-on');
  setTimeout(function () { hx.classList.add('is-ready'); }, 250);

  /* How it works: the line, the dot and the steps follow the middle of the screen, both ways */
  var list = document.querySelector('.hw__list'), fill = document.querySelector('.hw__fill'), dot = document.querySelector('.hw__head');
  var steps = [].slice.call(document.querySelectorAll('.hw__step')), photo = list.querySelector('.jf-photo');
  function how() {
    var b = list.getBoundingClientRect(), len = Math.max(b.height - 40, 1), y = innerHeight * 0.5 - b.top - 20;
    y = still ? len : Math.min(len, Math.max(0, y));
    var p = y / len;
    fill.style.transform = 'scaleY(' + p.toFixed(4) + ')';
    dot.style.transform = 'translateY(' + (p * 100).toFixed(2) + '%)';
    dot.classList.toggle('is-idle', p <= 0 || p >= 1);
    steps.forEach(function (s) { s.classList.toggle('is-on', y >= s.offsetTop - 6); });
    if (photo) photo.classList.toggle('is-in', y >= steps[3].offsetTop + 140);
  }

  /* Sections that share one reveal rule, plus the questions, the booking form and the footer */
  var live = jfClose(document.body);
  /* Pricing: live window scenes */
  var cards = [].slice.call(document.querySelectorAll('.pr-grid [data-rv]')), scenes = jfScenes(document.body);
  /* Recent installs */
  var ring = jfRing(document.body);
  document.querySelector('.rc__btn--prev').addEventListener('click', function () { ring.go(-1); });
  document.querySelector('.rc__btn--next').addEventListener('click', function () { ring.go(1); });
  /* Floating island */
  var island = jfIsland(document.documentElement, document.scrollingElement || document.documentElement);

  var queued = false;
  function frame() {
    queued = false;
    var f = { top: 0, height: innerHeight };
    head.classList.toggle('is-compact', scrollY > 40);
    how();
    live.check(f);
    var m = 0; cards.forEach(function (c, i) { if (c.classList.contains('is-on')) m |= 1 << i; });
    scenes.sync(cards, m);
    ring.check(f);
    island.check();
  }
  function ask() { if (!queued) { queued = true; requestAnimationFrame(frame); } }
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  frame();
})();
