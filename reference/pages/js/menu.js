function jfMenu(root) {
  var mn = root.querySelector('.mn'), btn = mn.querySelector('.mn-btn');
  function set(open) {
    if (open) mn.setAttribute('data-open', ''); else mn.removeAttribute('data-open');
    btn.setAttribute('aria-expanded', open ? 'true' : 'false'); btn.setAttribute('aria-label', open ? 'Close menu' : 'Menu');
  }
  btn.addEventListener('click', function () { set(!mn.hasAttribute('data-open')); });
  mn.querySelector('.mn__dim').addEventListener('click', function () { set(false); });
  var pull = mn.querySelector('.mn-pull'); if (pull) pull.addEventListener('click', function () { set(false); });
  mn.addEventListener('keydown', function (e) { if (e.key === 'Escape') { set(false); btn.focus(); } });
  return { alive: function () { return btn.isConnected; } };
}