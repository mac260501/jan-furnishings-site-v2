(async () => {
  const root = document.querySelector('.pd__scroll') || document.querySelector('main').parentElement;
  const secs = [...root.querySelectorAll('section')].filter(s => !s.closest('header, footer, .hx-head, .lb') && s.getClientRects().length);
  return secs.map(sec => {
    const b = sec.getBoundingClientRect(), o = { _: [Math.round(b.width), Math.round(b.height)], _cls: sec.className };
    for (const el of sec.querySelectorAll('[class]')) {
      if (!el.getClientRects().length) continue;
      for (const c of el.classList) {
        if (/^(is-|astro-|js-)/.test(c)) continue;
        const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
        (o[c] ||= []).push([+(r.left - b.left).toFixed(0), +(r.top - b.top).toFixed(0), +r.width.toFixed(0), +r.height.toFixed(0), cs.fontSize, cs.color]);
      }
    }
    return o;
  });
})()
