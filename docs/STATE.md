# Project state and handover

Read this after `CLAUDE.md` and before starting work. It records where the build stands, what was decided and why,
the conventions the code relies on, and how work is checked. Last updated after PRs #7 and #8
were merged, at the start of the install photos.

## Where things are

- Repo: this folder, `jan-furnishings-site-v2`, inside `~/Desktop/Jan Group/Jan Furnishings/Website/`. GitHub: `mac260501/jan-furnishings-site-v2`. Netlify builds `main` (`netlify.toml`: `npm run build`, publish `dist`, Node 22).
- Owner: Mohammad (the user). Jan is the business owner who signs off copy, hours and prices.
- Source files outside the repo, in `~/Desktop/Jan Group/Jan Furnishings/`: `Assets/` (original photos, `dubai-neighborhoods/` logos, `materials/` fabric close-ups), `jan-furnishings-handoff/` (the original handoff).
- `main` has everything through PR #8 (`be50930`, merged 14 December 2026), including the brand summary (PR #7), and the catalogue flip books and brand kit builder (PR #8): the home page, the phone menu, the three product pages, the transitions brief (PR #5), and the contact-forms and header work (PR #6).
- Branch `feature/install-photos`, from `main` at `be50930`: our own install photos and videos on the home and product pages. Built, checked and committed, PR open. Mohammad merges.

## Setup

```sh
cd "~/Desktop/Jan Group/Jan Furnishings/Website/jan-furnishings-site-v2"
npm install
npm run dev            # http://localhost:4321
npm run build          # runs astro check, then astro build into dist/
npx astro check        # types only
```

- Node: local is 25, Netlify uses 22. `package.json` engines `>=22.23.4`.
- In the Claude desktop app the dev server is started with the preview tool, name `site`. Its `launch.json` lives in the **parent** folder, `~/Desktop/Jan Group/Jan Furnishings/.claude/launch.json` (runs `npm --prefix Website/jan-furnishings-site-v2 run dev` on port 4321). Do not start dev servers from Bash.
- Reference mockups need an HTTP server (they load relative assets): `cd reference && python3 -m http.server 4400 --bind 127.0.0.1`, then `http://127.0.0.1:4400/product-pages/sheers-desktop.html`, `/home-desktop.html`, `/transitions/transitions-desktop.html` (its `window.live.seek(dest, T)` draws one frame), `/pages/contact-desktop.html`, etc.
- Built site with clean URLs: `npm run build && node tools/qa/serve.mjs dist 4500`. Needed for timing and frame-rate measurements and for testing the client router (Python's server cannot map `/sheers` to `sheers.html`).
- Fonts were subset with `fonttools` + `brotli` (`python3 -m pip install --user fonttools brotli`, run by Mohammad). Only needed again if the font files change.

## Working agreement (Mohammad's preferences)

- **DO NOT REDESIGN.** The reference mockups are the spec. If the reference and a brief disagree, ask. Where the reference has a plain bug the brief overrides, follow the brief and say so.
- **Plan first.** At the start of a brief or part: read everything it names, give a short plan (files that change, conflicts with what is built), and wait for "Go ahead".
- **Stop after each step or part for review.** Do not start the next one until told ("Commit, start step N" / "Commit, plan part N").
- **Commit only when asked.** One feature branch is fine; no branch per step. Push and open PRs only when asked. Mohammad merges.
- **Verify with commands**, not by reading code. Report differences from the reference honestly, with numbers. For the transitions brief: do not report a part as done without pasting the output of the checks at the end of `docs/TRANSITIONS-PAGES-BRIEF.md` (lines for later parts are expected to fail; say which).
- Every motion respects `prefers-reduced-motion` (final state, no timers). All copy, prices and questions are in the server-rendered HTML. No AI or stock images beyond the provided files. Placeholders stay flagged and replaceable (`placeholder: true` / `PLACEHOLDER` comments), never invented.
- Copy: sentence case, no contractions, none of "luxury", "bespoke", "premium", no emoji, no exclamation marks. Dubai only. Never a fixed price before measuring or a guaranteed date.

## Status

| Brief | State |
| --- | --- |
| `docs/BUILD-BRIEF.md` (home page) | Done. PRs #1, #2, #3 merged |
| `docs/MENU-BRIEF.md` (phone menu, version B) | Done, in PR #3 |
| `docs/PRODUCT-PAGES-BRIEF.md` (three product pages, 10 steps incl. a responsive pass) | Done. PR #4 merged |
| `docs/TRANSITIONS-PAGES-BRIEF.md` (5 parts: heroes retimed, transitions, contact, partners, performance) | Done. PR #5 merged |
| Contact forms to WhatsApp, header Contact button, contact details in booking sections, header contrasts with the background (Mohammad's request, no brief) | Done. PR #6 merged |
| Brand and site summary, two pages, for other designers and AIs | Done. PR #7 merged |
| Brand kit folder; catalogue flip books and full catalogue downloads (Mohammad's request, no brief) | Done. PR #8 merged |
| Install photos and videos on the home and product pages (Mohammad's request, no brief) | Done, PR open from `feature/install-photos` |

Routes today: `/`, `/sheers`, `/blackout-curtains`, `/blackout-blinds`, `/contact`, `/partners`, `/privacy`, and `/404`. There is no Arabic page and no link to one (removed 15 December 2026, until it exists).

## Decisions already made (do not re-ask)

Home and site-wide
- Neighbourhood strip uses Mohammad's community logos (`src/assets/areas`, from `Assets/dubai-neighborhoods`), enlarged, separated by short gold dividers (not the reference's dashed boxes). Logo permission is still unverified (placeholder note in `site.ts`).
- The strip has **no visible pause button** (product brief). It pauses on hover (devices that hover), while a finger is held, and while keyboard focus is in it; the logo list is a tab stop with the focus ring drawn round the whole strip. Static under reduced motion, and then not a tab stop.
- Phone header stays full width and does not compact on scroll; desktop compacts. Phone menu is version B (the header bar opens into the menu).
- Home hero pane animation replays the flex arithmetic in script so nothing shifts (CLS 0). Recent installs ring curves more on phones. "We make" uses the real fabric close-ups from `Assets/materials`.
- Fonts: IBM Plex Sans subset to the full Latin range.
- Open Graph tags on product pages only; the home page has none.
- Pages are built as one file each (`build.format: 'file'`) so Netlify serves `/sheers` without a redirect; canonicals have no trailing slash (`servedPath()` in `site.ts`).

Product pages
- Posters: the re-exported reference posters (the earlier committed ones were double width with a blank half).
- Lightbox buttons keep a light focus ring (the reference's ink ring is invisible on the dark lightbox). Elsewhere focus rings follow the site's global rule, as the reference does.
- Sheers "Let a breeze in" is hidden under reduced motion (the brief; the reference tries to hide it but its CSS keeps it showing).
- Responsive pass: tablets (768–1023) stack the styles picture above its panel, two-column accessories, pairing price under the text; the brochure goes under its text below 1140px; below 380px the brochure counter shrinks and booking time chips get less padding. 1440 and 390 unchanged.
- Product page links to home-only sections (How it works, Pricing, Recent installs) go to `/#…` via `pageHref()`; Questions, Book a visit, Back to top stay on the page.

Transitions brief
- Part 1: if WebGL 2 fails the hero button stays hidden (product brief), even though the new brief's fallback timer would show it. With no script but motion allowed, the opening poster shows with ink (day) type; a `<picture>` cannot avoid that without downloading both posters. The `is-set` fallback timer starts when the drawing starts (after load), not at script start, so a slow load cannot show the button mid-close.
- Part 2: the header is rendered by `BaseLayout` and persisted (`transition:persist`), outside `.ft-above`, and copies the new page's theme and link targets at each swap. The layer's root class is `.pt-layer` (the reference's `.pt` is the home pricing tile). Touch start prefetches (Astro's hover strategy has no touch). The destination's hero shader is fetched when navigation starts.
- **Unconfirmed:** the brief's "After 4 s, let it through regardless" is implemented as: after 4 s holding closed, the cloth opens on the current page and the navigation finishes whenever the page arrives (no second cloth). Mohammad has not confirmed this reading; the alternative is a full page load.

Contact page (part 3)
- WhatsApp number: the brief's reference number (+971 50 880 6292) is now `phone` in `site.ts`, flagged PLACEHOLDER, and **every** WhatsApp link on the site is built from it (`links.whatsapp` = `https://wa.me/…`), plus the Call row (`links.call`). Email is `email` in `site.ts`, flagged.
- No-script clock line is "We answer from 9 am to 8 pm, Dubai time." (the reference's hard-coded "It is 9:00 am" would be wrong); the script replaces it with the live sentence.
- "Questions" links on `/contact` go to `/#questions` (`noQuestions` in `pageHref()`); the page has no questions of its own.
- Footer Contact column starts with "Contact us"; the phone menu's small links end with "Contact" (brief overrides the mockups, which have neither). On phones the footer has no Contact column, so there it is only in the menu.
- The top section has `id="book"`, so "Book a visit" in the header and footer lands on the form on this page.
- Header logos: a header with its own theme now shows that theme's logo whatever the page theme (`global.css`, after the `.only-paper`/`.only-charcoal` rule). Needed because `/contact` is a paper page with a charcoal header, a combination no other page had.
- Rail steps' hidden start is gated on `.js-on` (the reference hides them unconditionally).
- Known: the phone-only "Message us on WhatsApp" link above the form is 28px tall, as in the reference (the brief's 44px hand check). Not changed.

Partner page (part 4)
- `partnerRate` in `site.ts` is the only place the rate lives: heading, steps, sign-up list, questions (and their worked example), the calculator and its server-rendered default. Checked: at 10 the page has no "15%".
- Calculator and sign-up are Astro markup plus `onPage()` scripts, not React islands (Mohammad agreed). `src/lib/partner-calc.ts` does the arithmetic and wording for both the server render and the script. The script starts from the markup's default values (`defaultValue`/`defaultChecked`), as the reference does with `data-start`.
- Sign-up posts through `submitPartner()` in `src/lib/partners.ts`: **not wired**, waits 700 ms (the reference's pause) and resolves. Ask before wiring.
- "Book a visit" links (header, footer button, footer column) on pages without a booking form (`noBooking` in `pageHref()`, today `/partners`) go to `/contact`. Header and footer buttons now go through `pageHref()` too.
- `Questions` takes an optional `heading` (partner page: "What partners ask."); the label, lead and WhatsApp link stay shared.
- `booking.css` phone rule `.bk-sure { order: 2; margin: 0 }` is now `.bk-sec .bk-sure`, as the reference scopes it to the booking section; the partner sign-up's list keeps its 8px top margin. Home and product pages unchanged (sweeps).
- The thank-you tick uses `bk-draw` from `booking.css` (the reference's `jf-trace`, which the build did not have).
- Like the reference, after sending, focus is left on the page (the hidden button had it); the thank-you is announced by `aria-live`.
- Tablets (768–1023): the hero stacks as on phones, the calculator full width under the text, gap `--space-12` like the booking section's tablet stack (Mohammad's call; the reference has no tablet layout). Two columns left the largest result (AED 90,000) 32px past the card at 768.
- Phone control sizes follow the reference, not the brief's 44px hand check (Mohammad's call): the week/month switch is 38px, the shortcuts 40px, and the WhatsApp text links (questions intro, contact page) 28px.

Performance pass (part 5). Numbers are in the part 5 report; measured on the production build with `tools/qa/frames.js`
- Draft resolution while a hero's opening cloth moves (`draft` control key in `shader-stage.ts`): sheers and blinds at 65%, stepping up once the cloth has landed and the hem has settled. The curtains stay at full resolution (Mohammad's call): the draft stair-stepped their fold edges while they moved. Cost, measured: the curtains hero closes at about 34 frames a second on desktop (1440, 2× density, Apple M3), with up to 7 frames over 50 ms (longest 83 ms); transitions to the curtains page run at about 47 a second. This does not meet the brief's 60 on desktop. Sheers and blinds hold 60. The resting frame is always drawn at full resolution, even if the frame rate pushed the resolution down while moving.
- At rest (`rest` control key): blackout curtains and blinds stop drawing (dust and grain freeze) and wake on pointer movement, the hero button and resize; sheers keep the wind at the runner's idle rate (~30 a second). Mohammad agreed.
- A change of canvas size waits two frames (`calm`), after a draft and after an adaptive step: resizing while the GPU was behind blocked the page for about 60 ms.
- No layout reads in drawing loops: the runner and the pricing scenes take canvas sizes from their ResizeObserver (rounded like clientWidth); the home hero's pane animation caches the trio size; the curtains page measures its type at start and on resize. Scroll handlers (reveal, header, footer, island, how it works, installs ring) still read layout at the start of their frame, before writing: left as agreed.
- The blackout heroes' backing (`.ph::after`) has `will-change: opacity`: changing only `--scrim` went from 240 raster tasks a second to none.
- Shaders compile in the background where the browser supports KHR_parallel_shader_compile (Chrome on hardware GPUs; not SwiftShader), in the runner and the transition layer. The layer never compiles during a click: a transition that starts before it is ready uses the CSS strips, and it compiles on idle afterwards.
- WebGL contexts: 5 live on the home page, and 5 after ten client-side navigations (no growth).
- Not met, known: the curtains hero on desktop (above). Each navigation has one long frame (60 to 110 ms on the 4× slower phone profile) when the router swaps the page in, under the closed cloth. With software WebGL the heroes stay far below 60 (curtains about 7 draws a second while moving, up from 2).

Contact forms and header (Mohammad's request of 14 December 2026; beyond the reference mockups, built from existing parts)
- Both forms open WhatsApp to +971 50 880 6292 (confirmed, no longer a placeholder) with the request written out, from `submitBooking()` / `submitPartner()` (`src/lib/booking.ts`, `src/lib/partners.ts`, helpers in `src/lib/whatsapp.ts`). The new tab opens straight from the submit (anything awaited first and the browser blocks it), so the old sending pause is gone. The thank-you says the message is ready in WhatsApp and links to it ("Open WhatsApp again", or "Open WhatsApp" when the browser blocked the tab). Message wording and thank-you copy signed off by Mohammad (14 December 2026). Nothing is stored anywhere.
- Header: a "Contact" outline button left of "Book a visit" from 768px up (`aria-current` on `/contact`); phones have it in the menu only (the bar has 31px spare). The compact desktop bar is 680px (was 640) to fit it.
- Booking sections (home, product pages): the WhatsApp, Call and Email rows, the Dubai clock and the hours, smaller (`ContactWays small`: 56px rows, 17px values), in place of "Have a question first? Message us". `ContactWays` is shared with `/contact` (unchanged there). The clock script handles every clock on the page.
- The header contrasts with the background (Mohammad's correction: light over dark, dark over light): its theme is the opposite of the deepest full-width themed band on a 1px line at 40px from the top (IntersectionObserver, rebuilt on resize after a 150 ms pause). Bands exclude the header, anything inside a `.jf-wrap` (cards), anything inside a hero (`[data-hero]`, e.g. the home pane tags) and fixed elements. The server-rendered starting theme matches, so nothing flips on load: `headerTheme` (product content, `/contact`) or the opposite of the page theme. Starting themes now: home, sheers and partners charcoal; blackout curtains, blackout blinds and contact paper. Colours change over 220 ms (the bar's background was 900 ms); the logo pairs are stacked and cross-fade (the charcoal wordmark has empty alt; the link's aria-label names it). The theme holds while the phone menu is open and catches up when it closes.

- The accessory photos on the three product pages and the blackout blinds gallery photos no longer carry their placeholder flags or the visible "Placeholder" tag (Mohammad, 14 December 2026). The flags still work for any tile that needs them. The copy on `/contact` and `/partners` is signed off; the facts Jan must confirm there (hours, page titles, partner rate and terms) stay flagged.

Catalogues and flip books (Mohammad's request of 14 December 2026; replaces the drawn 12-page book from the reference)
- Jan's two catalogues (`Brochures/Jan-Furnishings-*-Catalogue.pdf`, outside the repo; he confirmed the rights to use them) feed the site through `python3 tools/brochures/export.py` (Ghostscript and sips, about two minutes): web PDFs in `public/catalogues/` (curtains 8 MB, blinds 18 MB; text kept, pictures at screen size, colours within about 2/255 of the originals), sample pages in `src/assets/brochure/`, and `catalogue-sizes.json`. Run it again when either PDF changes. The web PDFs live in git, so avoid needless re-exports.
- Each product page has its own flip book (`src/content/products/brochure.ts`): sheers 10 pages (light filtering and both sheer ranges), blackout curtains 12 (neutral, grey, brown, colours), blackout blinds 12 (neutral, grey, blue, zebra). Whole spreads only, always an even number of pages. Alt text names every fabric on a page. Left out: curtains 23 and 24 and blinds 64, whose words the brand does not use (luxury, elevate, premium).
- The link shows the file size, opens a new tab, and is never prefetched (`data-astro-prefetch="false"`; the touch prefetch in `page-transitions.ts` skips links with a `target`).
- On phones the open book lies flat (the closed cover keeps its tilt): phones draw a tilted page at half sharpness and fabric names were unreadable.
- Brand kit: `python3 tools/brand/kit.py` writes `Jan Furnishings/Brand kit/` and a zip beside it (summary, logos as SVG and PNG, IBM Plex Sans TTF, our own photos only).

## Architecture and conventions

- Stack: Astro 7.4.13 (static), React 19 islands only where state is needed (`BookingForm`, `FloatingIsland`, `InstallsRing`, all `client:idle`), Tailwind 4 without preflight (so `[hidden]` needs `display: none` where a class sets `display`), TypeScript.
- Tokens: `src/styles/tokens.css` (from `tokens/`). Themes: `data-theme="paper" | "charcoal"`. Motion variables `--jf-ease`, `--jf-ease-in-out`, `--jf-quick` (220 ms), `--jf-calm` (480 ms), `--jf-reveal` (900 ms).
- Styles: each section component carries `<style is:global>` ported from the reference CSS. The reference's phone classes (`.pd--m X`, `.mr--m`, `.bk--m`) become `@media (max-width: 767.98px)`. Tablet band 768–1023.98. `global.css` is in a CSS layer, so unlayered component rules beat it regardless of specificity.
- Content lives in `src/content/` (`site.ts` for the home page and shared copy, `products/*.ts` per product, `brochure.ts`, `media.ts` resolving photo keys). Components hold no copy.
- Images: originals in `photos/`, mirrored into `src/assets/photos/` (that copy is what the build uses through Astro's image pipeline). `photo(key)` resolves by file name.
- Script lifecycle (since part 2): pages change through Astro's client router, and bundled scripts run only once, so **every component script registers through `onPage(setup)`** (`src/scripts/page.ts`). Setup runs for the page showing and for every page swapped in; the function it returns runs on `astro:before-swap` and must release observers, window listeners, timers and WebGL contexts. Find elements by selectors unique to that component (the home hero is `.hx[data-hero]`, the product hero `.ph[data-hero]`). The inline `js-on` marker is re-added on `astro:after-swap`.
- Reveal: `src/scripts/reveal.ts` adds `is-on` to `[data-rv]` when its top passes 74% of the viewport (all on under reduced motion); `onReveal(el, fn)`. Hidden starting states are gated on `.js-on` so no-script shows everything.
- WebGL: `src/scripts/shader-stage.ts` is the shared runner (DPR cap 1.5, ~2.1 MP cap, adaptive resolution steps, off-screen pause, `fast: true` in the uniforms for every frame while moving, one frame under reduced motion, `destroy()` releases the context). Pricing and pairing scenes use `price-scenes.ts` (`destroy()` too). Shaders in `src/shaders/`; `//COMMON` is replaced with `common.glsl`. Do not copy the reference's `shader-kit.js`.
- Page transitions: `src/components/TransitionLayer.astro` (the persisted `[data-transition-layer]` element), `src/scripts/transition-layer.ts` (the cloth, a port of `reference/transitions/js/transition-layer.js`, constants unchanged), `src/scripts/page-transitions.ts` (router wiring). While a cloth covers the page the layer has `data-covering`; it fires `jf:reveal` when it starts to open; the product hero fires `jf:hero-ready` after its first frame (or on failure).
- Stacking: page < floating island (20) < lightbox (30) < transition layer (32) < header (34) < menu dim (35) < open header (36) < skip link (40).
- Partner page components are in `src/components/more/` (`PartnerHero` with the calculator, `PartnerWhy`, `PartnerJoin`); the page wraps the sign-up in `.mr-end` with the cord.
- Measuring: `tools/qa/frames.js` (inject with `--pre`) records frames, WebGL draws and buffer sizes, long animation frames, LCP, contexts and layout reads inside rAF callbacks; `framesrep.js` (one hero: load, motion, rest) and `navrep.js` (ten navigations) report it; `cdp.mjs --trace` with `markmotion.js` and `tracerep.mjs` counts paints and raster work. Phone profile: `390 844 --dpr 3 --cpu 4` (add `--swiftshader` for the software floor); desktop `1440 900 --dpr 2`.
- Booking styles live in `src/styles/booking.css` (moved verbatim out of `Booking.astro`, proved unchanged by sweeps), imported by `Booking.astro` and `ContactTop.astro`: Astro ships a component's styles only on pages that use it. Contact and partner pages share `src/styles/more.css` (`.mr-*`) and `src/components/more/` (`ContactTop`, `MoreSteps`, the rail part 4 reuses). `BaseLayout` `kind` accepts `'mr'`.
- Booking: `src/lib/booking.ts` `submitBooking()` is the one place a request leaves the page. **Not wired** (Mohammad decides where requests go). The partner form in part 4 should follow the same pattern and ask before wiring.

## Checking work

The harness is in `tools/qa/` (see its README). The usual checks:

- Layout against the reference: run `tools/qa/sweep.js` on the reference page and on the build at 1440×900 and 390×844 with `--reduce`, then `node tools/qa/sweepcmp.mjs ref.json build.json`; expect "0 differences over 1px". The same tool compares the previous build with the current one to prove a change moved nothing (build the previous commit with `git stash`, copy `dist`, serve both with `serve.mjs`).
- Pixels: screenshot regions with `cdp.mjs --shot` and compare with `pngdiff.py`. Shaders under `--reduce` draw one fixed frame (time 12), so build and reference compare exactly.
- Behaviour: small eval scripts through `cdp.mjs` (`--pre` to hook WebGL or record events). Use `cdpKey` for real key presses (synthetic `keydown` does not activate buttons).
- Measure timing and frame rates on the production build (`serve.mjs`), not the dev server.
- Always end with `npx astro check` and `npm run build` (0 errors, 0 warnings), and for the transitions brief its own check list.

## Known and open

- Part 2 note: arriving on a product page, the cloth waits up to 400 ms beyond `swap` for the hero's first frame. On the build the first frame usually lands within about 20 ms of the reveal, sometimes 140–180 ms after; once 1.4 s after (a stall). Part 5 can shorten the hero's start (shader compile).
- Heavy heroes (`room.frag`, `sheer.frag`), measured at the end of the product brief on a 390×844 phone profile, CPU 4× slower: about 30 draws a second on an Apple M3 GPU, settling at 80% resolution; with software WebGL, the 40% floor at about 11 a second. At 1440 the curtains hero is GPU-bound at 16–22 draws a second on this machine (the reference too). Part 5 is where this gets worked on; the brief says not to change the shaders.
- Hero LCP: before part 1 it was about 5.9 s (the words waited for the cloth). Part 1 shows the words 0.3 s after the page shows; LCP has not been re-measured since. Do it in part 5.
- Desktop header compacts on scroll with layout properties: a small layout shift (CLS 0.0087) while scrolling. Pre-existing, from the home page; not changed.
- Placeholders (all flagged in `src/content/`): video tiles (stills), page titles and descriptions, the stock "What it is like" photos, the WhatsApp number (`#whatsapp`), the area logos' permission, the `/ar` route, booking and partner sign-up delivery, and from parts 3 and 4 the phone number, email, hours, partner rate and the partner terms listed in the transitions brief (all flagged in `site.ts`).

## Launch review (14 and 15 December 2026)

- Contact email is `janfurniture.ae@gmail.com` (Mohammad), in `email` in `site.ts`; nothing else in the site holds an address.
- `netlify.toml` sends the security headers and keeps `/_astro/*` for a year. The Content-Security-Policy allows inline scripts by hash; `npm run build` ends with `tools/check-csp.mjs`, which fails if an Astro update changes one and prints the new hash. A new third-party script, font or form endpoint must be added to the policy.
- Only the build with `CONTEXT=production` (and a local one) may be indexed; every other build's pages carry `noindex` (`BaseLayout`).
- `sitemap.xml` and `robots.txt` are built from `src/pages/`; add new pages to the list in `sitemap.xml.ts`.
- Open Graph tags are in `BaseLayout` for every page now, 1200 by 630. Product pages pass their poster (`sharePhoto`); the others use `share` in `site.ts`, which needs a photo at least 1200 px wide.
- `/404` is built from the contact page's parts. Mohammad approved its words (15 December 2026).
- Mohammad's answers (15 December 2026): forms stay WhatsApp only; we may use the stock photos, the accessory photos and the community logos (flags removed); partner rate and terms wait; analytics will be done with the SEO and AEO work, in its own session.
- `/privacy` (footer link, where the language switch was) was approved by Mohammad (15 December 2026). It says the site has no cookies, analytics or stored forms: change it before adding any.
- The sheers hero's gold label uses `#6c4d10`, the blackout heroes' daylight gold (5.5:1 at rest, was about 4:1).
- Eight more install photos from `Work Pictures/New`, four each on sheers and blackout curtains, so both galleries fill four rows of four (add tiles in fours). Left out: the wooden slatted blind (not a product on the site). Jan to confirm the four curtains on the blackout page are blackout.
- Then twelve more from the same folder (Mohammad, 15 December 2026): eight on sheers (21 tiles, six rows) and four on blackout curtains (17 tiles, five rows). Two are cropped on the right: `install-red-throw-sheers` (bottles) and `install-study-grey` (a cluttered desk). Not used: 01.52.36 (the same shot as `install-blush-wall`), 01.52.37 (2) and 01.53.06 (1) (second views of the study and the long wall) and the slatted blind. From the thirteenth tile on, gallery tiles open together.
- Fixed: Escape now closes the phone menu in Safari (it does not focus a clicked button); the second button on the blackout curtains hero starts in ink like the rest of the type.

## Brand summary

- `docs/BRAND-SUMMARY.md` (for AIs) and `docs/brand-summary.html` (two printable A4 pages, logos inlined, IBM Plex Sans from Google Fonts) are generated by `python3 tools/brand/summary.py` from `tokens/tokens.json` and `brand/logo/`. Edit the generator, not the outputs, and run it again after a token or logo change.
- The HTML is published as the "Jan Furnishings brand summary" artifact (https://claude.ai/artifact/FfP93E43HAPmmDxZWTfDex, private to Mohammad until he shares it). Republish it after regenerating.
- The full system stays the "Jan Furnishings" design system artifact (https://claude.ai/artifact/8WQhFnU2LG31mZq1jMCb1L) and `docs/DESIGN.md`; its tokens, fonts and README match the repo's. Mohammad chose not to add a print or brochure section yet.
- Print check: `node tools/qa/cdp.mjs file://…/docs/brand-summary.html 794 1123 <eval> --print` measures each `.sheet` (both fit A4).

## Next

Mohammad to merge the install photos PR from `feature/install-photos`. How the photos and videos are set up:

- Source: `Work Pictures/*/Edited` (outside the repo). ChatGPT cropped, straightened and brightened Jan's real photos; the picks were compared with the originals and nothing is redrawn. Files are `install-*.jpg` in `photos/installs/` with a copy in `src/assets/photos/installs/`. The six older install photos stay in `photos/installs/` only, no page uses them.
- Videos: three silent clips, compressed, in `src/assets/videos/`, found with `video(key)` in `src/content/media.ts`. A video tile sets `video`, and its `photo` is a still from the clip (`install-video-*.jpg`). Nothing downloads until the tile is opened. With reduced motion a clip plays once and does not repeat.
- Lightbox, changed from the reference: each photo is shown whole in its own shape (it was cropped to 4:5), and it sits above the header, which covered the close button on phones.
- Tile fade, changed from the reference: deeper but only as tall as the caption, so captions on pale photos pass 4.5:1 (lowest measured 5.3:1).
- Blinds gallery: no stock photos any more, and no filter because it has no videos.
- Home: the installs heading and lead no longer say "homes", since the waterfront blind may be in an office.
- Jan to confirm: that the curtains captioned as blackout are blackout, and whether the waterfront blind is in an office or a home.

Told to Mohammad, for Jan's originals (not blocking): blinds 12 and 13 both name a fabric "Dalton Charcoal"; blinds 23 "Lohan Agean" is probably "Aegean"; curtains 23 ("Affordable Luxury"), 24 ("elevate") and blinds 64 ("premium") use words the brand avoids; curtains spell both "Grey" and "Gray", "Colors".

Still open from before: the email address, hours, page titles, partner rate and terms (placeholders in `site.ts`, for Jan).
