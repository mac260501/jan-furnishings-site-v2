/**
 * The floating island: a pill fixed at the bottom centre. Ported from reference/js/island.js.
 *
 * Hidden until 240px of scroll, and hidden again once the booking section is within 140px of the bottom
 * of the viewport. Dark on paper sections, light over charcoal sections. Opens on hover (160 ms delay) or
 * tap into a day picker: tomorrow, the next two days, Later. Picking a day closes it to "Book Tue 1 Dec".
 * The arrow, and Later, scroll to the booking form; the picked day arrives already selected there
 * (shared through src/lib/visit-day.ts), and Later opens the form's calendar.
 *
 * The character is two eyes under a half-lowered blind. Eyes follow the pointer (3.5px sideways, 2.5px up
 * and down at most), blink every 2.4 to 6 s, and every 9 to 14 s the blind drops and lifts. It smiles for
 * 1.3 s when a day is picked. Under reduced motion there are no timers.
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { fromIso, getDay, onDay, openCalendar, setDay, toIso } from '../../lib/visit-day';

interface Copy {
  regionLabel: string; pill: string; open: string; question: string; questionNote: string;
  tomorrow: string; laterSmall: string; later: string; goLabel: string; leaving: string; leavingFor: string;
}

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const dayText = (d: Date) => `${DAY[d.getDay()]} ${d.getDate()} ${MON[d.getMonth()]}`;

export default function FloatingIsland({ copy, daysOff, bookHref }: { copy: Copy; daysOff: readonly number[]; bookHref: string }) {
  const [today, setToday] = useState<Date | null>(null);
  const [shown, setShown] = useState(false);
  const [focused, setFocused] = useState(false);
  const [open, setOpen] = useState(false);
  const [dark, setDark] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [blink, setBlink] = useState(false);
  const [hide, setHide] = useState(false);
  const [happy, setHappy] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const mainRef = useRef<HTMLButtonElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const faceRef = useRef<HTMLSpanElement>(null);
  const live = useRef({ shown, open, busy });
  live.current = { shown, open, busy };
  const timers = useRef<number[]>([]);
  const still = useRef(false);

  const later = (fn: () => void, ms: number) => { const t = window.setTimeout(fn, ms); timers.current.push(t); return t; };
  const flash = (set: (v: boolean) => void, ms: number) => { set(true); later(() => set(false), ms); };

  /* Keyboard focus shows it even where scrolling would hide it, so it can always be reached and used */
  const visible = shown || focused;
  const state = !visible ? 'hidden' : open ? 'open' : 'pill';
  const pickedDate = picked ? fromIso(picked) : null;
  const label = busy ?? (open ? copy.open : pickedDate ? `Book ${dayText(pickedDate)}` : copy.pill);

  /* Fit the pill to its label, and replay the small pop when the label changes (on the same element) */
  const firstLabel = useRef(true);
  useLayoutEffect(() => {
    const fit = () => {
      const el = rootRef.current, lb = labelRef.current;
      if (el && lb) el.style.setProperty('--w', `${Math.ceil(6 + 42 + 12 + lb.offsetWidth + 16 + 42 + 6 + 2)}px`);
    };
    fit();
    document.fonts?.ready.then(fit);
    if (firstLabel.current) { firstLabel.current = false; return; }
    const lb = labelRef.current;
    if (lb && !still.current) { lb.classList.remove('is-pop'); void lb.offsetWidth; lb.classList.add('is-pop'); }
  }, [label]);

  useEffect(() => {
    still.current = matchMedia('(prefers-reduced-motion: reduce)').matches;
    setToday(new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()));
    setPicked(getDay());
    const offDay = onDay(setPicked);

    /* Shown and hidden by scroll; dark or light by the section behind it */
    let queued = false;
    const check = () => {
      queued = false;
      const stop = document.querySelector('[data-island-stop]');
      const want = window.scrollY > 240 && !(stop && stop.getBoundingClientRect().top < innerHeight - 140);
      const y = innerHeight - 52;
      let overDark = false;
      document.querySelectorAll('[data-island-dark]').forEach((el) => { const r = el.getBoundingClientRect(); if (r.top < y && r.bottom > y) overDark = true; });
      setDark(overDark);
      setShown(want);
      if (!want) setOpen(false);
    };
    const ask = () => { if (!queued) { queued = true; requestAnimationFrame(check); } };
    addEventListener('scroll', ask, { passive: true });
    addEventListener('resize', ask);
    check();

    /* Tap outside closes it */
    const outside = (e: PointerEvent) => { if (live.current.open && rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', outside);

    /* The eyes follow the pointer */
    let lookT = 0;
    const look = (e: PointerEvent) => {
      if (still.current || lookT) return;
      lookT = requestAnimationFrame(() => {
        lookT = 0;
        const face = faceRef.current;
        if (!face) return;
        const r = face.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
        const d = Math.sqrt(dx * dx + dy * dy) || 1, m = Math.min(1, d / 160);
        face.style.setProperty('--ex', `${((dx / d) * 3.5 * m).toFixed(2)}px`);
        face.style.setProperty('--ey', `${((dy / d) * 2.5 * m).toFixed(2)}px`);
      });
    };
    const rest = () => { faceRef.current?.style.setProperty('--ex', '0px'); faceRef.current?.style.setProperty('--ey', '0px'); };
    document.addEventListener('pointermove', look);
    document.documentElement.addEventListener('pointerleave', rest);

    /* It blinks, and now and then lowers its blind to ask for attention. No timers under reduced motion. */
    let blinkT = 0, nudgeT = 0;
    if (!still.current) {
      const blinkLoop = () => { blinkT = window.setTimeout(() => { if (live.current.shown) flash(setBlink, 130); blinkLoop(); }, 2400 + Math.random() * 3600); };
      const nudgeLoop = () => { nudgeT = window.setTimeout(() => { const s = live.current; if (s.shown && !s.open && !s.busy) flash(setHide, 950); nudgeLoop(); }, 9000 + Math.random() * 5000); };
      blinkLoop(); nudgeLoop();
    }

    return () => {
      offDay();
      removeEventListener('scroll', ask); removeEventListener('resize', ask);
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('pointermove', look);
      document.documentElement.removeEventListener('pointerleave', rest);
      clearTimeout(blinkT); clearTimeout(nudgeT);
      cancelAnimationFrame(lookT);
      timers.current.forEach(clearTimeout);
    };
  }, []);

  /* Hover opens after 160 ms and closes 420 ms after leaving (devices that can hover) */
  const openT = useRef(0), closeT = useRef(0);
  const canHover = () => matchMedia('(hover: hover)').matches;
  const onEnter = () => { if (!canHover()) return; clearTimeout(closeT.current); openT.current = window.setTimeout(() => { if (live.current.shown) setOpen(true); }, 160); };
  const onLeave = () => { if (!canHover()) return; clearTimeout(openT.current); closeT.current = window.setTimeout(() => setOpen(false), 420); };

  function pick(d: Date) {
    const iso = toIso(d);
    const next = picked === iso ? null : iso;
    setDay(next);
    setPicked(next);
    if (next) { flash(setHappy, 1300); later(() => setOpen(false), 380); }
  }

  /* The arrow and Later: go to the form, with the picked day already selected there */
  function leave(withCalendar: boolean) {
    setOpen(false);
    setBusy(pickedDate ? `${copy.leavingFor} ${dayText(pickedDate)}` : copy.leaving);
    flash(setHappy, 1500);
    later(() => setBusy(null), 1900);
    if (withCalendar) openCalendar();
    const card = document.querySelector<HTMLElement>('.bk-card') ?? document.querySelector<HTMLElement>(bookHref);
    if (!card) return;
    const top = card.getBoundingClientRect().top + window.scrollY - 88;
    window.scrollTo({ top, behavior: still.current ? 'auto' : 'smooth' });
    /* Move keyboard focus into the form without jumping the page */
    later(() => {
      const target = document.querySelector<HTMLElement>(withCalendar ? '.bk-d--later' : '.bk-d[aria-pressed="true"]') ?? document.querySelector<HTMLElement>('.bk-d');
      target?.focus({ preventScroll: true });
    }, still.current ? 0 : 700);
  }

  const near = today ? [1, 2, 3].map((k) => new Date(today.getFullYear(), today.getMonth(), today.getDate() + k)) : [];
  const cls = ['is', blink && 'is-blink', hide && 'is-hide', happy && 'is-happy'].filter(Boolean).join(' ');

  return (
    <div
      ref={rootRef}
      className={cls}
      data-state={state}
      data-theme={dark ? 'paper' : 'charcoal'}
      role="region"
      aria-label={copy.regionLabel}
      onFocus={() => setFocused(true)}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) { setFocused(false); setOpen(false); } }}
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
      onKeyDown={(e) => { if (e.key === 'Escape') { setOpen(false); mainRef.current?.focus(); } }}
    >
      <div className="is__panel">
        <p className="is__q">{copy.question}<span>{copy.questionNote}</span></p>
        <div className="is__days">
          {near.map((d, k) => (
            <button key={+d} type="button" className="is__day" aria-pressed={picked === toIso(d)} disabled={daysOff.includes(d.getDay())} onClick={() => pick(d)}>
              <small>{k === 0 ? copy.tomorrow : DAY[d.getDay()]}</small><b>{d.getDate()} {MON[d.getMonth()]}</b>
            </button>
          ))}
          {today && (
            <button type="button" className="is__day" onClick={() => leave(true)}><small>{copy.laterSmall}</small><b>{copy.later}</b></button>
          )}
        </div>
      </div>
      <div className="is__row">
        <button ref={mainRef} type="button" className="is__main" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          <span className="pk" aria-hidden="true" ref={faceRef}>
            <span className="pk__eyes"><i className="pk__eye" /><i className="pk__eye" /></span>
            <span className="pk__blind" />
          </span>
          <span ref={labelRef} className="is__label">{label}</span>
        </button>
        <a className="is__go" href={bookHref} aria-label={copy.goLabel} onClick={(e) => { e.preventDefault(); leave(false); }}>
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M2.5 8h11M9 3.5 13.5 8 9 12.5" /></svg>
        </a>
      </div>
    </div>
  );
}
