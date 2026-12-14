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
 * - Two more control keys (part 5, the performance pass). `draft: true` draws at a reduced resolution
 *   (DRAFT, 65%; or `draft: n` for step n of STEPS) while a scene's opening motion plays; when it ends the
 *   resolution steps back up by the same amount (to full, unless the frame rate had already pushed it lower). `rest: true` stops the loop
 *   after that frame, leaving it on the canvas, until wake() is called (or the size changes); that last frame is
 *   always drawn at full resolution.
 * - No layout reads while drawing: the canvas size comes from the ResizeObserver.
 * - Where the browser compiles shaders in the background (KHR_parallel_shader_compile), the first frame
 *   waits for that instead of blocking the page while the shader compiles.
 * - Under reduced motion time stands still and it draws only when the uniforms or the size change.
 * - onReady fires after the first frame is on the canvas; onFail when WebGL2 is missing, the shader does
 *   not compile, or drawing throws. The caller keeps its still picture in both of those cases.
 */
import COMMON from '../shaders/common.glsl?raw';

export type UniformValue = number | string | readonly number[];
/** Uniform values by name, plus control keys that are never sent to the shader: `fast` (every frame rather than
 *  ~33 a second), `draft` (reduced resolution while the opening motion plays) and `rest` (stop until woken). */
export type Uniforms = Record<string, UniformValue | boolean | undefined> & { fast?: boolean; draft?: boolean | number; rest?: boolean };
const CONTROL = new Set(['fast', 'draft', 'rest']);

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
/** The step a scene's opening motion is drawn at when it asks for `draft` (65%). */
const DRAFT = 2;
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
  // the canvas size in CSS pixels, from the ResizeObserver (never read while drawing)
  let cw = 0, ch = 0;
  // a scene's opening motion at reduced resolution; resting: the loop is stopped until wake()
  let drafting = 0, resting = false;
  // frames to skip before a change of resolution (the step up after a draft, or an adaptive step), so the GPU has
  // caught up and resizing the canvas does not wait for it (it blocked for about 60 ms on a GPU-bound hero)
  let calm = 0;
  // a program still compiling in the background (KHR_parallel_shader_compile)
  let pending: { prog: WebGLProgram; ext: { COMPLETION_STATUS_KHR: number } } | null = null;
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
    const part = (kind: number, src: string, later: boolean) => {
      const s = gl!.createShader(kind)!;
      gl!.shaderSource(s, src);
      gl!.compileShader(s);
      // compiling in the background: a compile error shows up as a link failure in finish()
      if (!later && !gl!.getShaderParameter(s, gl!.COMPILE_STATUS) && !gl!.isContextLost()) throw new Error(gl!.getShaderInfoLog(s) || 'compile failed');
      return s;
    };
    try {
      // with background compiling, checking the result now would wait for it: link, and look again each frame
      const ext = gl.getExtension('KHR_parallel_shader_compile') as { COMPLETION_STATUS_KHR: number } | null;
      const prog = gl.createProgram()!;
      gl.attachShader(prog, part(gl.VERTEX_SHADER, VERT, !!ext));
      gl.attachShader(prog, part(gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float;\nout vec4 outColor;\n' + o.frag.replace('//COMMON', COMMON), !!ext));
      gl.linkProgram(prog);
      pending = { prog, ext: ext ?? { COMPLETION_STATUS_KHR: 0 } };
      if (!ext) return finish();
    } catch (e) {
      fail(String(e));
      return false;
    }
    return true;
  }

  /* The program has linked: check it, use it and find its uniforms. */
  function finish(): boolean {
    const { prog } = pending!;
    pending = null;
    try {
      if (!gl!.getProgramParameter(prog, gl!.LINK_STATUS) && !gl!.isContextLost()) throw new Error(gl!.getProgramInfoLog(prog) || 'link failed');
      gl!.useProgram(prog);
      loc.clear();
      const n = gl!.getProgramParameter(prog, gl!.ACTIVE_UNIFORMS) as number;
      for (let i = 0; i < n; i++) {
        const name = gl!.getActiveUniform(prog, i)!.name;
        loc.set(name, gl!.getUniformLocation(prog, name));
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
    if (!cw || !ch) return;
    const u = o.uniforms();
    brisk = !!u.fast; // a scene that is playing a motion asks for every frame; at rest it idles at ~33 a second
    draft(still || !u.draft ? 0 : u.draft === true ? DRAFT : Math.min(STEPS.length - 1, Math.max(1, Math.round(u.draft))));
    if (calm) return; // the draft has just ended: the step up waits a couple of frames (see tick)
    // about to rest below full resolution (the frame rate pushed it down while moving): the frame left on screen is
    // drawn at full resolution, after the usual pause for the GPU
    if (u.rest && !u.fast && !still && level > 0) {
      level = 0; calm = 2; ticks = 0; windowStart = now; hold = now + wait; dirty = true;
      return;
    }
    const s = STEPS[level] * Math.min(devicePixelRatio || 1, MAX_DPR, Math.sqrt(MAX_PIXELS / (cw * ch)));
    const w = Math.max(2, Math.round(cw * s)), h = Math.max(2, Math.round(ch * s));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; dirty = true; }
    if (still) {
      const text = JSON.stringify(u);
      if (!dirty && text === before) return;
      before = text;
    }
    dirty = false;
    gl.viewport(0, 0, w, h);
    for (const k in u) if (!CONTROL.has(k)) put(k, u[k]);
    put('uTime', time);
    put('uResolution', [w, h]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    drawn++;
    // nothing is moving and the scene does not want its ambient motion: keep this frame and stop
    if (u.rest && !u.fast && !still) { resting = true; stop(); }
    if (!ready) {
      ready = true;
      // the frame reaches the screen with the next composite
      requestAnimationFrame(() => o.onReady?.());
    }
  }

  /* The opening motion starts at the draft step and, once it has played, steps back up by as much. */
  function draft(step: number) {
    if (step === drafting || (step && drafting)) return;
    if (step && drawn) return; // only an opening motion, from the first frame
    const was = drafting;
    drafting = step;
    if (!step) calm = 2;
    level = step ? Math.max(level, step) : Math.max(0, level - was);
    ticks = 0; windowStart = performance.now(); hold = windowStart + wait; dirty = true;
  }

  /* Every 2 seconds: step the resolution down if frames are being missed, back up if they are not. */
  function tune(now: number) {
    const fps = (ticks * 1000) / (now - windowStart);
    if (!reduce.matches) {
      if (fps < SLOW_FPS && level < STEPS.length - 1) {
        if (steppedUp && now - steppedUp < 8000) wait = Math.min(wait * 2, 64000);
        level++; steppedUp = 0; hold = now + wait; dirty = true; calm = 2;
      } else if (fps >= FAST_FPS && level > 0 && now > hold && !drafting) {
        level--; steppedUp = now; hold = now + wait; dirty = true; calm = 2;
      } else if (!level && steppedUp && now - steppedUp > 30000) {
        steppedUp = 0; wait = 4000;
      }
    }
    ticks = 0; windowStart = now;
  }

  function tick(now: number) {
    raf = requestAnimationFrame(tick);
    if (pending) {
      // still compiling in the background: look again next frame
      if (!gl || gl.isContextLost() || !gl.getProgramParameter(pending.prog, pending.ext.COMPLETION_STATUS_KHR)) return;
      if (!finish()) return;
      last = now - MIN_FRAME_MS; windowStart = now; // draw the first frame now
    }
    ticks++;
    if (now - windowStart >= WINDOW_MS) tune(now);
    if (now - last < (brisk ? FAST_FRAME_MS : MIN_FRAME_MS)) return;
    if (calm) { calm--; return; } // the cloth has landed and holds still: let the GPU finish before the step up
    try { draw(now); } catch (e) { fail(String(e)); }
  }

  function start() {
    if (raf || dead || !shown || document.hidden || resting) return;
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
  const resized = new ResizeObserver((es) => {
    const box = es[es.length - 1].contentRect;
    cw = Math.round(box.width); ch = Math.round(box.height); dirty = true; // rounded like clientWidth
    wake();
  });
  resized.observe(canvas);
  const onVisible = () => { if (document.hidden) stop(); else start(); };
  document.addEventListener('visibilitychange', onVisible);
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); stop(); });
  canvas.addEventListener('webglcontextrestored', () => { gl = null; start(); });

  /** Start drawing again after a rest. */
  function wake() {
    if (!resting) return;
    resting = false;
    start();
  }

  return {
    /** Ask for a redraw (under reduced motion only changed uniforms draw on their own). */
    invalidate() { dirty = true; },
    /** After `rest`: something is about to move (pointer, button, resize). */
    wake,
    /** For the frame-rate report: frames drawn, current resolution step. */
    get stats() { return { drawn, level, scale: STEPS[level], width: canvas.width, height: canvas.height, resting, drafting: drafting ? STEPS[drafting] : null }; },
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
