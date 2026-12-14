/**
 * The brochure flip book (ProductBrochure.astro). Ported from jfFlip in reference/product-pages/js/product.js.
 *
 * - Spread (768px and wider): each leaf carries two pages, front and back; k leaves turned shows pages
 *   2k and 2k+1. Single (phone): one page per leaf, the back left blank, turned leaves hidden.
 *   The server renders the spread; on a phone the same page elements are moved into single leaves.
 *   Switching between the two keeps the page you were on.
 * - A click or tap turns forward on the right half and back on the left half; a drag turns the leaf with
 *   the pointer and lets go past a third of the way; the buttons and the arrow keys (on the focused
 *   book) turn one leaf.
 * - Each page has an accessible name; pages not on show are hidden from assistive technology.
 * - Under reduced motion the CSS makes every turn instant and the turning shade is skipped.
 */

const phone = matchMedia('(max-width: 767.98px)');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const TURN_MS = 900;

interface Drag { x: number; dir: number; leaf: HTMLElement; moved: boolean; a: number }

export function startFlipBook(fb: HTMLElement) {
  const book = fb.querySelector<HTMLElement>('.fb__book')!;
  const pages = Array.from(fb.querySelectorAll<HTMLElement>('[data-page]')).sort((a, b) => +a.dataset.page! - +b.dataset.page!);
  const total = pages.length;
  const count = fb.querySelector<HTMLElement>('.fb__count')!;
  const prev = fb.querySelector<HTMLButtonElement>('.fb__btn--prev')!;
  const next = fb.querySelector<HTMLButtonElement>('.fb__btn--next')!;
  let leaves = Array.from(fb.querySelectorAll<HTMLElement>('.fb__leaf'));
  let single = false, N = leaves.length, max = N, k = 0, drag: Drag | null = null;

  /* Put the pages into one leaf per page (single) or two (spread). */
  function build(toSingle: boolean) {
    const per = toSingle ? 1 : 2;
    leaves.forEach((l) => l.remove());
    leaves = [];
    for (let i = 0; i < Math.ceil(total / per); i++) {
      const leaf = document.createElement('div');
      leaf.className = 'fb__leaf';
      const f = document.createElement('div'), b = document.createElement('div');
      f.className = 'fb__face fb__face--f';
      b.className = 'fb__face fb__face--b';
      f.append(pages[i * per]);
      if (per === 2 && pages[i * per + 1]) b.append(pages[i * per + 1]);
      leaf.append(f, b);
      book.append(leaf);
      leaves.push(leaf);
    }
    single = toSingle;
    N = leaves.length;
    max = single ? N - 1 : N;
  }

  /* The pages on show: the open spread, or the one page. */
  function showing(): number[] {
    if (single) return [k];
    return [2 * k - 1, 2 * k].filter((i) => i >= 0 && i < total);
  }

  function place(announce = true) {
    leaves.forEach((l, i) => {
      const flipped = i < k;
      l.style.setProperty('--a', flipped ? '-180deg' : '0deg');
      l.style.setProperty('--z', `${(flipped ? i + 1 : N - i) * 0.5}px`);
      if (single) l.classList.toggle('is-gone', flipped);
      else l.classList.remove('is-gone');
    });
    fb.dataset.at = k === 0 ? 'start' : !single && k === N ? 'end' : 'mid';
    const on = showing();
    pages.forEach((p, i) => { if (on.includes(i)) p.removeAttribute('aria-hidden'); else p.setAttribute('aria-hidden', 'true'); });
    if (announce) {
      count.textContent = single
        ? `Page ${k + 1} of ${total}`
        : k === 0 ? 'Front cover' : k === N ? 'Back cover' : `Pages ${2 * k} and ${2 * k + 1} of ${total}`;
    }
    const focused = document.activeElement;
    prev.disabled = k === 0;
    next.disabled = k === max;
    // keep keyboard focus on the bar when the button it was on runs out of pages
    if (focused === prev && prev.disabled) next.focus();
    if (focused === next && next.disabled) prev.focus();
  }

  function shade(leaf: HTMLElement) {
    if (reduce.matches) return;
    leaf.classList.remove('is-turning');
    void leaf.offsetWidth;
    leaf.classList.add('is-turning');
    setTimeout(() => leaf.classList.remove('is-turning'), TURN_MS + 50);
  }

  function turn(dir: number) {
    const nk = k + dir;
    if (nk < 0 || nk > max) return;
    const leaf = leaves[dir > 0 ? k : k - 1];
    leaf.classList.remove('is-gone');
    k = nk;
    shade(leaf);
    place();
  }

  prev.addEventListener('click', () => turn(-1));
  next.addEventListener('click', () => turn(1));
  book.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); turn(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); turn(-1); }
  });

  book.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    const r = book.getBoundingClientRect();
    let dir = e.clientX > r.left + r.width / 2 ? 1 : -1;
    if ((dir > 0 && k >= max) || (dir < 0 && k <= 0)) {
      // the closed book turns from either half
      if (!single && k === 0) dir = 1;
      else if (!single && k === N) dir = -1;
      else return;
    }
    drag = { x: e.clientX, dir, leaf: leaves[dir > 0 ? k : k - 1], moved: false, a: dir > 0 ? 0 : 180 };
    try { book.setPointerCapture(e.pointerId); } catch { /* not every pointer can be captured */ }
  });
  book.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) < 6) return;
    if (!drag.moved) {
      drag.moved = true;
      drag.leaf.classList.remove('is-gone');
      drag.leaf.classList.add('is-drag');
      drag.leaf.style.setProperty('--z', `${(N + 4) * 0.5}px`);
    }
    const t = Math.min(1, Math.max(0, (drag.dir > 0 ? -dx : dx) / (drag.leaf.offsetWidth * 1.5)));
    drag.a = drag.dir > 0 ? t * 180 : 180 - t * 180;
    drag.leaf.style.setProperty('--a', `${(-drag.a).toFixed(1)}deg`);
  });
  function end(cancel: boolean) {
    if (!drag) return;
    const d = drag;
    drag = null;
    if (!d.moved) { if (!cancel) turn(d.dir); return; }
    d.leaf.classList.remove('is-drag');
    if (!cancel && d.dir > 0 && d.a > 60) k += 1;
    else if (!cancel && d.dir < 0 && d.a < 120) k -= 1;
    place();
  }
  book.addEventListener('pointerup', () => end(false));
  book.addEventListener('pointercancel', () => end(true));

  /* Phone and desktop lay the same pages out differently; keep the page that was open. */
  function setMode(announce: boolean) {
    if (phone.matches === single) return;
    if (phone.matches) { build(true); k = k === 0 ? 0 : Math.min(2 * k - 1, N - 1); }
    else { build(false); k = Math.ceil(k / 2); }
    place(announce);
  }
  const onPhone = () => setMode(true);
  phone.addEventListener('change', onPhone);
  setMode(false);
  // The server rendered the count for both layouts; it only needs writing once a page turns.
  place(false);
  // the page is leaving
  return () => phone.removeEventListener('change', onPhone);
}
