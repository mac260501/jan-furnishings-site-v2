/**
 * The pricing card scenes: one canvas per card, WebGL2, one full-screen triangle, all drawn by
 * src/shaders/price.frag. Written for this site; it reproduces the behaviour of the reference mockup
 * (reference/js/scenes.js) without its shader kit.
 *
 * - Device pixel ratio is capped at 1.5.
 * - A canvas only draws while it is on screen (IntersectionObserver) and the tab is visible.
 * - While visible it redraws at up to about 33 frames a second, like the reference, because the
 *   sheers sway and the film grain moves with time.
 * - Under reduced motion time stands still and a card draws one frame per change of state.
 * - If WebGL2 is missing or the shader fails, the canvas is hidden and the CSS scene underneath shows.
 */
import FRAG from '../shaders/price.frag?raw';
import COMMON from '../shaders/common.glsl?raw';

const VERT = '#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID<<1&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}';
const FRAG_SRC = '#version 300 es\nprecision highp float;\nout vec4 outColor;\n' + FRAG.replace('//COMMON', COMMON);

/** Colours of the drawn room (from reference/js/scenes.js). */
const COLOURS: Record<string, string> = {
  uWall: '#E6DED0', uFloor: '#CBBDA6', uDay: '#FFF1D2', uCloth: '#F3EADB',
  uCurtain: '#57514A', uBlind: '#4F4A44', uFrame: '#6B6152',
};
const MAX_DPR = 1.5;
const MIN_FRAME_MS = 30;
const START_TIME = 12;

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const canHover = matchMedia('(hover: hover)');
const phone = matchMedia('(max-width: 767.98px)');

/* A value that eases between two numbers with ease-in-out cubic, after a delay (seconds). */
interface Tween { from: number; to: number; t0: number; delay: number; dur: number }
const tween = (v: number): Tween => ({ from: v, to: v, t0: 0, delay: 0, dur: 0 });
function value(t: Tween, now: number) {
  let x = t.dur <= 0 ? 1 : Math.min(1, Math.max(0, ((now - t.t0) / 1000 - t.delay) / t.dur));
  x = x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  return t.from + (t.to - t.from) * x;
}
function moving(t: Tween, now: number) {
  return t.dur > 0 && (now - t.t0) / 1000 < t.delay + t.dur;
}
function go(t: Tween, to: number, delay: number, dur: number) {
  if (t.to === to) return;
  const now = performance.now();
  t.from = value(t, now); t.to = to; t.t0 = now;
  t.delay = still ? 0 : delay; t.dur = still ? 0 : dur;
}

function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

interface Scene {
  canvas: HTMLCanvasElement;
  card: HTMLElement;
  kind: number;
  gl: WebGL2RenderingContext | null;
  loc: Record<string, WebGLUniformLocation | null>;
  a: Tween; b: Tween; peek: Tween;
  /** The canvas size in CSS pixels, from the ResizeObserver (never read while drawing) */
  cw: number; ch: number;
  /** The card's reveal delay (its --d), in seconds, read once at the start */
  delay: number;
  on: boolean;
  visible: boolean;
  dirty: boolean;
  last: number;
  broken: boolean;
}

function compile(gl: WebGL2RenderingContext) {
  const part = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s) || 'shader');
    return s;
  };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, part(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, part(gl.FRAGMENT_SHADER, FRAG_SRC));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(prog) || 'link');
  gl.useProgram(prog);
  const loc: Record<string, WebGLUniformLocation | null> = {};
  for (const name of ['uTime', 'uResolution', 'uKind', 'uClose', 'uClose2', 'uBreeze', ...Object.keys(COLOURS)]) {
    loc[name] = gl.getUniformLocation(prog, name);
  }
  for (const [name, hex] of Object.entries(COLOURS)) gl.uniform3fv(loc[name], rgb(hex));
  return loc;
}

function init(s: Scene) {
  try {
    const gl = s.canvas.getContext('webgl2', { alpha: false, antialias: false });
    if (!gl) throw new Error('no webgl2');
    s.gl = gl;
    s.loc = compile(gl);
    s.dirty = true;
  } catch {
    s.broken = true;
    s.gl = null;
    s.canvas.style.display = 'none';
  }
}

export function startScenes(root: HTMLElement) {
  const scenes: Scene[] = [];
  let time = START_TIME;
  let lastTick = performance.now();
  let raf = 0;

  for (const canvas of Array.from(root.querySelectorAll<HTMLCanvasElement>('canvas.pw__gl'))) {
    const card = canvas.closest<HTMLElement>('[data-rv]')!;
    const s: Scene = {
      canvas, card, kind: Number(canvas.dataset.kind), gl: null, loc: {},
      a: tween(0), b: tween(0), peek: tween(0), cw: 0, ch: 0, delay: (parseFloat(getComputedStyle(card).getPropertyValue('--d')) || 0) / 1000,
      on: false, visible: false, dirty: true, last: 0, broken: false,
    };
    init(s);
    if (s.broken) continue;

    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); s.gl = null; });
    canvas.addEventListener('webglcontextrestored', () => { init(s); kick(); });

    /* Hover draws the dressing back over 0.7 s and returns over 0.9 s (mouse only) */
    card.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && canHover.matches) { go(s.peek, 1, 0, 0.7); kick(); } });
    card.addEventListener('pointerleave', () => { go(s.peek, 0, 0, 0.9); kick(); });
    scenes.push(s);
  }

  const seen = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const s = scenes.find((x) => x.canvas === e.target);
      if (s) { s.visible = e.isIntersecting; s.dirty = true; }
    }
    kick();
  });
  const sized = new ResizeObserver((es) => {
    // rounded like clientWidth, so the drawing buffer is the size it always was
    for (const e of es) { const s = scenes.find((x) => x.canvas === e.target); if (s) { s.cw = Math.round(e.contentRect.width); s.ch = Math.round(e.contentRect.height); } }
    scenes.forEach((s) => (s.dirty = true)); kick();
  });
  scenes.forEach((s) => { seen.observe(s.canvas); sized.observe(s.canvas); });
  document.addEventListener('visibilitychange', kick);

  function draw(s: Scene, now: number) {
    const gl = s.gl!;
    const dpr = Math.min(devicePixelRatio || 1, MAX_DPR);
    if (!s.cw || !s.ch) return;
    const w = Math.max(2, Math.round(s.cw * dpr));
    const h = Math.max(2, Math.round(s.ch * dpr));
    if (s.canvas.width !== w || s.canvas.height !== h) { s.canvas.width = w; s.canvas.height = h; }
    gl.viewport(0, 0, w, h);
    const k = value(s.peek, now), a = value(s.a, now), b = value(s.b, now);
    const pull = s.kind === 2 ? 0.44 : s.kind === 3 ? 0 : 0.36;
    gl.uniform1f(s.loc.uTime, time);
    gl.uniform2f(s.loc.uResolution, w, h);
    gl.uniform1f(s.loc.uKind, s.kind);
    gl.uniform1f(s.loc.uClose, a * (1 - pull * k));
    gl.uniform1f(s.loc.uClose2, b * (1 + 0.55 * k));
    gl.uniform1f(s.loc.uBreeze, 0.22 + 0.9 * k);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    s.last = now;
    s.dirty = false;
  }

  function tick(now: number) {
    raf = 0;
    const dt = Math.min(0.2, (now - lastTick) / 1000);
    lastTick = now;
    if (!still) time += dt;
    let again = false;
    for (const s of scenes) {
      if (!s.gl || !s.visible || document.hidden) continue;
      const animating = moving(s.a, now) || moving(s.b, now) || moving(s.peek, now);
      if (still) {
        if (s.dirty || animating) draw(s, now);
        if (animating) again = true;
      } else {
        if (s.dirty || now - s.last >= MIN_FRAME_MS) draw(s, now);
        again = true;
      }
    }
    if (again) raf = requestAnimationFrame(tick);
  }

  function kick() {
    if (!raf) { lastTick = performance.now(); raf = requestAnimationFrame(tick); }
  }

  return {
    /** Dress or undress the scene for this card. */
    set(card: HTMLElement, on: boolean) {
      for (const s of scenes) {
        if (s.card !== card || s.on === on) continue;
        s.on = on;
        if (s.kind === 3) {
          go(s.a, on ? 1 : 0, on ? 0.5 : 0, on ? 1.6 : 0.8);
          go(s.b, on ? 1 : 0, on ? 1.5 : 0, on ? 1.5 : 0.8);
        } else {
          const delay = phone.matches ? 0 : s.delay;
          go(s.a, on ? 1 : 0, on ? delay : 0, on ? (s.kind === 0 ? 2.0 : 1.8) : 0.9);
        }
        s.dirty = true;
      }
      kick();
    },
    /** The page is leaving: stop drawing and release every WebGL context. */
    destroy() {
      cancelAnimationFrame(raf); raf = 0;
      seen.disconnect(); sized.disconnect();
      document.removeEventListener('visibilitychange', kick);
      for (const s of scenes) { s.gl?.getExtension('WEBGL_lose_context')?.loseContext(); s.gl = null; }
      scenes.length = 0;
    },
  };
}
