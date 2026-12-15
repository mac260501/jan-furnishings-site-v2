"""Builds a brand kit folder to share with designers and AI tools, and a zip of it. Run from the repo root:
    python3 tools/brand/kit.py ["/path/to/Brand kit"]
Default output: ../../Brand kit beside the website folder. Contents: the summary (Markdown and PDF), logos as SVG
and transparent PNG, IBM Plex Sans as TTF, and our own photographs (real installs and fabric close-ups; never the
stock or another company's pictures). Rendering uses Google Chrome; nothing is downloaded."""
import re, shutil, subprocess, sys
from pathlib import Path
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[2]
OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT.parents[1] / 'Brand kit'
CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
PNG_WIDTH = 2400  # pixels, for the longest side

subprocess.run([sys.executable, str(ROOT / 'tools/brand/summary.py')], check=True, stdout=subprocess.DEVNULL)
if OUT.exists(): shutil.rmtree(OUT)
for d in ['logos/svg', 'logos/png', 'fonts', 'photos/installs', 'photos/fabrics']: (OUT / d).mkdir(parents=True)

def chrome(*args):
    subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', *args], check=True, capture_output=True)

# logos: the SVGs, and PNGs on a transparent background
for svg in sorted((ROOT / 'brand/logo').glob('*.svg')):
    shutil.copy(svg, OUT / 'logos/svg' / svg.name)
    w, h = map(float, re.search(r'viewBox="0 0 ([\d.]+) ([\d.]+)"', svg.read_text()).groups())
    scale = PNG_WIDTH / max(w, h)
    chrome(f'--window-size={round(w)},{round(h)}', f'--force-device-scale-factor={scale:.4f}', '--default-background-color=00000000',
           f'--screenshot={OUT / "logos/png" / (svg.stem + ".png")}', svg.as_uri())

# fonts: the same font files, unpacked from the web format (the open licence travels inside each file)
licence = None
for f in sorted((ROOT / 'brand/fonts').glob('*.woff2')):
    font = TTFont(f); licence = licence or (font['name'].getDebugName(13), font['name'].getDebugName(14))
    font.flavor = None; font.save(OUT / 'fonts' / (f.stem + '.ttf'))
(OUT / 'fonts/Licence.txt').write_text(f'IBM Plex Sans. Free to use, including in print and commercially.\n\n{licence[0]}\n{licence[1] or ""}\n')

# photographs: ours only
for p in sorted((ROOT / 'photos/installs').glob('*.jpg')): shutil.copy(p, OUT / 'photos/installs' / p.name)
for p in sorted((ROOT / 'photos/materials').glob('*.jpg')): shutil.copy(p, OUT / 'photos/fabrics' / p.name)

# the summary: Markdown with this folder's paths, and the two-page PDF
md = (ROOT / 'docs/BRAND-SUMMARY.md').read_text()
md = md.replace('Files in `brand/logo/` (SVG):', 'Files in `logos/svg/`, and as transparent PNGs in `logos/png/`:').replace('web files in `brand/fonts/`', 'TTF files in `fonts/`')
md = re.sub(r'A short reference for designers and AI tools\..*?\n', 'A short reference for designers and AI tools, with the files it refers to in this folder.\n\n'
    '**In this folder:** `Brand summary.pdf` (this, set in the brand on two pages), `logos/` (SVG and PNG), `fonts/` (IBM Plex Sans), '
    '`photos/installs/` (real Jan Furnishings installs) and `photos/fabrics/` (close-ups of the three fabrics).\n', md, count=1)
(OUT / 'BRAND-SUMMARY.md').write_text(md)
chrome('--no-pdf-header-footer', '--virtual-time-budget=6000', f'--print-to-pdf={OUT / "Brand summary.pdf"}', (ROOT / 'docs/brand-summary.html').as_uri())

zipped = shutil.make_archive(str(OUT.parent / 'Jan Furnishings brand kit'), 'zip', OUT.parent, OUT.name)
print(f'built {OUT}\nzipped {zipped}')
