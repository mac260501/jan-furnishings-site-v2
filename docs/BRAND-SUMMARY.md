# Jan Furnishings: brand and site summary

A short reference for designers and AI tools. Generated from `tokens/tokens.json` and `brand/logo/` by `tools/brand/summary.py`; a printable two-page version is `docs/brand-summary.html`. The full system is `docs/DESIGN.md`, the tokens, and the "Jan Furnishings" design system in Claude.

**Curtains and blinds, made simple.** Custom sheers, blackout curtains and blackout blinds, measured, made and fitted for homes in Dubai.

**The feel:** calm, simple, honest, precise, quietly warm. We sell what curtains and blinds bring to a home: warmth, privacy, rest. Never flashy, busy or salesy. Reference feel: Muji, Uniqlo.

## Logo

Files in `brand/logo/` (SVG):

- `jf-lockup.svg`: the main logo (JF monogram and the name) for light backgrounds. Ink `#1C1B19` with a gold arm `#9E7422`.
- `jf-lockup-inverse.svg`: the same for charcoal or dark photographs. `#F7F4EE` with a gold arm `#CC9C3C`.
- `jf-symbol.svg`, `jf-symbol-inverse.svg`: the monogram alone, for tight spaces.
- `jf-symbol-mono-dark.svg`, `jf-symbol-mono-light.svg`: one colour, for 16px and below and one-colour print.
- `jf-wordmark.svg`, `jf-wordmark-inverse.svg`: the name on one line (beside the symbol in the website header).
- `jf-avatar.svg` (round profile picture), `jf-app-icon.svg` (square icon).

Keep clear space all round equal to one stroke of the J. Never recolour, outline, rotate, stretch or add effects. The name is IBM Plex Sans Bold converted to outlines: never retype it.

## Colour

Two themes mirror the product: **paper** is daylight and sheers (the default), **charcoal** is blackout and rest (blackout sections, the footer, strong statements; about a third of a page at most).

| Paper | Hex | Role |
| --- | --- | --- |
| `bg` | `#F7F4EE` | Page and section background |
| `bg-raised` | `#FDFCF9` | Fields and anything on top |
| `ink` | `#1C1B19` | Headings and text |
| `ink-muted` | `#55514A` | Supporting text, captions |
| `line` | `#DDD6C9` | Hairlines between things |
| `line-strong` | `#8A8377` | Borders of fields and controls |
| `gold` | `#9E7422` | 1px rules and the logo accent only |
| `gold-text` | `#85601A` | Small labels above headings |
| `action` | `#B8452A` | Primary button only, white text |
| `action-text` | `#B8452A` | Links |

| Charcoal | Hex | Role |
| --- | --- | --- |
| `bg` | `#1C1B19` | Page and section background |
| `bg-raised` | `#262522` | Fields and anything on top |
| `ink` | `#F7F4EE` | Headings and text |
| `ink-muted` | `#B5AFA5` | Supporting text, captions |
| `line` | `#3A3833` | Hairlines between things |
| `line-strong` | `#8C867B` | Borders of fields and controls |
| `gold` | `#CC9C3C` | 1px rules and the logo accent only |
| `gold-text` | `#CC9C3C` | Small labels above headings |
| `action` | `#C64B2B` | Primary button only, white text |
| `action-text` | `#E8805F` | Links |

- Gold is for 1px rules, the logo accent and small labels only. Never a fill.
- Terracotta (`action`) marks what can be pressed: one primary button in view, white text; links in `action-text`.
- No gradients, glows or drop shadows. Depth comes from hairlines and the two themes.

## Type

IBM Plex Sans, one family (free from Google Fonts or IBM; web files in `brand/fonts/`). Regular for reading, Medium for headings and labels, Bold only in the logo.

| Style | Size | Weight | Line height | Use |
| --- | --- | --- | --- | --- |
| display | 64px | 500 | 1.04 | The hero headline. Once per page. |
| heading-1 | 44px | 500 | 1.08 | Section headings and the price value. |
| heading-2 | 32px | 500 | 1.15 | Sub-section headings. |
| heading-3 | 22px | 500 | 1.25 | Card titles. |
| body-lg | 18px | 400 | 1.6 | Introductions under a heading, and FAQ questions at weight 500. |
| body | 16px | 400 | 1.6 | All reading text, buttons and form fields. |
| small | 14px | 400 | 1.5 | Captions, hints and notes. |
| label | 13px | 500 | 1.3 | The short gold-text line above a heading, step numbers and footer headings. Sentence case. |

Display once per page. Headings two lines at most; reading text about 62 characters wide. No serif or script faces, no italics for emphasis, no letter-spaced capitals.

## Space and shape

- Spacing scale (px): 4, 8, 12, 16, 24, 32, 48, 64, 96, 128. Sections 96px apart on desktop, 64px on phones; content up to 1200px.
- Corners: photographs 0, buttons and fields 4px. Nothing pill-shaped.
- A short gold label (13px, Medium, gold-text) above each heading; 1px hairlines between things; a 1px gold rule to finish a section.
- On the website: a frosted, rounded header that takes the opposite theme of the section under it, and a gold hem and cord on the section above the footer.

## Photography

- Daylight through sheers, a sliver of sun past a blackout curtain, shadows on a wall or bed.
- Rooms look lived in, never an empty showroom. People only from behind, in silhouette or as hands on fabric.
- Bright, airy pictures on paper; dim, warm ones on charcoal.
- No AI-generated images. Never caption a stock photograph as our own work.

## Motion (on screen)

- Sheers sway in a breeze, blackout curtains close from both sides, blinds lower from the top.
- One easing, `cubic-bezier(0.22, 1, 0.36, 1)`. 120ms presses, 220ms hovers and colour changes, 480ms panels, 900ms reveals. Nothing bounces or spins; reduced motion shows the end state.

## Voice

- Plain words, short sentences, specific numbers. "Installed within the week, in one visit."
- Sentence case everywhere, buttons and headings included. Never all capitals.
- "You" for the reader, "we" for us. No contractions: "we will", not "we'll".
- Buttons are a verb and an object: "Book a visit", "See the price range", "Message us on WhatsApp".
- Never describe the size of the business. Say "one point of contact".
- Never use luxury, bespoke, premium, elevate or transform. No exclamation marks, no emoji.

## Facts to get right

Three products, always in this order, priced as a range per square metre:

- Sheers: AED 50 to 60
- Blackout curtains: AED 70 to 80
- Blackout blinds: AED 120 to 130
- Sheers and blackout curtains together: AED 110 to 130

- Always followed by "Exact quote after we measure." Never a fixed price before measuring, never a guaranteed date.
- Dubai only. One point of contact; fitting normally the same week, in one day.
- janfurnishings.com · WhatsApp and call +971 50 880 6292 · info@thejanfurniture.com (to be confirmed) · every day, 9 am to 8 pm (to be confirmed).

## Never

- Gradients, glows or drop shadows: depth comes from hairlines and the two themes
- Gold as a fill, or terracotta on anything that cannot be pressed
- Serif or script type, italics for emphasis, letter-spaced capitals
- Text over a photograph without a solid panel behind it
- Icon grids, invented statistics, unsourced ratings or testimonials
- A fixed price before measuring, a guaranteed date, or anywhere outside Dubai
- AI-generated images, or a stock photo captioned as our own work
