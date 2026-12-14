function jfClose(sc) {
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var rv = [].slice.call(sc.querySelectorAll('[data-rv]'));
  var first = rv[0] || sc.querySelector('.ft') || sc.firstElementChild;

  /* Questions */
  var items = [].slice.call(sc.querySelectorAll('.fq__item')), shown = false;
  function setOpen(it, open) {
    if (open) it.setAttribute('data-open', ''); else it.removeAttribute('data-open');
    it.querySelector('.fq__btn').setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  items.forEach(function (it) {
    it.querySelector('.fq__btn').addEventListener('click', function () { shown = true; setOpen(it, !it.hasAttribute('data-open')); });
  });

  /* Booking */
  var form = sc.querySelector('.bk');
  if (form) (function () {
    function $(s) { return form.querySelector(s); }
    function $$(s) { return [].slice.call(form.querySelectorAll(s)); }
    var MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    var DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var start = new Date(today.getFullYear(), today.getMonth(), 1), view = new Date(start), picked = null;
    var grid = $('.bk-cal__grid'), title = $('.bk-cal__title'), prev = $('.bk-cal__prev'), next = $('.bk-cal__next');
    var moreVal = $('[data-row="more"] .bk-row__val'), strip = $('.bk-days'), later = $('.bk-later'), pickLine = $('.bk-pick'), sendLabel = $('.bk__send-label');
    var CAL = '<svg viewBox="0 0 18 18" aria-hidden="true"><rect x="2.5" y="3.5" width="13" height="12" rx="1"></rect><path d="M2.5 7.5h13M6 2v3M12 2v3"></path></svg>';
    var near = []; for (var k = 1; k <= 7; k++) near.push(new Date(today.getFullYear(), today.getMonth(), today.getDate() + k));
    function slot() { var r = $('.bk-time input:checked'); return r ? r.value : ''; }
    function dayText(d) { return DAY[d.getDay()] + ' ' + d.getDate() + ' ' + MON[d.getMonth()].slice(0, 3); }
    function whenText() {
      var d = picked ? dayText(picked) : '', s = slot();
      return d && s ? d + ', ' + s.toLowerCase() : d || (s ? 'Any day, ' + s.toLowerCase() : '');
    }
    function setVal(el, text) { el.textContent = text || 'Optional'; el.classList.toggle('is-set', !!text); }
    function pop(el) { if (still) return; el.classList.remove('is-pop'); void el.offsetWidth; el.classList.add('is-pop'); }
    function face(d) { return '<small>' + DAY[d.getDay()] + '</small><b>' + d.getDate() + '</b><small>' + MON[d.getMonth()].slice(0, 3) + '</small>'; }
    function days() {
      strip.textContent = '';
      var inNear = false;
      near.forEach(function (d) {
        var b = document.createElement('button'), on = picked && +picked === +d;
        if (on) inNear = true;
        b.type = 'button'; b.className = 'bk-d'; b.innerHTML = face(d);
        b.setAttribute('aria-label', dayText(d)); b.setAttribute('aria-pressed', on ? 'true' : 'false');
        b.addEventListener('click', function () { picked = on ? null : d; sync(); });
        strip.appendChild(b);
      });
      var far = picked && !inNear, l = document.createElement('button');
      l.type = 'button'; l.className = 'bk-d bk-d--later';
      l.innerHTML = far ? face(picked) : CAL + '<small>Later</small>';
      l.setAttribute('aria-label', far ? dayText(picked) + ', change' : 'Pick a later date');
      l.setAttribute('aria-pressed', far ? 'true' : 'false'); l.setAttribute('aria-expanded', later.hasAttribute('data-open') ? 'true' : 'false');
      l.addEventListener('click', function () {
        if (later.hasAttribute('data-open')) later.removeAttribute('data-open'); else { later.setAttribute('data-open', ''); if (picked) view = new Date(picked.getFullYear(), picked.getMonth(), 1); cal(0); }
        l.setAttribute('aria-expanded', later.hasAttribute('data-open') ? 'true' : 'false');
      });
      strip.appendChild(l);
    }
    var lastWhen = null;
    function sync() {
      days(); cal(0);
      var w = whenText();
      if (w === lastWhen) return;
      lastWhen = w;
      pickLine.innerHTML = w ? 'Requested: <b></b>. We confirm it on WhatsApp.' : 'No day in mind? Leave it blank and we will suggest one.';
      if (w) pickLine.querySelector('b').textContent = w;
      sendLabel.textContent = picked ? 'Book ' + w : 'Book a visit';
      pop(pickLine); pop(sendLabel);
    }
    function cal(dir) {
      var y = view.getFullYear(), m = view.getMonth(), lead = (view.getDay() + 6) % 7, days = new Date(y, m + 1, 0).getDate();
      title.textContent = MON[m] + ' ' + y;
      prev.disabled = view <= start;
      next.disabled = (y - start.getFullYear()) * 12 + m - start.getMonth() >= 3;
      grid.textContent = '';
      for (var i = 0; i < lead; i++) grid.appendChild(document.createElement('span'));
      for (var d = 1; d <= days; d++) (function (date) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'bk-day'; b.textContent = date.getDate();
        b.setAttribute('aria-label', DAY[date.getDay()] + ' ' + date.getDate() + ' ' + MON[m]);
        if (+date === +today) b.classList.add('is-today');
        if (date <= today) b.disabled = true;
        b.setAttribute('aria-pressed', picked && +picked === +date ? 'true' : 'false');
        b.addEventListener('click', function () { picked = picked && +picked === +date ? null : date; sync(); });
        grid.appendChild(b);
      })(new Date(y, m, d));
      if (dir && !still) { grid.style.setProperty('--dir', dir * 8 + 'px'); grid.classList.remove('is-swap'); void grid.offsetWidth; grid.classList.add('is-swap'); }
    }
    prev.addEventListener('click', function () { view = new Date(view.getFullYear(), view.getMonth() - 1, 1); cal(-1); });
    next.addEventListener('click', function () { view = new Date(view.getFullYear(), view.getMonth() + 1, 1); cal(1); });
    $$('.bk-time input').forEach(function (r) {
      r.addEventListener('click', function () { if (r._was) r.checked = false; $$('.bk-time input').forEach(function (o) { o._was = o.checked; }); sync(); });
    });
    $$('.bk-row__btn').forEach(function (b) {
      b.addEventListener('click', function () {
        var row = b.parentNode, open = !row.hasAttribute('data-open');
        if (open) row.setAttribute('data-open', ''); else row.removeAttribute('data-open');
        b.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    });
    var other = $('.bk-chip input[value="Other"]'), otherBox = $('.bk-other'), otherIn = $('#bk-other');
    other.addEventListener('change', function () {
      if (other.checked) { otherBox.setAttribute('data-open', ''); setTimeout(function () { otherIn.focus({ preventScroll: true }); }, 200); }
      else otherBox.removeAttribute('data-open');
    });
    var area = $('#bk-area'), notes = $('#bk-notes');
    function moreText() { var c = $$('.bk-chip input:checked').length, a = area.value.trim(), n = notes.value.trim(), out = []; if (c) out.push(c + (c > 1 ? ' products' : ' product')); if (a) out.push(a); if (n) out.push('note'); return out.join(', '); }
    [area, notes].forEach(function (el) { el.addEventListener('input', function () { setVal(moreVal, moreText()); }); });
    $$('.bk-chip input').forEach(function (el) { el.addEventListener('change', function () { setVal(moreVal, moreText()); }); });
    var name = $('#bk-name'), tel = $('#bk-tel'), send = $('.bk__send');
    function bad(input, on) { input.closest('.jf-field').classList.toggle('jf-field--error', on); input.setAttribute('aria-invalid', on ? 'true' : 'false'); return on; }
    [name, tel].forEach(function (el) { el.addEventListener('input', function () { bad(el, false); }); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var n = bad(name, name.value.trim().length < 2), t = bad(tel, tel.value.replace(/\D/g, '').length < 7);
      if (n || t) { (n ? name : tel).focus(); return; }
      send.classList.add('is-busy'); send.setAttribute('aria-busy', 'true');
      setTimeout(function () {
        send.classList.remove('is-busy'); send.removeAttribute('aria-busy');
        var picks = $$('.bk-chip input:checked').map(function (c) { return c.value === 'Other' ? (otherIn.value.trim() || 'Other') : c.value; });
        var w = whenText(), rows = [['Requested', w], ['Interested in', picks.join(', ')], ['Area', area.value.trim()], ['Notes', notes.value.trim()]];
        var dl = $('.bk__sum'); dl.textContent = '';
        rows.forEach(function (r) { if (!r[1]) return; var dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = r[0]; dd.textContent = r[1]; dl.appendChild(dt); dl.appendChild(dd); });
        $('.bk__thanks').textContent = 'Thank you, ' + name.value.trim().split(/\s+/)[0] + '.';
        $('.bk__msg').textContent = picked ? 'Your visit is requested for ' + w + '. We will confirm it on WhatsApp at ' + tel.value.trim() + '.' : 'We will message ' + tel.value.trim() + ' on WhatsApp to agree a time for your visit.';
        form.setAttribute('data-done', '');
      }, still ? 0 : 900);
    });
    $('.bk__back').addEventListener('click', function () { form.removeAttribute('data-done'); });
    sync();
  })();

  /* Footer: held in place behind the page, which lifts off it */
  var slot = sc.querySelector('.ft-slot'), foot = slot && slot.querySelector('.ft'), track = slot && slot.querySelector('.ft-track'), sized = 0;
  function footer(f) {
    if (!foot) return;
    var fh = foot.offsetHeight, H = Math.round(f.height);
    if (sized !== fh + H) {
      sized = fh + H;
      if (fh < H) { slot.style.height = fh + 'px'; track.style.cssText = 'position: relative; top: ' + -H + 'px; height: ' + (H + fh) + 'px'; foot.style.position = 'sticky'; foot.style.top = (H - fh) + 'px'; }
      else { slot.style.height = ''; track.style.cssText = ''; foot.style.position = ''; foot.style.top = ''; }
    }
    var on = still || (f.top + f.height - slot.getBoundingClientRect().top) / fh > 0.55;
    if (on !== foot._on) { foot._on = on; foot.classList.toggle('is-on', on); }
  }

  return {
    alive: function () { return !first || first.isConnected; },
    check: function (f) {
      footer(f);
      rv.forEach(function (el) {
        var on = still || el.getBoundingClientRect().top < f.top + f.height * 0.74;
        if (on === el._on) return;
        el._on = on; el.classList.toggle('is-on', on);
        if (on && !shown && el.classList.contains('fq__list') && items[0]) { shown = true; setTimeout(function () { setOpen(items[0], true); }, still ? 0 : 450); }
      });
    }
  };
}
