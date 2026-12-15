/**
 * Page transitions, wired to Astro's client router (docs/TRANSITIONS-PAGES-BRIEF.md, part 2).
 *
 * The cloth you are heading to closes over the page you are leaving, then opens on the new one:
 *   /blackout-curtains → curtains, /sheers → sheer, /blackout-blinds → blinds, anywhere else → house.
 * The destination decides, including on back and forward. No transition for same-page anchors (the router
 * does not fire for them), for the first load, or with reduced motion (the page just changes).
 *
 * - astro:before-preparation: pick the cloth, open the layer and start one requestAnimationFrame loop. The
 *   event's loader is replaced by one that waits for both the original loader and the cloth reaching `swap`
 *   (halfway through its hold), so the page changes under the closed cloth.
 * - If the new page is not ready at `swap`, the loop keeps drawing T = swap: the closed cloth is the loading
 *   state. After 4 s it opens again regardless, and the navigation finishes whenever the page arrives.
 * - astro:after-swap: T runs on to the end, then the layer closes. Arriving on a product page, the cloth stays
 *   closed until the hero's first frame has drawn (up to 400 ms beyond `swap`), and the hero's clock starts
 *   when the reveal starts (jf:reveal), so the cloth opens straight onto the live hero.
 * - A click during a transition retargets it: while the cloth is still closing it finishes closing and opens
 *   on the latest destination; once it is opening, the new transition follows when this one ends.
 * - The persisted header takes the new page's theme and links at the swap; the phone menu closes when a link
 *   is followed (Header.astro) and folds away while the cloth draws behind it.
 * - The shader is compiled on idle after load, and on the first pointer or touch near a link as a backstop,
 *   never during a click. Pages are prefetched on hover (astro.config.mjs) and on touch start (here).
 */
import { prefetch } from 'astro:prefetch';
import { transitionLayer, type Kind } from './transition-layer';

const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const HOLD_MAX = 4000; /* longest the closed cloth waits for the next page */
const HERO_WAIT = 400; /* longest it waits beyond `swap` for a product hero's first frame */

const el = document.querySelector<HTMLElement>('[data-transition-layer]');

/* While a cloth covers the page the layer carries data-covering; the product hero holds its clock until jf:reveal.
   (On the persisted layer, not on <html>: the router replaces <html>'s attributes with the new page's.) */

/* Arriving on a product page: fetch its hero's shader as the navigation starts, so the hero's first frame is not
   waiting on the network when the page swaps in under the cloth. */
const HERO_SHADER: Partial<Record<Kind, () => Promise<unknown>>> = {
  curtains: () => import('../shaders/room.frag?raw'),
  sheer: () => import('../shaders/sheer.frag?raw'),
  blinds: () => import('../shaders/blind.frag?raw'),
};

function kindFor(path: string): Kind {
  const p = path.replace(/\.html$/, '').replace(/\/$/, '');
  if (p === '/blackout-curtains') return 'curtains';
  if (p === '/sheers') return 'sheer';
  if (p === '/blackout-blinds') return 'blinds';
  return 'house';
}

interface Run {
  kind: Kind;
  t: { total: number; swap: number };
  start: number;
  /** when the held cloth was let go; T = swap + (now - released) from then on */
  released: number | null;
  swappedAt: number | null;
  heroReady: boolean;
  waitHero: boolean;
  atSwap: (() => void)[];
  ended: (() => void)[];
}

if (el) {
  const layer = transitionLayer(el);
  let run: Run | null = null;
  let raf = 0;

  const T = (r: Run, now: number) => (r.released === null ? Math.min(now - r.start, r.t.swap) : r.t.swap + (now - r.released));

  function begin(kind: Kind) {
    layer.open(kind);
    run = { kind, t: layer.time(kind), start: performance.now(), released: null, swappedAt: null, heroReady: false, waitHero: false, atSwap: [], ended: [] };
    el!.setAttribute('data-covering', '');
    layer.draw(0);
    if (!raf) raf = requestAnimationFrame(tick);
  }

  function release(r: Run, now: number) {
    if (r.released !== null) return;
    r.released = now;
    el!.removeAttribute('data-covering');
    document.dispatchEvent(new CustomEvent('jf:reveal'));
  }

  function tick(now: number) {
    raf = 0;
    const r = run;
    if (!r) return;
    if (r.released === null && now - r.start >= r.t.swap) {
      // the cloth is closed: anyone waiting for it can swap the page now
      r.atSwap.splice(0).forEach((fn) => fn());
      const held = now - r.start - r.t.swap;
      if (r.swappedAt !== null) {
        const heroDone = !r.waitHero || r.heroReady || now - r.swappedAt >= HERO_WAIT;
        if (heroDone) release(r, now);
      } else if (held >= HOLD_MAX) {
        release(r, now); // the next page is slow: open on this one, and let the navigation finish when it can
      }
    }
    const t = T(r, now);
    layer.draw(t);
    if (t >= r.t.total) {
      layer.close();
      run = null;
      r.ended.splice(0).forEach((fn) => fn());
      return;
    }
    raf = requestAnimationFrame(tick);
  }

  const atSwap = (r: Run) => new Promise<void>((res) => {
    if (r.released !== null || performance.now() - r.start >= r.t.swap) res();
    else r.atSwap.push(res);
  });
  const ended = (r: Run) => new Promise<void>((res) => r.ended.push(res));

  document.addEventListener('astro:before-preparation', (e) => {
    if (reduce.matches) return;
    const kind = kindFor(e.to.pathname);
    const shader = HERO_SHADER[kind];
    if (shader) { shader().catch(() => {}); import('./shader-stage').catch(() => {}); }
    const original = e.loader;
    const closed = (async () => {
      // A transition already running: while it is still closing, this navigation takes it over and it opens on
      // the latest destination. Once it is opening, the next one follows when it ends.
      if (run && run.released !== null) await ended(run);
      if (!run) begin(kind);
      await atSwap(run!);
    })();
    e.loader = async () => { await Promise.all([original(), closed]); };
  });

  // The new page is in, under the closed cloth.
  document.addEventListener('astro:before-swap', (e) => {
    // The persisted header takes the new page's theme and links
    const next = e.newDocument.querySelector<HTMLElement>('[data-header]');
    const head = document.querySelector<HTMLElement>('[data-header]');
    if (next && head) {
      const theme = next.getAttribute('data-theme');
      if (theme) head.setAttribute('data-theme', theme);
      else head.removeAttribute('data-theme');
      const from = head.querySelectorAll('a'), to = next.querySelectorAll('a');
      from.forEach((a, i) => {
        const b = to[i];
        if (!b) return;
        for (const name of ['href', 'aria-current', 'lang']) {
          const v = b.getAttribute(name);
          if (v === null) a.removeAttribute(name);
          else a.setAttribute(name, v);
        }
      });
    }
  });
  document.addEventListener('astro:after-swap', () => {
    // scripts are on (the inline marker in the old body has gone with it)
    document.querySelector('.jf')?.classList.add('js-on');
    const r = run;
    if (!r || r.released !== null) return;
    r.swappedAt = performance.now();
    // a product hero opens under the cloth: wait for its first frame (it says so with jf:hero-ready)
    r.waitHero = !!document.querySelector('.ph[data-hero]');
  });
  document.addEventListener('jf:hero-ready', () => { if (run) run.heroReady = true; });

  // Compile the cloth on idle after load, and when the pointer or a finger first comes near a link
  const warm = () => layer.warm();
  const idle = () => ('requestIdleCallback' in window ? requestIdleCallback(warm, { timeout: 3000 }) : setTimeout(warm, 1500));
  if (document.readyState === 'complete') idle();
  else addEventListener('load', idle, { once: true });
  const near = (e: Event) => {
    const a = (e.target as Element | null)?.closest?.('a[href]');
    if (!a) return;
    if (!reduce.matches) warm();
    // touch has no hover: fetch the page as the finger lands
    // (not files that open in a new tab, such as the catalogue PDFs)
    if (e.type === 'touchstart' && !(a as HTMLAnchorElement).target) {
      const href = (a as HTMLAnchorElement).href;
      if (new URL(href, location.href).origin === location.origin) prefetch(href);
    }
  };
  document.addEventListener('pointerover', near, { passive: true, capture: true });
  document.addEventListener('touchstart', near, { passive: true, capture: true });
}
