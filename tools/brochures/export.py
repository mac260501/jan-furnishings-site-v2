"""Turns Jan's two catalogue PDFs into what the site uses. Run from the repo root after replacing either PDF:
    python3 tools/brochures/export.py ["/path/to/Brochures"]
Makes
  public/catalogues/*.pdf        web versions of the full catalogues (text stays text; pictures at screen size)
  src/assets/brochure/*.jpg      the sample pages the flip books use (src/content/products/brochure.ts)
  src/content/products/catalogue-sizes.json   each web PDF's size in MB, shown beside its link
Needs Ghostscript (gs) and macOS sips. The originals stay in the Brochures folder, outside the repo."""
import json, subprocess, sys, tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SRC = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT.parents[1] / 'Brochures'
# page numbers as printed in the catalogues; quality is Ghostscript's QFactor (lower is better and bigger)
CATALOGUES = {
    'curtains': dict(file='Jan-Furnishings-Curtains-Catalogue.pdf', quality=0.6, pages=[1, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 16, 17, 18, 19, 20, 21, 26]),
    'blinds': dict(file='Jan-Furnishings-Blinds-Catalogue.pdf', quality=0.75, pages=[1, 4, 5, 6, 7, 10, 11, 22, 23, 54, 55, 66]),
}
DPI = 60          # the pages are 30 inches wide, so this is about 1800px across
PAGE_WIDTH = 1200  # sample pages: over three times the size they show at
pdfs, pics = ROOT / 'public/catalogues', ROOT / 'src/assets/brochure'
pdfs.mkdir(parents=True, exist_ok=True); pics.mkdir(parents=True, exist_ok=True)
gs = ['gs', '-q', '-dNOPAUSE', '-dBATCH', '-dSAFER']

sizes = {}
for name, c in CATALOGUES.items():
    src, out, q = SRC / c['file'], pdfs / f'jan-furnishings-{name}-catalogue.pdf', c['quality']
    subprocess.run([*gs, '-sDEVICE=pdfwrite', '-dCompatibilityLevel=1.6', '-dFastWebView=true', '-sColorConversionStrategy=RGB',
        '-dDetectDuplicateImages=true', '-dSubsetFonts=true', '-dPassThroughJPEGImages=false', '-dPassThroughJPXImages=false',
        *[f'-d{k}{o}' for k in ('Color', 'Gray') for o in (f'ImageDownsampleType=/Bicubic', f'ImageResolution={DPI}', 'ImageDownsampleThreshold=1.0', 'ImageFilter=/DCTEncode')],
        '-dDownsampleColorImages=true', '-dDownsampleGrayImages=true', '-dAutoFilterColorImages=false', '-dAutoFilterGrayImages=false', f'-sOutputFile={out}',
        '-c', f'<< /ColorImageDict << /QFactor {q} /Blend 1 /HSamples [2 1 1 2] /VSamples [2 1 1 2] >> /GrayImageDict << /QFactor {q} /Blend 1 /HSamples [1 1 1 1] /VSamples [1 1 1 1] >> >> setdistillerparams',
        '-f', str(src)], check=True, stderr=subprocess.DEVNULL)
    sizes[out.name] = -(-out.stat().st_size // 1048576)  # rounded up
    print(f'{out.relative_to(ROOT)}: {src.stat().st_size / 1048576:.0f} MB to {out.stat().st_size / 1048576:.1f} MB')
    for old in pics.glob(f'{name}-*.jpg'): old.unlink()
    with tempfile.TemporaryDirectory() as tmp:
        # drawn at three times the size and averaged down, so woven fabrics keep their texture instead of striping
        subprocess.run([*gs, '-sDEVICE=png16m', '-r119.6', '-dDownScaleFactor=3', '-dTextAlphaBits=4', '-dGraphicsAlphaBits=4',
            f'-sPageList={",".join(map(str, c["pages"]))}', f'-sOutputFile={tmp}/%03d.png', str(src)], check=True, stderr=subprocess.DEVNULL)
        pngs = sorted(Path(tmp).glob('*.png'))
        assert len(pngs) == len(c['pages']), f'{src.name}: expected {len(c["pages"])} pages, drew {len(pngs)}'
        for png, page in zip(pngs, c['pages']):
            jpg = pics / f'{name}-{page:02d}.jpg'
            subprocess.run(['sips', '--resampleWidth', str(PAGE_WIDTH), '-s', 'format', 'jpeg', '-s', 'formatOptions', '86', str(png), '--out', str(jpg)], check=True, capture_output=True)
    made = list(pics.glob(f'{name}-*.jpg'))
    print(f'  {len(made)} sample pages, {sum(p.stat().st_size for p in made) / 1048576:.1f} MB')
(ROOT / 'src/content/products/catalogue-sizes.json').write_text(json.dumps(sizes, indent=2) + '\n')
