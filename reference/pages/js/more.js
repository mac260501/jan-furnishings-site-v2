/* Contact page and partner page: the shared header, menu, form and footer, plus the Dubai clock, the earnings calculator and the partner sign-up. */
function jfMore(frame) {
  var sc = frame.querySelector('.pd__scroll'), head = frame.querySelector('.hx-head');
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var live = jfClose(sc), queued = false;
  if (frame.querySelector('.mn')) jfMenu(frame);
  function money(n) { return Math.round(n).toLocaleString('en-US'); }

  /* Contact: the time in Dubai and whether anyone is answering. Hours come from the page. */
  var now = sc.querySelector('.cx-now');
  if (now) (function () {
    var from = +now.getAttribute('data-open'), to = +now.getAttribute('data-shut'), time = now.querySelector('b'), say = now.querySelector('.cx-now__say');
    function hour(h) { return (h % 12 || 12) + (h < 12 ? ' am' : ' pm'); }
    function tick() {
      var p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dubai', hour: 'numeric', minute: '2-digit', hour12: false }).formatToParts(new Date());
      var h = +p.filter(function (x) { return x.type === 'hour'; })[0].value % 24, m = p.filter(function (x) { return x.type === 'minute'; })[0].value, open = h >= from && h < to;
      time.textContent = (h % 12 || 12) + ':' + m + (h < 12 ? ' am' : ' pm');
      say.textContent = open ? 'We are answering now.' : 'We answer from ' + hour(from) + (h >= to ? ' tomorrow.' : '.');
      now.classList.toggle('is-open', open);
    }
    tick(); var t = setInterval(function () { if (!now.isConnected) return clearInterval(t); tick(); }, 20000);
  })();

  /* Partners: what a partner could earn. The rate is one number on the element, so it changes in one place. */
  var calc = sc.querySelector('.pn-calc');
  if (calc) (function () {
    var rate = +calc.getAttribute('data-rate') / 100;
    var cl = calc.querySelector('[data-in="clients"]'), inv = calc.querySelector('[data-in="invoice"]'), per = [].slice.call(calc.querySelectorAll('[name="pn-per"]'));
    var out = { clients: calc.querySelector('[data-out="clients"]'), invoice: calc.querySelector('[data-out="invoice"]'), sum: calc.querySelector('.pn-sum__n'), per: calc.querySelector('.pn-sum__per'),
      year: calc.querySelector('[data-out="year"]'), each: calc.querySelector('[data-out="each"]'), say: calc.querySelector('.pn-say'), read: calc.querySelector('.pn-sum__read') };
    var sets = [].slice.call(calc.querySelectorAll('.pn-set')), shown = '';
    /* starting values live in data attributes, so the page that renders the markup never has to own the inputs' state */
    cl.value = cl.getAttribute('data-start'); inv.value = inv.getAttribute('data-start'); per.forEach(function (r) { r.checked = r.hasAttribute('data-on'); });
    function week() { return per.filter(function (r) { return r.checked; })[0].value === 'week'; }
    function fill(r) { r.style.setProperty('--at', ((r.value - r.min) / (r.max - r.min) * 100).toFixed(2) + '%'); }
    /* the big number: one rolling column per digit, counted from the right so the units stay put when a digit is added */
    function roll(text) {
      var old = [].slice.call(out.sum.children), i, ch, col, strip, k, from = text.length - old.length;
      if (text.length !== shown.length || text.replace(/\d/g, '0') !== shown.replace(/\d/g, '0')) {
        out.sum.textContent = '';
        for (i = 0; i < text.length; i++) {
          ch = text[i];
          if (ch === ',') { col = document.createElement('span'); col.className = 'pn-sep'; col.textContent = ','; }
          else {
            col = document.createElement('span'); col.className = 'pn-d' + (shown && i < from ? ' pn-d--new' : ''); strip = document.createElement('i');
            for (k = 0; k < 10; k++) { var b = document.createElement('b'); b.textContent = k; strip.appendChild(b); }
            /* start where the old digit in this place was, then roll */
            var was = shown && i - from >= 0 && /\d/.test(shown[i - from]) ? shown[i - from] : (still ? ch : '0');
            col.style.setProperty('--d', was); col.appendChild(strip);
          }
          out.sum.appendChild(col);
        }
        void out.sum.offsetWidth;
      }
      for (i = 0; i < text.length; i++) if (text[i] !== ',') out.sum.children[i].style.setProperty('--d', text[i]);
      shown = text;
    }
    function draw() {
      var c = +cl.value, v = +inv.value, w = week(), earn = c * v * rate, year = earn * (w ? 52 : 12), unit = w ? 'week' : 'month';
      fill(cl); fill(inv);
      out.clients.textContent = c + (c === 1 ? ' client a ' : ' clients a ') + unit;
      out.invoice.textContent = 'AED ' + money(v);
      roll(money(earn));
      out.per.textContent = 'every ' + unit;
      out.year.textContent = 'AED ' + money(year);
      out.each.textContent = 'AED ' + money(v * rate);
      out.read.textContent = 'AED ' + money(earn) + ' every ' + unit;
      out.say.textContent = c + (c === 1 ? ' client a ' : ' clients a ') + unit + ' with an average invoice of AED ' + money(v) + ' brings you AED ' + money(earn) + ' every ' + unit + '.';
      cl.setAttribute('aria-valuetext', out.clients.textContent); inv.setAttribute('aria-valuetext', out.invoice.textContent);
      sets.forEach(function (s) { s.setAttribute('aria-pressed', +s.getAttribute('data-v') === v ? 'true' : 'false'); });
    }
    cl.addEventListener('input', draw); inv.addEventListener('input', draw);
    per.forEach(function (r) {
      r.addEventListener('change', function () {
        /* a week holds fewer clients than a month: keep the slider in a sensible range for each */
        var w = week(), was = +cl.value; cl.max = w ? 10 : 20; cl.value = w ? Math.max(1, Math.round(was / 4)) : Math.min(20, was * 4); draw();
      });
    });
    sets.forEach(function (s) { s.addEventListener('click', function () { inv.value = s.getAttribute('data-v'); draw(); }); });
    draw();
  })();

  /* Partners: the sign-up. Name and WhatsApp number are all it needs. */
  var join = sc.querySelector('.pn-form');
  if (join) (function () {
    var name = join.querySelector('#pn-name'), tel = join.querySelector('#pn-tel'), send = join.querySelector('.pn-form__send');
    function bad(el, on) { el.closest('.jf-field').classList.toggle('jf-field--error', on); el.setAttribute('aria-invalid', on ? 'true' : 'false'); return on; }
    function ok() { var a = bad(name, name.value.trim().length < 2), b = bad(tel, tel.value.replace(/\D/g, '').length < 7); if (a) name.focus(); else if (b) tel.focus(); return !a && !b; }
    [name, tel].forEach(function (el) { el.addEventListener('input', function () { if (el.closest('.jf-field').classList.contains('jf-field--error')) bad(el, el === name ? name.value.trim().length < 2 : tel.value.replace(/\D/g, '').length < 7); }); });
    join.addEventListener('submit', function (e) {
      e.preventDefault(); if (!ok()) return;
      send.classList.add('is-busy'); send.setAttribute('aria-disabled', 'true');
      setTimeout(function () {
        send.classList.remove('is-busy'); send.removeAttribute('aria-disabled');
        join.querySelector('.pn-done__name').textContent = name.value.trim().split(/\s+/)[0];
        join.classList.add('is-done');
      }, still ? 0 : 700);
    });
    join.querySelector('.pn-done__back').addEventListener('click', function () { join.classList.remove('is-done'); name.focus(); });
  })();

  /* Links that stay on the page scroll to their section. */
  frame.addEventListener('click', function (e) {
    var a = e.target.closest('[data-goto]'); if (!a || !frame.contains(a)) return;
    var t = sc.querySelector(a.getAttribute('data-goto')); if (!t) return;
    e.preventDefault(); sc.scrollTo({ top: t.getBoundingClientRect().top - sc.getBoundingClientRect().top + sc.scrollTop - 96, behavior: still ? 'auto' : 'smooth' });
  });

  function check() {
    queued = false;
    var a = sc.getBoundingClientRect();
    if (head) head.classList.toggle('is-compact', sc.scrollTop > 40);
    live.check({ top: a.top, height: a.height });
  }
  sc.addEventListener('scroll', function () { if (!queued) { queued = true; requestAnimationFrame(check); } }, { passive: true });
  check();
  return { alive: function () { return sc.isConnected; } };
}
