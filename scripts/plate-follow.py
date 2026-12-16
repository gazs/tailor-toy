#!/usr/bin/env python3
"""Follow a seam drawn on an English plate and write it out as a trace the draft can be
shaped with.

    python3 scripts/plate-follow.py docs/sources/mtoc/lounge-jacket/landmarks.json \\
        --through 41,M --out docs/sources/mtoc/lounge-jacket/front-edge-trace.json \\
        --name "the drawn front edge and hem, 41 to M"

The output is read by `src/draft/plateTrace.ts`, which deforms it onto the draft's own
points. `docs/sources/mtoc/lounge-jacket/README.md` has the worked example of the whole
loop, and `plateTrace.ts#TraceFile` states the file's shape.

WHY A FOLLOWER AND NOT A SILHOUETTE
-----------------------------------
`muller-trace-seam.py` floods a Müller figure's silhouette. No English plate can be read
that way: the drafts draw one piece over another over their construction lines, so a
seam is an interior line among a dozen others. This walks its ink instead.

`trace-english-seam.py` is the other follower here and it is a **ridge walker** — step,
re-centre on the stroke, take the heading from the last few steps. Its own header records
where that fails: it doubles back at every crossing, 48in of path for a 10in run, and it
cannot be differentiated. This one is the answer to that, and the difference is one idea:

    **predict, then take the nearest thin ink to the prediction.**

Fit a straight line to the last two dozen samples, say where the seam ought to be in the
next row, and accept the nearest stroke to that. A construction line crossing at any angle
is then simply not the nearest candidate, and the walk cannot be captured by it. Two runs
in the lounge jacket needed exactly this: the front edge CROSSES the centre line's dash-dot
two and a half inches above the hem (a "rightmost ink" rule follows the centre line away
instead — that was two failed attempts), and the two side seams CROSS between the waist and
the seat.

It steps down the rows while the seam is steeper than 45 degrees and along the columns
where it is shallower, so a run that turns through a right angle — a front edge rounding
into a hem — is followed the whole way.

WHAT IT NEEDS, AND WHY THE FRAME IS FREE
----------------------------------------
A `landmarks.json` of the kind the Plate page reads: each drafted point's pixel position
on the plate, and the inches the draft puts it at. The plate's frame is fitted from those
by least squares, one scale per axis, and its residuals are printed — no numbers to pass.

The frame barely matters, and it is worth knowing why before worrying about it: the trace
is registered on the draft by scaling between anchors, so any per-axis scale-and-offset of
the whole plate is divided straight back out. What the frame decides is what the file's
numbers MEAN, not what shape comes out of it.

THE ANCHORS ARE THE POINT OF THE THING
--------------------------------------
`--through` names the drafted points the run has to pass through, in the order it is
walked. The ends are where it starts and stops. Every one in between splits the run: the
knots are resampled in one stretch per gap, so an anchor is always a knot, and the deform
scales each stretch separately. That is how "the drawing must pass through 34, which is
where the seat measure enters this draft" gets said.

A middle anchor is snapped to the **traced line**, not left on its dot. On Diagram 15 the
drawn side seam misses its own 34 by 0.076in; anchoring on the dot maps the dot onto the
draft's 34 and leaves the line that far off it. The snap is printed, and a large one is
worth looking at before trusting the trace.
"""

import argparse
import json
import math
import os
import sys

import numpy as np
from PIL import Image, ImageDraw


def fit_frame(landmarks):
    """Plate pixels from draft inches, one scale and offset per axis, least squares.

    landmarks.json quotes `in` the way the plate is read — y positive DOWN the page — so
    the fit is a plain scale. The trace this writes is y-up, which is the flip below.
    """
    have = [v for v in landmarks.values() if "in" in v and "px" in v]
    if len(have) < 3:
        sys.exit("plate-follow: need at least three landmarks with both `px` and `in`")

    def axis(i):
        a = np.array([[v["in"][i], 1.0] for v in have])
        b = np.array([float(v["px"][i]) for v in have])
        (s, o), *_ = np.linalg.lstsq(a, b, rcond=None)
        return s, o

    sx, x0 = axis(0)
    sy, y0 = axis(1)
    res = [
        math.hypot(x0 + sx * v["in"][0] - v["px"][0], y0 + sy * v["in"][1] - v["px"][1]) / ((sx + sy) / 2)
        for v in have
    ]
    return (x0, y0, sx, sy), (sum(res) / len(res), max(res))


def runs(mask, base):
    """The runs of ink in a one-pixel-wide slice, as (centre, width)."""
    out = []
    i = 0
    m = list(mask)
    while i < len(m):
        if m[i]:
            j = i
            while j < len(m) and m[j]:
                j += 1
            out.append((base + (i + j - 1) / 2, j - i))
            i = j
        else:
            i += 1
    return out


def predict(hist, t, window):
    """Where the line will be at t, and how steeply it is running, from a straight-line fit
    to the last `window` samples."""
    n = min(window, len(hist))
    if n < 5:
        return hist[-1][0], 0.0
    h = hist[-n:]
    m, c = np.polyfit([p[1] for p in h], [p[0] for p in h], 1)
    return m * t + c, m


def follow(ink, start, end, opt):
    """Walk the drawn line from `start` to `end`, both in pixels. Returns pixel samples.

    One sample per `opt.step` pixels along whichever axis the run is currently steeper in.
    `hist` holds (value, t) with t on the stepping axis, so the axis swap is a swap of the
    pair — everything else about the walk is the same either way.
    """
    height, width = ink.shape
    pts = [(float(start[0]), float(start[1]))]
    # `flip` False: t is y (stepping down the rows), value is x.
    flip = abs(end[0] - start[0]) > abs(end[1] - start[1])
    t, val = (start[0], start[1]) if flip else (start[1], start[0])
    # Which way along the axis, fixed when the axis is chosen rather than re-decided each
    # step: a run that ends past its own end anchor would otherwise ping-pong across it.
    way = 1.0 if (end[0] if flip else end[1]) > t else -1.0
    hist = []
    miss = 0
    # Where several lines meet at the start anchor, "the nearest ink" is a coin toss and the
    # walk sets off down whichever one happens to be closest. `--seed` says which way to go
    # instead: a few samples along the given heading, so the prediction has a slope before it
    # has any ink. The sleevehead needs it — 2 has the top line, the 2-3 line and the head all
    # leaving it — and neither of the lounge jacket's runs did.
    if opt.seed:
        sx, sy = (float(v) for v in opt.seed.split(","))
        n = math.hypot(sx, sy)
        for i in range(1, 6):
            q = (start[0] + sx / n * i * opt.step, start[1] + sy / n * i * opt.step)
            hist.append((q[1], q[0]) if flip else (q[0], q[1]))
        t, val = hist[-1][1], hist[-1][0]
    # A budget rather than a condition: the walk can only ping-pong if something has gone
    # wrong, and it is better to write out a short trace and look at the check image than
    # to hang.
    for _ in range(4 * (width + height) // opt.step):
        goal = end[0] if flip else end[1]
        t += way * opt.step
        if math.dist(pts[-1], end) < opt.close or not 0 <= int(round(t)) < (width if flip else height):
            break
        # Stopping at the end anchor's own row would be wrong: a run that rounds into a hem
        # dips BELOW its end before it turns, and on Diagram 15 it dips four tenths of an
        # inch below M — which is where the round is, so cutting there loses it entirely.
        # The walk is allowed past the goal, and it is the distance to the anchor that ends
        # it.
        if way * (t - goal) > opt.past:
            break
        pred, slope = predict(hist, t, opt.window) if len(hist) >= 5 else (val, 0.0)
        # Both tolerances are perpendicular to the line and are measured along the axis, so
        # they open out as the run leans: a seam at 60 degrees to the stepping axis moves
        # twice as far per step as one square to it, and a gate that did not know that would
        # let go of the line exactly where it starts to turn.
        # ...and they open further the longer the walk has gone without finding anything, so
        # that a gap in the ink, or a turn tighter than the prediction can follow, is
        # re-acquired instead of ending the run. Without this the walk dies quietly: nothing
        # is accepted, so the prediction keeps extrapolating the last fit and keeps getting
        # further from the line.
        lean = min(4.0, math.hypot(1.0, slope)) * (1.0 + miss / 8.0)
        lo, hi = int(pred - opt.search * lean), int(pred + opt.search * lean)
        sl = ink[max(0, lo) : hi, int(round(t))] if flip else ink[int(round(t)), max(0, lo) : hi]
        near = [c for c, w in runs(sl, max(0, lo)) if w <= opt.fat * lean and abs(c - pred) <= opt.jump * lean]
        if not near:
            miss += 1
            if miss * opt.step > opt.lost:
                break
            continue
        miss = 0
        val = min(near, key=lambda c: abs(c - pred))
        hist.append((val, t))
        pts.append((t, val) if flip else (val, t))
        # Swap axes once the run turns well past the diagonal, so that a front edge
        # rounding into a hem is stepped along whichever way it is actually going.
        #
        # `--turn` is not 1.0 — not the diagonal itself — on purpose. The prediction is
        # rebuilt on the new axis from the last `window` samples and is at its weakest for
        # the next few steps, so the swap wants to happen where the seam is alone. On
        # Diagram 15 the front edge passes 45 degrees exactly where it crosses the 31
        # line, and swapping there hands the walk straight to that dash: it goes off along
        # 31 and never comes back. By 2.5 the round is past the crossing.
        if len(hist) >= opt.window:
            h = hist[-opt.window :]
            m, _ = np.polyfit([q[1] for q in h], [q[0] for q in h], 1)
            if abs(m) > opt.turn:
                flip = not flip
                t, val = val, t
                way = 1.0 if (end[0] if flip else end[1]) > t else -1.0
                hist = [(b, a) for a, b in h]
                miss = 0
    return pts


def smooth(pts, k):
    """A box filter over 2k+1 samples, with the ends pinned."""
    out = []
    for i in range(len(pts)):
        seg = pts[max(0, i - k) : min(len(pts), i + k + 1)]
        out.append((sum(p[0] for p in seg) / len(seg), sum(p[1] for p in seg) / len(seg)))
    out[0], out[-1] = pts[0], pts[-1]
    return out


def arclengths(pts):
    d = [0.0]
    for i in range(1, len(pts)):
        d.append(d[-1] + math.dist(pts[i - 1], pts[i]))
    return d


def at_length(pts, d, want):
    j = 0
    while j < len(d) - 2 and d[j + 1] < want:
        j += 1
    span = d[j + 1] - d[j]
    f = 0.0 if span == 0 else (want - d[j]) / span
    return (pts[j][0] + (pts[j + 1][0] - pts[j][0]) * f, pts[j][1] + (pts[j + 1][1] - pts[j][1]) * f)


def nearest(pts, q):
    """The index of the sample nearest q. Used to put a middle anchor on the drawn line."""
    return min(range(len(pts)), key=lambda i: math.dist(pts[i], q))


def resample(pts, anchor_ix, total_knots):
    """Knots evenly along the run, in one stretch per anchor gap so every anchor IS a knot.

    Knots spaced evenly along the whole run land either side of a middle anchor and the
    curve then passes near it rather than through it. Each stretch gets a share of the
    knots in proportion to its length, three at the least.
    """
    d = arclengths(pts)
    spans = [(anchor_ix[i], anchor_ix[i + 1]) for i in range(len(anchor_ix) - 1)]
    lengths = [d[b] - d[a] for a, b in spans]
    knots = []
    for (a, b), length in zip(spans, lengths):
        n = max(3, round(total_knots * length / d[-1]))
        for i in range(n):
            if knots and i == 0:
                continue
            knots.append(at_length(pts, d, d[a] + (d[b] - d[a]) * i / (n - 1)))
    return knots


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("landmarks", help="a landmarks.json of the kind the Plate page reads")
    ap.add_argument("--through", required=True, help="the drafted points to pass through, in walking order: 41,M")
    ap.add_argument("--out", required=True, help="where to write the trace")
    ap.add_argument("--name", default="", help="what the run is, for the file's `source` line")
    ap.add_argument("--note", action="append", default=[], help="a line about THIS run, kept in the file's comment")
    ap.add_argument("--knots", type=int, default=15, help="how many knots to draw from (default 15)")
    ap.add_argument("--smooth-in", type=float, default=0.63, help="half-width of the smoothing window, inches of path")
    ap.add_argument("--fat-in", type=float, default=0.14, help="ink wider than this is a junction, not the line")
    ap.add_argument("--search-in", type=float, default=0.16, help="how far either side of the prediction to look")
    ap.add_argument("--jump-in", type=float, default=0.06, help="how far off the prediction a sample may land")
    ap.add_argument("--window", type=int, default=24, help="samples the prediction is fitted to")
    ap.add_argument("--turn", type=float, default=1.5, help="slope at which the walk swaps stepping axis")
    ap.add_argument(
        "--seed",
        default="",
        help="dx,dy in pixels: which way to set off, for a start anchor where several lines meet",
    )
    ap.add_argument("--step", type=int, default=2, help="pixels per sample")
    ap.add_argument("--close-in", type=float, default=0.15, help="how near the end anchor the walk stops")
    ap.add_argument("--past-in", type=float, default=1.0, help="how far past the end anchor's own row it may go")
    ap.add_argument("--lost-in", type=float, default=0.75, help="how far it may go finding nothing before giving up")
    ap.add_argument("--check", default="", help="write a PNG with the trace drawn on the plate")
    ap.add_argument(
        "--frame",
        default="",
        help="x0,y0,ppi in pixels, instead of fitting one — for staying in a frame a source README already quotes",
    )
    opt = ap.parse_args()

    doc = json.load(open(opt.landmarks))
    marks = doc["landmarks"]
    image = os.path.join(os.path.dirname(opt.landmarks), doc["image"])
    if opt.frame:
        x0, y0, ppi = (float(v) for v in opt.frame.split(","))
        sx = sy = ppi
        print("frame: given, origin %.1f,%.1f px  %.2f px/in" % (x0, y0, ppi))
    else:
        (x0, y0, sx, sy), (rms, worst) = fit_frame(marks)
        ppi = (sx + sy) / 2
        print(
            "frame: fitted, origin %.1f,%.1f px  %.2f x %.2f px/in   residual %.3f in rms, %.3f worst"
            % (x0, y0, sx, sy, rms, worst)
        )

    ids = opt.through.split(",")
    for i in ids:
        if i not in marks:
            sys.exit(f"plate-follow: {i} is not in {opt.landmarks} — pick it with the Plate page first")
    px = [tuple(float(v) for v in marks[i]["px"]) for i in ids]

    opt.fat = opt.fat_in * ppi
    opt.search = opt.search_in * ppi
    opt.jump = opt.jump_in * ppi
    opt.close = opt.close_in * ppi
    opt.past = opt.past_in * ppi
    opt.lost = opt.lost_in * ppi
    ink = np.array(Image.open(image).convert("L")) < 128

    # Walked in one go end to end: the middle anchors say where the run must pass, and
    # walking to each in turn would let the follower stop dead on a dot's blob.
    pts = follow(ink, px[0], px[-1], opt)
    # The walk is allowed to run past the end anchor — it has to be, or a hem that dips
    # below its own end is cut off mid-round — so it is trimmed back to its nearest approach
    # and then pinned to the anchor itself.
    pts = [px[0]] + pts[1 : nearest(pts, px[-1]) + 1] + [px[-1]]
    print("followed %d samples, %.3f in" % (len(pts), arclengths(pts)[-1] / ppi))

    sm = smooth(pts, max(1, round(opt.smooth_in * ppi / opt.step)))
    anchor_ix = [0]
    for i, q in zip(ids[1:-1], px[1:-1]):
        j = nearest(sm, q)
        print("   %s snapped %.3f in onto the drawn line" % (i, math.dist(sm[j], q) / ppi))
        anchor_ix.append(j)
    anchor_ix.append(len(sm) - 1)

    def inches(q):
        return [round((q[0] - x0) / sx, 4), round(-(q[1] - y0) / sy, 4)]

    knots = resample(sm, anchor_ix, opt.knots)
    out = {
        "_comment": [
            "A seam as the plate DRAWS it, followed off the engraving by",
            "`scripts/plate-follow.py --through %s`. Its header is the method." % opt.through,
            "",
            "Inches in the PLATE's own frame, fitted from landmarks.json — NOT the draft's frame.",
            "The plate is close to true but not exact, so the run is registered on the draft's own",
            "points before it is drawn: `anchors` is where each named point sits here, and",
            "`src/draft/plateTrace.ts` scales the run between them, one stretch per gap.",
            "",
            "`raw` is every sample. `knots` is the smoothed run resampled evenly along its length,",
            "one stretch per anchor gap so that every anchor is a knot, and it is what is drawn from.",
        ]
        + ([""] + opt.note if opt.note else []),
        "source": doc.get("note", "") if not opt.name else opt.name,
        "units": "inches, y up, plate frame (origin %.1f,%.1f px, %.2f px/in)" % (x0, y0, ppi),
        "anchors": {i: inches(sm[j]) for i, j in zip(ids, anchor_ix)},
        "lengthIn": round(arclengths(sm)[-1] / ppi, 4),
        "knots": [inches(q) for q in knots],
        "raw": [inches(q) for q in sm],
    }
    out["anchors"]["_note"] = (
        "Where the run's named points sit ON THE PLATE. The draft's own points are what they are "
        "mapped onto. Add one and the stretches either side are scaled to fit separately, which is "
        "how a point the line MUST pass through is added. A middle anchor is the point on the "
        "TRACE nearest its dot, not the dot: the drawn line need not hit its own dot, and anchoring "
        "on the dot would leave the line off the draft's point by that much."
    )
    json.dump(out, open(opt.out, "w"), indent=1)
    print("wrote %s: %d knots, %d samples" % (opt.out, len(knots), len(out["raw"])))

    if opt.check:
        im = Image.open(image).convert("RGB")
        d = ImageDraw.Draw(im)
        for q in sm:
            d.ellipse([q[0] - 2, q[1] - 2, q[0] + 2, q[1] + 2], fill=(220, 0, 0))
        for j in anchor_ix:
            d.ellipse([sm[j][0] - 8, sm[j][1] - 8, sm[j][0] + 8, sm[j][1] + 8], outline=(0, 90, 220), width=3)
        xs = [q[0] for q in sm]
        ys = [q[1] for q in sm]
        im.crop((int(min(xs)) - 120, int(min(ys)) - 120, int(max(xs)) + 120, int(max(ys)) + 120)).save(opt.check)
        print("wrote", opt.check)


if __name__ == "__main__":
    main()
