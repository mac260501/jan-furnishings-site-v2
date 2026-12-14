/**
 * The styles section (ProductStyles.astro): tabs, panels, arrows, picture click and swipe, the stills and
 * the live picture. Ported from the styles part of reference/product-pages/js/product.js.
 *
 * The live picture is one shader drawing all three styles; three weights (one per style, adding up to 1)
 * ease to the selected style over 0.9 s with ease-in-out cubic. The shader file is fetched and the
 * canvas set up only once the section is within half a screen of the viewport, so each page loads only
 * its own shader, and only when it is needed.
 */
import type { Uniforms } from './shader-stage';

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SHADERS: Record<string, () => Promise<{ default: string }>> = {
  heading3d: () => import('../shaders/heading3d.frag?raw'),
  blindtypes: () => import('../shaders/blindtypes.frag?raw'),
};
const FADE_S = 0.9;

/* A weight that eases between two values with ease-in-out cubic */
interface Tween { from: number; to: number; t0: number; dur: number }
function value(t: Tween) {
  let x = t.dur <= 0 ? 1 : Math.min(1, Math.max(0, (performance.now() - t.t0) / 1000 / t.dur));
  x = x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  return t.from + (t.to - t.from) * x;
}
function go(t: Tween, to: number) {
  if (t.to === to) return;
  t.from = value(t); t.to = to; t.t0 = performance.now(); t.dur = still ? 0 : FADE_S;
}

export function startStyles(st: HTMLElement) {
  const tabs = Array.from(st.querySelectorAll<HTMLButtonElement>('.st__tab'));
  const panels = Array.from(st.querySelectorAll<HTMLElement>('.st__panel'));
  const stills = Array.from(st.querySelectorAll<HTMLElement>('.st__still'));
  const list = st.querySelector<HTMLElement>('.st__tabs')!;
  const view = st.querySelector<HTMLElement>('.st__view')!;
  const n = tabs.length;
  let at = 0;
  const listeners: ((i: number) => void)[] = [];

  function pick(i: number, focus = false) {
    at = (i + n) % n;
    tabs.forEach((t, k) => { t.setAttribute('aria-selected', k === at ? 'true' : 'false'); t.tabIndex = k === at ? 0 : -1; });
    panels.forEach((p, k) => { p.classList.toggle('is-on', k === at); if (k === at) p.removeAttribute('aria-hidden'); else p.setAttribute('aria-hidden', 'true'); });
    stills.forEach((s, k) => s.classList.toggle('is-on', k === at));
    list.style.setProperty('--at', String(at));
    listeners.forEach((fn) => fn(at));
    if (focus) tabs[at].focus();
  }

  tabs.forEach((t, i) => {
    t.addEventListener('click', () => pick(i));
    t.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); pick(i + 1, true); }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); pick(i - 1, true); }
    });
  });
  st.querySelectorAll<HTMLButtonElement>('.st__arrow').forEach((b) => b.addEventListener('click', () => pick(at + (b.classList.contains('st__arrow--prev') ? -1 : 1))));

  /* The picture itself: a click goes to the next style, a sideways swipe of more than 30px goes either way */
  let sx: number | null = null;
  view.addEventListener('pointerdown', (e) => { sx = e.clientX; });
  view.addEventListener('pointerup', (e) => {
    if (sx === null) return;
    const dx = e.clientX - sx;
    sx = null;
    if (Math.abs(dx) < 8) pick(at + 1);
    else if (Math.abs(dx) > 30) pick(at + (dx < 0 ? 1 : -1));
  });
  view.addEventListener('pointercancel', () => { sx = null; });

  // the page is leaving: the live picture stops and releases its WebGL context
  return live(st, view, listeners);
}

function live(st: HTMLElement, view: HTMLElement, listeners: ((i: number) => void)[]): () => void {
  const canvas = st.querySelector<HTMLCanvasElement>('.st__gl');
  const load = SHADERS[st.dataset.shader ?? ''];
  if (!canvas || !load) return () => {};
  let stage: { destroy(): void } | null = null, gone = false;
  const base = JSON.parse(st.dataset.uniforms ?? '{}') as Uniforms;
  const names = (st.dataset.weights ?? '').split(' ');
  const w: Tween[] = names.map((_, k) => ({ from: k ? 0 : 1, to: k ? 0 : 1, t0: 0, dur: 0 }));
  listeners.push((at) => w.forEach((t, k) => go(t, k === at ? 1 : 0)));

  const near = new IntersectionObserver(async (es) => {
    if (!es.some((e) => e.isIntersecting)) return;
    near.disconnect();
    let frag: string;
    try { frag = (await load()).default; } catch { return; }
    const { shaderStage } = await import('./shader-stage');
    if (gone) return;
    stage = shaderStage({
      canvas,
      frag,
      uniforms() {
        const v = w.map(value), sum = v.reduce((a, b) => a + b, 0) || 1, u: Uniforms = { ...base };
        names.forEach((n, k) => { u[n] = v[k] / sum; });
        // every frame while the picture is changing from one style to the next
        u.fast = !still && w.reduce((d, t, k) => d + Math.abs(v[k] - t.to), 0) > 0.002;
        return u;
      },
      onReady() { canvas.classList.add('is-ready'); },
      onFail() { canvas.hidden = true; },
    });
  }, { rootMargin: '50% 0px' });
  near.observe(view);
  return () => { gone = true; near.disconnect(); stage?.destroy(); };
}
