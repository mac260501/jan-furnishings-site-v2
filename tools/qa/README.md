# QA harness (dev tools, not part of the site)

Small scripts used to check the build against the reference mockups. They drive the system Chrome through the
DevTools protocol; no extra npm packages. See docs/STATE.md, "Checking work", for how they are used.

| File | What it does |
| --- | --- |
| `cdp.mjs` | `node tools/qa/cdp.mjs <url> <w> <h> <evalFile or -> [--shot out.png] [--wait ms] [--reduce] [--nogl] [--nojs] [--slow] [--swiftshader] [--dpr n] [--cpu n] [--pre file] [--full]`. Opens headless Chrome at that size, waits, runs the eval file in the page and prints its result as JSON (plus any page errors). `--pre` injects a script before the page runs. The page can call `cdpResize('[w,h]')`, `cdpKey('["Enter",false]')` and `cdpShot('/path.jpg')`. |
| `serve.mjs` | `node tools/qa/serve.mjs dist 4500`: serves the build with clean URLs (`/sheers` → `sheers.html`), as Netlify does. Python's http.server cannot, and the client router then 404s. |
| `sweep.js` + `sweepcmp.mjs` | Every `section` on a page, every classed element's box, font size and colour; `sweepcmp` compares two runs (reference vs build, or previous build vs build) and lists differences over 1px. |
| `pngdiff.py` | `python3 pngdiff.py a.png b.png "[x,y,w,h]" "[x,y,w,h]"`: per-pixel difference of two regions (pure Python, no PIL). |
| `tlpre.js` + `tlrep.js` | Records a product hero's timeline (cloth uniforms, --scrim, --tone, --e/--r, words) every frame from navigation start. |
| `navpre.js` | Records router events, the transition layer's state each frame, and live WebGL contexts. |

Gotchas: zsh does not word-split `$var`, so write sizes out (`1440 900`), not `$size`. The dev server makes
images on first request, so the first screenshot of a page can show blank images. Headless timing on the dev
server is noisy; measure timing and frame rates on a production build served by `serve.mjs`.
