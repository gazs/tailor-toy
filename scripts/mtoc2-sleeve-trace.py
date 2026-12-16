#!/usr/bin/env python3
"""Trace the two curves MTOC Vol. II's sleeve (Diagram 39, p. 132) draws and does not
describe — the top-sleeve's head and the under-half's scye — and write them as the trace
files `src/draft/plateTrace.ts` draws from.

    python3 scripts/mtoc2-sleeve-trace.py [--check out.png]

`scripts/plate-follow.py` is the general instrument and it cannot walk this plate: from 5
the head, the dashed chord 5–9, the dashed chord 5–UT and the dash-dot vertical 2–5 all
leave the same dot, and its predictor took the chord. So this reads the plate by the one
thing that is true of each curve and nothing else on the page:

  - the **top head** is the OUTERMOST ink — the rightmost ink on every row from 5 up to
    9's row, then the topmost ink on every column from 9 back to 10 — because nothing on
    the page is drawn outside it;
  - the **under-scye** runs from UT (the top of the under hindarm, on the short line
    squared in from 10) down through 8 to the under forearm's top ½ back from 5, and
    between UT and 8 it is the only ink between the dash-dot vertical 2–5 and the dashed
    chord 5–UT; below 8 it is the leftmost ink west of that vertical.

The plate's own frame (`diagram-39-sleeve-frame.json`) gives the inches; the anchors
are the dots in `sleeve-landmarks.json`. The smoothing and the resampling are
plate-follow's own, imported, so the files come out in the one format.
"""

import json
import math
import os
import sys

import numpy as np
from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(__file__))
from importlib import import_module  # noqa: E402

follow = import_module("plate-follow")

HERE = os.path.join(os.path.dirname(__file__), "..", "docs", "sources", "mtoc2", "sb-panel-jacket")
PLATE = os.path.join(HERE, "diagram-39-sleeve.png")
FRAME = json.load(open(os.path.join(HERE, "diagram-39-sleeve-frame.json")))
MARKS = json.load(open(os.path.join(HERE, "sleeve-landmarks.json")))["landmarks"]

ink = np.array(Image.open(PLATE).convert("L")) < 128
H, W = ink.shape


def px(id_):
    return tuple(MARKS[id_]["px"])


def inches(q):
    """Plate pixels to draft inches through the committed frame — y UP, origin at 1."""
    return [round((q[0] - FRAME["bx"]) / FRAME["sx"], 4), round((q[1] - FRAME["by"]) / FRAME["sy"], 4)]


def runs(v, off):
    out, i = [], 0
    while i < len(v):
        if v[i]:
            j = i
            while j < len(v) and v[j]:
                j += 1
            out.append((off + i, off + j - 1))
            i = j
        else:
            i += 1
    return out


def top_head():
    """5 → 9 → 1 → 10, the outermost ink. The labels 9, 1 and 10 are boxed out."""
    x5, y5 = px("5")
    x9, y9 = px("9")
    x10, y10 = px("10")
    pts = []
    # Up the rows from 5 to 9: the rightmost ink east of 2's vertical. The "9" glyph sits
    # to the right of its dot and above 9's row, so anything past 9's dot is the label.
    for y in range(int(y5), int(y9), -2):
        r = runs(ink[y, 2030 : int(x9) + 12], 2030)
        if r:
            a, b = r[-1]
            pts.append(((a + b) / 2, y))
    # Along the columns from 9 back to 10: the topmost ink above the 8–9 line. The "1"
    # glyph stands above and right of its dot (x 2400–2460, y < 205); the "10" glyph is
    # left of 10 (x < 2290, y < 125).
    for x in range(int(x9), int(x10), -2):
        col = ink[80 : int(y9), x]
        r = runs(col, 80)
        r = [(a, b) for a, b in r if not (2398 <= x <= 2465 and b < 205) and not (x < 2292 and b < 128)]
        if r:
            a, b = r[0]
            pts.append((x, (a + b) / 2))
    return pts


def under_scye():
    """UT → 8 → 5U: between the vertical and the dashed chord above 8, west of the vertical below it."""
    xut, yut = px("UT")
    x8, y8 = px("8")
    x5u, y5u = px("5U")
    x5, y5 = px("5")
    xv = x8  # the dash-dot vertical 2–5
    pts = []
    for y in range(int(yut), int(y8), 2):
        # the dashed chord 5 → UT at this row
        xc = x5 + (xut - x5) * (y5 - y) / (y5 - yut)
        r = runs(ink[y, int(xv) + 14 : int(xc) - 14], int(xv) + 14)
        if r:
            a, b = r[0]
            pts.append(((a + b) / 2, y))
    # Through 8 and on down: the leftmost ink west of the vertical, the "8" glyph (x < 1990,
    # y 600–700) boxed out. Where the curve is still on the vertical it reads as the vertical.
    # It stops short of 5U, where the under forearm's own ink arrives from the left and
    # would be read as the scye hooking out; the run is pinned to 5U from there.
    for y in range(int(y8), int(y5u) - 18, 2):
        r = runs(ink[y, 1900 : int(xv) + 12], 1900)
        r = [(a, b) for a, b in r if not (b < 1992 and y < 705)]
        if r:
            a, b = r[0]
            pts.append(((a + b) / 2, y))
    return pts


def forearm():
    """5 → 12 → 7x: the top sleeve's forearm, the lower of the two long lines along the bottom.

    On every column between 5 and 7x the lowest ink above the base line 5–6–7 — the
    under-half's forearm runs ½in above it the whole way, the base line's dashes are below
    1080, and the "12" glyph sits under the line to the right of its dot. Both ends merge
    into other ink (the head at 5, the cuff line at 7x) and are pinned to the dots.
    """
    x5, y5 = px("5")
    x7x, y7x = px("7X")
    pts = []
    for x in range(int(x5) - 25, int(x7x) + 30, -2):
        # The elbow line's own dash-dot crosses here, and the "12" glyph hangs under the
        # line to the right of its dot: the line is read either side of the one and above
        # the other.
        if 1118 <= x <= 1150:
            continue
        r = runs(ink[880:1080, x], 880)
        r = [(a, b) for a, b in r if not (1150 < x <= 1280 and a > 962)]
        if r:
            a, b = r[-1]
            pts.append((x, (a + b) / 2))
    return pts


def write(name, pts, ids, source, notes, check=None, plumb=()):
    ppi = (FRAME["sx"] - FRAME["sy"]) / 2
    step = 2
    # A wide window: the plate is a 1-bit scan of an engraving, and a run drawn from a knot
    # every inch of it wobbles at every step of the ink. The tailor: "a much smoother curve".
    sm = follow.smooth(pts, max(1, round(0.8 * ppi / step)))
    anchor_ix = [0]
    for i in ids[1:-1]:
        j = follow.nearest(sm, px(i))
        print("   %s snapped %.3f in onto the drawn line" % (i, math.dist(sm[j], px(i)) / ppi))
        anchor_ix.append(j)
    anchor_ix.append(len(sm) - 1)
    # pinned to the end anchors themselves
    sm[0] = px(ids[0])
    sm[-1] = px(ids[-1])
    # Anchors that share a construction line on the draft must share its coordinate here
    # EXACTLY: `plateTrace.ts` scales each stretch by the anchors' span, and a span of a
    # hundredth of an inch on the plate against zero on the draft flattens the whole
    # stretch onto the line. 8 and 5U both stand on the vertical squared from 2.
    for a, b in plumb:
        ja, jb = anchor_ix[ids.index(a)], anchor_ix[ids.index(b)]
        x = px(a)[0]
        sm[ja] = (x, sm[ja][1])
        sm[jb] = (x, sm[jb][1])
    knots = follow.resample(sm, anchor_ix, 8)
    out = {
        "_comment": [
            "A curve as the plate DRAWS it, read off the engraving by `scripts/mtoc2-sleeve-trace.py`.",
            "Its header is the method: not the follower, which this plate defeats at 5.",
            "",
            "Inches in the PLATE's own frame, `diagram-39-sleeve-frame.json` — y UP, origin at 1, x toward the head.",
            "The run is registered on the draft's own points before it is drawn: `anchors` is where each",
            "named point sits here, and `src/draft/plateTrace.ts` scales the run between them, one stretch per gap.",
            "",
            "`raw` is every sample. `knots` is the smoothed run resampled evenly along its length,",
            "one stretch per anchor gap so that every anchor is a knot, and it is what is drawn from.",
        ]
        + [""]
        + notes,
        "source": source,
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
    path = os.path.join(HERE, name)
    json.dump(out, open(path, "w"), indent=1)
    print("wrote %s: %d knots, %d samples, %.3f in" % (path, len(knots), len(sm), out["lengthIn"]))
    if check is not None:
        check.line([tuple(q) for q in sm], fill=(255, 0, 0), width=3)
        for i, j in zip(ids, anchor_ix):
            x, y = sm[j]
            check.ellipse([x - 8, y - 8, x + 8, y + 8], outline=(0, 0, 255), width=3)


def main(argv):
    check_path = argv[argv.index("--check") + 1] if "--check" in argv else None
    img = Image.open(PLATE).convert("RGB") if check_path else None
    draw = ImageDraw.Draw(img) if img else None
    write(
        "sleeve-head-trace.json",
        top_head(),
        ["5", "9", "1", "10"],
        "MTOC Vol. II, Diagram 39, p. 132 — the top-sleeve's head as drawn, 5 round through 9 and 1 to 10",
        [
            "The outermost ink: the rightmost on every row from 5 up to 9, the topmost on every column",
            "from 9 back to 10. 9 is the crown and the page places it (8-9 on the back less 1/4, squared",
            "from 8); 1 is the end of the line 1-2-3-4 and the drawn head passes through its dot; 10 is",
            "where the head's tail meets the hindarm, `10 from 1 is the same as from D to 25 on the back`.",
        ],
        draw,
    )
    write(
        "sleeve-under-scye-trace.json",
        under_scye(),
        ["UT", "8", "5U"],
        "MTOC Vol. II, Diagram 39, p. 132 — the under-half's scye as drawn, from the top of its hindarm through 8 to 1/2 back from 5",
        [
            "Between UT and 8 the only ink between the dash-dot vertical 2-5 and the dashed chord 5-UT;",
            "below 8 the leftmost ink west of that vertical, which the curve bulges past by about 0.4in",
            "before coming back to the under forearm's top. Neither UT nor 5U is lettered on the page.",
            "8 and 5U are both on the vertical squared from 2 and are given the same x here exactly, so that",
            "the stretch between them is carried across to the draft as drawn rather than scaled by a",
            "hundredth of an inch of plate against nothing.",
        ],
        draw,
        plumb=(("8", "5U"),),
    )
    write(
        "sleeve-forearm-trace.json",
        forearm(),
        ["5", "12", "7X"],
        "MTOC Vol. II, Diagram 39, p. 132 — the top sleeve's forearm as drawn, 5 through 12 to 7x",
        [
            "The lower of the two long lines along the bottom of the sleeve, read column by column;",
            "the under-half's forearm is the same line drawn 1/2in inside it and is not traced separately.",
            "12 is the elbow, 1/3 scale + 1 below 3, and the line's deepest point off the base line;",
            "the ink bends there more tightly than a fair curve between the stated points can - it stands",
            "0.31in inside its chord to 5 and 0.25 inside its chord to 7x - which is why it is traced.",
        ],
        draw,
    )
    if img:
        img.crop((1850, 40, 2750, 1150)).save(check_path)
        print("wrote", check_path)


if __name__ == "__main__":
    main(sys.argv[1:])
