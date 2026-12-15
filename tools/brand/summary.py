"""Builds docs/brand-summary.html (two printable A4 pages) and docs/BRAND-SUMMARY.md from the tokens and logo files,
so the summary never drifts from them. Run from the repo root: python3 tools/brand/summary.py"""
import json, re, html
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
T = json.loads((ROOT / 'tokens/tokens.json').read_text())
svg = lambda n: re.sub(r'<\?xml[^>]*>\s*', '', (ROOT / f'brand/logo/{n}.svg').read_text()).strip()
e = html.escape

COLOURS = ['bg', 'bg-raised', 'ink', 'ink-muted', 'line', 'line-strong', 'gold', 'gold-text', 'action', 'action-text']
ctok = {t['name']: t for t in T['color']['tokens']}
SHORT = {
    'bg': 'Page and section background', 'bg-raised': 'Fields and anything on top', 'ink': 'Headings and text',
    'ink-muted': 'Supporting text, captions', 'line': 'Hairlines between things', 'line-strong': 'Borders of fields and controls',
    'gold': '1px rules and the logo accent only', 'gold-text': 'Small labels above headings', 'action': 'Primary button only, white text',
    'action-text': 'Links',
}
TYPE = [s for g in T['type']['groups'] for s in g['styles'] if not s['name'].startswith('arabic')]
SPACE = [(t['name'].replace('space-', ''), t['value']) for t in T['spacing']['tokens']]

PRODUCTS = [('Sheers', '50 to 60'), ('Blackout curtains', '70 to 80'), ('Blackout blinds', '120 to 130'), ('Sheers and blackout curtains together', '110 to 130')]
VOICE = [
    'Plain words, short sentences, specific numbers. "Installed within the week, in one visit."',
    'Sentence case everywhere, buttons and headings included. Never all capitals.',
    '"You" for the reader, "we" for us. No contractions: "we will", not "we\'ll".',
    'Buttons are a verb and an object: "Book a visit", "See the price range", "Message us on WhatsApp".',
    'Never describe the size of the business. Say "one point of contact".',
    'Never use luxury, bespoke, premium, elevate or transform. No exclamation marks, no emoji.',
]
NEVER = [
    'Gradients, glows or drop shadows: depth comes from hairlines and the two themes',
    'Gold as a fill, or terracotta on anything that cannot be pressed',
    'Serif or script type, italics for emphasis, letter-spaced capitals',
    'Text over a photograph without a solid panel behind it',
    'Icon grids, invented statistics, unsourced ratings or testimonials',
    'A fixed price before measuring, a guaranteed date, or anywhere outside Dubai',
    'AI-generated images, or a stock photo captioned as our own work',
]
PHOTO = [
    'Daylight through sheers, a sliver of sun past a blackout curtain, shadows on a wall or bed.',
    'Rooms look lived in, never an empty showroom. People only from behind, in silhouette or as hands on fabric.',
    'Bright, airy pictures on paper; dim, warm ones on charcoal.',
]

def swatches(theme):
    rows = []
    for n in COLOURS:
        v = ctok[n]['value'][theme].upper()
        rows.append(f'<li><span class="chip" style="background:{v}"></span><b>{e(n)}</b><code>{v}</code><span class="use">{e(SHORT[n])}</span></li>')
    return ''.join(rows)

def type_rows():
    out = []
    for s in TYPE:
        px = int(s['fontSize'].replace('px', ''))
        shown = min(px, 40)
        printed = {'display': 32, 'heading-1': 26, 'heading-2': 21, 'heading-3': 17, 'body-lg': 14.5, 'body': 13, 'small': 11.5, 'label': 11}.get(s['name'], px)
        ls = s.get('letterSpacing', 'normal') or 'normal'
        colour = ' style="color:#85601a"' if s['name'] == 'label' else ''
        sample = 'Book a visit' if s['name'] == 'label' else s.get('sample', s['name'])
        out.append(f'<li><span class="spec"{colour}><span style="font-size:{shown}px;--ps:{printed}px;font-weight:{s["fontWeight"]};line-height:{s["lineHeight"]};letter-spacing:{ls}">{e(sample)}</span></span>'
                   f'<span class="meta"><b>{e(s["name"])}</b> {px}px · {s["fontWeight"]} · {s["lineHeight"]}<br> <span class="u">{e(s["usage"])}</span></span></li>')
    return ''.join(out)

def space_rows():
    return ''.join(f'<li><span class="bar" style="width:{v}"></span><span>{e(n)} · {e(v)}</span></li>' for n, v in SPACE)

li = lambda xs: ''.join(f'<li>{e(x)}</li>' for x in xs)

page = f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Jan Furnishings brand summary</title>
<meta name="claude:search" content="A two-page summary of the Jan Furnishings brand and website design: logos, the paper and charcoal colour themes with hex values, IBM Plex Sans type scale, spacing, photography, voice, products and prices, and things never to do. Set in the brand's own colours and type, printable on two A4 pages. Also known as a brand sheet, style guide or design system one-pager.">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;700&display=swap" rel="stylesheet">
<style>
:root{{color-scheme:light;--bg:#f7f4ee;--raised:#fdfcf9;--ink:#1c1b19;--muted:#55514a;--line:#ddd6c9;--strong:#8a8377;--gold:#9e7422;--gtext:#85601a;--act:#b8452a}}
*{{box-sizing:border-box;min-width:0}}
html,body{{margin:0;background:#e9e4da;color:var(--ink);font:15px/1.55 "IBM Plex Sans",system-ui,sans-serif;overflow-x:clip}}
.sheet{{background:var(--bg);max-width:900px;margin:24px auto;box-shadow:none}}
.pad{{padding:28px max(4vw,16px)}}
h1,h2,h3{{font-weight:500;margin:0;line-height:1.1}}
h2{{font-size:22px;letter-spacing:-0.01em;margin-bottom:4px}}
.label{{display:block;font-size:13px;font-weight:500;letter-spacing:0.04em;color:var(--gtext);margin-bottom:6px}}
p{{margin:0}} .muted{{color:var(--muted)}} code{{font:500 13px/1.3 "IBM Plex Sans",sans-serif;font-variant-numeric:tabular-nums}}
section{{border-top:1px solid var(--line);}} section.first{{border-top:0}}
.rule{{height:1px;background:var(--gold);margin:14px 0 0}}
/* cover band */
.cover{{background:#1c1b19;color:#f7f4ee;display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:28px;align-items:end}}
.cover .logo svg{{width:100%;max-width:360px;height:auto;display:block}}
.cover h1{{font-size:clamp(28px,4vw,40px);letter-spacing:-0.02em;margin:14px 0 8px}}
.cover p{{color:#b5afa5}} .cover .label{{color:#cc9c3c}} .cover .rule{{background:#cc9c3c}}
.facts{{display:grid;gap:6px;font-size:14px}} .facts b{{color:#f7f4ee;font-weight:500}}
/* logos */
.logos{{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-top:12px}}
.tile{{border:1px solid var(--line);padding:16px 12px;display:grid;place-items:center;min-height:92px}}
.tile svg{{width:100%;max-width:150px;height:auto}} .tile.sym svg{{max-width:56px}}
.tile.dark{{background:#1c1b19;border-color:#1c1b19}}
.cap{{font-size:13px;color:var(--muted);margin-top:6px;line-height:1.4}}
/* colour */
.themes{{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin-top:12px}}
.theme{{padding:14px;border:1px solid var(--line)}} .theme.dark{{background:#1c1b19;color:#f7f4ee;border-color:#1c1b19}}
.theme h3{{font-size:16px;margin-bottom:8px}} .theme.dark .use{{color:#b5afa5}}
.sw{{list-style:none;margin:0;padding:0;display:grid;gap:5px}}
.sw li{{display:grid;grid-template-columns:22px 92px 66px minmax(0,1fr);gap:8px;align-items:center;font-size:13px}}
.chip{{width:22px;height:22px;border-radius:4px;border:1px solid rgba(128,120,108,.45)}}
.sw b{{font-weight:500}} .use{{color:var(--muted);line-height:1.3}}
.rules{{margin:10px 0 0;padding-left:18px;font-size:14px}} .rules li{{margin:2px 0}}
/* type */
.type{{list-style:none;margin:12px 0 0;padding:0;display:grid;gap:8px}}
.type li{{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:16px;align-items:baseline;border-bottom:1px solid var(--line);padding-bottom:7px}}
.spec span{{display:block;overflow-wrap:anywhere}} .meta{{font-size:13px;color:var(--muted);line-height:1.4}} .meta b{{color:var(--ink);font-weight:500}}
/* grids */
.two{{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px}}
.space{{list-style:none;margin:10px 0 0;padding:0;display:grid;gap:4px;font-size:13px;color:var(--muted)}}
.space li{{display:flex;gap:10px;align-items:center}} .bar{{height:10px;background:var(--gold);flex:none}}
ul.plain{{margin:8px 0 0;padding-left:18px}} ul.plain li{{margin:3px 0}}
table{{border-collapse:collapse;width:100%;margin-top:8px;font-size:14px}} td{{padding:5px 0;border-bottom:1px solid var(--line);vertical-align:top}}
td:last-child{{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap;padding-left:12px}}
.note{{font-size:13px;color:var(--muted);margin-top:6px}}
.tbc{{color:var(--gtext);font-size:12px}}
.btn{{display:inline-block;background:var(--act);color:#fff;border-radius:4px;padding:9px 16px;font-weight:500;font-size:14px}}
.src{{font-size:13px;color:var(--muted)}} .src code{{font-weight:400}} a{{color:var(--act)}}
@media(max-width:640px){{.cover,.two,.themes{{grid-template-columns:minmax(0,1fr)}}.logos{{grid-template-columns:repeat(2,minmax(0,1fr))}}
 .type li{{grid-template-columns:minmax(0,1fr);gap:2px}}.sw li{{grid-template-columns:22px 86px 62px minmax(0,1fr)}}}}
@page{{size:A4;margin:0}}
/* Print: two A4 pages. Specimens shrink to one line each (their real sizes are in the labels) */
@media print{{html,body{{background:var(--bg);font-size:11.5px;line-height:1.45}}.sheet{{margin:0;max-width:none;width:210mm;height:297mm;overflow:hidden;break-after:page}}
 *{{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
 .pad{{padding:5.5mm 12mm}} .cover{{padding-top:10mm;padding-bottom:7mm;gap:20px}} .cover .logo svg{{max-width:240px}} .cover h1{{font-size:26px;margin:10px 0 6px}}
 h2{{font-size:17px}} .label{{font-size:11px;margin-bottom:3px}} .rules{{font-size:11.5px;margin-top:6px}}
 .logos{{margin-top:8px}} .tile{{min-height:60px;padding:10px}} .tile svg{{max-width:120px}} .tile.sym svg{{max-width:44px}} .cap{{font-size:11px;margin-top:3px}}
 .themes{{margin-top:8px;gap:10px}} .theme{{padding:9px 10px}} .theme h3{{font-size:13px;margin-bottom:5px}}
 .sw{{gap:3px}} .sw li{{grid-template-columns:15px 74px 56px minmax(0,1fr);gap:6px;font-size:10.5px}} .chip{{width:15px;height:15px;border-radius:3px}} code{{font-size:10.5px}}
 .type{{margin-top:6px;gap:3px}} .type li{{grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:12px;padding-bottom:3px;align-items:center}}
 .spec span{{font-size:var(--ps)!important}} .meta{{font-size:10.5px;line-height:1.3}}
 .two{{gap:18px}} .space{{display:flex;flex-wrap:wrap;align-items:flex-end;gap:6px 12px;margin-top:6px;font-size:10px}} .space li{{flex-direction:column;align-items:flex-start;gap:2px}} .bar{{height:8px}}
 ul.plain{{margin-top:5px}} ul.plain li{{margin:2px 0}} .btnrow{{display:none}} .meta br{{display:none}} .meta .u::before{{content:"· "}}
 .never,.voice{{font-size:10.8px}} .sheet + .sheet section.first{{padding-top:9mm}} .never li{{margin:1px 0}} .pad{{padding:5mm 12mm}} table{{font-size:11.5px;margin-top:5px}} td{{padding:3px 0}} .note,.src{{font-size:11px}} .btn{{padding:6px 12px;font-size:12px}}}}
</style>
</head>
<body>

<div class="sheet">
 <div class="cover pad">
  <div>
   <div class="logo" aria-label="Jan Furnishings logo">{svg('jf-lockup-inverse')}</div>
   <h1>Brand and site summary</h1>
   <p>Curtains and blinds, made simple. Measured, made and fitted for homes in Dubai.</p>
   <div class="rule"></div>
  </div>
  <div class="facts">
   <span class="label">The feel</span>
   <p><b>Calm, simple, honest, precise, quietly warm.</b> We sell what curtains and blinds bring to a home: warmth, privacy, rest. Never flashy, busy or salesy. Reference feel: Muji, Uniqlo.</p>
   <p><b>Two themes mirror the product.</b> Paper is daylight and sheers; charcoal is blackout and rest. Pages are paper, with charcoal for about a third.</p>
  </div>
 </div>

 <section class="pad first">
  <span class="label">Logo</span>
  <h2>The JF monogram with the name, never redrawn</h2>
  <div class="logos">
   <div><div class="tile">{svg('jf-lockup')}</div><p class="cap">Lockup on paper. Ink with a gold arm.</p></div>
   <div><div class="tile dark">{svg('jf-lockup-inverse')}</div><p class="cap">Lockup on charcoal.</p></div>
   <div><div class="tile sym">{svg('jf-symbol')}</div><p class="cap">Symbol, for tight spaces.</p></div>
   <div><div class="tile sym">{svg('jf-symbol-mono-dark')}</div><p class="cap">One colour, for 16px and below and one-colour print.</p></div>
  </div>
  <ul class="rules">
   <li>Clear space all round equal to one stroke of the J. Use the inverse files on charcoal or dark photographs.</li>
   <li>Never recolour, outline, rotate, stretch or add effects. The name is IBM Plex Sans Bold, converted to outlines: never retype it.</li>
  </ul>
 </section>

 <section class="pad">
  <span class="label">Colour</span>
  <h2>Two themes, the same roles in each</h2>
  <div class="themes">
   <div class="theme"><h3>Paper (default)</h3><ul class="sw">{swatches('paper')}</ul></div>
   <div class="theme dark"><h3>Charcoal (blackout, footer, strong statements)</h3><ul class="sw">{swatches('charcoal')}</ul></div>
  </div>
  <ul class="rules">
   <li>Gold is for 1px rules, the logo accent and small labels only. Never a fill.</li>
   <li>Terracotta marks what can be pressed: one primary button in view, links in <code>action-text</code>. Errors use their own red, always with an icon and a sentence.</li>
  </ul>
 </section>
 <section class="pad">
  <div class="two">
   <div>
    <span class="label">Space and shape</span>
    <h2>Generous space, square photographs</h2>
    <ul class="space">{space_rows()}</ul>
    <ul class="plain">
     <li>Sections 96px apart on desktop, 64px on phones; content up to 1200px.</li>
     <li>Corners: photographs 0, buttons and fields 4px. Nothing pill-shaped.</li>
     <li>A short gold label above each heading; a 1px gold rule to finish a section.</li>
     <li>On the site: a frosted, rounded header that contrasts with the section under it, and a gold hem and cord on the section above the footer.</li>
    </ul>
    <p class="btnrow" style="margin-top:10px"><span class="btn">Book a visit</span> <span class="muted" style="font-size:13px">The primary button</span></p>
   </div>
   <div>
    <span class="label">Photography</span>
    <h2>Light is the subject</h2>
    <ul class="plain">{li(PHOTO)}</ul>
    <span class="label" style="margin-top:16px">Motion, on screen</span>
    <ul class="plain">
     <li>Sheers sway in a breeze, blackout curtains close from both sides, blinds lower from the top.</li>
     <li>One easing, cubic-bezier(0.22, 1, 0.36, 1): 120ms presses, 220ms hovers, 480ms panels, 900ms reveals. Nothing bounces.</li>
    </ul>
   </div>
  </div>
 </section>
</div>

<div class="sheet">
 <section class="pad first">
  <span class="label">Type</span>
  <h2>IBM Plex Sans, one family</h2>
  <p class="muted">Regular for reading, Medium for headings and labels; Bold only in the logo. Free from Google Fonts or IBM. Display once per page; headings two lines at most; reading text about 62 characters wide. No serif or script faces, no italics for emphasis, no letter-spaced capitals.</p>
  <ul class="type">{type_rows()}</ul>
 </section>


 <section class="pad">
  <div class="two">
   <div>
    <span class="label">Voice</span>
    <h2>Say it plainly</h2>
    <ul class="plain voice">{li(VOICE)}</ul>
   </div>
   <div>
    <span class="label">Facts to get right</span>
    <h2>Three products, always in this order</h2>
    <table><tbody>{''.join(f'<tr><td>{e(n)}</td><td>AED {e(p)} per m²</td></tr>' for n, p in PRODUCTS)}</tbody></table>
    <p class="note">Always a range, then "Exact quote after we measure." Dubai only. One point of contact; fitting normally within the week.</p>
    <p class="note" style="color:var(--ink)">janfurnishings.com · WhatsApp and call +971 50 880 6292<br>info@thejanfurniture.com <span class="tbc">(to be confirmed)</span> · Every day, 9 am to 8 pm <span class="tbc">(to be confirmed)</span></p>
   </div>
  </div>
 </section>

 <section class="pad">
  <span class="label">Never</span>
  <ul class="plain never" style="columns:2;column-gap:28px">{li(NEVER)}</ul>
  <p class="src" style="margin-top:12px">Full system: the "Jan Furnishings" design system in Claude, and in the website repo <code>docs/DESIGN.md</code>, <code>tokens/tokens.json</code>, <code>brand/logo/</code>, <code>brand/fonts/</code>. December 2026.</p>
 </section>
</div>

</body>
</html>
'''
(ROOT / 'docs/brand-summary.html').write_text(page)

def md_sw(theme):
    return '\n'.join(f'| `{n}` | `{ctok[n]["value"][theme].upper()}` | {SHORT[n]} |' for n in COLOURS)
md = f'''# Jan Furnishings: brand and site summary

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
{md_sw('paper')}

| Charcoal | Hex | Role |
| --- | --- | --- |
{md_sw('charcoal')}

- Gold is for 1px rules, the logo accent and small labels only. Never a fill.
- Terracotta (`action`) marks what can be pressed: one primary button in view, white text; links in `action-text`.
- No gradients, glows or drop shadows. Depth comes from hairlines and the two themes.

## Type

IBM Plex Sans, one family (free from Google Fonts or IBM; web files in `brand/fonts/`). Regular for reading, Medium for headings and labels, Bold only in the logo.

| Style | Size | Weight | Line height | Use |
| --- | --- | --- | --- | --- |
''' + '\n'.join(f'| {s["name"]} | {s["fontSize"]} | {s["fontWeight"]} | {s["lineHeight"]} | {s["usage"]} |' for s in TYPE) + f'''

Display once per page. Headings two lines at most; reading text about 62 characters wide. No serif or script faces, no italics for emphasis, no letter-spaced capitals.

## Space and shape

- Spacing scale (px): {", ".join(v.replace("px", "") for _, v in SPACE)}. Sections 96px apart on desktop, 64px on phones; content up to 1200px.
- Corners: photographs 0, buttons and fields 4px. Nothing pill-shaped.
- A short gold label (13px, Medium, gold-text) above each heading; 1px hairlines between things; a 1px gold rule to finish a section.
- On the website: a frosted, rounded header that takes the opposite theme of the section under it, and a gold hem and cord on the section above the footer.

## Photography

''' + '\n'.join(f'- {x}' for x in PHOTO) + '''
- No AI-generated images. Never caption a stock photograph as our own work.

## Motion (on screen)

- Sheers sway in a breeze, blackout curtains close from both sides, blinds lower from the top.
- One easing, `cubic-bezier(0.22, 1, 0.36, 1)`. 120ms presses, 220ms hovers and colour changes, 480ms panels, 900ms reveals. Nothing bounces or spins; reduced motion shows the end state.

## Voice

''' + '\n'.join(f'- {x}' for x in VOICE) + '''

## Facts to get right

Three products, always in this order, priced as a range per square metre:

''' + '\n'.join(f'- {n}: AED {p}' for n, p in PRODUCTS) + '''

- Always followed by "Exact quote after we measure." Never a fixed price before measuring, never a guaranteed date.
- Dubai only. One point of contact; fitting normally the same week, in one day.
- janfurnishings.com · WhatsApp and call +971 50 880 6292 · info@thejanfurniture.com (to be confirmed) · every day, 9 am to 8 pm (to be confirmed).

## Never

''' + '\n'.join(f'- {x}' for x in NEVER) + '\n'
(ROOT / 'docs/BRAND-SUMMARY.md').write_text(md)
print('wrote docs/brand-summary.html and docs/BRAND-SUMMARY.md')
