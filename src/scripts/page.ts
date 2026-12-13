/**
 * Page lifecycle under Astro's client router (<ClientRouter /> in BaseLayout).
 *
 * The router swaps the page body without reloading, and bundled scripts run only once, on the first page that
 * includes them. So every component script registers its setup with onPage():
 * - setup runs now for the page that is showing, and again for every page the router swaps in (on
 *   astro:page-load), once per page;
 * - the cleanup it returns runs when that page leaves (astro:before-swap): observers, listeners, timers and WebGL
 *   contexts are released, so nothing from an old page keeps running or piles up.
 *
 * Setup finds its own elements in the document; a page that does not have them simply returns nothing.
 */

type Cleanup = () => void;
type Setup = () => Cleanup | void;

const setups: Setup[] = [];
let cleanups: Cleanup[] = [];
const done = new WeakMap<HTMLElement, Set<Setup>>();

function run(setup: Setup) {
  const body = document.body;
  let ran = done.get(body);
  if (!ran) done.set(body, (ran = new Set()));
  if (ran.has(setup)) return;
  ran.add(setup);
  const cleanup = setup();
  if (cleanup) cleanups.push(cleanup);
}

let wired = false;
function wire() {
  if (wired) return;
  wired = true;
  document.addEventListener('astro:page-load', () => setups.forEach(run));
  document.addEventListener('astro:before-swap', () => {
    const list = cleanups;
    cleanups = [];
    for (const c of list) {
      try { c(); } catch (e) { console.error(e); }
    }
  });
}

/** Run `setup` on this page and on every page the router swaps in; its return value runs when the page leaves. */
export function onPage(setup: Setup) {
  wire();
  setups.push(setup);
  run(setup);
}
