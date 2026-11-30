# Build brief: Jan Furnishings home page

DO NOT REDESIGN. Reproduce the reference. Do not add, remove or restyle anything unless this brief says so.

## Goal

Build the home page of janfurnishings.com so that it matches `reference/home-desktop.html` at 1440px wide and `reference/home-phone.html` at 390px wide, in layout, copy, spacing and motion. The page has one job: get a visitor to book a home visit with a day picked.

Only the home page is in scope. Product pages, the partner page and Arabic come later, each with their own brief.

## What you have

| Path | What it is |
| --- | --- |
| `reference/home-desktop.html`, `home-phone.html` | The working mockup. Plain HTML, CSS and JavaScript. Open in a browser |
| `reference/assets/*.css` | The mockup's styles. `jf.css` holds tokens and shared components; the others are one file per section |
| `reference/js/*.js` | The mockup's behaviour, one file per concern. Read these for exact timings and thresholds |
| `reference/shaders/price.frag` | The pricing card scene (GLSL ES 3.00), with `common.glsl` |
| `reference/alternatives/` | Options that were not chosen. Ignore unless told to switch |
| `tokens/tokens.json`, `tokens.css` | Colour, type, spacing and radius tokens for both themes |
| `docs/DESIGN.md`, `docs/PRODUCT.md` | Design rules with approved exceptions; brand and prices |
| `docs/design-system/` | Component notes and the component stylesheet |
| `brand/logo/`, `brand/fonts/` | Logo SVGs and IBM Plex Sans (400, 500, 700) as woff2 |
| `photos/installs/` | Six real install photos. Use only in Recent installs and How it works step 4 |
| `photos/placeholder-stock/` | Stand-in photos with no recorded licence. See Placeholders |

The phone mockup uses explicit classes (`hx--m`, `hw--m`, `pr--m`, `rc--m`, `oc--m`, `fq--m`, `bk--m`, `ft--m`, `ar--m`, `is--m`) where a real site uses breakpoints. Treat those rules as the phone layout and implement them with media or container queries. Use 768px as the switch unless a section clearly needs otherwise, and check the widths in between.

## Stack and structure

- Astro, static output. React islands only for: booking form, installs carousel, floating island. Everything else is Astro components with small inline scripts.
- Tailwind, theme mapped from `tokens/tokens.css`. Keep the two themes as `data-theme="paper"` and `data-theme="charcoal"` on wrappers, exactly as the mockup does.
- Self-host the fonts from `brand/fonts/` with `font-display: swap`. Do not load Google Fonts.
- Use Astro's image pipeline for every photo: responsive sizes, modern formats, explicit width and height, lazy loading below the hero.
- One component per section, named after the list below.

## The page, top to bottom

Read the matching CSS and JS file for each. Numbers below are the ones that matter most.

**1. Header** (`jf-hero.css`, `.hx-head`). A frosted bar floating 16px from the top. It tightens (`is-compact`) once the page has scrolled 40px. On phones: symbol, Book a visit, menu button. The phone menu itself was not designed: build a plain full-height list of the same links and stop for review.

**2. Hero** (`jf-hero.css`, `home.js`). Three photo panes, one wide at a time, with a text plate. The wide pane changes every 2.5 s and on hover or focus; it stops cycling while hovered. On phones the panes stack and the text sits at the bottom.

**3. Neighbourhood strip** (`jf-extra.css`, `.ar`). "Homes fitted in" and a marquee: one 84 s loop, 72px edge fade, pauses on hover and focus. The dashed boxes are slots for logos.

**4. How it works** (`jf-how.css`, `home.js`). Intro pinned on the left; four steps on a vertical line. The gold fill and the dot track the vertical middle of the viewport. A step turns on when its marker reaches the middle and off again on the way back up. Each step has one small visual: chat, measured window, three swatches, install photo that opens like curtains.

**5. Pricing** (`jf-price.css`, `scenes.js`, `shaders/price.frag`). Three cards, a pair bar joined to the first two by a gold bracket, and a charcoal tile.
- A card turns on when its top passes 74% of the viewport height, and off above that. Desktop cards stagger by 260 ms; on phones each card triggers alone.
- Each card has a live scene drawn by one fragment shader. Uniforms: `uKind` (0 sheers, 1 blackout curtains, 2 blind, 3 pair), `uClose` 0 to 1, `uClose2` (the pair's curtains), `uBreeze`, and seven colours. Timings: sheers 2.0 s, curtains and blind 1.8 s, reverse 0.9 s, ease in-out cubic. Hover draws the dressing back over 0.7 s and returns over 0.9 s. In the pair, sheers start after 0.5 s and curtains after 1.5 s.
- Write your own runner: one canvas per card, WebGL2, a full-screen triangle, device pixel ratio capped at 1.5, drawing paused by IntersectionObserver when off screen, a single still frame under reduced motion.
- Keep the plain CSS scene underneath each canvas as the fallback when WebGL is unavailable.
- Render each price as real text in the HTML ("AED 50 to 60 per square metre"). The digit animation must not hide the numbers from readers that do not run scripts.

**6. Recent installs** (`jf-ring.css`, `ring.js`). Charcoal section. A ring seen from inside: 6 photos repeated to 18 slots, each photo cut into 9 vertical slices (6 on phones) bent round a cylinder. Card 340 by 425 with a 28px gap (220 by 275, 20px on phones); perspective 1600 (1000). It drifts at 0.09 slots per second, stops while held and resumes 2.2 s after the last touch. Drag follows the pointer one to one, carries momentum and settles on the nearest photo. Also: arrow buttons, left and right keys, sideways wheel, click a side photo to centre it. Vertical swipes must still scroll the page. Caption and "2 of 6" follow the centre photo.

**7. One point of contact** (`jf-close.css`, `.oc`). Three customer questions, each joined by a gold line to one card. They arrive 420 ms apart; each line draws, then its tick. Reverses on the way back up.

**8. Questions** (`jf-close.css`, `.fq`, `sections.js`). Six questions. The icon is a window with a blind and a pull cord. Opening lowers the blind in the icon and lowers the answer like a blind: the text is pinned to the bottom edge of the opening panel. 520 ms to open, 360 ms to close. The first question opens once, 450 ms after the list first comes into view. Add FAQPage structured data with the same six questions and answers.

**9. Booking** (`jf-close.css`, `.bk`, `sections.js`). Charcoal section, form on a paper card.
- Step 1: the next seven days as buttons, plus "Later", which opens a month calendar (Monday first, tomorrow up to three months ahead). Three times of day; tapping the selected one clears it.
- Step 2: name and WhatsApp number. These are the only required fields (name at least 2 characters, number at least 7 digits). Errors are inline, with an icon and a sentence.
- One folded row holds the optional fields: products (chips, with "Other" opening a text field), area in Dubai, notes.
- The button reads "Book a visit" until a day is picked, then "Book Tue 1 Dec, morning".
- After sending, the card shows a thank-you and a summary. A picked day is described as requested and confirmed on WhatsApp, never as booked.
- On phones the form sits directly under the heading and the reassurance list follows it.
- Where submissions go is not decided. Build the form to post to one function with a clear interface and ask before wiring it.

**10. Footer** (`jf-close.css`, `.ft`, `sections.js`). Paper. It is held in place behind the page, and the booking section lifts off it; the booking section's bottom edge has a 2px gold hem and a cord. Use the reveal only when the footer is shorter than the viewport, otherwise let it scroll normally. When 55% of it is uncovered, a gold rail draws across and "Jan Furnishings" lowers from it letter by letter (38 ms apart). Size the wordmark to the container: font size is the container width divided by 7.24 on one line, or by 5.34 for "Furnishings" when it runs over two lines on phones.

**11. Floating island** (`jf-extra.css`, `island.js`). A pill fixed at the bottom centre.
- Hidden until 240px of scroll, and hidden again once the booking section is within 140px of the bottom of the viewport.
- Dark on paper sections, light over charcoal sections.
- Opens on hover (160 ms delay) or tap into a day picker: tomorrow, the next two days, Later. Picking a day closes it to "Book Tue 1 Dec".
- The arrow, and Later, scroll to the booking form. A picked day must arrive already selected in the form. The mockup only shows a message here; build the real hand-off.
- The character is two eyes under a half-lowered blind. Eyes follow the pointer (3.5px sideways, 2.5px up and down at most), blink every 2.4 to 6 s, and every 9 to 14 s the blind drops and lifts. It smiles for 1.3 s when a day is picked.

## Build order

Stop for review after each numbered step.

1. Project, tokens, fonts, base layout, the two themes
2. Header and hero
3. Neighbourhood strip and How it works
4. Pricing cards without the scenes, then the scenes
5. Recent installs
6. One point of contact and Questions
7. Booking form
8. Footer and its reveal
9. Floating island, including the hand-off of the picked day
10. Checks below, then an accessibility and performance pass

## Placeholders. Do not invent real values

| Item | State in the reference | Needs |
| --- | --- | --- |
| Neighbourhood list and logos | Twelve sample names in dashed slots | Jan's real list; logos only with permission. If not, use the names-only strip in `alternatives/Areas.html` |
| Hero and other stock photos | Files in `photos/placeholder-stock/` | A recorded source and commercial licence for each, or replacements |
| Time-of-day slots and bookable days | 9 to 12, 12 to 4, 4 to 8, every day | Jan's real hours and days off |
| Example prices on the cards | Based on a 2.4 by 2.7 m window | Jan to confirm how square metres are counted |
| All page copy | Draft | Jan's sign-off. Two answers are assumptions: "on a double track" and "No" to preparing for the visit |
| Install captions | Guessed from the photos | Jan to confirm |
| WhatsApp link and number | `href` placeholders | The real number |
| Form delivery and live availability | Not built | A decision from Mohammad |
| Recent installs shape | Curved wall | Jan may choose the ring in `alternatives/InstallsRing.html` |

Keep every placeholder in one content file so it can be replaced without touching components.

## Not designed. Ask before building

Phone menu contents, 404 page, product pages, partner page, Arabic, legal pages, analytics and consent, favicon and social image.

## Checks

Run these against the dev server and paste the output. Do not report a step as done without them.

```sh
# the promise is in the HTML, once, as the h1
curl -s localhost:4321 | grep -o '<h1[^>]*>[^<]*' 
# all four price ranges are real text
curl -s localhost:4321 | grep -c 'per square metre'
# the six questions are in the HTML and in structured data
curl -s localhost:4321 | grep -c 'How does the home visit work?'
curl -s localhost:4321 | grep -c 'FAQPage'
# banned words: expect 0
curl -s localhost:4321 | grep -ciE 'luxury|bespoke|premium|lorem'
# no third-party font requests: expect 0
curl -s localhost:4321 | grep -c 'fonts.googleapis'
# every image has alt, width and height: expect 0 lines
curl -s localhost:4321 | grep -o '<img[^>]*>' | grep -vE 'alt=.*width=.*height=|width=.*height=.*alt='
# build is clean
npm run build
```

Also check by hand, at 1440px and 390px, with the reference open beside the build:

- Each section matches the reference in spacing, type sizes and copy
- Scrolling down then back up reverses How it works, Pricing and One point of contact
- With reduced motion switched on, nothing moves on its own and every section shows its final state
- The whole page works by keyboard, including the carousel, the questions, the calendar and the island, with a visible focus ring
- The booking form can be completed and sent on a phone with one hand
- Pricing scenes pause when scrolled away, and the page still scrolls smoothly on a mid-range phone
