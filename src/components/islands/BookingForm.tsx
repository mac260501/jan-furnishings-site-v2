/**
 * The booking form. Ported from the booking part of reference/js/sections.js.
 *
 * Step 1: the next seven days as buttons, plus "Later", which opens a month calendar (Monday first,
 * tomorrow up to three months ahead). Three times of day; tapping the selected one clears it.
 * Step 2: name and WhatsApp number, the only required fields (name at least 2 characters, number at
 * least 7 digits). Errors are inline, with an icon and a sentence.
 * One folded row holds the optional fields: products (chips, "Other" opens a text field), area, notes.
 * The button reads "Book a visit" until a day is picked, then "Book Tue 1 Dec, morning".
 * After sending, the card shows a thank-you and a summary. A picked day is a request, confirmed on
 * WhatsApp, never a booking. Everything leaves through submitBooking() in src/lib/booking.ts.
 *
 * Dates depend on the visitor's clock, so the day buttons and calendar fill in once the island runs;
 * the server renders empty placeholders of the same size so nothing shifts.
 */
import { useEffect, useRef, useState } from 'react';
import { submitBooking, type TimeOfDay } from '../../lib/booking';
import { fromIso, getDay, onDay, onOpenCalendar, setDay } from '../../lib/visit-day';

interface Copy {
  formLabel: string; step1: string; step1Tag: string; dayGroupLabel: string; timeGroupLabel: string;
  later: string; laterLabel: string; prevMonth: string; nextMonth: string; weekdays: readonly string[];
  nearDays: number; monthsAhead: number; slots: readonly { value: string; hours: string }[]; daysOff: readonly number[];
  pickNone: string; pickSome: { before: string; after: string }; step2: string;
  name: { label: string; placeholder: string; error: string; min: number };
  tel: { label: string; placeholder: string; error: string; minDigits: number };
  more: {
    button: string; optional: string; interest: string; chips: readonly string[]; otherPlaceholder: string; otherLabel: string;
    area: { label: string; placeholder: string }; notes: { label: string; placeholder: string };
  };
  send: string; fine: string; sendError: string;
  done: { thanks: string; back: string; rows: { when: string; interest: string; area: string; notes: string } };
}

const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const still = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const same = (a: Date | null, b: Date | null) => !!a && !!b && +a === +b;
const dayText = (d: Date) => `${DAY[d.getDay()]} ${d.getDate()} ${MON[d.getMonth()].slice(0, 3)}`;
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const Arrow = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M2.5 8h11M9 3.5 13.5 8 9 12.5" /></svg>
);
const ErrorIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><circle cx="8" cy="8" r="6.25" /><path d="M8 4.8v3.8M8 11v.2" /></svg>
);
const Tick = () => (<svg viewBox="0 0 16 16" aria-hidden="true"><path pathLength={1} d="M3 8.5l3.2 3L13 4.5" /></svg>);
const CalIcon = () => (<svg viewBox="0 0 18 18" aria-hidden="true"><rect x="2.5" y="3.5" width="13" height="12" rx="1" /><path d="M2.5 7.5h13M6 2v3M12 2v3" /></svg>);

/** Replays a CSS pop animation when the text changes, but not on first render. */
function usePop(text: string) {
  const first = useRef(true);
  const [n, setN] = useState(0);
  useEffect(() => { if (first.current) { first.current = false; return; } if (!still()) setN((x) => x + 1); }, [text]);
  return n;
}

export default function BookingForm({ copy }: { copy: Copy }) {
  const [today, setToday] = useState<Date | null>(null);
  const [picked, setPicked] = useState<Date | null>(null);
  const [slot, setSlot] = useState<string>('');
  const [laterOpen, setLaterOpen] = useState(false);
  const [view, setView] = useState<Date | null>(null);
  const [swap, setSwap] = useState(0);
  const [moreOpen, setMoreOpen] = useState(false);
  const [chips, setChips] = useState<string[]>([]);
  const [other, setOther] = useState('');
  const [area, setArea] = useState('');
  const [notes, setNotes] = useState('');
  const [name, setName] = useState('');
  const [tel, setTel] = useState('');
  const [errName, setErrName] = useState(false);
  const [errTel, setErrTel] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [done, setDone] = useState<null | { thanks: string; msg: string; rows: [string, string][] }>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const thanksRef = useRef<HTMLHeadingElement>(null);
  const sendRef = useRef<HTMLButtonElement>(null);
  const backFocus = useRef(false);
  const telRef = useRef<HTMLInputElement>(null);
  const otherRef = useRef<HTMLInputElement>(null);

  /* Dates come from the visitor's clock */
  useEffect(() => {
    const t = startOfDay(new Date());
    setToday(t);
    setView(new Date(t.getFullYear(), t.getMonth(), 1));
  }, []);

  /* The picked day is shared with the floating island: a day picked there arrives here already selected */
  useEffect(() => {
    const apply = (d: string | null) => setPicked((p) => (d ? (p && iso(p) === d ? p : fromIso(d)) : null));
    const start = getDay();
    if (start) apply(start);
    const offDay = onDay(apply);
    const offOpen = onOpenCalendar(() => {
      const d = getDay();
      const t = startOfDay(new Date());
      setView(d ? new Date(fromIso(d).getFullYear(), fromIso(d).getMonth(), 1) : new Date(t.getFullYear(), t.getMonth(), 1));
      setSwap(0);
      setLaterOpen(true);
    });
    return () => { offDay(); offOpen(); };
  }, []);
  /* After sending, move focus to the thank-you; after "Change something", back to the button */
  useEffect(() => {
    if (done) thanksRef.current?.focus({ preventScroll: true });
    else if (backFocus.current) { backFocus.current = false; sendRef.current?.focus({ preventScroll: true }); }
  }, [done]);
  const firstPick = useRef(true);
  useEffect(() => {
    /* Skip the first run, so mounting the form never clears a day the island picked earlier */
    if (firstPick.current) { firstPick.current = false; return; }
    setDay(picked ? iso(picked) : null);
  }, [picked]);

  const offDay = (d: Date) => copy.daysOff.includes(d.getDay());
  const near = today ? Array.from({ length: copy.nearDays }, (_, k) => addDays(today, k + 1)) : [];
  const far = !!picked && !near.some((d) => same(d, picked));
  const when = (() => {
    const d = picked ? dayText(picked) : '';
    const s = slot.toLowerCase();
    return d && s ? `${d}, ${s}` : d || (s ? `Any day, ${s}` : '');
  })();
  const sendLabel = picked ? `Book ${when}` : copy.send;
  const pickPop = usePop(when);
  const sendPop = usePop(sendLabel);

  const moreText = (() => {
    const out: string[] = [];
    if (chips.length) out.push(`${chips.length} ${chips.length > 1 ? 'products' : 'product'}`);
    if (area.trim()) out.push(area.trim());
    if (notes.trim()) out.push('note');
    return out.join(', ');
  })();

  function toggleDay(d: Date) { setPicked((p) => (same(p, d) ? null : d)); }
  function toggleLater() {
    if (laterOpen) { setLaterOpen(false); return; }
    if (picked) setView(new Date(picked.getFullYear(), picked.getMonth(), 1));
    setSwap(0);
    setLaterOpen(true);
  }
  function move(dir: number) {
    if (!view) return;
    setView(new Date(view.getFullYear(), view.getMonth() + dir, 1));
    setSwap(still() ? 0 : dir);
  }
  function toggleChip(v: string, on: boolean) {
    setChips((c) => (on ? [...c, v] : c.filter((x) => x !== v)));
    if (v === 'Other' && on) setTimeout(() => otherRef.current?.focus({ preventScroll: true }), 200);
  }

  async function onSubmit(e: { preventDefault(): void }) {
    e.preventDefault();
    if (busy) return; /* one request at a time */
    const n = name.trim().length < copy.name.min;
    const t = tel.replace(/\D/g, '').length < copy.tel.minDigits;
    setErrName(n); setErrTel(t);
    if (n || t) { (n ? nameRef : telRef).current?.focus(); return; }
    setBusy(true); setFailed(false);
    const interests = copy.more.chips.filter((c) => chips.includes(c)).map((c) => (c === 'Other' ? other.trim() || 'Other' : c));
    const result = await submitBooking({
      day: picked ? iso(picked) : null,
      dayLabel: picked ? dayText(picked) : null,
      time: (slot || null) as TimeOfDay | null,
      name: name.trim(), whatsapp: tel.trim(), interests, area: area.trim(), notes: notes.trim(),
      sentAt: new Date().toISOString(),
    });
    setBusy(false);
    if (!result.ok) { setFailed(true); return; }
    const rows: [string, string][] = ([
      [copy.done.rows.when, when], [copy.done.rows.interest, interests.join(', ')],
      [copy.done.rows.area, area.trim()], [copy.done.rows.notes, notes.trim()],
    ] as [string, string][]).filter((r) => r[1]);
    setDone({
      thanks: `Thank you, ${name.trim().split(/\s+/)[0]}.`,
      msg: picked
        ? `Your visit is requested for ${when}. We will confirm it on WhatsApp at ${tel.trim()}.`
        : `We will message ${tel.trim()} on WhatsApp to agree a time for your visit.`,
      rows,
    });
  }

  /* Calendar for the viewed month */
  const cal = (() => {
    if (!view || !today) return null;
    const y = view.getFullYear(), m = view.getMonth();
    const lead = (view.getDay() + 6) % 7, count = new Date(y, m + 1, 0).getDate();
    const start = new Date(today.getFullYear(), today.getMonth(), 1);
    return {
      title: `${MON[m]} ${y}`, y, m, lead,
      days: Array.from({ length: count }, (_, i) => new Date(y, m, i + 1)),
      prevOff: view <= start,
      nextOff: (y - start.getFullYear()) * 12 + m - start.getMonth() >= copy.monthsAhead,
    };
  })();

  const face = (d: Date) => (<><small>{DAY[d.getDay()]}</small><b>{d.getDate()}</b><small>{MON[d.getMonth()].slice(0, 3)}</small></>);

  return (
    <form className="bk" data-theme="paper" method="post" noValidate aria-label={copy.formLabel} onSubmit={onSubmit} {...(done ? { 'data-done': '' } : {})}>
      <div className="bk__main">
        <div className="bk-step">
          <div className="bk-step__head"><span className="bk-step__n">1</span>{copy.step1}<span className="cl-tag">{copy.step1Tag}</span></div>
          <div className="bk-days" role="group" aria-label={copy.dayGroupLabel}>
            {today ? (
              <>
                {near.map((d) => (
                  <button key={+d} type="button" className="bk-d" aria-label={dayText(d)} aria-pressed={same(picked, d)} disabled={offDay(d)} onClick={() => toggleDay(d)}>{face(d)}</button>
                ))}
                <button type="button" className="bk-d bk-d--later" aria-label={far && picked ? `${dayText(picked)}, change` : copy.laterLabel} aria-pressed={far} aria-expanded={laterOpen} onClick={toggleLater}>
                  {far && picked ? face(picked) : (<><CalIcon /><small>{copy.later}</small></>)}
                </button>
              </>
            ) : (
              Array.from({ length: copy.nearDays + 1 }, (_, i) => <span key={i} className="bk-d bk-d--wait" aria-hidden="true" />)
            )}
          </div>
          <div className="bk-later" {...(laterOpen ? { 'data-open': '' } : {})}>
            <div className="bk-fold"><div className="bk-fold__clip"><div className="bk-fold__in">
              <div className="bk-cal">
                <div className="bk-cal__head">
                  <span className="bk-cal__title" aria-live="polite">{cal?.title}</span>
                  <span className="bk-cal__nav">
                    <button type="button" className="bk-cal__prev" aria-label={copy.prevMonth} disabled={!cal || cal.prevOff} onClick={() => move(-1)}><Arrow /></button>
                    <button type="button" className="bk-cal__next" aria-label={copy.nextMonth} disabled={!cal || cal.nextOff} onClick={() => move(1)}><Arrow /></button>
                  </span>
                </div>
                <div className="bk-cal__dow" aria-hidden="true">{copy.weekdays.map((w) => <span key={w}>{w}</span>)}</div>
                {cal && (
                  <div key={`${cal.y}-${cal.m}-${swap}`} className={`bk-cal__grid${swap ? ' is-swap' : ''}`} style={{ '--dir': `${swap * 8}px` } as React.CSSProperties}>
                    {Array.from({ length: cal.lead }, (_, i) => <span key={`l${i}`} />)}
                    {cal.days.map((d) => (
                      <button key={+d} type="button" className={`bk-day${same(d, today) ? ' is-today' : ''}`} aria-label={`${DAY[d.getDay()]} ${d.getDate()} ${MON[d.getMonth()]}`}
                        aria-pressed={same(picked, d)} disabled={!!today && (d <= today || offDay(d))} onClick={() => toggleDay(d)}>{d.getDate()}</button>
                    ))}
                  </div>
                )}
              </div>
            </div></div></div>
          </div>
          <div className="bk-slots" role="group" aria-label={copy.timeGroupLabel}>
            {copy.slots.map((s) => (
              <label key={s.value} className="bk-time">
                <input type="radio" name="time" value={s.value} checked={slot === s.value} onChange={() => {}} onClick={() => setSlot((v) => (v === s.value ? '' : s.value))} />
                <span>{s.value}<small>{s.hours}</small></span>
              </label>
            ))}
          </div>
          <p className="bk-pick" aria-live="polite">
            <span key={`p${pickPop}`} className={`bk-pick__in${pickPop ? ' is-pop' : ''}`}>
              {when ? (<>{copy.pickSome.before}<b>{when}</b>{copy.pickSome.after}</>) : copy.pickNone}
            </span>
          </p>
        </div>

        <div className="bk-step">
          <div className="bk-step__head"><span className="bk-step__n">2</span>{copy.step2}</div>
          <div className="bk__two">
            <div className={`jf-field${errName ? ' jf-field--error' : ''}`}>
              <label className="jf-field__label" htmlFor="bk-name">{copy.name.label}</label>
              <input ref={nameRef} className="jf-field__input" id="bk-name" name="name" placeholder={copy.name.placeholder} autoComplete="name" value={name}
                aria-invalid={errName} aria-describedby={errName ? 'bk-name-err' : undefined} onChange={(e) => { setName(e.target.value); setErrName(false); }} />
              <span className="jf-field__error" id="bk-name-err" role="alert"><ErrorIcon />{copy.name.error}</span>
            </div>
            <div className={`jf-field${errTel ? ' jf-field--error' : ''}`}>
              <label className="jf-field__label" htmlFor="bk-tel">{copy.tel.label}</label>
              <input ref={telRef} className="jf-field__input" id="bk-tel" name="whatsapp" type="tel" placeholder={copy.tel.placeholder} inputMode="tel" autoComplete="tel" value={tel}
                aria-invalid={errTel} aria-describedby={errTel ? 'bk-tel-err' : undefined} onChange={(e) => { setTel(e.target.value); setErrTel(false); }} />
              <span className="jf-field__error" id="bk-tel-err" role="alert"><ErrorIcon />{copy.tel.error}</span>
            </div>
          </div>
        </div>

        <div className="bk-rows">
          <div className="bk-row" {...(moreOpen ? { 'data-open': '' } : {})}>
            <button type="button" className="bk-row__btn" aria-expanded={moreOpen} aria-controls="bk-more" onClick={() => setMoreOpen((o) => !o)}>
              {copy.more.button}<span className={`bk-row__val${moreText ? ' is-set' : ''}`}>{moreText || copy.more.optional}</span><span className="bk-row__icon" aria-hidden="true" />
            </button>
            <div className="bk-fold" id="bk-more"><div className="bk-fold__clip"><div className="bk-fold__in"><div className="bk-extra">
              <fieldset className="bk__set">
                <legend className="bk__legend">{copy.more.interest}</legend>
                <div className="bk-chips">
                  {copy.more.chips.map((c) => (
                    <label key={c} className="bk-chip">
                      <input type="checkbox" name="interest" value={c} checked={chips.includes(c)} onChange={(e) => toggleChip(c, e.target.checked)} />
                      <span><Tick />{c}</span>
                    </label>
                  ))}
                </div>
                <div className="bk-other" {...(chips.includes('Other') ? { 'data-open': '' } : {})}>
                  <div className="bk-fold"><div className="bk-fold__clip"><div className="bk-fold__in">
                    <input ref={otherRef} className="jf-field__input" id="bk-other" name="other" autoComplete="off" placeholder={copy.more.otherPlaceholder} aria-label={copy.more.otherLabel} value={other} onChange={(e) => setOther(e.target.value)} />
                  </div></div></div>
                </div>
              </fieldset>
              <div className="jf-field">
                <label className="jf-field__label" htmlFor="bk-area">{copy.more.area.label}</label>
                <input className="jf-field__input" id="bk-area" name="area" autoComplete="address-level2" placeholder={copy.more.area.placeholder} value={area} onChange={(e) => setArea(e.target.value)} />
              </div>
              <div className="jf-field">
                <label className="jf-field__label" htmlFor="bk-notes">{copy.more.notes.label}</label>
                <textarea className="jf-field__input bk-area" id="bk-notes" name="notes" autoComplete="off" placeholder={copy.more.notes.placeholder} value={notes} onChange={(e) => setNotes(e.target.value)} />
              </div>
            </div></div></div></div>
          </div>
        </div>

        <button type="submit" ref={sendRef} className={`jf-btn jf-btn--primary jf-btn--block bk__send${busy ? ' is-busy' : ''}`} aria-busy={busy || undefined}
          disabled={!today} aria-disabled={busy || undefined}>
          <span key={`s${sendPop}`} className={`bk__send-label${sendPop ? ' is-pop' : ''}`}>{sendLabel}</span> <Arrow className="jf-btn__arrow" /><span className="jf-btn__spinner" aria-hidden="true" />
        </button>
        {failed && <p className="bk__fail jf-field__error" role="alert"><ErrorIcon />{copy.sendError}</p>}
        <p className="bk__fine">{copy.fine}</p>
      </div>

      <div className="bk__done" aria-live="polite">
        <svg className="bk__tick" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="21" /><path pathLength={1} d="M13 22.5l6.2 6L31 16" /></svg>
        <h3 className="bk__thanks" ref={thanksRef} tabIndex={-1}>{done ? done.thanks : copy.done.thanks}</h3>
        <p className="bk__msg">{done?.msg}</p>
        <dl className="bk__sum">{done?.rows.map(([k, v]) => (<div key={k} style={{ display: 'contents' }}><dt>{k}</dt><dd>{v}</dd></div>))}</dl>
        <button type="button" className="jf-link bk__back" onClick={() => { backFocus.current = true; setDone(null); }}>{copy.done.back}</button>
      </div>
    </form>
  );
}
