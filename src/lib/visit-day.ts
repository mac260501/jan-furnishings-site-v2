/**
 * The requested visit day, shared by the floating island and the booking form, so a day picked in one
 * shows in the other. Days are YYYY-MM-DD strings in the visitor's local calendar, or null.
 * Both islands import this module, so they share one instance.
 */
type Listener = (day: string | null) => void;
type OpenListener = () => void;

let day: string | null = null;
const listeners = new Set<Listener>();
const openListeners = new Set<OpenListener>();

export function getDay() { return day; }

export function setDay(next: string | null) {
  if (next === day) return;
  day = next;
  listeners.forEach((fn) => fn(day));
}

export function onDay(fn: Listener) {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

/** Asks the booking form to open its month calendar (the island's "Later"). */
export function openCalendar() { openListeners.forEach((fn) => fn()); }

export function onOpenCalendar(fn: OpenListener) {
  openListeners.add(fn);
  return () => { openListeners.delete(fn); };
}

export const toIso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function fromIso(s: string) {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}
