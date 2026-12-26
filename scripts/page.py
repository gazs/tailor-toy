#!/usr/bin/env python3
"""Open a BOOK page — by the page number printed on it — and crop into it.

    python3 scripts/page.py mtoc 96                    render, report, cache
    python3 scripts/page.py mtoc 96 --crop 260,2380,1300,920
    python3 scripts/page.py mtoc 96 --crop 690,660,90,100 --zoom 6
    python3 scripts/page.py first-course 47 --grid
    python3 scripts/page.py first-course 71 --strips
    python3 scripts/page.py --list

Give `--crop` more than once and the crops come back as ONE contact sheet, laid out
in a grid, one file to open:

    python3 scripts/page.py mtoc 112 --crop 620,395,140,90,20 --crop 400,600,160,95,20

The fifth field of a `--crop` is that crop's own zoom. Looking at a page costs two
round trips — render, then open the file — so six fractions read one at a time is
twelve; batched it is two. What a panel loses is resolution: the sheet is one image
and a reader caps it around 2000 px, so the report prints each panel's EFFECTIVE
magnification after that cap. Keep it above about x4 and batch; below that, split.

`--strips` reads the WHOLE page instead of aiming at part of it: the ink's bounding
box, cut into columns and then into strips tall enough to fill a reader, written one
file each. A chapter's instructions are read once, at the start, in as many round
trips as there are strips — which is what the crop-per-fraction loop costs for six
fractions, for the whole four pages. Aim `--crop` afterwards, at the fractions that
are still doubtful.

Any IMAGE works in place of the book and page, which is how a committed plate is
read once it has been cropped out of its page:

    python3 scripts/page.py docs/sources/mtoc/lounge-jacket/diagram-15.png \
        --crop 1100,600,1000,500 --zoom 2 --grid

Every crop writes a PNG under the cache and prints its path, its pixel box in the
FULL page's coordinates, and the box's size in inches at the render dpi. Read the
printed file — the path is always the LAST line, so `| tail -1` is the whole of it.

---------------------------------------------------------------------------
WHY THIS EXISTS
---------------------------------------------------------------------------
Measured over this repo's history, reading the plates has been done by writing a
fresh `pdftoppm` line and a fresh `Image.open(...).crop((...))` every time — 210 of
them in the first coat draft's session alone, each with a hand-guessed pixel box,
each followed by looking at the result and guessing again. Nothing was cached, so
the same page was re-rendered dozens of times, and nothing printed the page's size
or scale, so every box was guessed blind.

Three things fix most of that and they are all this script does: remember the
render, take the page number the BOOK prints rather than the PDF's, and say what
was produced in units a reader can aim the next crop with.

---------------------------------------------------------------------------
WHAT IT WILL NOT DO
---------------------------------------------------------------------------
**It never thresholds.** CLAUDE.md's own lesson from the First Course scan: the
English books' stacked fractions come apart in greyscale at 150 dpi and turn into
one blot at any dpi once binarised. `pdftoppm -png` keeps the greys; `-mono` and
`-gray` are deliberately not offered.

It is not a calibration tool. `scripts/plate.py` owns the frame, the landmarks and
the residuals; a distance measured off a crop from here is worth nothing until a
frame says what the pixels are.
"""

from __future__ import annotations

import argparse
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CACHE = ROOT / 'sources' / '.page-cache'

# The page offsets, from each book's own docs/sources/<book>/README.md. A book whose
# offset drifts gives ranges: (first book page, last book page, offset), first match
# wins. Ranges outside what a folio was actually checked against are NOT here, and a
# page outside them is refused rather than guessed at — the README says "assume
# nothing beyond them" and a silently wrong page is a wrong transcription.
BOOKS: dict[str, dict] = {
    'cpg': {
        'pdf': 'cpg-pocket-17th.pdf',
        'offsets': [(1, 400, 0)],
        'note': "Cutter's Practical Guide, Pocket Ed., 17th. PDF page = book page.",
    },
    'mtoc': {
        'pdf': 'mtoc-vol1-338pp.pdf',
        'offsets': [(6, 9, 9), (14, 32, 11), (35, 210, 13), (211, 215, 15), (263, 313, 17), (319, 319, 19)],
        'note': 'MTOC Vol. I, the 338-page scan — better on almost every page with a figure in it.',
    },
    'mtoc-alt': {
        'pdf': 'mtoc-vol1.pdf',
        'offsets': [(1, 32, 8), (36, 196, 10)],
        'note': 'MTOC Vol. I, the 341-page scan. Worth opening where the other sets a page solid — book p. 73.',
    },
    'mtoc2': {
        'pdf': 'mtoc-vol2.pdf',
        'offsets': [(122, 137, 8), (212, 214, 12), (229, 232, 16)],
        'note': 'MTOC Vol. II, 4th ed. Folios checked on pp. 122-137 (+8), 212-214 (+12) and 229-232 (+16); unnumbered photograph plates move it again after p. 232.',
    },
    'first-course': {
        'pdf': 'first-course.pdf',
        'offsets': [(1, 200, 4)],
        'note': 'A First Course in Gentlemen\'s Garment Cutting. Greyscale, not binarised: every fraction comes apart at 150 dpi.',
    },
    'vincent': {
        'pdf': 'vincent.pdf',
        'offsets': [(1, 35, 5), (36, 44, 7)],
        'note': "A Beginner's First Course in Cutting, Part I (Vincent & Iley). 1-bit, 600 dpi. Part I only checked; the scan repeats pp. 34-35, so p. 36 on is +7.",
    },
    'szaboszaklap': {
        'pdf': 'szaboszaklap-1941.pdf',
        'offsets': [(2, 3, 2)],
        'note': 'Szabószaklap, 1941, bound; every number starts again at p. 1. These offsets are January\'s. July\'s pp. 8-10 are PDF pages 104-106.',
    },
}


def pdf_page(book: str, page: int) -> int:
    spec = BOOKS[book]
    for lo, hi, off in spec['offsets']:
        if lo <= page <= hi:
            return page + off
    raise SystemExit(
        f'page.py: book page {page} is outside the offsets a folio has been checked against for "{book}".\n'
        f'          Checked ranges: ' + ', '.join(f'{lo}-{hi} (+{off})' for lo, hi, off in spec['offsets']) + '\n'
        '          Verify the offset by cropping the top 8% of a candidate page — the folio and running\n'
        '          head sit in the header — then add the range to BOOKS in this file.'
    )


def render(book: str, page: int, dpi: int) -> Path:
    """The full page at `dpi`, from cache if it is there."""
    out = CACHE / f'{book}-p{page}-{dpi}dpi.png'
    if out.exists():
        return out
    src = ROOT / 'sources' / BOOKS[book]['pdf']
    if not src.exists():
        raise SystemExit(f'page.py: {src} is not here. The scans are gitignored; see docs/sources/{book}/README.md')
    CACHE.mkdir(parents=True, exist_ok=True)
    n = pdf_page(book, page)
    stem = CACHE / f'.tmp-{book}-{page}-{dpi}'
    subprocess.run(
        ['pdftoppm', '-r', str(dpi), '-f', str(n), '-l', str(n), '-png', str(src), str(stem)],
        check=True,
    )
    made = sorted(CACHE.glob(f'.tmp-{book}-{page}-{dpi}*.png'))
    if not made:
        raise SystemExit(f'page.py: pdftoppm produced nothing for PDF page {n} of {src.name}')
    made[0].rename(out)
    for extra in made[1:]:
        extra.unlink()
    return out


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('book', nargs='?', help='cpg | mtoc | mtoc-alt | mtoc2 | first-course — or the path of any image')
    ap.add_argument('page', nargs='?', type=int, help='the page number PRINTED ON THE PAGE (omit for an image path)')
    ap.add_argument('--dpi', type=int, default=600, help='render resolution (default 600)')
    ap.add_argument('--crop', action='append', metavar='X,Y,W,H[,ZOOM]',
                    help='x,y,w,h in full-page pixels at this dpi, and optionally that crop\'s own '
                         'zoom. Repeatable: several crops come back as one contact sheet')
    ap.add_argument('--zoom', type=float, default=1.0, help='enlarge the crop by this factor, nearest-neighbour')
    ap.add_argument('--grid', action='store_true', help='draw a 200px grid over the output, labelled, to aim the next crop')
    ap.add_argument('--strips', nargs='?', type=int, const=2, metavar='COLS',
                    help='read the whole page: the ink cut into COLS columns (default 2) and then '
                         'into reader-sized strips, one file each')
    ap.add_argument('--list', action='store_true', help='the books and their checked page ranges')
    a = ap.parse_args()

    if a.list or not a.book:
        print()
        for key, spec in BOOKS.items():
            ranges = ', '.join(f'{lo}-{hi}' for lo, hi, _ in spec['offsets'])
            print(f'  {key:14} {spec["pdf"]:24} book pages {ranges}')
            print(f'  {"":14} {spec["note"]}')
        print()
        return
    # A path rather than a book: the same crop-and-zoom, on a plate already cut out of
    # its page. That is most of what a plate gets read with once it is committed, and
    # sending the reader back to a hand-written `Image.open(...).crop(...)` for it is how
    # the crop loop grew back the first time.
    as_path = Path(a.book)
    if a.page is None and (as_path.suffix.lower() in {'.png', '.jpg', '.jpeg'} or as_path.exists()):
        full = as_path if as_path.is_absolute() else (ROOT / as_path)
        if not full.exists():
            raise SystemExit(f'page.py: {full} is not here')
        from PIL import Image, ImageDraw  # noqa: F401 — same import as the book path below

        im = Image.open(full)
        print(f'\n  {full}')
        print(f'  image: {im.size[0]} x {im.size[1]} px  ({im.size[0] / a.dpi:.2f} x {im.size[1] / a.dpi:.2f} in at {a.dpi} dpi)')
        finish(a, im, full.stem, ImageDraw)
        return

    if a.book not in BOOKS:
        raise SystemExit(f'page.py: no book "{a.book}", and no such image. Try --list.')
    if a.page is None:
        raise SystemExit('page.py: which page? Give the number printed on the page.')

    full = render(a.book, a.page, a.dpi)

    from PIL import Image, ImageDraw  # imported here so --list works without Pillow

    im = Image.open(full)
    print(f'\n  {a.book} book p. {a.page}  =  PDF p. {pdf_page(a.book, a.page)}   {a.dpi} dpi')
    print(f'  full page: {im.size[0]} x {im.size[1]} px  ({im.size[0] / a.dpi:.2f} x {im.size[1] / a.dpi:.2f} in)')
    print(f'  {full}')
    finish(a, im, f'{a.book}-p{a.page}', ImageDraw)


def parse_crop(spec: str, default_zoom: float) -> tuple[int, int, int, int, float]:
    parts = spec.split(',')
    if len(parts) not in (4, 5):
        raise SystemExit('page.py: --crop wants x,y,w,h in pixels, with an optional fifth field for zoom')
    try:
        x, y, w, h = (int(v) for v in parts[:4])
        zoom = float(parts[4]) if len(parts) == 5 else default_zoom
    except ValueError:
        raise SystemExit(f'page.py: --crop {spec} is not x,y,w,h[,zoom]')
    return x, y, w, h, zoom


def panel(im, box, zoom: float, grid: bool, ImageDraw):
    """One crop, zoomed and gridded — the picture a single --crop produces."""
    from PIL import Image

    out = im.crop(box) if box != (0, 0, im.size[0], im.size[1]) else im
    if zoom != 1.0:
        out = out.resize((int(out.size[0] * zoom), int(out.size[1] * zoom)), Image.NEAREST)
    if grid:
        # Labelled in FULL-IMAGE pixels, which is what the next --crop wants — a grid
        # numbered in the crop's own coordinates would have to be translated by hand
        # every time, which is the arithmetic this is here to remove.
        out = out.convert('RGB')
        d = ImageDraw.Draw(out)
        step = 200
        for gx in range(box[0] - box[0] % step, box[2], step):
            sx = (gx - box[0]) * zoom
            d.line([(sx, 0), (sx, out.size[1])], fill=(220, 60, 60), width=1)
            d.text((sx + 3, 3), str(gx), fill=(220, 60, 60))
        for gy in range(box[1] - box[1] % step, box[3], step):
            sy = (gy - box[1]) * zoom
            d.line([(0, sy), (out.size[0], sy)], fill=(220, 60, 60), width=1)
            d.text((3, sy + 3), str(gy), fill=(220, 60, 60))
    return out


# What a reader shows an image at, on its long side. A contact sheet is ONE image, so
# every panel on it is scaled by the same factor to fit this — which is why the report
# prints each panel's magnification AFTER the cap rather than the zoom that was asked
# for. Panels do not each get their own budget.
DISPLAY_CAP = 2000


def sheet(panels, ImageDraw):
    """The panels in a grid, separated by a red rule, reading order left to right."""
    import math

    from PIL import Image

    cols = math.ceil(math.sqrt(len(panels)))
    rows = math.ceil(len(panels) / cols)
    rule = 6
    col_w = [0] * cols
    row_h = [0] * rows
    for i, p in enumerate(panels):
        col_w[i % cols] = max(col_w[i % cols], p.size[0])
        row_h[i // cols] = max(row_h[i // cols], p.size[1])
    w = sum(col_w) + rule * (cols - 1)
    h = sum(row_h) + rule * (rows - 1)
    out = Image.new('RGB', (w, h), (220, 60, 60))
    for i, p in enumerate(panels):
        x = sum(col_w[: i % cols]) + rule * (i % cols)
        y = sum(row_h[: i // cols]) + rule * (i // cols)
        out.paste(p.convert('RGB'), (x, y))
    return out


# A strip overlaps the one above it by this much, so a line of type cut in half is
# whole in one of them. Two lines of 600 dpi text.
STRIP_OVERLAP = 60


def strips(a, im, stem: str, cols: int) -> None:
    """The whole page, as reader-sized pieces of its own ink.

    The boxes are the page's, not a guess: the ink's bounding box cut into `cols`
    columns — these books are set two up — and each column cut into strips no longer
    than a reader shows. Nothing is zoomed, because at 600 dpi a column is already
    about 2000 px wide and this book's fractions come apart at 150.
    """
    ink = im.convert('L').point(lambda v: 255 if v < 200 else 0).getbbox()
    if ink is None:
        raise SystemExit('page.py: --strips found no ink on this page')
    x0, y0, x1, y1 = ink
    col_w = (x1 - x0) / cols
    out_paths = []
    CACHE.mkdir(parents=True, exist_ok=True)
    for c in range(cols):
        cx0 = int(x0 + c * col_w)
        cx1 = int(x0 + (c + 1) * col_w)
        step = max(200, DISPLAY_CAP - STRIP_OVERLAP)
        for i, sy in enumerate(range(y0, y1, step)):
            box = (cx0, sy, cx1, min(y1, sy + DISPLAY_CAP))
            if box[3] - box[1] < 40:
                continue
            out = CACHE / f'{stem}-col{c + 1}-strip{i + 1}.png'
            im.crop(box).save(out)
            out_paths.append((out, box))
    shrink = min(1.0, DISPLAY_CAP / max(int(col_w), DISPLAY_CAP))
    print(f'  ink: ({x0}, {y0})-({x1}, {y1})  {cols} columns of {int(col_w)} px, '
          f'strips of {DISPLAY_CAP} px overlapping {STRIP_OVERLAP}')
    if shrink < 1.0:
        print(f'  a column is wider than the {DISPLAY_CAP} px a reader shows — each strip arrives at x{shrink:.2f}')
    for out, box in out_paths:
        print(f'  {out}   ({box[0]}, {box[1]})-({box[2]}, {box[3]})')


def finish(a, im, stem: str, ImageDraw) -> None:
    """Crop, zoom, grid and save — the same for a rendered page and for a plate on disk."""
    if a.strips:
        strips(a, im, stem, a.strips)
        return
    full = (0, 0, im.size[0], im.size[1])
    specs = [parse_crop(c, a.zoom) for c in (a.crop or [])]
    if not specs and not (a.zoom != 1.0 or a.grid):
        return

    if not specs:
        panels = [panel(im, full, a.zoom, a.grid, ImageDraw)]
        tag, zooms = 'full', [a.zoom]
    else:
        panels, zooms = [], []
        for x, y, w, h, z in specs:
            panels.append(panel(im, (x, y, x + w, y + h), z, a.grid, ImageDraw))
            zooms.append(z)
            print(f'  crop: {w} x {h} px at ({x}, {y})  ({w / a.dpi:.2f} x {h / a.dpi:.2f} in)  zoom x{z:g}')
        tag = a.crop[0].replace(',', '-')

    if len(panels) == 1:
        out_im = panels[0]
        name = f'{stem}-{tag}-x{zooms[0]:g}{"-grid" if a.grid else ""}.png'
        print(f'  {out_im.size[0]} x {out_im.size[1]} px')
    else:
        out_im = sheet(panels, ImageDraw)
        import hashlib

        digest = hashlib.md5('|'.join(a.crop).encode()).hexdigest()[:8]
        name = f'{stem}-sheet{len(panels)}-{digest}{"-grid" if a.grid else ""}.png'
        shrink = min(1.0, DISPLAY_CAP / max(out_im.size))
        print(f'  sheet: {len(panels)} panels, reading order left to right, top to bottom')
        print(f'  {out_im.size[0]} x {out_im.size[1]} px — a reader caps it at {DISPLAY_CAP}, so each panel')
        print('  arrives at these magnifications: ' + ', '.join(f'x{z * shrink:.1f}' for z in zooms))
        if min(zooms) * shrink < 4:
            print('  BELOW x4 — split the batch if any of these is a doubtful fraction')

    CACHE.mkdir(parents=True, exist_ok=True)
    out = CACHE / name
    out_im.save(out)
    print(f'  {out}')


if __name__ == '__main__':
    main()
