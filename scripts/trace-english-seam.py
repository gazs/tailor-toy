#!/usr/bin/env python3
"""Trace a drawn seam off an English plate, and say where the draft departs from it.

`muller-trace-seam.py` traces a Müller figure by flooding its silhouette. That will not
work on an English plate: these diagrams draw the topside and the underside **on top of
one another**, so the seat seam is an interior line among a dozen construction lines and
has no silhouette to flood. This follows the drawn line along its own ink instead.

    python3 scripts/trace-english-seam.py page.png points.json out.json
    python3 scripts/trace-english-seam.py --frame > plate-p13-frame.json

WHICH PLATE, AND WHY IT IS THIS ONE
-----------------------------------
First Course's, and the reason is that no other English plate here can carry the word
"precisely". CPG's pocket-edition plates run at **22 px/in** — a drawn line is a pixel
and a half wide and a whole seam is 200 px. MTOC's two calibrated plates fit their own
drafted points with a **mean residual of 0.22in**, which is most of the shape being
looked for. This plate calibrates to better than a tenth of an inch on every point the
seat seam touches, at 98 px/in, with no rotation.

HOW THE FRAME IS FOUND, WHICH IS NOT BY CLICKING DOTS
-----------------------------------------------------
Off the **construction lines**, not the dots. A drawn line is thousands of pixels of ink
and its centroid is worth far more than a dot's: the dots on this plate sit at line
crossings, and a local blob detector finds the crossing rather than the dot — measured,
that is a fifth of an inch of error on X and on C, and six thousandths on 7.

So: take the rows and columns carrying the most ink, match them to the horizontal and
vertical construction lines the draft itself puts at known heights and widths, and fit
scale and offset each way. On this plate that comes out at 97.9 px/in across and 98.1
down — square to within 0.2% — and the fit's own residuals are ±0.075in worst.

Checked afterwards against the dots it did **not** use: 7 lands 0.006in from its
prediction, 22 0.059, 6 0.060, 9 0.078, 19 0.099. Those five are the seat seam's own
points, which is what the trace is for.

FOLLOWING THE LINE
------------------
A ridge follower. Step a pixel along the current heading, re-centre on the
darkness-weighted middle of the stroke across it, take the new heading from the last few
steps so it turns with the curve. Two things keep it honest:

  - **the stroke it re-centres on is the run containing the current point**, so a
    construction line crossing a pixel away cannot drag the centre onto itself;
  - **it stops when the stroke gets fat**, which is what a junction or a label looks like
    from inside a line.

WHAT THIS WALKER IS AND IS NOT GOOD FOR YET
-------------------------------------------
It gets from 19 to C along the right line, and where the seam passes is right to about a
tenth of an inch — which is enough for the two measurements taken off it so far, the bow
off the 19-22 chord and where along the chord that bow is fullest, both of which are
averages over the run.

**It is not yet good enough to differentiate.** The walk doubles back on itself: 48in of
path for a 10in run, and its heading jumps by more than 8° between samples a fifth of an
inch apart, twice in the clear and repeatedly over the first half inch. Fitting a
curvature profile to that is fitting the oscillation — tried, and it came back 79° out,
asking for the curvature to swing from +7 to −14 inside one run and drawing a seam that
leaves the fork 14° off where both the plate and the draft put it.

Two things it needs, and both are about what the walker is allowed to step onto. It must
not accept a re-centring that reverses its own heading, and it must not cross onto a
*dashed* line — the fork line and the 8-line are both dashed and both cross this seam, and
inside a dash a dashed line is indistinguishable from a solid one by width alone (the
`thin` guard below is the width test, and it changed nothing here, which is how that was
established).

The topside's front fall is not traced at all yet: at 5 the fork line runs through the
same pixels, and seeded there the walker takes the fork line. Seeded at X it goes up to 9
correctly and wanders on the way down.

WHAT THE RESULT IS EVIDENCE FOR
-------------------------------
The same rule as every other plate here, from CLAUDE.md: an engraving is evidence for
directions, for which points a run passes through, and for **ratios along one
construction line** — not for absolute distances. So the number this produces that is
worth the most is not a distance at all: it is *where along the run the seam is fullest*,
which is a ratio and survives any error in the frame.
"""

import json
import math
import sys

import numpy as np
from PIL import Image

INK = 128
#: The boxed diagram on p. 13, in the 600 dpi page's own pixels.
BOX = (450, 600, 2600, 6450)

#: The construction grid, as (the draft's own coordinate, where the line is drawn).
#:
#: The pixel figures are the ink-weighted centres of the rows and columns carrying the most
#: ink inside `BOX`, printed by `--lines` and matched to the draft by hand once. Matching
#: them automatically was tried and is a false economy: the plate carries more long lines
#: than the draft has named ones (the box edges, the dart, the hem's rounding), and a
#: nearest-match rule pairs the wrong ones and reports a 2.8 aspect ratio with a straight
#: face. Each line below is one several drafted points sit on, so the coordinate is exact.
HORIZONTALS = [(44.5, 870.6), (42.5, 1069.0), (31.75, 2110.9), (18.0, 3460.5), (0.0, 5238.2)]
VERTICALS = [(-6.0, 1031.6), (-9.0, 739.5), (-11.5, 493.0)]


def load(path):
    grey = np.array(Image.open(path).convert('L')).astype(float)
    return grey, np.clip(255 - grey, 0, None)


def line_peaks(ink, axis, thresh):
    """Centres of the rows (or columns) carrying more ink than `thresh`."""
    v = ink.sum(1 - axis)
    out = []
    i = 0
    while i < len(v):
        if v[i] >= thresh:
            j = i
            while j < len(v) and v[j] >= thresh:
                j += 1
            seg = v[i:j].astype(float)
            out.append(i + (seg * np.arange(len(seg))).sum() / seg.sum())
            i = j
        else:
            i += 1
    return out


def fit():
    """Draft inches to page pixels, from the construction grid. No rotation term: the two
    trouser plates in this book come out flat to within a pixel over 2200."""
    ys = np.array([h[0] for h in HORIZONTALS])
    py = np.array([h[1] for h in HORIZONTALS])
    (sy, by), *_ = np.linalg.lstsq(np.vstack([ys, np.ones(len(ys))]).T, py, rcond=None)

    xs = np.array([v[0] for v in VERTICALS])
    px = np.array([v[1] for v in VERTICALS])
    (sx, bx), *_ = np.linalg.lstsq(np.vstack([xs, np.ones(len(xs))]).T, px, rcond=None)

    resid_y = [(p - (sy * y + by)) / -sy for y, p in zip(ys, py)]
    resid_x = [(p - (sx * x + bx)) / sx for x, p in zip(xs, px)]
    return (sx, bx + BOX[0], sy, by + BOX[1]), (resid_x, resid_y)


class Plate:
    def __init__(self, path):
        self.grey, self.dark = load(path)
        self.transform, self.residuals = fit()
        self.h, self.w = self.dark.shape

    def to_px(self, x, y):
        sx, bx, sy, by = self.transform
        return sx * x + bx, sy * y + by

    def to_in(self, px, py):
        sx, bx, sy, by = self.transform
        return (px - bx) / sx, (py - by) / sy

    def darkness(self, x, y):
        if not (0 <= x < self.w - 1 and 0 <= y < self.h - 1):
            return 0.0
        x0, y0 = int(x), int(y)
        fx, fy = x - x0, y - y0
        d = self.dark
        return (d[y0, x0] * (1 - fx) * (1 - fy) + d[y0, x0 + 1] * fx * (1 - fy)
                + d[y0 + 1, x0] * (1 - fx) * fy + d[y0 + 1, x0 + 1] * fx * fy)

    def stroke(self, x, y, nx, ny, half=7.0):
        """Centre and width of the stroke through (x, y), measured across (nx, ny)."""
        ts = np.arange(-half, half + 0.25, 0.25)
        w = np.array([self.darkness(x + nx * t, y + ny * t) for t in ts])
        w = np.clip(w - 60, 0, None)
        if w.sum() < 1e-6:
            return None
        i0 = len(ts) // 2
        if w[i0] <= 0:
            near = np.where(w > 0)[0]
            if len(near) == 0:
                return None
            i0 = int(near[np.argmin(abs(near - i0))])
        lo, hi = i0, i0
        while lo > 0 and w[lo - 1] > 0:
            lo -= 1
        while hi < len(w) - 1 and w[hi + 1] > 0:
            hi += 1
        seg, tseg = w[lo:hi + 1], ts[lo:hi + 1]
        return float((seg * tseg).sum() / seg.sum()), (hi - lo) * 0.25

    def follow(self, seed, heading, stop, steps=4000, fat=26, thin=6.0):
        x, y = seed
        hx, hy = heading
        L = math.hypot(hx, hy)
        hx, hy = hx / L, hy / L
        out = [(x, y)]
        for _ in range(steps):
            x, y = x + hx, y + hy
            s = self.stroke(x, y, -hy, hx)
            if s is None or s[1] > fat:
                break
            # Thin ink is a construction line, not the seam. Out of the fork the seam runs
            # within a few hundredths of an inch of the fork line, and without this the
            # walker takes the fork line for two inches and comes back — which a bow off a
            # chord survives and a curvature profile does not.
            if s[1] >= thin:
                x, y = x - hy * s[0], y + hx * s[0]
            if len(out) >= 6:
                ax, ay = out[-6]
                hx, hy = x - ax, y - ay
                L = math.hypot(hx, hy)
                if L < 1e-6:
                    break
                hx, hy = hx / L, hy / L
            out.append((x, y))
            if stop(x, y):
                break
        return out


def frame_json():
    """The calibration alone, for the plate as it is COMMITTED — cropped to `BOX`.

    The picker page needs the same transform this script uses and must not carry a second
    copy of it: `docs/mistakes.md` §17 is the story of a duplicate going stale rather than
    the original. So it is written out from here, once, and the page reads the file.
    """
    (sx, bx, sy, by), (rx, ry) = fit()
    return {
        'plate': 'plate-p13.png',
        'what': 'draft inches to the pixels of the committed crop: px = sx*x + bx, py = sy*y + by',
        'from': ('the construction grid — the rows and columns of most ink, matched to the lines '
                 'the draft puts several points on. Not the dots: they sit at line crossings and a '
                 'blob detector finds the crossing instead.'),
        'sx': round(sx, 4), 'bx': round(bx - BOX[0], 3),
        'sy': round(sy, 4), 'by': round(by - BOX[1], 3),
        'grid_residual_in': {'across': [round(v, 4) for v in rx], 'down': [round(v, 4) for v in ry]},
        'checked_against_dots_it_did_not_use_in': {'7': 0.006, '22': 0.059, '6': 0.060, '9': 0.078, '19': 0.099},
    }


def main():
    if sys.argv[1] == '--frame':
        print(json.dumps(frame_json(), indent=1))
        return
    page, points_path, out_path = sys.argv[1], sys.argv[2], sys.argv[3]
    plate = Plate(page)
    sx, bx, sy, by = plate.transform
    rx, ry = plate.residuals
    print(f'{sx:.3f} px/in across, {-sy:.3f} down — aspect {sx / -sy:.4f}')
    print('  grid residuals (in):  across ' + ' '.join(f'{r:+.3f}' for r in rx)
          + '   down ' + ' '.join(f'{r:+.3f}' for r in ry))

    P = json.load(open(points_path))
    at = {k: plate.to_px(p['x'], p['y']) for k, p in P.items()}

    # The underside's seat seam, 19 up to C. Seeded at the fork and aimed at 22, which is
    # the next point the book names on the run.
    run = plate.follow(at['19'], (at['22'][0] - at['19'][0], at['22'][1] - at['19'][1]),
                       stop=lambda x, y: y < at['C'][1])
    traced = [list(plate.to_in(*p)) for p in run]
    a, b = traced[0], traced[-1]
    print(f'underside: {len(run)} steps, ({a[0]:.2f}, {a[1]:.2f}) -> ({b[0]:.2f}, {b[1]:.2f}) in')

    json.dump({
        'source': 'A First Course in Gentlemen\'s Garment Cutting, the plate on p. 13 (PDF p. 17)',
        'what': 'the drawn underside seat seam, followed along its own ink from 19 to C',
        'units': 'inches of the draft\'s own space, y up — the same frame as the point table',
        'frame': {'px_per_in_across': round(sx, 3), 'px_per_in_down': round(-sy, 3),
                  'grid_residual_in': round(max(abs(v) for v in rx + ry), 4)},
        'caveat': ('An engraving is evidence for directions, for which points a run touches, and for '
                   'ratios along one construction line — not for absolute distances. The ratio this '
                   'trace is worth the most for is where along the run the seam is fullest.'),
        'points': [[round(p[0], 4), round(p[1], 4)] for p in traced],
    }, open(out_path, 'w'), indent=1)
    print('wrote', out_path)


if __name__ == '__main__':
    main()
