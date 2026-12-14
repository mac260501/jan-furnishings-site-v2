# Build brief: hero retiming, page transitions, contact page, partner page

DO NOT REDESIGN. Reproduce the reference. Do not add, remove or restyle anything unless this brief says so.

## Goal

Four pieces of work, in this order. Stop for review after each.

1. **Product heroes, retimed.** The words now arrive within a second and never wait for the shader. This changes work you have already built from `docs/PRODUCT-PAGES-BRIEF.md`.
2. **Page transitions.** The cloth you are heading to closes over the page you are leaving, then opens on the new one.
3. **Contact page** at `/contact`.
4. **Partner page** at `/partners`, with an earnings calculator.

Then a performance pass over the heroes and the transitions.

## What you have

| Path | What it is |
| --- | --- |
| `reference/product-pages/` | The six product mockups, **updated**. `js/product.js`, `js/shader-kit.js` and `assets/jf-product.css` changed. `posters/` gained six `*-open.jpg` files |
| `reference/transitions/transitions-desktop.html`, `transitions-phone.html` | A working demo of the transitions between four page tops |
| `reference/transitions/js/transition-layer.js` | The transition itself. This is the file to port |
| `reference/transitions/js/transitions-demo.js` | Only the demo around it. Read it for the order of events, do not port it |
| `reference/transitions/shaders/transition.frag` | The cloth shader (GLSL ES 3.00), also as `js/transition-frag.js` |
| `reference/transitions/assets/jf-transitions.css` | Layer styles and the CSS fallback cloth. Rules from `.ptd` down are the demo |
| `reference/pages/contact-desktop.html`, `contact-phone.html` | Contact page mockup |
| `reference/pages/partners-desktop.html`, `partners-phone.html` | Partner page mockup |
| `reference/pages/js/more.js`, `assets/jf-more.css` | Behaviour and styles for both new pages |

As before, the phone mockups use explicit classes (`mr--m`, `bk--m`, `pd--m`) where the site uses breakpoints, and each page scrolls inside a frame where the real document scrolls.

---

## 1. Product heroes, retimed

Open `reference/product-pages/js/product.js` at the comment "Hero: the words come first" and diff it against what you built in `src/scripts/product-hero.ts`. Everything below is in that block.

### Timeline

| | Before | Now |
| --- | --- | --- |
| Words start | when the cloth was 72% across (3.9 to 4.8 s) | 0.3 s after the page shows, on their own timer |
| Words fade | 1200 ms | 800 ms |
| Wait before the cloth moves | 0.9 s | 0.3 s |
| Blackout curtains close | 4.2 s | 2.2 s |
| Sheers close | 4.6 s | 2.4 s |
| Blinds | 3.1 s each, 1.15 s apart | 1.5 s each, 0.35 s apart |
| "Look outside", "Let a breeze in", "Raise the blinds" | appear with the words | appear when the cloth has landed (`is-set`) |

Rules:

- The words must not depend on the shader in any way. `is-lit` is set by a plain timer.
- The cloth clock starts at the **first frame drawn**, not at page load, so a slow compile does not eat the motion.
- `is-set` is added when the cloth lands. A fallback timer adds it 1.2 s after the cloth should have landed, for a hero with no shader.
- Springs, peek and breeze behaviour are unchanged.

### Full frame rate while moving

`js/shader-kit.js` drew at about 30 frames a second unless the pointer was over the canvas. It now reads a `fast` key from the uniforms object and draws every frame while it is true (three changed lines: search for `brisk`). The hero sets `fast` while the cloth, a spring or a peek is moving, and the styles picture sets it while it changes. Port this to `src/scripts/shader-stage.ts`. `fast` is a control key, not a uniform.

### Nothing darkens ahead of the room

The blackout heroes open on a daylit room, so white type and a dark backing no longer work at the start. The type now starts in ink and ends in paper, and the dark backing only arrives once the room is dark.

The script computes `dusk`, how dark the room behind the copy is (0 day, 1 blackout), every frame from the cloth:

- Curtains, wide: `min(1, close / 0.86) ^ 1.1`. Curtains, taller than wide: `close ^ 1.55`.
- Blinds: `p ^ 3.2`, where `p` is the mean of the first two blinds, or the first blind when the hero is taller than wide.

From `dusk` it sets on the hero element:

- `--scrim` = smoothstep(0.5, 1, dusk). The opacity of the hero's `::after` backing.
- `--tone` = smoothstep(0.44, 0.56, dusk). Blinds page only: mixes every type colour inside `.ph__in` from its paper-theme value to its charcoal-theme value with `color-mix`.

On the **curtains page** the cloth itself passes behind the words, so the type changes along the curtain's edge instead: paper over cloth, ink over glass. `wipe(close, lag)` in `product.js` computes where the left curtain's leading edge crosses each line of type from the same geometry as `room.frag` (`XO`, the stack width, `lead(y)`), mirrors it for the right curtain, and sets `--e`, `--r` and `--w` on the label, heading, lead and price. Those elements are painted with a horizontal gradient clipped to the text. The secondary button gets `--k` the same way. Copy the function and the CSS as they are; the constants match the shader.

The curtains hero also gains its own backing (`.ph--curtains::after`, a dark corner behind the copy).

CSS: everything from the comment "Blackout heroes open in daylight" to the end of the `forced-colors` rule in `jf-product.css`, plus the three changed transition lines (`.ph::after`, `.ph__copy`, `.ph__peek`).

With no script, or reduced motion, all of these sit at their blackout values and the page looks as it did.

### First paint

You show a poster before the canvas takes over. The existing posters are the **settled** state, so a hero that is about to animate flashes dark, then bright, then dark. Fix:

- A hero that will animate shows its **opening** poster first: `posters/hero-<slug>-<desktop|phone>-open.jpg` (1440 by 900 and 780 by 1688).
- A hero that will not animate (reduced motion, or no WebGL 2) shows the settled poster, as now.
- Do not download both. A `<picture>` with a `prefers-reduced-motion: no-preference` source for the opening poster handles the common split without script; swap to the settled poster in script only when WebGL 2 turns out to be missing.
- While the opening poster is showing on a blackout page, the type must be in its day state: `--scrim: 0`, `--tone: 0`, and on the curtains page `--e: 0px` with `--r` left at its default. Set these in the same media query as the opening poster, so they are right before any script runs.

---

## 2. Page transitions

Open `reference/transitions/transitions-desktop.html`. Use "Quarter speed" to study the motion.

### The rule

| Going to | Transition | Cover, hold, reveal (ms) |
| --- | --- | --- |
| `/blackout-curtains` | `curtains`: two panels draw in from the sides and part | 520, 120, 640 |
| `/sheers` | `sheer`: one translucent panel blows across from the right and leaves to the left | 540, 0, 680 |
| `/blackout-blinds` | `blinds`: three rollers lower one after another and lift (two below 600px wide) | 560, 90, 620 |
| anywhere else | `house`: one paper blind with a brass rail, cord and bead | 360, 70, 460 |

- The destination decides, including on back and forward.
- No transition for same-page anchors, for the first load, or with reduced motion (the page just changes).
- The layer sits **over the page and under the header**, and under the open phone menu. The header never leaves.
- The page changes halfway through the hold (`time(kind).swap`). For the sheer that is the moment of full glow, when the layer is opaque.

### The layer

`transition-layer.js` exports `jfTransitionLayer(layerElement)`:

| Call | Does |
| --- | --- |
| `warm()` | Creates the WebGL 2 context and compiles the shader. Call on idle after load, and again is harmless |
| `open(kind)` | Builds the cloth for the layer's current size and shows the layer |
| `draw(T)` | Draws the frame at `T` ms. A pure function of `T`: the same `T` always gives the same frame |
| `time(kind)` | `{ total, swap }` in ms |
| `close()` | Clears and hides the layer |
| `shader()` | Whether the shader path is live |

Drive it from one `requestAnimationFrame` loop. Because `draw` is pure, holding is just drawing the same `T` again.

- **Shader path.** One small fragment shader, one pass, no ray marching. Each frame the script solves the fold edges and passes them as uniform arrays (`uTop`, `uBot`, `uFull`); the hem trails the rail by 60 ms (curtains) or 80 ms (sheer). Device pixel ratio is capped at 2 and the buffer at 3.4 megapixels.
- **Fallback.** Without WebGL 2, or if the context is lost, the same motion is drawn with CSS strips. This is built in; keep it. Setting `data-plain` on the layer forces it, for testing.
- **Sheer.** The page behind goes soft through a `backdrop-filter` element clipped to the cloth. Keep it under the canvas.
- Easing, timings and cloth colours are constants at the top of the file. Do not retune them.

### Wiring it to navigation

The site has no client router yet. The transition needs the old page to stay on screen while the cloth closes, so plain full-page navigations will not do. Astro's client router (`astro:transitions`) is the expected way: check the docs for the installed Astro version before you start, because the event names and options below are from memory.

1. Put the layer and the header in the base layout and persist both across navigations. Turn off Astro's own page animation.
2. On the before-preparation event: pick `kind` from the destination path, `open(kind)`, and start the loop. Replace the event's loader with one that waits for both the original loader **and** `T` reaching `swap`.
3. If the new page is not ready at `swap`, keep drawing `T = swap`. The closed cloth is the loading state. After 4 s, let it through regardless.
4. On after-swap: let `T` run on to `total`, then `close()`.
5. A click during a transition retargets it: the cloth finishes closing and opens on the latest destination.
6. Prefetch on hover or touch start, so the hold is usually the minimum.
7. Phone menu: close the menu when a link is followed. It folds away while the cloth draws behind it.
8. Call `warm()` from `requestIdleCallback` after load, and on the first `pointerenter` or `touchstart` on a link as a backstop.

Check that every existing script still starts after a client-side navigation (hero, styles, price scenes, reveals, booking form, island, menu). Anything that ran once on `DOMContentLoaded` needs to run on the router's page-load event instead, and to clean up on the way out: one WebGL context per canvas, released when its page leaves.

### Arriving on a product page

- The hero's clock (section 1) starts when the reveal starts, not when the page was swapped in.
- Hold the cloth closed until the hero's first frame has drawn, up to 400 ms beyond `swap`. Then the cloth opens straight onto the live hero and no poster is seen.

### Accessibility

- The layer is `aria-hidden` and takes no focus.
- Keep whatever route announcement and focus reset the router provides.
- Reduced motion: no layer at all.

---

## 3. Contact page, `/contact`

Mockup: `reference/pages/contact-desktop.html`, `contact-phone.html`. Styles: the `.mr-*` and `.cx-*` rules in `jf-more.css`.

Top to bottom:

1. **Top section, charcoal.** It is the booking section moved to the head of the page. Left: label, `h1` "Book a visit, or just ask.", lead, three contact rows, the Dubai clock line, hours. Right: the booking form on its paper card. Use the existing `BookingForm` island unchanged; do not fork it. The header is in its charcoal theme on this page.
2. **Contact rows.** WhatsApp, Call, Email. Each row is one link, at least 64px tall, with the arrow in a ring that fills on hover.
3. **Dubai clock.** "It is 1:21 am in Dubai. We answer from 9 am." or "It is 2:10 pm in Dubai. We are answering now." Time from `Intl.DateTimeFormat` with `timeZone: 'Asia/Dubai'`, refreshed every 20 s. Opening and closing hours are data attributes. Render a sensible static sentence in the HTML for no-script.
4. **"What happens after you send it."** Three steps on a gold rail with rings. The rail draws and the steps arrive 260 ms apart when it scrolls into view; on phones the rail is vertical.
5. Footer. The bottom edge of the last section carries the gold hem and cord, as on other pages.

Not on this page: the floating island, and the booking section at the bottom (the form is already at the top).

On phones: heading, a "Message us on WhatsApp" link, the form, then the contact rows, clock and hours.

Add a link to this page: "Contact us" as the first item in the footer's Contact column, and "Contact" after "Questions" in the phone menu's small links.

---

## 4. Partner page, `/partners`

Mockup: `reference/pages/partners-desktop.html`, `partners-phone.html`. Styles: `.mr-*` and `.pn-*` in `jf-more.css`. Behaviour: `more.js`.

**The rate is one value.** Add `partnerRate: 15` to `src/content/site.ts`. Every "15%" on the page, the worked example in the questions, and the calculator all derive from it. It is expected to change to 10, and that must be a one-line edit.

Top to bottom:

1. **Hero, paper.** Left: label, `h1` "Introduce a client. Earn 15% of what they spend.", lead, two buttons ("Become a partner" scrolls to the form, "How it works" to the steps). Right: the calculator.
2. **Calculator** (charcoal card):
   - Clients you introduce: range input, 1 to 20 by the month, 1 to 10 by the week, starts at 4 a month.
   - Week or month: a two-way switch. Switching converts the count (month to week: divide by 4 and round, at least 1; week to month: times 4, at most 20). Read the current value **before** changing `max`.
   - Average invoice: range input, AED 2,000 to 30,000 in steps of 500, starts at 6,000. Three shortcut buttons: Apartment 4,000, Villa 9,000, Whole villa 20,000; the one matching the current value is pressed.
   - Output: `earn = clients × invoice × rate`. Shown as "AED" plus a large number with one rolling column per digit (620 ms; a new leading digit fades in), then "every week" or "every month".
   - Below: `earn × 52` or `earn × 12` "a year at this pace", and `invoice × rate` "from each client".
   - A sentence in plain words: "4 clients a month with an average invoice of AED 6,000 brings you AED 3,600 every month."
   - Numbers use `toLocaleString('en-US')` and tabular figures.
   - Accessibility: both sliders have labels and `aria-valuetext` ("4 clients a month", "AED 6,000"); the rolling number is `aria-hidden` and a visually hidden live region carries "AED 3,600 every month".
   - Server-render the default result as real text so the page reads correctly with no script.
   - In React, give the inputs default values, not controlled values set in markup. The mockup keeps its starting values in `data-start` and `data-on` for the same reason.
3. **"An introduction is all we need."** Three steps on the same rail as the contact page.
4. **"Your name is on the introduction. We treat it that way."** Four points in a two-by-two grid.
5. **Questions.** The existing questions component with six partner questions. Add `FAQPage` structured data for them.
6. **Sign-up, charcoal.** Paper form: name and WhatsApp number required (same rules as booking: name at least 2 characters, number at least 7 digits, inline errors, focus goes to the first error); company, email, "What you do" (single choice chips) and a note are optional. After sending, the card shows a thank-you with the first name and a "Change something" link.
7. Footer, with the gold hem and cord on the section above it.

Not on this page: the floating island and the booking section.

**Where the form goes is not decided.** Build it to post to one function with a clear interface, as you did for booking, and ask before wiring it.

---

## 5. Performance pass

Do this on the built site, not the dev server, with a performance trace on a mid-range phone profile and on desktop. Report numbers before and after.

1. Heroes: start each one at a reduced resolution while the cloth moves and step up to full once it has landed. The current kit starts sharp and steps down only after two slow seconds, which is now most of the animation.
2. Heroes: once the cloth has landed and nothing is moving, stop drawing, or drop to the idle rate if a scene has ambient motion worth keeping. Say which you chose for each hero.
3. No layout reads inside a frame callback. The reference caches sizes and re-measures on resize.
4. Give the hero backing (`::after`) its own layer, so changing `--scrim` does not repaint the hero.
5. Transition layer: one context, compiled on idle, never during a click.
6. Count live WebGL contexts per page and after ten client-side navigations. It must not grow.
7. Target: 60 frames a second through each hero and each transition on desktop, and no frame over 50 ms on the phone profile. If a hero cannot meet it, say so with the numbers rather than cutting the effect.

---

## Placeholders. Do not invent real values

Keep all of these in `src/content/` so they can be replaced without touching components.

| Item | State in the reference | Needs |
| --- | --- | --- |
| WhatsApp and phone number | +971 50 880 6292 | Mohammad to confirm it is the number to publish |
| Email | info@thejanfurniture.com | The address on the new domain |
| Hours | Every day, 9 am to 8 pm | Jan's real hours and days off |
| Partner rate | 15 | Mohammad. Expected to become 10 |
| When a partner is paid | "Once your client has paid" | Jan |
| "Your client pays the same price as anyone else" | Assumed | Jan |
| "Free to join", "No targets and no limit" | Assumed | Jan |
| How a referral is tracked | Name and number sent before the visit, or the client mentions the partner | Jan |
| Calculator ranges and the three shortcuts | See section 4 | Jan, against real job sizes |
| All copy on both pages | Draft | Mohammad's sign-off |
| Where both forms post | Not built | A decision from Mohammad |

Copy rules as before: sentence case, no contractions, none of "luxury", "bespoke" or "premium", no emoji.

## Checks

Run these against the dev server and paste the output. Do not report a step as done without them.

```sh
# new routes exist
curl -s -o /dev/null -w "%{http_code}\n" localhost:4321/contact
curl -s -o /dev/null -w "%{http_code}\n" localhost:4321/partners
# one h1 each, with the right words
curl -s localhost:4321/contact | grep -o '<h1[^>]*>[^<]*'
curl -s localhost:4321/partners | grep -o '<h1[^>]*>[^<]*'
# the calculator's default result is real text in the HTML
curl -s localhost:4321/partners | grep -c 'brings you AED 3,600 every month'
# the rate comes from one place: change partnerRate to 10, rebuild, and this must print 0
curl -s localhost:4321/partners | grep -c '15%'
# partner questions are in structured data
curl -s localhost:4321/partners | grep -c 'FAQPage'
# the contact page has the booking form once and no second booking section: expect 1
curl -s localhost:4321/contact | grep -o '<form' | wc -l
# one transition layer, in the layout, on every page
for p in / /sheers /blackout-curtains /blackout-blinds /contact /partners; do curl -s localhost:4321$p | grep -c 'data-transition-layer'; done
# opening posters are referenced on the product pages
for p in /sheers /blackout-curtains /blackout-blinds; do curl -s localhost:4321$p | grep -o 'hero-[a-z-]*-open[^" ]*' | head -1; done
# banned words: expect 0
for p in /contact /partners; do curl -s localhost:4321$p | grep -ciE 'luxury|bespoke|premium|lorem'; done
# build is clean
npm run build
```

Mark the layer element with `data-transition-layer` so the check above works.

Also check by hand, at 1440px and 390px, with the reference open beside the build:

- Each product hero: the words are readable within a second, in ink over the daylit room on the two blackout pages, and nothing behind them darkens before the room does
- Curtains page: the type changes along the curtain's edge as it passes, on desktop and phone
- Every route to every other route plays the right transition, the header stays put, and back and forward work
- A slow network (throttle to Slow 4G): the cloth stays closed until the page is ready and then opens
- Reduced motion: no transition, heroes show their settled state with paper type
- Force the fallback (`data-plain` on the layer): all four transitions still play
- The calculator by keyboard alone: arrow keys move both sliders, the switch and shortcuts work, the result is announced
- Both new pages on a phone with one hand: every link and control is at least 44px
