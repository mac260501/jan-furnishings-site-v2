/**
 * Page transitions: the cloth you are heading to closes over the page you are leaving, then opens on the new one.
 * Every frame is a pure function of time, so draw(T) can be called with any T.
 * The cloth is drawn by one small fragment shader (src/shaders/transition.frag). Without WebGL 2 it falls back to
 * plain CSS strips (src/styles/transitions.css); `data-plain` on the layer forces that, for testing.
 *
 * Ported from reference/transitions/js/transition-layer.js. The easing, timings, fold solving and cloth colours
 * are the reference's, unchanged.
 */
import FRAG from '../shaders/transition.frag?raw';

export type Kind = 'curtains' | 'sheer' | 'blinds' | 'house';

function bezier(x1: number, y1: number, x2: number, y2: number) {
  const c = (a: number, b: number, t: number) => { const u = 1 - t; return 3 * u * u * t * a + 3 * u * t * t * b + t * t * t; };
  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let lo = 0, hi = 1, t = x;
    for (let i = 0; i < 22; i++) { t = (lo + hi) / 2; if (c(x1, x2, t) < x) lo = t; else hi = t; }
    return c(y1, y2, t);
  };
}

const CLOSE = bezier(0.5, 0, 0.25, 1); /* drawn by hand: a short pull, a long glide */
const PART = bezier(0.5, 0, 0.22, 1);
const BLOW = bezier(0.45, 0, 0.3, 1);
const LAND = bezier(0.5, 0, 0.18, 1); /* picks up speed, lands softly */
const LIFT = bezier(0.6, 0, 0.2, 1);
/* cover, hold, reveal, in ms. The page swaps halfway through the hold. */
const TIME: Record<Kind, [number, number, number]> = { curtains: [520, 120, 640], blinds: [560, 90, 620], sheer: [540, 0, 680], house: [360, 70, 460] };
const TRAIL: Partial<Record<Kind, number>> = { curtains: 60, sheer: 80 }; /* how far the hem runs behind the rail, in ms */
const CLOTH: Record<Kind, [number, number, number]> = { curtains: [0.435, 0.415, 0.39], sheer: [0.955, 0.925, 0.86], blinds: [0.7, 0.675, 0.635], house: [0.955, 0.94, 0.905] };
const METAL: Partial<Record<Kind, [number, number, number]>> = { blinds: [0.6, 0.585, 0.555], house: [0.72, 0.53, 0.19] };
const KINDS: Record<Kind, number> = { curtains: 0, sheer: 1, blinds: 2, house: 3 };

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const ss = (a: number, b: number, x: number) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

interface Hanging { n: number; full: number[]; width: number; at: (X: number, out: number[] | null) => number }

/* A length of cloth hung from one edge, as fold edges measured from that edge.
   The leading fold opens first and the rest follow, so the cloth unfolds instead of sliding in as a board.
   at(X) puts the leading edge at X, from -24 (put away) to `width` (drawn), and solves the folds from it,
   so the edge follows the easing exactly however many folds there are. */
function hanging(width: number, n: number, pitch: number, seed: number, flip: boolean): Hanging {
  const full: number[] = [];
  let sum = 0;
  for (let i = 0; i < n; i++) { let r = Math.sin((i + 1) * 12.9898 + seed) * 43758.5453; r -= Math.floor(r); full.push(0.84 + 0.32 * r); sum += full[i]; }
  for (let i = 0; i < n; i++) full[i] *= width / sum;
  if (flip) full.reverse();
  function lay(q: number, out: number[] | null) {
    const span = 0.56;
    let x = -(n * pitch + 24) * (1 - ss(0, 0.26, q));
    for (let i = 0; i < n; i++) {
      if (out) out[i] = x;
      const a = ((n - 1 - i) / Math.max(1, n - 1)) * (1 - span), e = ss(a, a + span, q);
      x += pitch + (full[i] - pitch) * e;
    }
    if (out) out[n] = x;
    return x;
  }
  return {
    n, full, width,
    at(X, out) {
      let lo = 0, hi = 1, q = 0;
      for (let k = 0; k < 20; k++) { q = (lo + hi) / 2; if (lay(q, null) < X) lo = q; else hi = q; }
      if (X >= width) q = 1;
      lay(q, out);
      return q;
    },
  };
}

export function transitionLayer(layer: HTMLElement) {
  let W = 0, H = 0, kind: Kind | '' = '';
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let parts: any = null;
  let gl: ReturnType<typeof stage> | false | null = null;
  const el = (cls: string, parent: HTMLElement) => { const d = document.createElement('div'); d.className = cls; parent.appendChild(d); return d; };

  /* Where the leading edge is at time T. */
  function lead(k: Kind, T: number, span: number) {
    const t = TIME[k];
    if (k === 'curtains') return T < t[0] ? -24 + (span + 24) * CLOSE(T / t[0]) : T < t[0] + t[1] ? span : span - (span + 24) * PART((T - t[0] - t[1]) / t[2]);
    return T < t[0] ? -24 + (span + 24) * BLOW(T / t[0]) : span - (span + 24) * PART((T - t[0]) / t[2]);
  }
  function rollers(T: number, t: number[], n: number, out: number[] | Float32Array) {
    const gap = 80, down = t[0] - gap * (n - 1), up = t[2] - gap * (n - 1);
    for (let i = 0; i < n; i++) {
      let y: number;
      if (T < t[0] + t[1]) {
        const tau = T - i * gap;
        y = H * LAND(tau / down);
        if (tau > down) y -= 5 * Math.sin(Math.PI * Math.min(1, (tau - down) / 160)) * (1 - Math.min(1, (tau - down) / 160));
      } else y = H * (1 - LIFT((T - t[0] - t[1] - i * gap) / up));
      out[i] = y;
    }
  }

  /* ---- the shader ---- */
  function stage() {
    const c = document.createElement('canvas');
    const g = c.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' });
    if (!g) return null;
    /* Where the browser compiles in the background (KHR_parallel_shader_compile), nothing here waits for the
       compile: the program is checked once it has finished, and until then the CSS strips draw (part 5). */
    const ext = g.getExtension('KHR_parallel_shader_compile') as { COMPLETION_STATUS_KHR: number } | null;
    const sh = (type: number, src: string) => { const s = g.createShader(type)!; g.shaderSource(s, src); g.compileShader(s); return s; };
    const vs = sh(g.VERTEX_SHADER, '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.0,1.0);}'), fs = sh(g.FRAGMENT_SHADER, FRAG);
    const prog = g.createProgram()!;
    g.attachShader(prog, vs); g.attachShader(prog, fs); g.linkProgram(prog);
    const U: Record<string, WebGLUniformLocation | null> = {};
    let dead = false, linked = false, broken = false;
    const finish = () => {
      if (!g.getProgramParameter(prog, g.LINK_STATUS)) {
        console.warn('transition shader', g.getShaderInfoLog(vs) || g.getShaderInfoLog(fs) || g.getProgramInfoLog(prog));
        broken = true; return;
      }
      g.useProgram(prog);
      const buf = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, buf); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
      const loc = g.getAttribLocation(prog, 'a'); g.enableVertexAttribArray(loc); g.vertexAttribPointer(loc, 2, g.FLOAT, false, 0, 0);
      ['uRes', 'uPx', 'uKind', 'uN', 'uTop', 'uBot', 'uFull', 'uY', 'uGlow', 'uShade', 'uCloth', 'uMetal'].forEach((n) => { U[n] = g.getUniformLocation(prog, n); });
      linked = true;
    };
    if (!ext) { finish(); if (broken) return null; }
    c.className = 'pt-gl';
    c.addEventListener('webglcontextlost', (e) => { e.preventDefault(); dead = true; });
    return {
      canvas: c, g, U, px: 1,
      /** Ready to draw: linked (checked without waiting once a background compile has finished) and not lost. */
      ok: () => {
        if (!linked && !broken && ext && g.getProgramParameter(prog, ext.COMPLETION_STATUS_KHR)) finish();
        return linked && !dead && !g.isContextLost();
      },
      size() {
        let px = Math.min(window.devicePixelRatio || 1, 2);
        if (W * H * px * px > 3.4e6) px = Math.sqrt(3.4e6 / (W * H));
        this.px = px; c.width = Math.round(W * px); c.height = Math.round(H * px); g.viewport(0, 0, c.width, c.height);
        g.uniform2f(U.uRes, c.width, c.height); g.uniform1f(U.uPx, c.width / W);
      },
      clear() { g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); },
    };
  }
  /* Compile ahead of the first click (on idle, or when the pointer first comes near a link), so nothing waits for it.
     Never during a click: a transition that starts before this has run uses the CSS strips, and compiles after. */
  function warm() { if (gl === null) gl = stage() || false; }
  const warmLater = () => ('requestIdleCallback' in window ? requestIdleCallback(warm, { timeout: 3000 }) : setTimeout(warm, 1500));

  const GL = {
    build() {
      const s = gl as NonNullable<ReturnType<typeof stage>>, g = s.g, U = s.U, half = W / 2 + 6, k = kind as Kind;
      const p: any = { top: new Float32Array(40), bot: new Float32Array(40), full: new Float32Array(40), y: new Float32Array(3), tmp: [] };
      layer.appendChild(s.canvas); s.size();
      g.uniform1i(U.uKind, KINDS[k]); g.uniform3fv(U.uCloth, CLOTH[k]); g.uniform3fv(U.uMetal, METAL[k] || [0, 0, 0]); g.uniform1f(U.uGlow, 0); g.uniform1f(U.uShade, 1);
      if (k === 'curtains') {
        const n = clamp(Math.round(half / 84), 4, 11), a = hanging(half, n, W < 600 ? 7 : 9, 3.1, false), b = hanging(half, n, W < 600 ? 7 : 9, 17.7, false);
        for (let i = 0; i < n; i++) { p.full[i] = a.full[i]; p.full[20 + i] = b.full[n - 1 - i]; }
        p.a = a; p.b = b; p.n = n;
      } else if (k === 'sheer') {
        const n = clamp(Math.round(W / 88), 5, 18), b = hanging(W + 2, n, W < 600 ? 8 : 10, 5.3, false), a = hanging(W + 2, n, W < 600 ? 8 : 10, 5.3, true);
        for (let i = 0; i < n; i++) p.full[i] = b.full[i];
        p.inn = a; p.out = b; p.n = n; p.blur = layer.insertBefore(el('pt-veil-blur', layer), s.canvas);
      } else p.n = k === 'house' ? 1 : W < 600 ? 2 : 3;
      g.uniform1i(U.uN, p.n); g.uniform1fv(U.uFull, p.full);
      return p;
    },
    /* fold edges across the screen, left to right, for a panel hung from the left or from the right */
    edges(h: Hanging, X: number, fromRight: boolean, out: Float32Array, at: number) {
      const t = parts.tmp, n = h.n;
      h.at(X, t);
      for (let i = 0; i <= n; i++) out[at + i] = fromRight ? W - t[n - i] : t[i];
    },
    draw(T: number, t: number[]) {
      const s = gl as NonNullable<ReturnType<typeof stage>>, g = s.g, U = s.U, p = parts, half = W / 2 + 6, n = p.n, k = kind as Kind;
      const lag = TRAIL[k] || 0, Tb = Math.max(0, T - lag);
      if (k === 'curtains') {
        this.edges(p.a, lead(k, T, half), false, p.top, 0); this.edges(p.b, lead(k, T, half), true, p.top, 20);
        this.edges(p.a, lead(k, Tb, half), false, p.bot, 0); this.edges(p.b, lead(k, Tb, half), true, p.bot, 20);
        g.uniform1f(U.uShade, ss(-24, 30, lead(k, T, half)));
      } else if (k === 'sheer') {
        /* it arrives hung from the right and leaves gathered to the left; the folds keep their places across the screen */
        this.edges(T < t[0] ? p.inn : p.out, lead(k, T, W + 2), T < t[0], p.top, 0);
        this.edges(Tb < t[0] ? p.inn : p.out, lead(k, Tb, W + 2), Tb < t[0], p.bot, 0);
        g.uniform1f(U.uGlow, ss(t[0] - 240, t[0] - 20, T) * (1 - ss(t[0] + 60, t[0] + 320, T)));
        g.uniform1f(U.uShade, ss(-24, 30, lead(k, T, W + 2)));
        /* the page behind the sheer goes soft; the blurred area follows the cloth, hem included */
        const pts: string[] = [];
        for (let i = 0; i <= 8; i++) pts.push(`${(p.top[0] + (p.bot[0] - p.top[0]) * Math.pow(i / 8, 1.5)).toFixed(1)}px ${i * 12.5}%`);
        for (let i = 8; i >= 0; i--) pts.push(`${(p.top[n] + (p.bot[n] - p.top[n]) * Math.pow(i / 8, 1.5)).toFixed(1)}px ${i * 12.5}%`);
        p.blur.style.clipPath = `polygon(${pts.join(',')})`;
      } else rollers(T, t, n, p.y);
      g.uniform1fv(U.uTop, p.top); g.uniform1fv(U.uBot, p.bot); g.uniform1fv(U.uY, p.y);
      g.drawArrays(g.TRIANGLES, 0, 3);
    },
  };

  /* ---- the same cloth as CSS strips, for browsers without WebGL 2 ---- */
  function strips(parent: HTMLElement, cls: string, width: number, n: number, pitch: number, lap: number) {
    const h = hanging(width, n, pitch, n * 4.1, false), list: { el: HTMLElement; deep: HTMLElement; d: number }[] = [], edges: number[] = [];
    for (let i = 0; i < n; i++) { const s = el(cls, parent); s.style.width = `${h.full[i] + lap}px`; list.push({ el: s, deep: el(`${cls}__deep`, s), d: 0.04 + 0.2 * ((i * 0.618) % 1) }); }
    const shade = el(`${cls}-shade`, parent);
    return (X: number) => {
      const q = h.at(X, edges);
      for (let i = 0; i < n; i++) {
        const e = clamp((edges[i + 1] - edges[i] - pitch) / (h.full[i] - pitch), 0, 1);
        list[i].el.style.transform = `translate3d(${edges[i].toFixed(2)}px,0,0) scaleX(${((edges[i + 1] - edges[i] + lap) / (h.full[i] + lap)).toFixed(4)})`;
        list[i].deep.style.opacity = (1 - e * (1 - list[i].d)).toFixed(3);
      }
      shade.style.transform = `translate3d(${edges[n].toFixed(2)}px,0,0)`;
      shade.style.opacity = (ss(0, 0.12, q) * (1 - ss(0.86, 1, q))).toFixed(3);
      return edges[n];
    };
  }
  const DOM = {
    build() {
      const half = W / 2 + 6, list: HTMLElement[] = [];
      if (kind === 'curtains') { const n = clamp(Math.round(half / 80), 4, 11); return { l: strips(el('pt-cur', layer), 'pt-fold', half, n, W < 600 ? 7 : 9, 1), r: strips(el('pt-cur pt-cur--r', layer), 'pt-fold', half, n, W < 600 ? 7 : 9, 1) }; }
      if (kind === 'sheer') { const p: any = { blur: el('pt-veil-blur', layer), wrap: el('pt-veil-wrap', layer) }; p.c = strips(p.wrap, 'pt-veil', W + 2, clamp(Math.round(W / 84), 5, 18), W < 600 ? 8 : 10, 0); p.glow = el('pt-veil-glow', layer); return p; }
      if (kind === 'house') { const p = el('pt-house', layer); el('pt-house__shade', p); el('pt-house__cord', p); return { list: [p], y: [] }; }
      const n = W < 600 ? 2 : 3;
      for (let i = 0; i < n; i++) { const p = el('pt-roll', layer); p.style.left = `${(i * W) / n}px`; p.style.width = `${W / n + (i < n - 1 ? 1 : 0)}px`; el('pt-roll__bar', p); el('pt-roll__shade', p); list.push(p); }
      return { list, y: [] };
    },
    draw(T: number, t: number[]) {
      const p = parts, half = W / 2 + 6, k = kind as Kind;
      if (k === 'curtains') { const x = lead(k, T, half); p.l(x); p.r(x); return; }
      if (k === 'sheer') {
        const x = p.c(lead(k, T, W + 2));
        p.wrap.style.transform = T < t[0] ? 'scaleX(-1)' : 'none';
        p.blur.style.clipPath = T < t[0] ? `inset(0 0 0 ${Math.max(0, W - x).toFixed(1)}px)` : `inset(0 ${Math.max(0, W - x).toFixed(1)}px 0 0)`;
        p.glow.style.opacity = (ss(t[0] - 240, t[0] - 20, T) * (1 - ss(t[0] + 40, t[0] + 300, T))).toFixed(3);
        return;
      }
      rollers(T, t, p.list.length, p.y);
      for (let i = 0; i < p.list.length; i++) p.list[i].style.transform = `translate3d(0,${(p.y[i] - H).toFixed(2)}px,0)`;
    },
  };
  let via: typeof GL | typeof DOM | null = null;

  return {
    warm,
    shader: () => !!(gl && gl.ok()),
    time: (k: Kind) => { const t = TIME[k]; return { total: t[0] + t[1] + t[2], swap: t[0] + t[1] / 2 }; },
    open(k: Kind) {
      layer.textContent = ''; kind = k; W = layer.clientWidth; H = layer.clientHeight;
      via = gl && gl.ok() && !layer.hasAttribute('data-plain') ? GL : DOM;
      layer.setAttribute('data-kind', k); layer.classList.add('is-on'); parts = via.build();
    },
    draw(T: number) { const t = TIME[kind as Kind]; via!.draw(clamp(T, 0, t[0] + t[1] + t[2]), t); },
    close() {
      layer.classList.remove('is-on'); if (via === GL && gl) gl.clear(); layer.textContent = ''; parts = null; kind = '';
      if (gl === null) warmLater();
    },
  };
}

export type TransitionLayer = ReturnType<typeof transitionLayer>;
