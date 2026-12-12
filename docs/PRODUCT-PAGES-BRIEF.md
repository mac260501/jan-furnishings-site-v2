# Build brief: product pages (blackout curtains, sheers, blackout blinds)

DO NOT REDESIGN. Reproduce the references. Change nothing else on the site except the two items under "Changes outside these pages".

Read `CLAUDE.md`, `docs/DESIGN.md` and `docs/PRODUCT.md` first, then this brief, then open the references. Plan before you write code, and show the plan.

## What you are building

Three product pages from one template:

| Page | Reference (desktop, phone) | Suggested route |
|---|---|---|
| Blackout curtains | `reference/product-pages/blackout-curtains-desktop.html`, `…-phone.html` | `/blackout-curtains` |
| Sheers | `reference/product-pages/sheers-desktop.html`, `…-phone.html` | `/sheers` |
| Blackout blinds | `reference/product-pages/blackout-blinds-desktop.html`, `…-phone.html` | `/blackout-blinds` |

If the repo already has routes or stubs for these products, keep the existing URLs and say so in your plan.

Open the desktop files at 1440px wide or more and the phone files at 390px. They load everything from the `reference/product-pages/` folder, so they work straight from disk. In the references the page scrolls inside a full-window frame (`.pd__scroll`); in the build the document itself scrolls, as on the home page.

Everything the references use is in `reference/product-pages/`:

- `assets/jf-product.css` holds every style that is new for these pages. The other stylesheets there are the ones the home page already uses.
- `js/product.js` is the behaviour for the hero, the styles picker, the gallery and the flip book. `js/shader-kit.js`, `scenes.js`, `sections.js`, `island.js` and `menu.js` are the same modules the home page was built from.
- `shaders/` holds the five new fragment shaders as plain GLSL. `js/frags-*.js` are the same shaders wrapped as strings for the reference pages.
- `posters/` holds a still of every hero (desktop and phone) and every style picture.

## One template, three products

Build one layout and one content file per product. Nothing below should be hard-coded into the layout.

| | Blackout curtains | Sheers | Blackout blinds |
|---|---|---|---|
| Page base | charcoal | paper | charcoal |
| Header | charcoal | paper | charcoal |
| Hero shader | `room.frag` | `sheer.frag` | `blind.frag` |
| Hero copy colour | light on dark | charcoal on light | light on dark |
| Hero button | Look outside / Close the curtains | Let a breeze in / Close the door | Raise the blinds / Lower the blinds |
| Price | AED 70 to 80 | AED 50 to 60 | AED 120 to 130 |
| "What it is like" band | charcoal | paper, with a soft drifting band of sunlight (`.pd-sun`) | paper |
| Styles band | paper | paper | charcoal |
| Styles shader | `heading3d.frag`, `uSheer` 0 | `heading3d.frag`, `uSheer` 1 | `blindtypes.frag` |
| Styles | American pleat, Wave, Eyelet | American pleat, Wave, Eyelet | Roller, Roman, Zebra |
| Accessories | 7 tiles, plus a note tile | the same 7 | 4 tiles, plus a note strip under them |
| Gallery | 5 tiles | 5 tiles | 3 tiles (one large, two tall) |
| Pairing band | sheers, "together" price 110 to 130 | blackout curtains, 110 to 130 | sheers in front, sheers price 50 to 60 |
| Questions | 5 | 6 | 6 |

All copy, in the exact wording to use, is in the reference HTML. Copy it from there. Do not rewrite it.

## Sections, top to bottom

1. **Header.** The existing site header and phone menu, in the theme from the table.
2. **Hero.** Full viewport height (`100svh`, minimum 620px). A WebGL canvas fills it; the copy sits bottom left; the hero button sits bottom right on desktop and under the other buttons on a phone. The copy and the scrim behind it fade in when the cloth is 72% of the way across. See "The renders".
3. **Facts and "What it is like".** Three facts in a row (price, one visit, one day), then a heading, three points and one photo.
4. **Styles.** One picture with three tabs joined to its bottom edge, and one description panel.
   - The selected tab is filled; the fill slides between tabs (480 ms).
   - Only the chosen style's panel shows, with "1 of 3" above its name. Panels cross-fade.
   - Previous and next arrows: beside the panel on desktop, at the top right of the panel on a phone.
   - Clicking the picture goes to the next style. Swiping it sideways goes either way. Arrow keys move between tabs.
   - The picture cross-fades between styles over 900 ms by tweening three weights (see the uniforms).
5. **Accessories.** Photo tiles in a four-column grid on desktop and a list with a thumbnail on a phone. The last item is a note with a "Book a visit" link: a tile when it completes a row of four, a slim full-width strip when the tiles already fill the row.
6. **Recent installs.** Filter chips (All, Photos, Videos), a grid of tiles and a lightbox with previous and next. On a phone the tiles are a horizontal snap scroller. Video tiles are stills with a play badge for now; there are no video files yet.
7. **Brochure.** A flip book: two-page spread on desktop, one page on a phone. Click or tap a page, drag it across, or use the arrow keys or the buttons. The 12 pages in the reference are stand-ins marked "Sample page"; build the component so real page images can replace them.
8. **Pairing band.** One of the pricing-section window scenes, a heading, one line, a link to the paired page, and a price.
9. **Questions, booking, footer, floating island.** The existing home page components, with the product's own questions.

## The renders

Five new shaders. All are GLSL ES 3.00 fragment shaders run on a full-canvas triangle by `shader-kit.js`, the same kit the pricing scenes use. `//COMMON` in each file is where `common.glsl` is pasted in.

The kit already caps the device pixel ratio at 1.5, lowers the render resolution in steps when the frame rate drops, and pauses a canvas that is off screen. Keep all three.

### Uniforms

`room.frag` (blackout curtains hero)

| Uniform | Value |
|---|---|
| `uClose` | 0 open to 1 closed |
| `uLag` | hem lag in metres, -0.26 to 0.26 |
| `uLook` | camera drift, -1 to 1 |
| `uLive` | 1, or 0 under reduced motion |
| `uLamp` 1.7, `uGlass` 0.36 | fixed |
| `uCurtain` #6A6661, `uWall` #EDE7DC, `uFloor` #B79B78, `uDay` #F6F3EA | fixed |

`sheer.frag` (sheers hero)

| Uniform | Value |
|---|---|
| `uClose`, `uLag`, `uLook`, `uLive` | as above |
| `uWind` | 0 still to 1 gust |
| `uGlass` 0.40 | fixed |
| `uSheer` #FBF7EE, `uWall` #EFE9DE, `uFloor` #C2A47E, `uDay` #F6F3EA | fixed |

`blind.frag` (blackout blinds hero)

| Uniform | Value |
|---|---|
| `uD0`, `uD1`, `uD2` | how far each blind is down, 0 to 1, left to right |
| `uMove` | 0 to 1 while the blinds travel (the chains swing) |
| `uLook`, `uLive` | as above |
| `uGlass` 0.42 | fixed |
| `uCloth` #BDB7AD, `uWall` #EFEAE0, `uFloor` #B79B78, `uDay` #F4F4F0 | fixed |

The shader draws three windows on a wide canvas, two on a medium one and one on a phone. It decides from the canvas shape; always send all three values.

`heading3d.frag` (curtain and sheer styles): `uPleat`, `uWave`, `uEyelet` are weights that add up to 1. `uSheer` is 0 for blackout curtains and 1 for sheers. `uWall` #EFE9DD, `uMetal` #96815A, `uCurtain` #544F49 (blackout) or #F6F2E9 (sheers).

`blindtypes.frag` (blind styles): `uA` roller, `uB` roman, `uC` zebra, adding up to 1. `uWall` #EFE9DD, `uCurtain` #B4AEA4, `uMetal` #96815A.

### How the heroes are driven

The exact code is the hero block at the top of `jfProduct` in `js/product.js`. Port it; do not re-derive it.

- **All three:** wait 0.9 s after the canvas starts, then run the close with an ease-in-out cubic. The camera drifts with the pointer on devices that hover (`uLook`, smoothed).
- **Blackout curtains:** close over 4.2 s. `uLag` comes from a spring that follows `uClose` (stiffness 34, damping 7.5), so the hems trail and swing once at the end. "Look outside" opens the curtains to 34% closed over 1.7 s and closes them again after 5.2 s; the copy hides while they are open.
- **Sheers:** close over 4.6 s, same hem spring. `uWind` idles around 0.2 with two slow sine terms. "Let a breeze in" adds 0.8 over 2.2 s and lets it die away after 9 s over 3.4 s. The copy stays visible.
- **Blackout blinds:** each blind has its own spring (stiffness 70, damping 12). Blind k starts 1.15 s after blind k-1 and takes 3.1 s. When a blind reaches 1 it is clamped and its speed is reversed at 28%, which gives the bar one small bounce. "Raise the blinds" lifts them to 28% down, 0.25 apart in sequence, and lowers them again after 5.2 s; the copy hides while they are up.

### Fallbacks and loading (required)

- Show the matching poster from `posters/` as the hero's first paint, and fade the canvas in over it once the first frame has drawn. The poster is the LCP image, so preload it and give it explicit dimensions. Serve the phone poster below 700px.
- If WebGL 2 is unavailable or the shader fails to compile, keep the poster and hide the hero button.
- Under `prefers-reduced-motion`, draw the end state only: closed curtains, drawn sheers with `uWind` 0.15 and `uLive` 0, blinds down. Hide the "Let a breeze in" button. The other two buttons still work, without animation.
- The styles picture uses the same pattern with the nine `styles-*.jpg` stills: show the still for the selected style until the canvas is ready, and keep it if WebGL fails.
- Do not create the hero canvas until the page has loaded, and create the styles canvas only when the section is near the viewport.

### Cost

`room.frag` and `sheer.frag` are heavy (a ray-marched cloth surface per pixel). `blind.frag`, `heading3d.frag` and `blindtypes.frag` are light. After building, measure the two heavy heroes on a mid-range phone or a throttled profile and report the frame rate and the resolution the kit settled on. Do not change the shaders to make them cheaper; report the numbers and stop.

## Required behaviour the mockups do not have

- Styles: proper tab semantics are already in the markup (`role="tablist"`, `tab`, `tabpanel`). Keep them.
- Lightbox: trap focus, close on Escape and on a click outside the picture, return focus to the tile that opened it, stop the page scrolling behind it.
- Flip book: the buttons and arrow keys must work without a pointer; give each page an accessible name.
- Every canvas has `role="img"` and the label from the reference.
- Page titles, meta descriptions, canonical URLs and Open Graph tags, following whatever pattern the home page uses. Use the desktop hero poster as the Open Graph image.
- Questions on each page marked up as FAQ structured data if the home page questions already are.
- "Book a visit" and "See the styles" go to the real booking section and the styles section. Header links, the home page product panels and pricing cards, the pairing bands and the footer product links all point at the three new routes.

## Placeholders

Keep these in the content files, each flagged `placeholder: true`, so they are easy to find and replace. Print the list at the end of your work.

- Accessory photos on all three pages (`acc-*.jpg`, `accb-*.jpg`). These are another company's product photos, used as stand-ins. They show a small "Placeholder" tag in the references; keep the tag.
- The three gallery photos on the blinds page (stock, tagged "Placeholder").
- The 12 brochure pages.
- Video tiles (stills only).

## Changes outside these pages

1. **Home page, neighbourhood strip:** remove the visible pause/play button. Keep the strip stopped under reduced motion, and paused while a pointer is over it, while a finger is held on it, and while focus is inside it.
2. **Links:** as listed above.

Nothing else on the home page changes.

## Steps

Do them in order and stop after each one for review.

1. Plan: routes, layout and content file shape, which existing components you will reuse, where the shaders and posters live. No code.
2. Content files for the three products, copied from the references.
3. Template with sections 3, 5, 6, 8 and 9 (no canvases yet), all three pages, desktop and phone.
4. Styles section with stills, then with the canvas.
5. Flip book.
6. Heroes: posters first, then the canvases and their timelines, then the buttons, then the fallbacks.
7. Links, metadata, structured data.
8. Home page strip change.
9. Checks below, plus the frame-rate report.

## Checks

```sh
npm run build

for p in blackout-curtains sheers blackout-blinds; do
  curl -s -o /dev/null -w "$p %{http_code}\n" localhost:4321/$p
done

curl -s localhost:4321/blackout-curtains | grep -c 'Total darkness, whenever you want it.'
curl -s localhost:4321/sheers            | grep -c 'Soft daylight, without the glare.'
curl -s localhost:4321/blackout-blinds   | grep -c 'Blackout that rolls up out of the way.'

curl -s localhost:4321/blackout-curtains | grep -c 'AED 70 to 80\|70 to 80'
curl -s localhost:4321/sheers            | grep -c '50 to 60'
curl -s localhost:4321/blackout-blinds   | grep -c '120 to 130'

curl -s localhost:4321/blackout-curtains | grep -o 'role="tab"' | wc -l      # 3
curl -s localhost:4321/blackout-blinds   | grep -c 'Roller\|Roman\|Zebra'
curl -s localhost:4321/sheers            | grep -c 'hero-sheers-desktop'      # the poster is in the HTML (the name may carry a build hash)

curl -s localhost:4321/ | grep -ci '<button[^>]*pause'                         # 0: no pause button left on the home strip (match the label the button had)
curl -s localhost:4321/ | grep -c 'href="/sheers"\|href="/blackout-curtains"\|href="/blackout-blinds"'
```

By hand, with each reference open beside the build at 1440px and at 390px: every section matches; the hero plays once and settles; the hero button works and the copy returns; the three styles switch by tab, arrow, picture click, swipe and arrow keys; on a 640px-tall phone the styles picture, tabs and description are all visible together; the lightbox and flip book work by keyboard; with reduced motion on, nothing moves and nothing is missing; with WebGL disabled, the posters show.
