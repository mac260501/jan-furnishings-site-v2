/**
 * The product hero (ProductHero.astro): the live drawing over the poster, its timeline, the type that
 * follows the room, the hero button and the fallbacks. Ported from the hero block of jfProduct in
 * reference/product-pages/js/product.js ("Hero: the words come first"); the numbers are the reference's.
 *
 * - The words come first: is-lit is set by a plain timer 0.3 s after the page shows and never waits for
 *   the drawing.
 * - The cloth clock starts at the first frame drawn, so a slow compile never eats the motion. All three:
 *   wait 0.3 s, then close with ease-in-out cubic. The camera drifts with the pointer on devices that hover.
 * - Blackout curtains: close over 2.2 s; the hems follow on a spring (stiffness 34, damping 7.5).
 *   "Look outside" opens them to 34% over 1.7 s, the copy hides, and they close again after 5.2 s.
 * - Sheers: close over 2.4 s, same hem spring; the wind idles around 0.2 from the moment the page shows.
 *   "Let a breeze in" adds 0.8 over 2.2 s and lets it die away after 9 s over 3.4 s. The copy stays.
 * - Blackout blinds: three springs (stiffness 70, damping 12), 0.35 s apart, 1.5 s each, one small bounce at
 *   the bottom. "Raise the blinds" lifts them to 28% down in sequence and lowers them after 5.2 s.
 * - is-set (the hero button appears) when the cloth has landed; a timer adds it 1.2 s after the cloth should
 *   have landed, in case the first frame is slow. That timer starts when the drawing does (after load), not
 *   at script start as in the reference, so a slow load cannot bring the button in mid-close. Not when WebGL 2 or the shader fails: the button stays
 *   hidden then (the product pages brief).
 * - Blackout heroes: dusk (how dark the room behind the copy is, 0 day to 1 blackout) sets --scrim and
 *   --tone every frame; on the curtains page wipe() makes the type change along the curtain's edge.
 * - `fast` asks the runner for every frame while the cloth, a spring or a peek is moving.
 * - Performance (part 5): the sheers' and blinds' opening motion is drawn at reduced resolution (`draft`, 65%)
 *   and steps up to full once the cloth has landed and settled. The curtains stay at full resolution, so their
 *   fold edges do not stair-step while they move. Once nothing moves, the blackout curtains and blinds stop drawing (`rest`; the
 *   dust and grain hold still) until the pointer, the button or a resize wakes them; the sheers keep their
 *   wind at the runner's idle rate. The curtains page measures its lines of type at the start and on resize,
 *   never while drawing.
 * - The canvas is created after the page has loaded. If WebGL 2 or the shader fails, the settled poster
 *   replaces the opening one and the type goes to its blackout values (.is-still).
 * - Reduced motion: the end state only, the words and the button at once; the sheers button is hidden by
 *   CSS, the other two jump without animation.
 * - Arriving through a page transition (the cloth covers the page): the drawing starts at once and shows its
 *   opening frame under the cloth, says so with jf:hero-ready, and holds its clock, the words and the
 *   button timer until the cloth starts to open (jf:reveal).
 */
import type { Uniforms } from './shader-stage';

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SHADERS: Record<string, () => Promise<{ default: string }>> = {
  room: () => import('../shaders/room.frag?raw'),
  sheer: () => import('../shaders/sheer.frag?raw'),
  blind: () => import('../shaders/blind.frag?raw'),
};

interface Tween { from: number; to: number; t0: number; dur: number }
const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (a: number, b: number, x: number) => { x = clamp01((x - a) / (b - a)); return x * x * (3 - 2 * x); };
function val(t: Tween) {
  const x = t.dur <= 0 ? 1 : clamp01((performance.now() - t.t0) / 1000 / t.dur);
  return t.from + (t.to - t.from) * ease(x);
}
function go(t: Tween, to: number, dur: number) {
  if (t.to === to) return;
  t.from = val(t); t.to = to; t.t0 = performance.now(); t.dur = still ? 0 : dur;
}

/** A line of type on the curtains page, measured once (and again after a resize). */
interface Ink { el: HTMLElement; left: number; cx: number; mid: number; btn: boolean }

export function startHero(ph: HTMLElement) {
  const kind = ph.dataset.hero, sheer = kind === 'sheers', blinds = kind === 'blinds';
  const canvas = ph.querySelector<HTMLCanvasElement>('.ph__gl')!;
  const btn = ph.querySelector<HTMLButtonElement>('.ph__peek')!;
  const label = btn.querySelector('span')!;
  const base = JSON.parse(ph.dataset.uniforms ?? '{}') as Uniforms;
  const WAIT = 0.3, DROP = 1.5, GAP = 0.35, SECS = sheer ? 2.4 : blinds ? DROP + 2 * GAP : 2.2;
  let born = performance.now();
  // a page transition's cloth is covering this page: hold the clock until it opens
  let waiting = !still && !!document.querySelector('[data-transition-layer][data-covering]');
  const peek: Tween = { from: 0, to: 0, t0: 0, dur: 0 };
  let t0 = 0, peeking = false, timer = 0, set = false, failed = false, gone = false;
  let stage: { destroy(): void; wake(): void } | null = null;
  const wake = () => stage?.wake();
  // the opening motion (the cloth closing, from the first frame until it has landed and settled): drawn as a draft
  let opening = !still;
  const timers: number[] = [];
  const later = (fn: () => void, ms: number) => { timers.push(window.setTimeout(fn, ms)); };
  // three blinds, each on its own spring: they come down one after another and the bar settles as it lands
  const bd = [0, 0, 0], bv = [0, 0, 0];
  let moving = 0;
  // the hems hang from the tops: they trail while the cloth moves and swing once as it stops
  let hem = still ? 1 : 0, hemV = 0, look = 0, lookTo = 0, last = born;
  // the hero's size, read once and again after a resize (no layout reads in the frame callback)
  let W = ph.offsetWidth, H = ph.offsetHeight;

  /* Blackout heroes open in daylight, so the type starts in ink and ends in paper, and nothing darkens ahead
     of the room. dusk is how dark the room behind the copy is (0 day, 1 blackout), fitted to the renders.
     From it: --scrim brings the dark backing in only once the room is already dark, and --tone flips the
     type (blinds). On the curtains page the cloth itself passes behind the words, so the type changes along
     the curtain's edge instead. */
  let dusk = -1, inks: Ink[] | null = null, wiped = [-1, 0];
  function paint(d: number) {
    d = clamp01(d);
    if (Math.abs(d - dusk) < 0.003) return;
    dusk = d;
    ph.style.setProperty('--scrim', smooth(0.5, 1, d).toFixed(3));
    ph.style.setProperty('--tone', smooth(0.44, 0.56, d).toFixed(3));
  }
  function measure() {
    const r = ph.getBoundingClientRect(), z = r.width / ph.offsetWidth || 1;
    inks = Array.from(ph.querySelectorAll<HTMLElement>('.ph__copy > .jf-label, .ph__copy > h1, .ph__copy > .jf-lead, .ph__price, .ph__copy .jf-btn--secondary'), (el) => {
      const b = el.getBoundingClientRect();
      return { el, left: (b.left - r.left) / z, cx: (b.left + b.width / 2 - r.left) / z, mid: (b.top + b.height / 2 - r.top) / r.height, btn: el.classList.contains('jf-btn') };
    });
  }
  /* Where the left curtain's leading edge crosses each line of type, from the same geometry the shader uses
     (room.frag: XO, stack, lead(y)). The right curtain mirrors it. Left of the edge the type is paper, right
     of it ink. */
  function wipe(c: number, lag: number) {
    if (!inks) measure();
    const asp = W / H, ext = asp >= 1 ? 3.62 : 3.62 + 1.08 * Math.min(1, (1 - asp) / 0.55), XO = 0.5 * ext * asp;
    const open = XO - (Math.floor((XO * 2.25) / 0.37 + 0.5) * 0.031 + 0.06);
    for (const k of inks!) {
      const y = 1.31 + (0.5 - k.mid) * ext * 0.95, ld = open + (0.01 - open) * c + lag * Math.pow(clamp01(1 - y / 2.92), 1.7);
      let e = (0.5 - (0.526 * ld) / XO) * W, r = W - e;
      const soft = Math.min(44, Math.max(6, (r - e) * 0.5)); // the change softens over the first fold; less as the gap narrows
      if (c > 0.97 || r - e < 6) { e = 99999; r = 99999; }
      if (k.btn) k.el.style.setProperty('--k', Math.max(smooth(k.cx, k.cx + soft, e), smooth(k.cx, k.cx - soft, r)).toFixed(3));
      else {
        k.el.style.setProperty('--e', `${(e - k.left).toFixed(1)}px`);
        k.el.style.setProperty('--r', `${(r - k.left).toFixed(1)}px`);
        k.el.style.setProperty('--w', `${soft.toFixed(1)}px`);
      }
    }
  }
  const curtains = !sheer && !blinds;
  const onResize = () => {
    W = ph.offsetWidth; H = ph.offsetHeight; dusk = -1; wiped = [-1, 0];
    if (curtains) measure(); // here, not while drawing
    wake();
  };
  addEventListener('resize', onResize);

  function landed() {
    if (set || failed) return;
    set = true;
    ph.classList.add('is-set');
  }

  function uniforms(): Uniforms {
    const now = performance.now(), dt = Math.min(1.5, (now - last) / 1000), steps = Math.max(1, Math.ceil(dt / 0.012)), h = dt / steps;
    last = now;
    if (!t0 && !waiting) t0 = now; // the clock starts at the first frame drawn, so a slow compile never eats the motion
    const x = still ? 1 : t0 ? ease(clamp01(((now - t0) / 1000 - WAIT) / SECS)) : 0;
    if (x >= 1) landed();
    if (blinds) {
      const s = (t0 ? (now - t0) / 1000 : 0) - WAIT, pk = val(peek);
      let sp = 0;
      for (let k = 0; k < 3; k++) {
        const down = still ? 1 : ease(clamp01((s - k * GAP) / DROP));
        const up = ease(clamp01(pk * 1.5 - k * 0.25));
        const target = down * (1 - 0.72 * up);
        for (let m = 0; m < steps; m++) {
          bv[k] += (70 * (target - bd[k]) - 12 * bv[k]) * h;
          bd[k] += bv[k] * h;
          if (bd[k] > 1) { bd[k] = 1; bv[k] = -bv[k] * 0.28; }
          if (bd[k] < 0) { bd[k] = 0; bv[k] = 0; }
        }
        if (still) { bd[k] = target; bv[k] = 0; }
        sp = Math.max(sp, Math.abs(bv[k]));
      }
      moving += (Math.min(1, sp * 4) - moving) * (1 - Math.exp(-dt * (sp > 0.02 ? 6 : 0.9)));
      look += (lookTo - look) * (1 - Math.exp(-dt * 2.2));
      paint(Math.pow(W < H ? bd[0] : (bd[0] + bd[1]) / 2, 3.2)); // the copy sits in front of the first two windows; a phone has one
      // a peek in progress counts as moving from its first frame (its ease starts at zero speed)
      const fast = !still && (sp > 0.004 || s < SECS + 0.4 || Math.abs(pk - peek.to) > 0.001);
      if (opening && t0 && !fast) opening = false;
      return { ...base, uD0: bd[0], uD1: bd[1], uD2: bd[2], uMove: moving, uLook: look, uLive: still ? 0 : 1, fast, draft: opening,
        rest: !opening && !fast && moving < 0.02 && Math.abs(lookTo - look) < 0.002 };
    }
    const close = sheer ? x : x * (1 - 0.66 * val(peek));
    for (let n = 0; n < steps; n++) { hemV += (34 * (close - hem) - 7.5 * hemV) * h; hem += hemV * h; }
    if (still) { hem = close; hemV = 0; }
    look += (lookTo - look) * (1 - Math.exp(-dt * 2.2));
    const u: Uniforms = {
      ...base,
      uClose: close,
      uLag: Math.max(-0.26, Math.min(0.26, (close - hem) * 1.5 * Math.min(1, W / H / 1.6))),
      uLook: look,
      uLive: still ? 0 : 1,
      fast: !still && (x < 1 || Math.abs(hemV) > 0.004 || Math.abs(val(peek) - peek.to) > 0.001),
    };
    // the opening ends once the cloth has landed and the hem has settled (its speed alone passes zero at each swing)
    if (opening && t0 && !u.fast && Math.abs(close - hem) < 0.003) opening = false;
    // drawn as a draft (65%) until then; not the curtains, which stay at full resolution so their fold edges stay
    // smooth while they move (Mohammad's call: the draft stair-stepped them)
    u.draft = opening && !curtains;
    // the sheers keep their wind; the curtains hold still once settled
    u.rest = curtains && !opening && !u.fast && Math.abs(lookTo - look) < 0.002;
    if (!sheer) {
      paint(W < H ? Math.pow(close, 1.55) : Math.pow(Math.min(1, close / 0.86), 1.1));
      const lag = u.uLag as number;
      if (!inks || Math.abs(close - wiped[0]) > 0.0015 || Math.abs(lag - wiped[1]) > 0.003) { wiped = [close, lag]; wipe(close, lag); }
    } else {
      // the air is never quite still; the button opens the door for a while
      const s = (now - born) / 1000, idle = 0.2 + 0.07 * Math.sin(s * 0.23) + 0.05 * Math.sin(s * 0.61 + 1.3);
      u.uWind = still ? 0.15 : Math.min(1, idle * (0.5 + 0.5 * x) + 0.8 * val(peek));
    }
    return u;
  }

  /* No WebGL 2, or the shader failed: the settled poster replaces the opening one, the type takes its
     blackout values, the words show and the button stays hidden. */
  function fail() {
    failed = true;
    canvas.hidden = true;
    document.dispatchEvent(new CustomEvent('jf:hero-ready')); // nothing to wait for
    ph.querySelectorAll('source[data-open]').forEach((s) => s.remove());
    ph.classList.add('is-still', 'is-lit');
    ph.classList.remove('is-set');
    ph.style.removeProperty('--scrim');
    ph.style.removeProperty('--tone');
    for (const k of inks ?? []) for (const p of ['--e', '--r', '--w', '--k']) k.el.style.removeProperty(p);
  }

  async function begin() {
    const load = SHADERS[ph.dataset.shader ?? ''];
    if (!load) return fail();
    let frag: string, shaderStage: typeof import('./shader-stage').shaderStage;
    try {
      [frag, { shaderStage }] = await Promise.all([load().then((m) => m.default), import('./shader-stage')]);
    } catch { return fail(); }
    if (gone) return;
    if (curtains) measure(); // the lines of type, before the first frame rather than inside it
    // The button: when the cloth lands, or 1.2 s after it should have landed if the first frame is slow.
    // Timed from here, when the drawing can start (after load), so a slow page load does not show it early.
    if (!still && !waiting) later(landed, (WAIT + SECS + 1.2) * 1000);
    stage = shaderStage({
      canvas,
      frag,
      uniforms,
      onReady() { canvas.classList.add('is-ready'); document.dispatchEvent(new CustomEvent('jf:hero-ready')); },
      onFail: fail,
    });
  }

  if (!still && matchMedia('(hover: hover)').matches) {
    ph.addEventListener('pointermove', (e) => {
      const r = ph.getBoundingClientRect();
      lookTo = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2));
      wake();
    });
    ph.addEventListener('pointerleave', () => { lookTo = 0; wake(); });
  }

  // The words: on their own timer, never waiting for the drawing. Under a transition's cloth, from when it opens.
  const words = () => later(() => ph.classList.add('is-lit'), still ? 0 : WAIT * 1000);
  const onReveal = () => {
    if (!waiting) return;
    waiting = false;
    born = performance.now();
    if (t0) t0 = born; // the first frame is already up: the clock starts now
    words();
    later(landed, (WAIT + SECS + 1.2) * 1000);
  };
  if (waiting) document.addEventListener('jf:reveal', onReveal);
  else words();
  if (still) landed();

  function shut() {
    peeking = false;
    clearTimeout(timer);
    go(peek, 0, sheer ? 3.4 : blinds ? 2.6 : 1.9);
    wake();
    label.textContent = btn.dataset.open ?? '';
    btn.setAttribute('aria-pressed', 'false');
    later(() => { if (!peeking) ph.classList.remove('is-peek'); }, still ? 0 : 1100);
  }
  btn.addEventListener('click', () => {
    if (peeking) return shut();
    peeking = true;
    go(peek, 1, sheer ? 2.2 : blinds ? 2.4 : 1.7);
    wake();
    if (!sheer) ph.classList.add('is-peek');
    label.textContent = btn.dataset.close ?? '';
    btn.setAttribute('aria-pressed', 'true');
    timer = window.setTimeout(shut, sheer ? 9000 : 5200);
  });

  // The drawing waits for the page to finish loading, so the poster and the words come first.
  const onLoad = () => begin();
  if (document.readyState === 'complete') begin();
  else addEventListener('load', onLoad, { once: true });

  // The page is leaving: stop everything and release the WebGL context.
  return () => {
    gone = true;
    removeEventListener('resize', onResize);
    removeEventListener('load', onLoad);
    document.removeEventListener('jf:reveal', onReveal);
    timers.forEach(clearTimeout);
    clearTimeout(timer);
    stage?.destroy();
  };
}
