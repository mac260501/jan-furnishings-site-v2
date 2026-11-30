# Jan Furnishings: design rules

This is the design system's rule book, followed by the decisions made while the home page was mocked up. Where the two disagree, the section "Home page decisions" at the end wins. Token values are in `../tokens/tokens.json` and `../tokens/tokens.css`.

Jan Furnishings makes and installs custom curtains and blinds for homes in Dubai. The promise is "Curtains and blinds, made simple." Build everything to feel calm, simple, honest, precise and quietly warm. The site sells the feeling curtains and blinds bring to a home: warmth, privacy, rest. It is never flashy, busy or salesy.

## Content fundamentals

- Write in plain words, short sentences and specific numbers. "Installed within the week, in one visit." Not "seamless, bespoke luxury solutions."
- Use sentence case everywhere, including buttons, headings and navigation. Never all capitals.
- Address the reader as "you". The business is "we". Never describe the size of the business; say "one point of contact", not "one-man team".
- Offer three products only, always in this order: Sheers, Blackout curtains, Blackout blinds.
- Give prices as an honest range: "AED 70 to 80 per square metre" (see the current four ranges under Home page decisions), followed by "Exact quote after we measure." Never show a fixed price list.
- Name the service area as Dubai. Do not mention other emirates.
- Do not use "luxury", "bespoke", "premium", "elevate", "transform" or exclamation marks. No emoji.
- Never promise a fixed price before measuring or a guaranteed date before an order is confirmed.
- Button labels are a verb and an object: "Book a visit", "See the price range", "Message us on WhatsApp".
- Arabic is a planned second language. Set it in the `arabic` family, larger than the English and with more line spacing, and mirror layouts right to left.

## Visual foundations

### Colour

Two themes mirror the product. `paper` is daylight and sheers. `charcoal` is blackout and rest.

- Set a page in the `paper` theme. Wrap blackout sections, the footer and an occasional strong statement in `data-theme="charcoal"`. Keep charcoal to about a third of any page.
- Use `bg` for section backgrounds and `bg-raised` for form fields and anything that sits on top.
- Set text in `ink`. Set supporting text in `ink-muted`.
- Use `gold` only as a 1px line or the logo accent. Use `gold-text` for small labels. Never fill a button, card or background with gold.
- Use `action` only for the primary button, with `on-action` text. Use `action-text` for links. Terracotta marks things a person can press and nothing else. One primary button per screen.
- Separate things with `line` hairlines. Use `line-strong` for the borders of controls.
- Show form errors in `danger`, always with an icon and a sentence.
- No gradients or glows. No drop shadows; depth comes from hairlines and from the two themes.
- The header may sit on a frosted background, so navigation stays readable over photographs. It is the only frosted surface in the system.

### Type

- One family: IBM Plex Sans, in `sans`. Regular for reading, Medium for headings and labels. Bold appears only in the logo wordmark.
- Use `display` once per page, for the hero headline. Use `heading-1` to `heading-3` for section and card titles, `body-lg` for introductions, `body` for everything else, `small` for captions and `label` for the short gold line above a heading.
- Keep headings to two lines and reading text to about 62 characters wide.
- No serif or script faces. No italic for emphasis. No letter-spaced capitals.

### Space and shape

- Lay out on the spacing scale. Give sections `space-24` above and below on desktop and `space-16` on phones. Separate a heading from its text with `space-4` and cards from each other with `space-6`.
- Photographs are square-cornered (`radius-none`). Buttons and fields use `radius-sm`. Nothing is pill-shaped except a profile picture.
- The logo is built from one stroke width and 45 degree cuts. Echo that only in the logo itself; do not add diagonal decoration to layouts.
- Leave generous empty space. When in doubt, remove an element.

### Photography

- Light is the subject: daylight through sheers, a sliver of sun past a blackout curtain, shadows on a wall or bed.
- Rooms look lived in: an unmade bed, an open book, a pet on the sill. Never a cold, empty showroom.
- People appear only as anonymous figures, seen from behind, in silhouette or as hands on fabric.
- Use bright, airy photographs in `paper` sections and dim, warm ones in `charcoal` sections.
- Show real installs small and grouped under a "Recent installs" heading. Never caption a stock photograph as the company's own work.
- No AI-generated images.

### Motion

Motion is part of how the brand feels. Make it fluid and considered: every movement has a reason and a place. Nothing moves at random, and nothing moves only to impress.

Motion has three jobs.

- **Respond.** Everything a person touches answers. Every interactive element has a hover, a pressed and a keyboard-focus state. Pressing scales the control to 0.97 and releases instantly. Arrows nudge 4px toward where they lead. Underlines and gold rules draw from the left.
- **Show the product.** Sheers move in a light breeze. Blackout curtains close in from both sides. Blinds lower from the top. Use these three movements for hero scenes and for the change from one product to another, so the motion always says something about what is being sold.
- **Guide.** Sections rise into place as they are reached. Photographs open like curtains the first time they come into view. The header tightens once the page scrolls. The logo draws itself once on a first visit, in about 1.7 seconds.

Rules:

- One living scene per page at most, and it belongs in the hero. Everything else arrives, settles and stays still.
- Use one easing curve for everything that enters or responds, `cubic-bezier(0.22, 1, 0.36, 1)`, and four durations: 120ms for presses, 220ms for hovers and colour changes, 480ms for panels that open, 900ms for reveals. A movement that shows a product may run longer, 1.5 to 4 seconds, eased in and out.
- Movement on a timer is allowed only where it shows the range, such as the home hero stepping through the three products. It must show its progress and stop as soon as the person chooses for themselves.
- Animate `transform`, `opacity`, `clip-path` and `background-size`, so motion stays smooth on phones. A hero scene may be drawn live in code.
- Avoid the motion that makes a site feel like a showpiece: bouncing, spinning, cursor trails, floating shapes, parallax for its own sake, scroll-jacking and large sweeping page transitions.
- Honour reduced-motion settings: everything appears in its final state at once.

## Iconography

Icons are rare. Use a simple outline arrow for links and buttons, a plus that turns to a minus for the FAQ, and the WhatsApp glyph on its button. Draw icons with a 1.5px stroke in the colour of their text. Do not use icons as decoration, in grids of features or above headings.

## Never do

- Centre a headline over a darkened stock photograph
- Cards with a coloured left border, icon-and-three-word feature grids, or rows of invented statistics
- Glass panels anywhere but the header, gradient blobs, glowing buttons, or backgrounds that move for decoration
- Serif italics inside a sans headline
- Customer logo strips, star ratings without a source, or testimonials without a real name
- More than one primary button in view
- Text over a photograph without a solid `bg` panel behind it
- Claims the business cannot keep: fixed prices, guaranteed dates, coverage outside Dubai


## Home page decisions (these override the rules above)

The home page mockups deliberately go beyond some of the rules above. These are approved. Do not "correct" them back.

**Prices.** There are four published ranges, all in AED per square metre: sheers 50 to 60, blackout curtains 70 to 80, blackout blinds 120 to 130, sheers and blackout curtains together 110 to 130. Every one is followed somewhere near it by "Exact quote after we measure."

**Colour on charcoal.** The action colour on charcoal is `#C64B2B` (hover `#B04225`), not the `#D05A38` in the older visual identity note.

**Approved exceptions to "one living scene per page" and "no timers":**

| Where | What moves | Limits |
| --- | --- | --- |
| Hero | The three panes take turns being the wide one, every 2.5 s | Stops while a pane is hovered or focused |
| Neighbourhood strip | A slow marquee | Pauses on hover and focus. Wraps to a static list under reduced motion |
| Pricing cards | A live drawn room per card. It dresses once when the card scrolls in, undresses when it scrolls back out, and draws back on hover | Sheers sway only while hovered. Scenes pause off screen |
| Recent installs | The ring drifts slowly | Stops while held, resumes 2.2 s after the last touch. No drift under reduced motion |
| Floating island | The character blinks, follows the pointer and asks for attention about every 10 s | No timers under reduced motion |

**Approved exceptions to shape and surface rules:**

- The floating island is a pill (28px radius) with a soft shadow. It is the only shadowed, pill-shaped element.
- Chips inside the island use an 18px radius. Everything else keeps 0 or 4px.
- The header is frosted glass and rounds to 8px. It is the only frosted surface.
- The pricing scenes contain gradients, because they are drawings of a lit room. Page backgrounds still do not.
- The question icon is a small window with a blind, not a plus and minus.

**Page rhythm.** Paper, paper, paper, paper, charcoal (installs), paper, paper, charcoal (booking), paper (footer, revealed from behind).
