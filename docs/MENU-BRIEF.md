# Build brief: phone menu

DO NOT REDESIGN. Reproduce the reference. Change nothing else on the site.

## Goal

Replace the current phone menu and its button with the design in `reference/menu-blind.html` (version A) or `reference/menu-fold.html` (version B). Mohammad will say which. Open the file in a browser at 390px wide and tap the button. Styles are in `reference/assets/jf-menu.css`; the behaviour is the short script at the bottom of each reference page.

Phone layout only. The desktop header does not change.

## The button (both versions)

- Three slats, 18 by 2px, 6px apart, inside a 44 by 44px button. Beside them a 1.5px cord with a 5px gold bead.
- Hover: the cord stretches and the bead drops 2px. Press: 4px.
- Open: the second and third slats slide up under the first (4px and 8px, 30 ms apart) to make one bar; the cord stretches and the bead drops 8px. 480 ms to open, 320 ms to close, `--jf-ease-in-out`.
- `aria-expanded` and the label switch between "Menu" and "Close menu".

## The menu

Contents, in order: Sheers, Blackout curtains, Blackout blinds (26px, each a full-width row with an arrow); How it works, Pricing, Recent installs, Questions (18px, one per row, each at least 48px tall); then "Message us on WhatsApp" and the English / العربية switch, each with a 48px tap area. Book a visit stays in the header and is not repeated.

The page behind dims to `rgba(28, 27, 25, 0.5)`.

**Version A, lowers like a blind.** A separate panel sits 8px under the header. It opens by growing in height while its content stays pinned to its bottom edge, so the links ride down with the edge (the same technique as the question answers). 560 ms to open, 360 ms to close. The bottom edge is a 2px gold line with a cord and bead hanging from its centre, which fades in after the panel has landed and closes the menu when tapped.

**Version B, the header opens.** The header bar itself grows downward. Height animates over 520 ms; the five content blocks fade and rise 10px, 45 ms apart, starting 120 ms in. Closing takes 360 ms with no stagger.

## Required behaviour the mockup does not have

- Keep keyboard focus inside the open menu, and return it to the button on close
- Close on Escape, on a tap on the dimmed page, and when a link is followed
- Stop the page scrolling behind the open menu
- Mark the rest of the page `inert` while it is open
- Under reduced motion, open and close with no animation
- Links go to the real pages and sections, and the WhatsApp link uses the real number

## Checks

```sh
curl -s localhost:4321 | grep -c 'aria-controls'
curl -s localhost:4321 | grep -c 'Close menu\|aria-label="Menu"'
npm run build
```

By hand at 390px, with the reference open beside the build: the button and menu match the reference open and closed; every link is easy to tap with a thumb; the page behind does not scroll; Escape closes it; Tab never leaves the open menu; the desktop header is unchanged at 1440px.
