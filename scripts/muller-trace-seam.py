#!/usr/bin/env python3
"""Trace the drawn crotch seam out of Müller's "Blend the Seam Transitions" figure.

`muller-figure.py` measures *spans* in a Müller raster — where a line is, how far apart
two are. This one wants the whole of a drawn curve, which is a different instrument: the
figure on book p. 19 joins the front and back patterns at the inseam and draws the crotch
seam across the join as one run, which is exactly `draft/seatSeam.ts`'s subject. Tracing
it gives an independent check on the seam this repo builds — and, if the tailor wants one,
a digitised ruler.

    python3 scripts/muller-trace-seam.py page-020.png docs/sources/muller/one-pleat-trousers/blend-seam.json

Wants the page rendered at 600 dpi:

    pdftoppm -f 20 -l 20 -r 600 -png sources/muller/Fundamentals_Menswear.pdf /tmp/p

WHAT THE FIGURE IS, WHICH DECIDES HOW MUCH IT IS WORTH
------------------------------------------------------
`pdfimages -list -f 20 -l 20` reports three JPEGs at **200 ppi**: this page's figures are
raster, where the Pattern Adaptation chapter's (p. 22-23) carry no images at all and are
vector. So the curve traced here is a 200-ppi JPEG upsampled 3x, and it belongs to the
**stale-artwork cohort** the one-pleat README records — its hipline sits 7.0 cm above the
crotch line where the text computes 8.1. The seat seam in `muller/onePleatSeatSeam.ts` is
built on the vector figures, which are the better evidence. This trace is a check on that
work, not a replacement for its sources.

HOW THE CURVE COMES OUT
-----------------------
1. Flood the page from a corner, stopped by **any** ink. Eroding to the bold outline first
   would be tidier — the labels and construction lines are 3-4 px against the outline's
   8-13 — but the wavy break lines closing the pieces at the bottom are thin too, and
   eroding them opens the silhouette and the fill escapes.
2. Flood again from a seed inside the front pattern, blocked only by the *outside*. The
   construction lines subdivide the interior, so a fill blocked by ink finds one cell of
   the front and nothing else; blocked by the outside it crosses them and takes the whole
   joined silhouette.
3. Trace that silhouette's boundary (Moore neighbourhood), then step inward along the
   local normal while still in ink and take half the run — the drawn line's **centre**,
   not its outer edge. The stroke is about 10 px = 0.25 cm here, so reading its edge would
   put every point an eighth of a centimetre out.
4. Drop boundary points whose inward run is under 6 px. Those are the construction lines
   poking out of the silhouette and the two label arrows touching it — thin things the
   fill had to be blocked by and the curve must not follow.
5. Cut the seam out of the closed boundary between the two waist corners, keeping the half
   that passes the fork, and resample it by arc length.

Coordinates come out in **centimeters of pattern**, y up, **fork at the origin**, and
mirrored in x so the fly waist is at +x — `trouserCatalog.ts#seatSeamOf`'s convention, so
the trace and the drafts can be put side by side without either being turned first.

THE FRAME, PROVEN FROM THE FIGURE'S OWN CONSTRUCTION
-----------------------------------------------------
Never the nominal scale alone. Two spans the draft states exactly:

  - the crotch line from the side seam to the fork = 32.6 cm (points `crotch` to `fork`)
  - the centre front from the waist edge down to the crotch line = 22 cm

They come out at 38.6 and 39.5 px/cm against the stated 1:6's 39.37 at 600 dpi — so the
figure is within 1.3% of its promise, and up to 2.6% anisotropic between them. The
conversion below uses the stated 1:6; a third argument overrides it, and the two measured
spans are printed on every run so the disagreement is in sight rather than in a comment.

Needs numpy and Pillow, as the other two.
"""

import json
import sys

import numpy as np
from PIL import Image, ImageDraw

# Figure 1 on book p. 19, in the 600 dpi page's own pixels, and the caption below it —
# blanked because its numeral is as bold as the outline and would be traced as a shape.
BOX = (900, 4150, 4300, 6500)
CAPTION = (0, 1830, 1300, 2350)
SEED = (600, 1200)              # a white pixel inside the front pattern
INK = 150                       # grey below this is ink
STROKE_MIN = 6                  # px; thinner than this is a construction line, not the outline
PX_PER_CM = 600 / 2.54 / 6      # the chapter's stated 1:6, at 600 dpi
SAMPLE_CM = 0.5                 # resample the traced curve at this spacing

# Landmarks on the figure, in crop pixels: the two ends of the seam and the fork between
# them. The fork is where the seam crosses the drawn crotch line, which is where the draft
# puts it too, so this is the figure's own construction and not an eye.
CF_WAIST = (1114, 158)
CB_WAIST = (2434, 263)
FORK = (1330.2, 1028.5)

# What the draft says the two calibration spans are, in cm.
SIDE_TO_FORK = 32.6
CF_WAIST_TO_CROTCH = 22.0


def fill(blocked, seed):
    """Scanline flood of everything reachable from `seed` without crossing `blocked`."""
    free = ~blocked
    h, w = free.shape
    out = np.zeros_like(free)
    stack = [(seed[1], seed[0], seed[0])]
    while stack:
        y, x0, x1 = stack.pop()
        if y < 0 or y >= h:
            continue
        row, done = free[y], out[y]
        for x in range(x0, x1 + 1):
            if not row[x] or done[x]:
                continue
            l = x
            while l > 0 and row[l - 1] and not done[l - 1]:
                l -= 1
            r = x
            while r < w - 1 and row[r + 1] and not done[r + 1]:
                r += 1
            done[l:r + 1] = True
            stack.append((y - 1, l, r))
            stack.append((y + 1, l, r))
    return out


NEIGHBOURS = [(-1, 0), (-1, 1), (0, 1), (1, 1), (1, 0), (1, -1), (0, -1), (-1, -1)]


def boundary(mask):
    """The mask's outer boundary, in order, by Moore-neighbour tracing."""
    ys, xs = np.where(mask)
    h, w = mask.shape
    start = (int(ys.min()), int(xs[ys == ys.min()].min()))
    pts, cur, back = [start], start, 6
    while True:
        for k in range(8):
            d = NEIGHBOURS[(back + 1 + k) % 8]
            p = (cur[0] + d[0], cur[1] + d[1])
            if 0 <= p[0] < h and 0 <= p[1] < w and mask[p]:
                back = ((back + 1 + k) % 8 + 4) % 8
                cur = p
                pts.append(p)
                break
        else:
            break
        if cur == start and len(pts) > 10:
            break
    return np.array([[x, y] for y, x in pts], float)


def centreline(edge, ink, span=8, reach=40):
    """Each boundary point moved to the middle of the stroke it sits on."""
    out = []
    n = len(edge)
    for i in range(n):
        t = edge[(i + span) % n] - edge[(i - span) % n]
        length = np.hypot(*t)
        if length < 1e-9:
            continue
        t /= length
        normal = np.array([-t[1], t[0]])
        p = edge[i]

        def run(d):
            k = 0
            while k < reach:
                q = p + d * (k + 1)
                xi, yi = int(round(q[0])), int(round(q[1]))
                if not (0 <= yi < ink.shape[0] and 0 <= xi < ink.shape[1]) or not ink[yi, xi]:
                    break
                k += 1
            return k

        a, b = run(normal), run(-normal)
        d, k = (normal, a) if a >= b else (-normal, b)
        if k < STROKE_MIN:
            continue
        out.append(p + d * (k / 2))
    return np.array(out)


def nearest(points, to):
    return int(np.argmin(np.hypot(points[:, 0] - to[0], points[:, 1] - to[1])))


def resample(points, step):
    """Even spacing along the polyline, so a curvature read off it is not read off noise."""
    d = np.hypot(*np.diff(points, axis=0).T)
    s = np.concatenate([[0], np.cumsum(d)])
    want = np.arange(0, s[-1], step)
    return np.column_stack([np.interp(want, s, points[:, 0]), np.interp(want, s, points[:, 1])]), s[-1]


def main():
    page, out_path = sys.argv[1], sys.argv[2]
    px_per_cm = float(sys.argv[3]) if len(sys.argv) > 3 else PX_PER_CM

    im = Image.open(page).convert('L').crop(BOX)
    ImageDraw.Draw(im).rectangle(CAPTION, fill=255)
    grey = np.asarray(im)
    ink = grey < INK

    outside = fill(ink, (2, 2))
    silhouette = fill(outside, SEED)
    centre = centreline(boundary(silhouette), ink)

    # The frame, from the figure's own construction rather than from the stated scale.
    def at_row(y, lo, hi, tol=2.0):
        m = (np.abs(centre[:, 1] - y) < tol) & (centre[:, 0] > lo) & (centre[:, 0] < hi)
        return float(np.mean(centre[m][:, 0])) if m.sum() else float('nan')

    def waist_at(x, tol=8.0):
        """The waist edge's height at a column — the topmost traced point there, not the
        mean, because near the C.F. corner the same column also carries the C.F. edge."""
        m = (np.abs(centre[:, 0] - x) < tol) & (centre[:, 1] < 400)
        return float(np.min(centre[m][:, 1])) if m.sum() else float('nan')

    side = at_row(FORK[1], 0, 400)
    across = (FORK[0] - side) / SIDE_TO_FORK
    down = (FORK[1] - waist_at(CF_WAIST[0] - 40)) / CF_WAIST_TO_CROTCH
    print(f'frame: {across:.2f} px/cm across the crotch line, {down:.2f} px/cm down the C.F.,'
          f' stated 1:6 = {PX_PER_CM:.2f}; using {px_per_cm:.2f}', file=sys.stderr)

    i0, i1 = nearest(centre, CF_WAIST), nearest(centre, CB_WAIST)
    both = [centre[i0:i1 + 1] if i0 <= i1 else np.vstack([centre[i0:], centre[:i1 + 1]]),
            centre[i1:i0 + 1] if i1 <= i0 else np.vstack([centre[i1:], centre[:i0 + 1]])]
    seam = min(both, key=lambda c: np.min(np.hypot(c[:, 0] - FORK[0], c[:, 1] - FORK[1])))

    cm = (seam - np.array(FORK)) / px_per_cm
    cm[:, 1] *= -1        # page y down -> drafting y up
    cm[:, 0] *= -1        # the figure draws the fly to the left; seatSeamOf puts it right
    if cm[0][1] < cm[-1][1] or cm[0][0] > cm[-1][0]:
        pass
    if cm[0][0] > cm[-1][0]:
        cm = cm[::-1]     # run from the back waist, as every seat seam here does
    sampled, length = resample(cm, SAMPLE_CM)

    print(f'seam: {length:.2f} cm, {len(sampled)} points at {SAMPLE_CM} cm,'
          f' {sampled[0].round(2).tolist()} -> {sampled[-1].round(2).tolist()}', file=sys.stderr)
    json.dump(
        {
            'source': 'M. Müller & Sohn, Fundamentals Menswear, p. 19, "Blend the Seam Transitions", fig. 1',
            'what': 'the drawn crotch seam, front and back joined at the inseam, traced from the figure',
            'units': 'cm of pattern, y up, fork at the origin, fly waist at +x',
            'caveat': 'a 200 ppi JPEG from the stale-artwork cohort: this figure draws the hipline 7.0 cm '
                      'above the crotch line where the text computes 8.1. The vector figures on pp. 22-23 '
                      'are the better evidence and are what onePleatSeatSeam.ts is built on.',
            'frame': {'px_per_cm_used': round(px_per_cm, 3),
                      'px_per_cm_across': round(across, 3),
                      'px_per_cm_down': round(down, 3)},
            'length_cm': round(float(length), 3),
            'points': [[round(float(x), 3), round(float(y), 3)] for x, y in sampled],
        },
        open(out_path, 'w'),
        indent=1,
    )
    # One point per line: a hundred and thirty-five coordinate pairs at indent=1 is four
    # hundred lines of nothing, and the file is meant to be read.
    text = open(out_path).read()
    import re
    text = re.sub(r'\[\n\s+(-?[\d.]+),\n\s+(-?[\d.]+)\n\s+\]', r'[\1, \2]', text)
    open(out_path, 'w').write(text)


if __name__ == '__main__':
    main()
