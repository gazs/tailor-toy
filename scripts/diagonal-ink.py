#!/usr/bin/env python3
"""Where the plate's ink crosses a diagonal ray, in draft inches.

The trade's crotch-depth check, run on the engraving itself: from the crotch
corner along the bisector diagonal, every dark run of ink the ray passes
through, with its distance from the corner. The caller says which cluster is
the fall and which the seat by LOOKING — pass --crop to get the ray drawn on
the plate for exactly that.

    python3 scripts/diagonal-ink.py <frame.json> --from X,Y --dir DX,DY \
        [--len 4] [--crop out.png]

--from and --dir are in draft inches, draft y UP (the frame handles the flip).
Clusters under --min-run inches of ink (default 0.005) are noise and dropped.
"""

import argparse
import json
import math
import os
import sys

from PIL import Image, ImageDraw

# ponytail: 3x3 min-luminance sampling and a fixed threshold; a hairline on a
# clean scan is well under 128 and every committed plate here is clean.
DARK = 128
STEP_IN = 0.005


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument('frame')
    ap.add_argument('--from', dest='origin', required=True)
    ap.add_argument('--dir', dest='direction', required=True)
    ap.add_argument('--len', dest='length', type=float, default=4.0)
    ap.add_argument('--min-run', type=float, default=0.005)
    ap.add_argument('--crop', default=None)
    a = ap.parse_args()

    frame = json.load(open(a.frame))
    plate = os.path.join(os.path.dirname(a.frame), frame['plate'])
    img = Image.open(plate).convert('L')
    px = img.load()

    ox, oy = (float(v) for v in a.origin.split(','))
    dx, dy = (float(v) for v in a.direction.split(','))
    n = math.hypot(dx, dy)
    dx, dy = dx / n, dy / n

    def to_px(x: float, y: float) -> tuple[float, float]:
        return (
            frame['sx'] * x + frame.get('sxy', 0) * y + frame['bx'],
            frame.get('syx', 0) * x + frame['sy'] * y + frame['by'],
        )

    def dark(x: float, y: float) -> bool:
        u, v = to_px(x, y)
        iu, iv = int(round(u)), int(round(v))
        if not (1 <= iu < img.width - 1 and 1 <= iv < img.height - 1):
            return False
        return min(px[iu + i, iv + j] for i in (-1, 0, 1) for j in (-1, 0, 1)) < DARK

    clusters: list[tuple[float, float]] = []
    start = None
    t = 0.0
    while t <= a.length:
        if dark(ox + dx * t, oy + dy * t):
            if start is None:
                start = t
        elif start is not None:
            clusters.append((start, t))
            start = None
        t += STEP_IN
    if start is not None:
        clusters.append((start, a.length))

    print(f'ray from ({ox}, {oy}) along ({dx:.3f}, {dy:.3f}), {a.length}in, on {frame["plate"]}')
    kept = [(s, e) for s, e in clusters if e - s >= a.min_run]
    for s, e in kept:
        print(f'  ink {(s + e) / 2:6.2f} in   ({s:.2f} to {e:.2f}, {e - s:.2f} wide)')
    if not kept:
        print('  no ink on the ray')

    if a.crop:
        u0, v0 = to_px(ox, oy)
        u1, v1 = to_px(ox + dx * a.length, oy + dy * a.length)
        pad = 80
        box = (
            int(min(u0, u1)) - pad, int(min(v0, v1)) - pad,
            int(max(u0, u1)) + pad, int(max(v0, v1)) + pad,
        )
        out = img.convert('RGB').crop(box)
        d = ImageDraw.Draw(out)
        d.line((u0 - box[0], v0 - box[1], u1 - box[0], v1 - box[1]), fill=(220, 30, 30), width=2)
        for s, e in kept:
            m = (s + e) / 2
            u, v = to_px(ox + dx * m, oy + dy * m)
            d.ellipse((u - box[0] - 5, v - box[1] - 5, u - box[0] + 5, v - box[1] + 5), outline=(30, 120, 220), width=2)
        out.save(a.crop)
        print(f'  crop: {a.crop}')


if __name__ == '__main__':
    sys.exit(main())
