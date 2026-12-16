#!/usr/bin/env python3
"""Read a Müller figure as VECTOR, not as ink.

`muller-figure.py`'s sibling, and the better instrument where it applies. That one
calibrates a rendered raster from its own construction lines and measures the ink;
this one takes the drawing itself. `Fundamentals_Menswear.pdf` stores its figures as
**stroked paths**, not as placed images — `pdftocairo -svg` gets them out with no
threshold, no line width and no scan to argue about. Where a figure is vector, a drawn
point is exact and there is nothing left to read.

Two things follow from that and they are why this file exists.

**The frame is proven from the construction lines, in the same page's own paths.** The
sleeve chapter draws its shoulder, biceps, elbow and sleeve-length horizontals as
separate two-point paths, so the scale comes out of the drawing rather than out of the
book's 1:6 promise. `frame` reports every long horizontal and vertical it finds, in
points, and what scale each pair of them implies.

**A drawn run comes out as a trace file.** `run` slices a path between two of its own
knots, converts to centimetres in the proven frame, and writes the `TraceFile` that
`src/draft/plateTrace.ts` draws from — knots plus the drawn position of each anchor.
That is how *"draw the sleeve cap line … as shown in the illustration"* is read when
the illustration is exact.

    # what is on the page, longest path first (index is the file's own order)
    python3 scripts/muller-vector.py paths 95

    # the construction lines, and the scale each span implies
    python3 scripts/muller-vector.py frame 95 --region 350,340,510,680

    # a run off one path, in cm, registered on the draft's own points
    python3 scripts/muller-vector.py run 95 --path 12 --slice 4:27 \\
        --frame 381.4832,670.86,4.7318 \\
        --anchors upperFrontTop=4,FAN=8,slantHalf=9,capBack=26 \\
        --out docs/sources/muller/two-piece-sleeve/upper-cap-trace.json

PDF page = book page + 1, as everywhere else in this repo. Needs `pdftocairo` (poppler).
"""

import argparse
import json
import math
import re
import subprocess
import sys
import tempfile
from pathlib import Path

PDF = Path(__file__).resolve().parent.parent / 'sources' / 'muller' / 'Fundamentals_Menswear.pdf'


def page_paths(page):
    """Every stroked path on a PDF page, as point lists in PDF user space (y UP)."""
    with tempfile.TemporaryDirectory() as tmp:
        out = Path(tmp) / 'p.svg'
        subprocess.run(['pdftocairo', '-svg', '-f', str(page), '-l', str(page), str(PDF), str(out)], check=True)
        svg = out.read_text()
    body = svg[svg.index('</defs>'):]
    runs = []
    for attrs in re.findall(r'<path\s([^>]*)/>', body):
        if 'stroke=' not in attrs:
            continue  # a filled glyph or arrowhead, not a drawn line
        d = re.search(r'd="([^"]*)"', attrs).group(1)
        toks = d.replace(',', ' ').split()
        nums = [float(t) for t in toks if not t.replace('.', '').replace('-', '').isalpha()]
        pts = [(nums[i], nums[i + 1]) for i in range(0, len(nums) - 1, 2)]
        if pts:
            runs.append(pts)
    return runs


def bbox(pts):
    xs = [p[0] for p in pts]
    ys = [p[1] for p in pts]
    return min(xs), max(xs), min(ys), max(ys)


def cmd_paths(a):
    runs = page_paths(a.page)
    order = sorted(range(len(runs)), key=lambda i: -len(runs[i]))
    for i in order[:a.limit]:
        x0, x1, y0, y1 = bbox(runs[i])
        length = sum(math.dist(runs[i][k - 1], runs[i][k]) for k in range(1, len(runs[i])))
        print(f'{i:4d}  n={len(runs[i]):3d}  x {x0:8.2f}..{x1:8.2f}  y {y0:8.2f}..{y1:8.2f}  len {length:8.1f}')


def cmd_frame(a):
    runs = page_paths(a.page)
    rx0, ry0, rx1, ry1 = (float(v) for v in a.region.split(',')) if a.region else (-1e9, -1e9, 1e9, 1e9)
    horiz, vert = [], []
    for pts in runs:
        if len(pts) != 2:
            continue
        (x0, y0), (x1, y1) = pts
        if not (rx0 <= min(x0, x1) and max(x0, x1) <= rx1 and ry0 <= min(y0, y1) and max(y0, y1) <= ry1):
            continue
        if abs(y1 - y0) < 0.05 and abs(x1 - x0) > 10:
            horiz.append((y0, min(x0, x1), max(x0, x1)))
        elif abs(x1 - x0) < 0.05 and abs(y1 - y0) > 10:
            vert.append((x0, min(y0, y1), max(y0, y1)))
    print('horizontals (y, x from, x to) — top of the page first')
    for y, x0, x1 in sorted(horiz, reverse=True):
        print(f'  y {y:9.3f}   x {x0:8.2f}..{x1:8.2f}')
    print('verticals (x, y from, y to)')
    for x, y0, y1 in sorted(vert):
        print(f'  x {x:9.3f}   y {y0:8.2f}..{y1:8.2f}')
    ys = sorted({round(y, 3) for y, _, _ in horiz}, reverse=True)
    print('\nspans between horizontals, and the cm each implies at 4.7244 pt/cm (a true 1:6)')
    for i in range(len(ys) - 1):
        d = ys[i] - ys[i + 1]
        print(f'  {ys[i]:9.3f} -> {ys[i+1]:9.3f}   {d:8.3f} pt   {d / 4.7244:7.3f} cm')


def cmd_run(a):
    runs = page_paths(a.page)
    pts = runs[a.path]
    i, j = (int(v) for v in a.slice.split(':'))
    x0, y0, scale = (float(v) for v in a.frame.split(','))
    cm = [(round((x - x0) / scale, 4), round((y - y0) / scale, 4)) for x, y in pts[i:j]]
    anchors = {}
    for spec in a.anchors.split(','):
        name, at = spec.split('=')
        anchors[name] = list(cm[int(at) - i])
    length = sum(math.dist(cm[k - 1], cm[k]) for k in range(1, len(cm)))
    out = {
        '_comment': a.comment.split('\n') if a.comment else [],
        'source': f'M. Müller & Sohn, Fundamentals Menswear, PDF p. {a.page} (book p. {a.page - 1}) — vector',
        'units': f'cm, y up, the figure’s own frame (origin {x0},{y0} pt, {scale} pt/cm)',
        'anchors': anchors,
        'lengthIn': round(length, 4),
        'knots': [list(p) for p in cm],
    }
    text = json.dumps(out, indent=1, ensure_ascii=False)
    if a.out:
        Path(a.out).write_text(text + '\n')
        print(f'wrote {a.out} — {len(cm)} knots, {length:.2f} cm, anchors {list(anchors)}')
    else:
        print(text)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest='cmd', required=True)
    p = sub.add_parser('paths'); p.add_argument('page', type=int); p.add_argument('--limit', type=int, default=25); p.set_defaults(fn=cmd_paths)
    p = sub.add_parser('frame'); p.add_argument('page', type=int); p.add_argument('--region'); p.set_defaults(fn=cmd_frame)
    p = sub.add_parser('run')
    p.add_argument('page', type=int)
    p.add_argument('--path', type=int, required=True)
    p.add_argument('--slice', required=True, help='i:j into that path’s own knots')
    p.add_argument('--frame', required=True, help='x0,y0,scale — origin in pt and pt per cm')
    p.add_argument('--anchors', required=True, help='name=knotIndex,... in the order the run is walked')
    p.add_argument('--comment', default='')
    p.add_argument('--out')
    p.set_defaults(fn=cmd_run)
    a = ap.parse_args()
    a.fn(a)


if __name__ == '__main__':
    sys.exit(main())
