/**
 * Recent installs: a curved wall of photos seen from inside a ring. Ported from reference/js/ring.js.
 *
 * 6 photos repeated to 18 slots, each photo cut into vertical slices bent round a cylinder.
 * It drifts at 0.09 slots per second, stops while held and resumes 2.2 s after the last touch.
 * Drag follows the pointer one to one, carries momentum and settles on the nearest photo. Also: arrow
 * buttons, left and right keys, sideways wheel, click a side photo to centre it. Vertical swipes still
 * scroll the page (touch-action: pan-y). The caption and "n of 6" follow the centre photo.
 *
 * The slices are rendered by React (so the server sends them); the motion itself writes styles
 * directly each frame, as the reference does, to stay smooth.
 */
import { useEffect, useMemo, useRef, useState } from 'react';

export interface RingPhoto { src: string; iw: number; ih: number; px: number; py: number; title: string; text: string }
interface Config { w: number; h: number; gap: number; cut: number; p: number; reps: number; k: number; drift: number; idle: number }

const DESKTOP: Config = { w: 340, h: 425, gap: 28, cut: 70, p: 1600, reps: 3, k: 9, drift: 0.09, idle: 2200 };
/* Phones: a deeper curve than the reference (Mohammad's change; the reference used 18 slots, 6 slices and
   perspective 1000, which read as flat on a phone). 12 slots turn each photo 30 degrees instead of 20, the
   closer camera makes the sides wrap round, and 9 slices keep the bend smooth. */
const PHONE: Config = { ...DESKTOP, w: 220, h: 275, gap: 20, p: 380, reps: 2, k: 9 };
const PHONE_QUERY = '(max-width: 767.98px)';

interface Props {
  photos: RingPhoto[];
  label: string;
  prevLabel: string;
  nextLabel: string;
}

function geometry(c: Config, photos: RingPhoto[]) {
  const N = photos.length, S = N * c.reps, th = 360 / S, pitch = c.w + c.gap, K = c.k;
  const R = (pitch * S) / (2 * Math.PI), span = (th * c.w) / pitch, step = span / K;
  const sw = 2 * R * Math.tan((step * Math.PI) / 360);
  const slices: { i: number; j: number; style: React.CSSProperties }[] = [];
  for (let i = 0; i < S; i++) {
    const ph = photos[i % N];
    const sc = Math.max(c.w / ph.iw, c.h / ph.ih), bw = ph.iw * sc, bh = ph.ih * sc;
    const fromFront = ((((i + S / 2) % S) + S) % S) - S / 2;
    const hidden = Math.abs(fromFront * th) > c.cut;
    for (let j = 0; j < K; j++) {
      const ang = i * th + (j - (K - 1) / 2) * step;
      slices.push({
        i, j,
        style: {
          width: `${(sw + 1).toFixed(2)}px`,
          marginLeft: `${(-(sw + 1) / 2).toFixed(2)}px`,
          backgroundImage: `url("${ph.src}")`,
          backgroundSize: `${bw.toFixed(1)}px ${bh.toFixed(1)}px`,
          backgroundPosition: `${(-(bw - c.w) * ph.px - (j * c.w) / K).toFixed(1)}px ${(-(bh - c.h) * ph.py).toFixed(1)}px`,
          transform: `rotateY(${(-ang).toFixed(3)}deg) translateZ(${(-R).toFixed(1)}px)`,
          visibility: hidden ? 'hidden' : 'visible',
        },
      });
    }
  }
  return { N, S, th, pitch, K, R, slices };
}

const Arrow = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M2.5 8h11M9 3.5 13.5 8 9 12.5" /></svg>
);

export default function InstallsRing({ photos, label, prevLabel, nextLabel }: Props) {
  const [cfg, setCfg] = useState<Config>(DESKTOP);
  const [front, setFront] = useState(0);
  const [ready, setReady] = useState(false);
  /* Spoken only after the visitor moves the ring, never while it drifts on its own */
  const [announce, setAnnounce] = useState('');
  const userMove = useRef(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const goRef = useRef<(k: number) => void>(() => {});
  const g = useMemo(() => geometry(cfg, photos), [cfg, photos]);

  /* Pick the phone or desktop ring */
  useEffect(() => {
    const mq = matchMedia(PHONE_QUERY);
    const pick = () => setCfg(mq.matches ? PHONE : DESKTOP);
    pick();
    setReady(true);
    mq.addEventListener('change', pick);
    /* Classes on the stage (is-armed, is-in, is-drag) are set directly, never through React, so a
       re-render cannot wipe them. is-armed lets the CSS hide the ring until it is reached. */
    stageRef.current?.classList.add('is-armed');
    return () => mq.removeEventListener('change', pick);
  }, []);

  /* The motion */
  useEffect(() => {
    const st = stageRef.current, ring = ringRef.current;
    if (!ready || !st || !ring) return;
    const { N, S, th, pitch, K, R } = g;
    const c = cfg;
    const els = Array.from(ring.querySelectorAll<HTMLElement>('.rc__s'));
    const groups = Array.from({ length: S }, (_, i) => ({ els: els.slice(i * K, i * K + K), hidden: null as boolean | null }));
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const entered0 = st.classList.contains('is-in');
    /* If the ring was rebuilt (phone and desktop sizes) after it had already been reached, keep drifting */
    let pos = 0, target = 0, raf = 0, last = 0, drift = entered0 && !still && c.drift > 0, entered = entered0, visible = false;
    let frontIdx: number | null = null, wheelT = 0, idleT = 0;
    let drag: { x: number; p: number; moved: number; lx: number; lt: number; v: number } | null = null;

    const wrap = (d: number) => (((d + S / 2) % S) + S) % S - S / 2;
    function draw() {
      ring!.style.transform = `translateZ(${R.toFixed(1)}px) rotateY(${(pos * th).toFixed(3)}deg)`;
      for (let i = 0; i < S; i++) {
        const hide = Math.abs(wrap(i - pos) * th) > c.cut, gr = groups[i];
        if (gr.hidden !== hide) { gr.hidden = hide; for (const el of gr.els) el.style.visibility = hide ? 'hidden' : 'visible'; }
      }
      const f = Math.round(pos);
      if (f !== frontIdx) {
        frontIdx = f;
        const k = ((f % N) + N) % N;
        setFront(k);
        if (userMove.current) setAnnounce(`${photos[k].title}, ${k + 1} of ${N}`);
      }
    }
    function tick(now: number) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (drift && !drag && visible) target += dt * c.drift;
      if (!drag) pos += (target - pos) * (still ? 1 : 1 - Math.exp(-dt / 0.17));
      draw();
      if (drag || (drift && visible) || Math.abs(target - pos) > 0.0006) raf = requestAnimationFrame(tick);
      else { pos = target; draw(); raf = 0; }
    }
    function kick() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } }
    /* Any manual move pauses the drift; it picks up again once the ring has been left alone */
    function touch() {
      drift = false; clearTimeout(idleT); userMove.current = true;
      if (!still && c.drift > 0) idleT = window.setTimeout(() => { if (!drag) { drift = true; userMove.current = false; kick(); } else touch(); }, c.idle);
    }
    function go(k: number) { touch(); target = Math.round(target) + k; kick(); }
    goRef.current = go;

    const onDown = (e: PointerEvent) => {
      if (e.button) return;
      touch();
      drag = { x: e.clientX, p: pos, moved: 0, lx: e.clientX, lt: performance.now(), v: 0 };
      try { st.setPointerCapture(e.pointerId); } catch { /* not capturable */ }
      st.classList.add('is-drag'); kick();
    };
    const onMove = (e: PointerEvent) => {
      if (!drag) return;
      const dx = e.clientX - drag.x, now = performance.now(), dt = Math.max(1, now - drag.lt);
      drag.moved = Math.max(drag.moved, Math.abs(dx));
      drag.v = drag.v * 0.6 + ((-(e.clientX - drag.lx) / pitch / dt) * 1000) * 0.4;
      drag.lx = e.clientX; drag.lt = now;
      pos = target = drag.p - dx / pitch;
    };
    const end = (e: PointerEvent, cancelled: boolean) => {
      if (!drag) return;
      const d = drag; drag = null; st.classList.remove('is-drag'); touch();
      if (!cancelled && d.moved < 6) {
        const hit = document.elementFromPoint(e.clientX, e.clientY);
        const s = hit instanceof Element ? hit.closest<HTMLElement>('.rc__s') : null;
        target = Math.round(pos) + (s ? wrap(Number(s.dataset.i) - Math.round(pos)) : 0);
      } else {
        const idle = performance.now() - d.lt > 90;
        target = Math.round(pos + (idle ? 0 : Math.max(-2.5, Math.min(2.5, d.v * 0.22))));
      }
      kick();
    };
    const onUp = (e: PointerEvent) => end(e, false);
    const onCancel = (e: PointerEvent) => end(e, true);
    const onDragStart = (e: Event) => e.preventDefault();
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault(); touch();
      target += e.deltaX / pitch; kick();
      clearTimeout(wheelT); wheelT = window.setTimeout(() => { target = Math.round(target); kick(); }, 140);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
    };

    /* Fades in once reached (72% of the viewport), then drifts while on screen */
    let queued = false;
    function check() {
      queued = false;
      const r = st!.getBoundingClientRect();
      visible = r.bottom > 0 && r.top < innerHeight;
      if (!entered && r.top < innerHeight * 0.72) {
        entered = true; st!.classList.add('is-in');
        if (!still) { pos = target - 1.5; drift = c.drift > 0; }
      }
      if (visible) kick();
    }
    const ask = () => { if (!queued) { queued = true; requestAnimationFrame(check); } };

    st.addEventListener('pointerdown', onDown);
    st.addEventListener('pointermove', onMove);
    st.addEventListener('pointerup', onUp);
    st.addEventListener('pointercancel', onCancel);
    st.addEventListener('dragstart', onDragStart);
    st.addEventListener('wheel', onWheel, { passive: false });
    st.addEventListener('keydown', onKey);
    addEventListener('scroll', ask, { passive: true });
    addEventListener('resize', ask);
    groups.forEach((gr) => (gr.hidden = null));
    draw();
    check();

    return () => {
      cancelAnimationFrame(raf); clearTimeout(idleT); clearTimeout(wheelT);
      st.removeEventListener('pointerdown', onDown);
      st.removeEventListener('pointermove', onMove);
      st.removeEventListener('pointerup', onUp);
      st.removeEventListener('pointercancel', onCancel);
      st.removeEventListener('dragstart', onDragStart);
      st.removeEventListener('wheel', onWheel);
      st.removeEventListener('keydown', onKey);
      removeEventListener('scroll', ask);
      removeEventListener('resize', ask);
    };
  }, [g, cfg, ready]);

  return (
    <>
      <div
        ref={stageRef}
        className="rc"
        tabIndex={0}
        role="group"
        aria-roledescription="carousel"
        aria-label={label}
      >
        <div className="rc__ring" ref={ringRef} style={{ transform: `translateZ(${g.R.toFixed(1)}px) rotateY(0deg)` }}>
          {g.slices.map((s) => <div key={`${cfg.k}-${s.i}-${s.j}`} className="rc__s" data-i={s.i} style={s.style} />)}
        </div>
        <div className="rc__fog" style={{ '--fog': '6%' } as React.CSSProperties} />
      </div>
      <div className="jf-wrap">
        <div className="rc-foot">
          <div className="rc-foot__row">
            <button type="button" className="jf-btn jf-btn--secondary rc__btn rc__btn--prev" aria-label={prevLabel} onClick={() => goRef.current(-1)}><Arrow /></button>
            <div className="rc__caps">
              {photos.map((p, i) => (
                <div key={p.src} className={`rc__cap${i === front ? ' is-on' : ''}`} aria-hidden={i === front ? 'false' : 'true'}>
                  <b>{p.title}</b><span>{p.text}</span>
                </div>
              ))}
            </div>
            <button type="button" className="jf-btn jf-btn--secondary rc__btn rc__btn--next" aria-label={nextLabel} onClick={() => goRef.current(1)}><Arrow /></button>
          </div>
          <p className="sr-only" aria-live="polite">{announce}</p>
          <p className="rc__count"><span className="rc__n">{front + 1}</span>{` of ${photos.length}`}</p>
        </div>
      </div>
    </>
  );
}
