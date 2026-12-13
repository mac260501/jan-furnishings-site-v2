/**
 * The shared reveal rule from reference/js/sections.js: an element marked data-rv turns on (class is-on)
 * when its top passes 74% of the viewport height, and off again above that. Under reduced motion every
 * element is on from the start. Sections can subscribe to changes with onReveal().
 */
import { onPage } from './page';
type Listener = (on: boolean) => void;

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const state = new WeakMap<Element, boolean>();
const listeners = new WeakMap<Element, Listener[]>();
let els: Element[] = [];
let queued = false;

function check() {
  queued = false;
  const line = innerHeight * 0.74;
  for (const el of els) {
    const on = still || el.getBoundingClientRect().top < line;
    if (on === state.get(el)) continue;
    state.set(el, on);
    el.classList.toggle('is-on', on);
    listeners.get(el)?.forEach((fn) => fn(on));
  }
}

function ask() {
  if (!queued) { queued = true; requestAnimationFrame(check); }
}

function collect() {
  els = Array.from(document.querySelectorAll('[data-rv]'));
}

addEventListener('scroll', ask, { passive: true });
addEventListener('resize', ask);
/* Each page has its own elements: collect them when it shows (and again after a client-side navigation) */
onPage(() => {
  collect();
  check();
  return () => { els = []; };
});

/** Calls fn now with the current state, and again whenever it changes. */
export function onReveal(el: Element, fn: Listener) {
  if (!els.includes(el)) { collect(); check(); }
  const list = listeners.get(el) ?? [];
  list.push(fn);
  listeners.set(el, list);
  fn(state.get(el) ?? false);
}
