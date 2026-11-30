# Start here

This folder is everything Claude Code needs to build the Jan Furnishings home page. This note is for you, Mohammad. Claude Code reads `CLAUDE.md` on its own.

## 1. Look at the target

Open `reference/home-desktop.html` in a browser. Then open `reference/home-phone.html` and narrow the window to phone width (or use the browser's device toolbar at 390px). This is what the build has to match.

## 2. Set up the project folder

Make a new folder for the site and copy the contents of this folder into it, so that `CLAUDE.md` sits at the top level. Start a git repository there before anything else, so every step can be reviewed and undone.

## 3. Install the skills

Run these in the project folder. They come from your resources list; if one fails, check that tool's own page for the current command.

```sh
npx impeccable install
npx skills@latest add emilkowalski/skills
npx skills add https://github.com/vercel-labs/agent-skills --skill web-design-guidelines
```

Add `npx motion-ai` only if Claude Code ends up using the Motion library.

## 4. First prompt: plan, no code

```
Read CLAUDE.md, then docs/BUILD-BRIEF.md, docs/DESIGN.md and docs/PRODUCT.md. Open reference/home-desktop.html and reference/home-phone.html and read the CSS and JS they load. Do not write any code yet. Tell me: your plan for step 1 of the build order, the component list you intend to create, and every question you have about the placeholders or the parts marked "not designed".
```

Answer its questions, then:

```
Do step 1 of the build order. Stop when it is done and show me the output of the checks that apply.
```

## 5. One step at a time

For each later step:

```
Do step N of the build order. Match the reference exactly at 1440px and 390px. When done, stop and tell me what differs from the reference, if anything, and paste the check output.
```

After each step, open the dev server beside the reference page and compare them yourself before moving on. Commit when you are happy.

Steps 4 (pricing scenes), 5 (carousel) and 9 (island) are the intricate ones. If your usual implementation model struggles on those, switch to the stronger model for that step only.

## 6. Final pass

```
Run every check in docs/BUILD-BRIEF.md and paste the output. Then run the Impeccable audit and the web design guidelines review. List what they flag, but do not change anything that docs/DESIGN.md lists as an approved exception.
```

That last sentence matters: the island's pill shape and shadow, the drifting carousel and the live pricing scenes all break the general rules on purpose.

## What only you or Jan can supply

Claude Code will ask for these. None of them block the first few steps.

- The real neighbourhood list, and whether the developers' logos may be used
- A licence, or a replacement, for each photo in `photos/placeholder-stock/`
- Jan's visiting hours and days off
- How square metres are counted for the example prices
- Sign-off on the page copy and the install captions
- The WhatsApp number
- Where booking requests should be delivered, and whether to connect a live calendar
- Jan's choice between the curved wall and the ring for Recent installs

## What is not in this folder

The three product pages, the partner page and Arabic. The product page mockups are on the canvas in the Claude project; they get their own handoff once the home page is built.
