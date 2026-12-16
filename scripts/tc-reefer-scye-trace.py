#!/usr/bin/env python3
"""Trace the forepart's armhole as the Tailor & Cutter's 1938 D.B. Reefer plate draws it —
FS down through the front pitch to the bottom and round to FA — and write it as a trace
file, so that the drawn scye can be laid as a shaper.

    python3 scripts/tc-reefer-scye-trace.py [--check out.png]

`scripts/plate-follow.py` cannot walk this run: from FS the shoulder seam, the dashed
`½″` chord to FP and the scye all leave the same dot, its predictor takes the chord, and
the `½` label written along the chord ends the walk. So this reads the plate by the one
thing true of the armhole and nothing else on the page: **it is the outline of a closed
white region**. The hole's interior is flood-filled from a point inside it, with the
dash-dot shoulder line painted solid so the fill cannot leak out through its gaps, and
the front scye is the fill's own boundary — the rightmost filled pixel on every row down
the front, the lowest on every column along the bottom, the leftmost on every row up to
FA. Labels, the chord and the breast line are islands inside the fill and never reach the
boundary; the one thing that does is the cross drawn at FP, whose bar crosses the curve,
and those rows are left out and bridged by the smoothing.

The frame is `plate-frame.json`'s, proved off the page's own construction lines; the
anchors are `scye-landmarks.json`. The smoothing and the resampling are plate-follow's
own, imported, so the file comes out in the one format.
"""

import json
import math
import os
import sys
from collections import deque

import numpy as np
from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(__file__))
from importlib import import_module  # noqa: E402

follow = import_module("plate-follow")

HERE = os.path.join(os.path.dirname(__file__), "..", "docs", "sources", "tailor-and-cutter", "db-reefer-1938")
PLATE = os.path.join(HERE, "plate.jpg")
FRAME = json.load(open(os.path.join(HERE, "plate-frame.json")))
MARKS = json.load(open(os.path.join(HERE, "scye-landmarks.json")))["landmarks"]

ink = np.array(Image.open(PLATE).convert("L")) < 128
H, W = ink.shape


def px(id_):
    return tuple(MARKS[id_]["px"])


def inches(q):
    return [round((q[0] - FRAME["bx"]) / FRAME["sx"], 4), round((q[1] - FRAME["by"]) / FRAME["sy"], 4)]


def hole():
    """The armhole's white interior, flood-filled from inside it.

    The shoulder line is dash-dot and the fill would leak through its gaps into the sheet,
    so it is painted solid from FS back across the top of the hole first. Everything else
    round the hole is drawn solid — the scye itself, the back side line and the two level
    underarm runs.
    """
    xs, ys = px("FS")
    wall = ink.copy()
    wall[int(round(ys)) - 1 : int(round(ys)) + 2, int(xs) - 130 : int(xs) + 1] = True
    seed = (int(ys) + 100, int(xs) - 50)
    assert not wall[seed], "the fill's seed is on ink"
    filled = np.zeros_like(wall)
    q = deque([seed])
    filled[seed] = True
    while q:
        y, x = q.popleft()
        for ny, nx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
            if 0 <= ny < H and 0 <= nx < W and not filled[ny, nx] and not wall[ny, nx]:
                filled[ny, nx] = True
                q.append((ny, nx))
    rows, cols = np.nonzero(filled)
    print(
        "hole: %d px, rows %d-%d, cols %d-%d" % (filled.sum(), rows.min(), rows.max(), cols.min(), cols.max())
    )
    assert rows.max() - rows.min() < 400 and cols.max() - cols.min() < 400, "the fill leaked out of the armhole"
    return filled


def stroke_centre(line, start, way):
    """The centre of the ink run that starts at `start` in `line`, walking `way`."""
    i = start
    while 0 <= i + way < len(line) and line[i + way]:
        i += way
    return (start + i) / 2


def front_scye(filled):
    xfs, yfs = px("FS")
    xfp, yfp = px("FP")
    xfa, yfa = px("FA")
    pts = []
    # Down the front: the rightmost filled pixel on each row, then the stroke to its right.
    # The curve is read as that stroke's RIGHT edge less half its own width, not its centre:
    # for the first inch below FS the dashed chord lies against the inside of the curve and
    # the two are one run of ink, and its centre sits a pixel or two inside the curve — which
    # over half an inch is a 6 degree hook out of the shoulder point that the page does not
    # draw. The curve is the outermost ink on every one of these rows, so its right edge is
    # its own whatever is merged into its left. The width is the stroke's median where it
    # runs alone. The cross at FP has a horizontal bar that meets the curve; those rows are
    # skipped.
    turn = int(yfp) + 22
    edges = []
    for y in range(int(yfs) + 6, turn):
        if abs(y - yfp) <= 5:
            continue
        x = np.nonzero(filled[y])[0].max() + 1
        r = x
        while r + 1 < W and ink[y, r + 1]:
            r += 1
        edges.append((y, x, r))
    alone = [r - x + 1 for y, x, r in edges if y > yfs + 40 and r - x + 1 <= 3]
    half = (float(np.median(alone)) - 1) / 2
    print("front stroke: %.1f px wide where it runs alone, read %.2f px in from its right edge" % (2 * half + 1, half))
    pts.extend((r - half, y) for y, x, r in edges)
    # The start is where the curve's own line meets the shoulder row, not the dot's centroid:
    # the shoulder seam leaves that dot for the upper right and its ink is in the centroid,
    # which lands a pixel forward of the curve — and a pixel at the pin, on a run half an
    # inch to its first knot, is a 4 degree hook out of FS that the ink has not got.
    top = [(y, r - half) for y, x, r in edges[:18]]
    m, c = np.polyfit([y for y, _ in top], [x for _, x in top], 1)
    start = (m * yfs + c, yfs)
    print("FS: the curve meets the shoulder row %.2f px from the dot's centroid" % (start[0] - xfs))
    # Along the bottom: the lowest filled pixel on each column, then the centre of the
    # stroke below it. Where the curve dips through the breast line's dash-dot the two
    # strokes merge and the centre is the merged run's, which is inside a pixel of the
    # curve's own.
    xr = np.nonzero(filled[turn])[0]
    for x in range(xr.max(), xr.min(), -1):
        ys = np.nonzero(filled[:, x])[0]
        y = ys.max()
        pts.append((x, stroke_centre(ink[:, x], y + 1, 1)))
    # Up to FA: the leftmost filled pixel on each row and the stroke to its left.
    for y in range(turn - 1, int(yfa) + 4, -1):
        xs = np.nonzero(filled[y])[0]
        x = xs.min()
        pts.append((stroke_centre(ink[y], x - 1, -1), y))
    return [start] + pts + [(xfa, yfa)]


def main():
    check = sys.argv[sys.argv.index("--check") + 1] if "--check" in sys.argv else None
    filled = hole()
    pts = front_scye(filled)
    ppi = (FRAME["sx"] - FRAME["sy"]) / 2
    ids = ["FS", "FP", "SZ", "FA"]
    # The same window plate-follow uses, in samples: its step is two pixels and this reads
    # every one.
    sm = follow.smooth(pts, max(1, round(0.63 * ppi)))
    anchor_ix = [0]
    for i in ids[1:-1]:
        j = follow.nearest(sm, px(i))
        print("   %s snapped %.3f in onto the drawn line" % (i, math.dist(sm[j], px(i)) / ppi))
        anchor_ix.append(j)
    anchor_ix.append(len(sm) - 1)
    knots = follow.resample(sm, anchor_ix, 24)
    print("traced %d samples, %.3f in" % (len(pts), follow.arclengths(sm)[-1] / ppi))
    out = {
        "_comment": [
            "The forepart's armhole as the plate DRAWS it, read off the engraving by",
            "`scripts/tc-reefer-scye-trace.py` — the boundary of the hole's own flood-filled interior.",
            "Its header is the method: not the follower, which takes the dashed chord at FS.",
            "",
            "Inches in the PLATE's own frame, `plate-frame.json` — y UP from the top line, x from the",
            "centre back — which on this page is the draft's frame too, the reduced model holding its",
            "scale to 0.02in. `anchors` is where each named point sits on the drawn line.",
            "",
            "`raw` is every sample. `knots` is the smoothed run resampled evenly along its length,",
            "one stretch per anchor gap so that every anchor is a knot, and it is what is drawn from.",
            "`src/draft/tailorAndCutter/reeferScyeStick.ts` splines the knots into a shaper.",
        ],
        "source": "The Tailor & Cutter, 15 April 1938, p. 404 — Reduced Model D.B. Reefer, Button One: the forepart's armhole, FS to FA",
        "units": "inches, y up, plate frame (origin %.1f,%.1f px, %.2f x %.2f px/in)"
        % (FRAME["bx"], FRAME["by"], FRAME["sx"], -FRAME["sy"]),
        "anchors": {i: inches(sm[j]) for i, j in zip(ids, anchor_ix)},
        "lengthIn": round(follow.arclengths(sm)[-1] / ppi, 4),
        "knots": [inches(q) for q in knots],
        "raw": [inches(q) for q in sm],
    }
    out["anchors"]["_note"] = (
        "Where the run's named points sit ON THE PLATE. A middle anchor is the point on the TRACE "
        "nearest its dot, not the dot."
    )
    path = os.path.join(HERE, "front-scye-trace.json")
    json.dump(out, open(path, "w"), indent=1)
    print("wrote %s: %d knots, %d samples" % (os.path.relpath(path), len(knots), len(sm)))
    if check:
        im = Image.open(PLATE).convert("RGB")
        d = ImageDraw.Draw(im)
        for q in sm:
            d.ellipse([q[0] - 1.5, q[1] - 1.5, q[0] + 1.5, q[1] + 1.5], fill=(220, 0, 0))
        for j in anchor_ix:
            d.ellipse([sm[j][0] - 7, sm[j][1] - 7, sm[j][0] + 7, sm[j][1] + 7], outline=(0, 90, 220), width=2)
        for q in knots:
            d.ellipse([q[0] - 3, q[1] - 3, q[0] + 3, q[1] + 3], outline=(0, 160, 0), width=2)
        im.crop((440, 190, 740, 570)).resize((900, 1140), Image.LANCZOS).save(check)
        print("wrote", check)


if __name__ == "__main__":
    main()
