/**
 * A small WebGL2 runner for one full-screen fragment shader on one canvas. Written for this site (the
 * reference mockup's shader kit is not used); shared by the product styles pictures and, later, the heroes.
 *
 * - The shader gets uTime (seconds, starting at 12 like the reference) and uResolution (pixels), plus
 *   whatever the caller's uniforms() returns each frame. Numbers become floats, [x, y] vec2,
 *   [x, y, z] vec3, and '#RRGGBB' strings vec3 colours.
 * - Device pixel ratio is capped at 1.5, and the drawing buffer at about 2.1 million pixels.
 * - Adaptive resolution: the frame rate is measured every 2 seconds. When it drops below 45 the
 *   resolution steps down (to 80, 65, 50, then 40 per cent); when it holds at 57 or more it steps back up,
 *   waiting longer each time a step up has to be undone.
 * - It draws only while the canvas is on screen and the tab is visible, at most about 33 frames a
 *   second (like the reference), and stops the loop otherwise. While the scene is playing a motion it
 *   returns `fast: true` with its uniforms and gets every frame instead; `fast` is a control key, never
 *   sent to the shader.
 * - Under reduced motion time stands still and it draws only when the uniforms or the size change.
 * - onReady fires after the first frame is on the canvas; onFail when WebGL2 is missing, the shader does
 *   not compile, or drawing throws. The caller keeps its still picture in both of those cases.
 */
import COMMON from '../shaders/common.glsl?raw';

export type UniformValue = number | string | readonly number[];
/** Uniform values by name, plus `fast`: true while the scene is moving, for every frame rather than ~33 a second. */
export type Uniforms = Record<string, UniformValue | boolean | undefined> & { fast?: boolean };

export interface StageOptions {
  canvas: HTMLCanvasElement;
  /** The fragment shader source as written in src/shaders (with its //COMMON marker). */
  frag: string;
  uniforms: () => Uniforms;
  onReady?: () => void;
  onFail?: (why: string) => void;
}

const VERT = '#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID<<1&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}';
const MAX_DPR = 1.5;
const MAX_PIXELS = 2.1e6;
const MIN_FRAME_MS = 30;
/** While moving: every frame, but no more than about 80 a second on a high-refresh screen (as the reference). */
const FAST_FRAME_MS = 12;
const START_TIME = 12;
const STEPS = [1, 0.8, 0.65, 0.5, 0.4];
const WINDOW_MS = 2000;
const SLOW_FPS = 45;
const FAST_FPS = 57;

const reduce = matchMedia('(prefers-reduced-motion: reduce)');

function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export function shaderStage(o: StageOptions) {
  const { canvas } = o;
  let gl: WebGL2RenderingContext | null = null;
  const loc = new Map<string, WebGLUniformLocation | null>();
  let raf = 0, shown = false, dead = false, ready = false, dirty = true;
  let time = START_TIME, last = 0, drawn = 0, before = '', brisk = false;
  // adaptive resolution
  let level = 0, ticks = 0, windowStart = 0, hold = 0, wait = 4000, steppedUp = 0;

  function fail(why: string) {
    if (dead) return;
    dead = true;
    stop();
    o.onFail?.(why);
  }

  function compile(): boolean {
    gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'default' });
    if (!gl) { fail('no webgl2'); return false; }
    const part = (kind: number, src: string) => {
      const s = gl!.createShader(kind)!;
      gl!.shaderSource(s, src);
      gl!.compileShader(s);
      if (!gl!.getShaderParameter(s, gl!.COMPILE_STATUS) && !gl!.isContextLost()) throw new Error(gl!.getShaderInfoLog(s) || 'compile failed');
      return s;
    };
    try {
      const prog = gl.createProgram()!;
      gl.attachShader(prog, part(gl.VERTEX_SHADER, VERT));
      gl.attachShader(prog, part(gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float;\nout vec4 outColor;\n' + o.frag.replace('//COMMON', COMMON)));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(prog) || 'link failed');
      gl.useProgram(prog);
      loc.clear();
      const n = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS) as number;
      for (let i = 0; i < n; i++) {
        const name = gl.getActiveUniform(prog, i)!.name;
        loc.set(name, gl.getUniformLocation(prog, name));
      }
    } catch (e) {
      fail(String(e));
      return false;
    }
    dirty = true;
    return true;
  }

  function put(name: string, v: UniformValue | boolean | undefined) {
    const at = loc.get(name);
    if (!at || !gl || typeof v === 'boolean' || v === undefined) return;
    if (typeof v === 'number') gl.uniform1f(at, v);
    else if (typeof v === 'string') gl.uniform3fv(at, rgb(v));
    else if (v.length === 2) gl.uniform2fv(at, v);
    else if (v.length === 3) gl.uniform3fv(at, v);
  }

  function draw(now: number) {
    if (!gl || gl.isContextLost()) return;
    const still = reduce.matches;
    const dt = Math.min(0.2, (now - last) / 1000);
    last = now;
    if (!still) time += dt;
    const cw = canvas.clientWidth, ch = canvas.clientHeight;
    if (!cw || !ch) return;
    const s = STEPS[level] * Math.min(devicePixelRatio || 1, MAX_DPR, Math.sqrt(MAX_PIXELS / (cw * ch)));
    const w = Math.max(2, Math.round(cw * s)), h = Math.max(2, Math.round(ch * s));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; dirty = true; }
    const u = o.uniforms();
    brisk = !!u.fast; // a scene that is playing a motion asks for every frame; at rest it idles at ~33 a second
    if (still) {
      const text = JSON.stringify(u);
      if (!dirty && text === before) return;
      before = text;
    }
    dirty = false;
    gl.viewport(0, 0, w, h);
    for (const k in u) if (k !== 'fast') put(k, u[k]);
    put('uTime', time);
    put('uResolution', [w, h]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    drawn++;
    if (!ready) {
      ready = true;
      // the frame reaches the screen with the next composite
      requestAnimationFrame(() => o.onReady?.());
    }
  }

  /* Every 2 seconds: step the resolution down if frames are being missed, back up if they are not. */
  function tune(now: number) {
    const fps = (ticks * 1000) / (now - windowStart);
    if (!reduce.matches) {
      if (fps < SLOW_FPS && level < STEPS.length - 1) {
        if (steppedUp && now - steppedUp < 8000) wait = Math.min(wait * 2, 64000);
        level++; steppedUp = 0; hold = now + wait; dirty = true;
      } else if (fps >= FAST_FPS && level > 0 && now > hold) {
        level--; steppedUp = now; hold = now + wait; dirty = true;
      } else if (!level && steppedUp && now - steppedUp > 30000) {
        steppedUp = 0; wait = 4000;
      }
    }
    ticks = 0; windowStart = now;
  }

  function tick(now: number) {
    raf = requestAnimationFrame(tick);
    ticks++;
    if (now - windowStart >= WINDOW_MS) tune(now);
    if (now - last < (brisk ? FAST_FRAME_MS : MIN_FRAME_MS)) return;
    try { draw(now); } catch (e) { fail(String(e)); }
  }

  function start() {
    if (raf || dead || !shown || document.hidden) return;
    if (!gl && !compile()) return;
    last = windowStart = performance.now();
    ticks = 0;
    raf = requestAnimationFrame(tick);
  }
  function stop() { cancelAnimationFrame(raf); raf = 0; }

  const seen = new IntersectionObserver((es) => {
    shown = es[es.length - 1].isIntersecting;
    if (shown) start(); else stop();
  });
  seen.observe(canvas);
  const resized = new ResizeObserver(() => { dirty = true; });
  resized.observe(canvas);
  const onVisible = () => { if (document.hidden) stop(); else start(); };
  document.addEventListener('visibilitychange', onVisible);
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); stop(); });
  canvas.addEventListener('webglcontextrestored', () => { gl = null; start(); });

  return {
    /** Ask for a redraw (under reduced motion only changed uniforms draw on their own). */
    invalidate() { dirty = true; },
    /** For the frame-rate report: frames drawn, current resolution step. */
    get stats() { return { drawn, level, scale: STEPS[level], width: canvas.width, height: canvas.height }; },
    /** The page is leaving: stop drawing and release the WebGL context. */
    destroy() {
      dead = true;
      stop(); seen.disconnect(); resized.disconnect();
      document.removeEventListener('visibilitychange', onVisible);
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
      gl = null;
    },
  };
}
