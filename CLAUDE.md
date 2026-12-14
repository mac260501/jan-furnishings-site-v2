# Jan Furnishings website

DO NOT REDESIGN. The design is finished and approved. Your job is to build it faithfully, not to improve it.

## Read these before writing any code

1. `docs/BUILD-BRIEF.md`: what to build, in what order, and how to check it
2. `docs/DESIGN.md`: the design rules and the approved exceptions
3. `docs/PRODUCT.md`: the brand, the prices and what the site may never promise
4. `reference/home-desktop.html` and `reference/home-phone.html`: the working mockup. Open them in a browser. This is the source of truth for layout, copy, spacing and motion
5. `docs/STATE.md`: where the build stands now, decisions already made, conventions the code relies on, how work is checked, and what is next. Read it before starting any new work

## Rules that are easy to break

- The reference is the spec. If the reference and your instinct disagree, the reference wins. If the reference and a doc disagree, ask.
- Do not add sections, icons, badges, testimonials, gradients, shadows or animations that are not in the reference.
- Do not swap the typeface, colours, spacing scale or radii. Use the tokens in `tokens/`.
- Three products, always in this order: Sheers, Blackout curtains, Blackout blinds.
- Sentence case everywhere. No "luxury", "bespoke", "premium". No emoji. No exclamation marks.
- Never describe the size of the business.
- Never promise a fixed price before measuring or a guaranteed date.
- Dubai only.
- All copy, prices and the questions must be in the server-rendered HTML, not injected by script.
- Every motion must respect `prefers-reduced-motion`: show the final state, no timers.
- No AI-generated images. Do not add stock photos. Use only the files in `photos/`.
- Do not copy `reference/js/shader-kit.js` into the build. It is there so the mockup runs. Write a small runner of your own (see the brief).

## Stack

Astro, with React islands only where state is needed (booking form, installs carousel, floating island, questions if needed). Tailwind, with the theme mapped from `tokens/tokens.css`. Plain CSS transitions first; add the Motion library only if a section needs it.

## Working method

- Build one section at a time, in the order given in the brief. After each one, compare it side by side with the reference at 1440px and 390px wide, and stop for review.
- When something in the reference is marked as a placeholder in the brief, keep it clearly replaceable. Do not invent the real value.
- Verify with commands, not by reading your own code. The brief lists the checks.
