#!/usr/bin/env python3
"""Lay a draft's outlines on the plate's ink and say where they part company.

    python3 scripts/curve-match.py <frame.json> <runs.json> [--tol 0.15] [--crop out.png]

`runs.json` comes from `scripts/dump-runs.ts` — each ring a polyline in draft
inches, y UP; the frame maps it onto the plate. For every sample the nearest
dark ink is found within a search radius; a stretch of consecutive samples
farther than --tol from ANY ink is reported with where it runs and how far it
gets. Nearest-any-ink is deliberately forgiving: a big deviation means the
drafted line is far from every drawn line, which is what a mismatch is.

--crop paints the whole plate with the draft overlaid (green where it sits on
ink, red where it doesn't) — the eye's version of the same report.
"""

import argparse
import json
import math
import os
import sys

from PIL import Image, ImageDraw

DARK = 128
SEARCH_IN = 0.5
STEP_IN = 0.05


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument('frame')
    ap.add_argument('runs')
    ap.add_argument('--tol', type=float, default=0.15)
    ap.add_argument('--crop', default=None)
    a = ap.parse_args()

    frame = json.load(open(a.frame))
    runs = json.load(open(a.runs))
    plate = os.path.join(os.path.dirname(a.frame), frame['plate'])
    img = Image.open(plate).convert('L')
    px = img.load()

    def to_px(x: float, y: float) -> tuple[float, float]:
        return (
            frame['sx'] * x + frame.get('sxy', 0) * y + frame['bx'],
            frame.get('syx', 0) * x + frame['sy'] * y + frame['by'],
        )

    # ponytail: brute scan of a disc per sample; plates are ~3000px and runs a few
    # hundred samples, fine. px/in from the frame's own x column.
    ppi = math.hypot(frame['sx'], frame.get('syx', 0))
    rad = int(SEARCH_IN * ppi)
    ring_px = [(dx, dy) for dx in range(-rad, rad + 1) for dy in range(-rad, rad + 1)
               if dx * dx + dy * dy <= rad * rad]
    ring_px.sort(key=lambda d: d[0] * d[0] + d[1] * d[1])

    def ink_dist(x: float, y: float) -> float:
        u, v = to_px(x, y)
        iu, iv = int(round(u)), int(round(v))
        for dx, dy in ring_px:
            j, k = iu + dx, iv + dy
            if 0 <= j < img.width and 0 <= k < img.height and px[j, k] < DARK:
                return math.hypot(dx, dy) / ppi
        return SEARCH_IN

    overlay = img.convert('RGB') if a.crop else None
    draw = ImageDraw.Draw(overlay) if overlay else None

    unit = runs.get('unit', 'in')
    print(f'{runs["key"]} on {frame["plate"]}  (tol {a.tol}{unit})')
    for name, poly in runs['rings'].items():
        # resample evenly so gap lengths mean something
        pts = []
        for i in range(1, len(poly)):
            x0, y0 = poly[i - 1]
            x1, y1 = poly[i]
            seg = math.hypot(x1 - x0, y1 - y0)
            n = max(1, int(seg / STEP_IN))
            for t in range(n):
                pts.append((x0 + (x1 - x0) * t / n, y0 + (y1 - y0) * t / n))
        devs = [ink_dist(x, y) for x, y in pts]
        if draw:
            for (x, y), d in zip(pts, devs):
                u, v = to_px(x, y)
                draw.ellipse((u - 2, v - 2, u + 2, v + 2),
                             fill=(200, 30, 30) if d > a.tol else (30, 160, 60))
        worst = max(devs)
        print(f'  {name}: mean {sum(devs) / len(devs):.3f}, worst {worst:.3f}')
        run_start = None
        for i, d in enumerate(devs + [0.0]):
            if d > a.tol and run_start is None:
                run_start = i
            elif d <= a.tol and run_start is not None:
                if (i - run_start) * STEP_IN >= 0.3:
                    seg = devs[run_start:i]
                    sx, sy = pts[run_start]
                    ex, ey = pts[i - 1]
                    print(f'    off the ink for {(i - run_start) * STEP_IN:.1f}{unit}: '
                          f'({sx:.1f},{sy:.1f}) to ({ex:.1f},{ey:.1f}), up to {max(seg):.2f} out')
                run_start = None
    if overlay:
        overlay.save(a.crop)
        print(f'  overlay: {a.crop}')


if __name__ == '__main__':
    sys.exit(main())
