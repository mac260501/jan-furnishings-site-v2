/**
 * The product hero (ProductHero.astro): the live drawing over the poster, its timeline, the hero button
 * and the fallbacks. The timelines are ported from the hero block of jfProduct in
 * reference/product-pages/js/product.js; the numbers are the reference's.
 *
 * - All three: wait 0.9 s after the canvas starts, then close with ease-in-out cubic. The camera drifts
 *   with the pointer on devices that hover.
 * - Blackout curtains: close over 4.2 s; the hems follow on a spring (stiffness 34, damping 7.5).
 *   "Look outside" opens them to 34% over 1.7 s, the copy hides, and they close again after 5.2 s.
 * - Sheers: close over 4.6 s, same hem spring; the wind idles around 0.2. "Let a breeze in" adds 0.8 over
 *   2.2 s and lets it die away after 9 s over 3.4 s. The copy stays.
 * - Blackout blinds: three springs (stiffness 70, damping 12), 1.15 s apart, 3.1 s each, one small bounce
 *   at the bottom. "Raise the blinds" lifts them to 28% down in sequence and lowers them after 5.2 s.
 * - The copy and scrim fade in when the cloth is 72% of the way across.
 * - The canvas is created after the page has loaded. If WebGL 2 or the shader fails, the poster stays,
 *   the copy shows and the button stays hidden.
 * - Reduced motion: the end state only, the copy at once; the sheers button is hidden by CSS, the other
 *   two jump without animation.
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
function val(t: Tween) {
  const x = t.dur <= 0 ? 1 : clamp01((performance.now() - t.t0) / 1000 / t.dur);
  return t.from + (t.to - t.from) * ease(x);
}
function go(t: Tween, to: number, dur: number) {
  if (t.to === to) return;
  t.from = val(t); t.to = to; t.t0 = performance.now(); t.dur = still ? 0 : dur;
}

export function startHero(ph: HTMLElement) {
  const kind = ph.dataset.hero, sheer = kind === 'sheers', blinds = kind === 'blinds';
  const canvas = ph.querySelector<HTMLCanvasElement>('.ph__gl')!;
  const btn = ph.querySelector<HTMLButtonElement>('.ph__peek')!;
  const label = btn.querySelector('span')!;
  const base = JSON.parse(ph.dataset.uniforms ?? '{}') as Uniforms;
  const WAIT = 0.9, SECS = sheer ? 4.6 : blinds ? 5.4 : 4.2;
  const peek: Tween = { from: 0, to: 0, t0: 0, dur: 0 };
  let peeking = false, timer = 0;
  // three blinds, each on its own spring: they come down one after another and the bar settles as it lands
  const bd = [0, 0, 0], bv = [0, 0, 0];
  let moving = 0;
  // the hems hang from the tops: they trail while the cloth moves and swing once as it stops
  let hem = still ? 1 : 0, hemV = 0, look = 0, lookTo = 0;
  let t0 = performance.now(), last = t0;

  if (still) ph.classList.add('is-lit');

  function uniforms(): Uniforms {
    const now = performance.now(), dt = Math.min(1.5, (now - last) / 1000), steps = Math.max(1, Math.ceil(dt / 0.012)), h = dt / steps;
    last = now;
    const x = still ? 1 : ease(clamp01(((now - t0) / 1000 - WAIT) / SECS));
    if (blinds) {
      const s = (now - t0) / 1000 - WAIT, pk = val(peek);
      let sp = 0;
      for (let k = 0; k < 3; k++) {
        const down = still ? 1 : ease(clamp01((s - k * 1.15) / 3.1));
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
      return { ...base, uD0: bd[0], uD1: bd[1], uD2: bd[2], uMove: moving, uLook: look, uLive: still ? 0 : 1 };
    }
    const close = sheer ? x : x * (1 - 0.66 * val(peek));
    for (let n = 0; n < steps; n++) { hemV += (34 * (close - hem) - 7.5 * hemV) * h; hem += hemV * h; }
    if (still) { hem = close; hemV = 0; }
    look += (lookTo - look) * (1 - Math.exp(-dt * 2.2));
    const r = ph.getBoundingClientRect();
    const u: Uniforms = {
      ...base,
      uClose: close,
      uLag: Math.max(-0.26, Math.min(0.26, (close - hem) * 1.5 * Math.min(1, r.width / r.height / 1.6))),
      uLook: look,
      uLive: still ? 0 : 1,
    };
    if (sheer) {
      // the air is never quite still; the button opens the door for a while
      const s = (now - t0) / 1000, idle = 0.2 + 0.07 * Math.sin(s * 0.23) + 0.05 * Math.sin(s * 0.61 + 1.3);
      u.uWind = still ? 0.15 : Math.min(1, idle * (0.5 + 0.5 * x) + 0.8 * val(peek));
    }
    return u;
  }

  function fail() {
    canvas.hidden = true;
    ph.classList.add('is-lit');
  }

  async function begin() {
    const load = SHADERS[ph.dataset.shader ?? ''];
    if (!load) return fail();
    let frag: string, shaderStage: typeof import('./shader-stage').shaderStage;
    try {
      [frag, { shaderStage }] = await Promise.all([load().then((m) => m.default), import('./shader-stage')]);
    } catch { return fail(); }
    t0 = last = performance.now();
    shaderStage({
      canvas,
      frag,
      uniforms,
      onReady() {
        canvas.classList.add('is-ready');
        btn.removeAttribute('data-off');
      },
      onFail: fail,
    });
    if (!still) setTimeout(() => ph.classList.add('is-lit'), (WAIT + SECS * 0.72) * 1000);
  }

  if (!still && matchMedia('(hover: hover)').matches) {
    ph.addEventListener('pointermove', (e) => {
      const r = ph.getBoundingClientRect();
      lookTo = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2));
    });
    ph.addEventListener('pointerleave', () => { lookTo = 0; });
  }

  function shut() {
    peeking = false;
    clearTimeout(timer);
    go(peek, 0, sheer ? 3.4 : blinds ? 2.6 : 1.9);
    label.textContent = btn.dataset.open ?? '';
    btn.setAttribute('aria-pressed', 'false');
    setTimeout(() => { if (!peeking) ph.classList.remove('is-peek'); }, still ? 0 : 1100);
  }
  btn.addEventListener('click', () => {
    if (peeking) return shut();
    peeking = true;
    go(peek, 1, sheer ? 2.2 : blinds ? 2.4 : 1.7);
    if (!sheer) ph.classList.add('is-peek');
    label.textContent = btn.dataset.close ?? '';
    btn.setAttribute('aria-pressed', 'true');
    timer = window.setTimeout(shut, sheer ? 9000 : 5200);
  });

  // The drawing waits for the page to finish loading, so the poster and the copy come first.
  if (document.readyState === 'complete') begin();
  else addEventListener('load', () => begin(), { once: true });
}
