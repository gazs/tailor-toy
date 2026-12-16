#!/usr/bin/env python3
"""Calibrate a book plate, and overlay a draft on it.

`docs/reading-tailoring-drafts.md` §6 methods 10 and 11 describe these as *the* two
checks worth doing on a new draft.  The full outline overlay is `scripts/dump-runs.ts`
+ `scripts/curve-match.py`; the rest is here.

    # fit draft-inches to plate-pixels, and report the residuals worst-first
    python3 scripts/plate.py calibrate docs/sources/mtoc/single-breasted-waistcoat/landmarks.json

    # the same, as JSON — this is what the interactive picker calls, once per click
    python3 scripts/plate.py calibrate <landmarks.json> [points.json] --json

    # draw a draft's resolved points onto the plate, through that fit
    npx vite-node scripts/dump-points.ts waistcoat > /tmp/points.json
    python3 scripts/plate.py overlay docs/sources/.../landmarks.json /tmp/points.json out.png

    # convert through the fitted transform, instead of inverting a 2x2 by hand
    python3 scripts/plate.py px2in <landmarks.json> 1240 817 [X Y ...]
    python3 scripts/plate.py in2px <landmarks.json> 7.75 2.25

    # measure the file's stated spans ("expects") against the plate —
    # the predict-then-measure harness
    python3 scripts/plate.py measure <landmarks.json>

    # start a landmark file for a plate that has none, then fill it in the picker
    python3 scripts/plate.py init docs/sources/.../landmarks.json diagram-2.png corpulent

    # read the raw ink before any landmark file exists: the runs along one pixel
    # row (trace an edge height by height), or the centroid of a drawn dot
    python3 scripts/plate.py ink <image> row 1487 [x0 x1]
    python3 scripts/plate.py ink <image> dot 2666 1487 [radius]

    # reduce the fit to the 4-number frame the viewer's overlay draws with
    # (axis-aligned, stated draft-y-UP like plate-p13-frame.json), written
    # beside the plate as <image>-frame.json
    python3 scripts/plate.py frame docs/sources/.../landmarks.json [--force]

    # the same frame from the plate's OWN CONSTRUCTION LINES instead of from a
    # landmark fit — stations given as <draft inches>:<pixel>, x across and y
    # DOWN from the top construction line, and a --note saying which lines they
    # are and which were left out
    python3 scripts/plate.py frame <image.png> --construction \\
        --x 0:537.4,6:1401.5,16.5:2902.5 --y 0:314.1,9:1590.4,30:4429.0 \\
        --note "the seven chest-line stations the book fixes; 18 excluded"

Two things it does that hand-rolling reliably forgets.

**It fits the horizontal and the vertical separately and reports the angle between the
fitted axes.**  A plate redrawn to fit a page is not obliged to keep its aspect — MTOC's
Diagram 2 is stretched 15.7%, Diagram 10 by 5.7% — and one px/in quietly assumes it did.

**It names the landmark that is on the wrong dot.**  The commonest calibration error by
far is clicking the neighbouring dot: on this plate 3 was read as A, 22 as 23, 16 as C
and 12 as 24, each a pair a few tenths of an inch apart.  Give it a points.json and it
checks every landmark's pixel position against where *every point in the draft* is
predicted to fall, and says so when some other point fits better:

    !! the dot given for 3 sits 0.17in from where A is predicted,
       but 0.60in from where 3 is — is it A's dot?

That is worth more than looking harder, because looking harder is exactly what failed
four times.

**This file is the only implementation of the fit.**  The browser picker
(`plate.html`, `src/plate/`) does not re-derive it in TypeScript; its dev server shells
out to `--json` here on every click.  That is slower than a local least squares by about
a fifth of a second, and it is the whole reason the picker cannot drift from the numbers
in README — `docs/mistakes.md` §17, *the duplicate goes stale, not the original*.

Needs numpy and Pillow, which the OCR helper's neighbours already assume.
"""

import json
import sys

import numpy as np


def load(path):
    with open(path) as fh:
        return json.load(fh)


def fit(landmarks):
    """Least-squares affine from draft inches (y DOWN) to plate pixels."""
    if len(landmarks) < 3:
        raise SystemExit(
            f"the fit needs at least 3 landmarks and this file has {len(landmarks)} — "
            "place them with the Plate page, or add {id: {px: [x, y], in: [x, y]}} by hand"
        )
    ids = list(landmarks)
    P = np.array([landmarks[k]["px"] for k in ids], float)
    D = np.array([landmarks[k]["in"] for k in ids], float)
    A = np.hstack([D, np.ones((len(D), 1))])
    sol, *_ = np.linalg.lstsq(A, P, rcond=None)
    return ids, P, D, sol, A @ sol - P


def to_inches(sol, px):
    """Plate pixels back to draft inches (y DOWN) — the inverse affine.

    Every "where is this on the plate, in inches" goes through this, rather
    than through the inverse of a 2x2 written out longhand — an arithmetic slip
    waiting to happen in the most-repeated operation of the job.  The forward
    map is px = M @ (x, y) + c; this solves it.
    """
    M = sol[:2, :2].T
    c = sol[2]
    return np.linalg.solve(M, np.asarray(px, float) - c)


def analyse(doc, points=None):
    """Everything `calibrate` prints, as a dict — so the printing and the picker
    read the *same* numbers rather than two people's arithmetic on the same file."""
    ids, P, D, sol, res = fit(doc["landmarks"])

    M = sol[:2, :2].T
    ex, ey = M[:, 0], M[:, 1]
    sx, sy = np.hypot(*ex), np.hypot(*ey)
    ax = np.degrees(np.arctan2(ex[1], ex[0]))
    ay = np.degrees(np.arctan2(ey[0], ey[1]))
    between = np.degrees(np.arccos(np.clip(ex @ ey / (sx * sy), -1, 1)))
    d = np.hypot(*res.T)

    predicted = predictions(ids, P, sol, res, points)

    return {
        "image": doc.get("image"),
        "count": len(ids),
        # Stated the way README states it: px = a*x + b*y + c, x and y in inches, y DOWN.
        "px": [sol[0, 0], sol[1, 0], sol[2, 0]],
        "py": [sol[0, 1], sol[1, 1], sol[2, 1]],
        "px_per_in_horizontal": sx,
        "px_per_in_vertical": sy,
        "horizontal_deg": ax,
        "vertical_deg": ay,
        "aspect": sx / sy,
        "axes_apart_deg": between,
        # The **mean of |residual|**, not the root-mean-square.  It printed as "rms"
        # for a while, which was simply a wrong word for the arithmetic underneath —
        # and a document that other readings get checked against is the last place to
        # leave one.  The number has not moved; only the label, and every place that
        # quotes it, which is what `test/plate/fit.test.ts` is for.
        #
        # Mean rather than rms on purpose: this figure answers "what is this plate
        # worth", and the honest answer is a typical miss rather than one weighted
        # toward the worst landmark — the worst is reported separately and is usually
        # a misidentified dot rather than the engraving.
        "residual_mean_in": float(d.mean() / sx),
        "residual_worst_in": float(d.max() / sx),
        "residuals": [
            {
                "id": k,
                "in": float(dd / sx),
                "px": [float(r[0]), float(r[1])],
                "note": doc["landmarks"][k].get("note", ""),
            }
            for k, r, dd in sorted(zip(ids, res, d), key=lambda t: -t[2])
        ],
        "predicted": {k: [float(v[0]), float(v[1])] for k, v in predicted.items()},
        "swaps": find_swaps(ids, P, predicted, sx),
    }


def calibrate(path, points_path=None, as_json=False):
    doc = load(path)
    a = analyse(doc, load(points_path) if points_path else None)
    if as_json:
        print(json.dumps(a))
        return a

    sx = a["px_per_in_horizontal"]
    print(f"\n{a['image'] or path} — {a['count']} landmarks")
    print("=" * 78)
    print(f"  px = {a['px'][0]:+9.3f}*x {a['px'][1]:+9.3f}*y {a['px'][2]:+10.2f}")
    print(f"  py = {a['py'][0]:+9.3f}*x {a['py'][1]:+9.3f}*y {a['py'][2]:+10.2f}")
    print()
    print(f"  horizontal   {sx:7.2f} px/in   at {a['horizontal_deg']:+.2f}° from image-horizontal")
    print(f"  vertical     {a['px_per_in_vertical']:7.2f} px/in   at {a['vertical_deg']:+.2f}° from image-vertical")
    print(f"  aspect h/v   {a['aspect']:7.4f}       {'— the plate is stretched' if abs(a['aspect']-1) > 0.01 else ''}")
    print(f"  fitted axes  {a['axes_apart_deg']:7.2f}°      {'— NOT square; suspect a misread landmark first' if abs(a['axes_apart_deg']-90) > 1 else '— square'}")
    print()
    print(f"  residuals   mean {a['residual_mean_in']:.3f}in   worst {a['residual_worst_in']:.3f}in")
    print("\n  worst first:")
    for r in a["residuals"]:
        print(f"     {r['id']:>3}  {r['in']:6.3f}in   ({r['px'][0]:+7.1f}, {r['px'][1]:+7.1f})px   {r['note']}")

    print()
    for s in a["swaps"]:
        print(f"  !! the dot given for {s['id']} sits {s['gap_in']:.2f}in from where {s['other']} is predicted,")
        print(f"     but {s['own_in']:.2f}in from where {s['id']} is — is it {s['other']}'s dot?")
    if not a["swaps"]:
        print("  every landmark's dot is nearest its own predicted position; no swaps suspected.")
    print()
    return a


def predictions(ids, P, sol, res, points=None):
    """Where the fit puts every point we can name, in plate pixels.

    With a points.json that is **every point the draft resolves**, not just the
    landmarks — which matters, because the point whose dot was taken by mistake is
    usually one that is not in the landmark set at all.  A and C were not.
    """

    def to_px(x, y_down):
        return np.array([sol[0, 0] * x + sol[1, 0] * y_down + sol[2, 0],
                         sol[0, 1] * x + sol[1, 1] * y_down + sol[2, 1]])

    if points:
        return {k: to_px(p["x"], -p["y"]) for k, p in points.items()}  # draft space is y-UP
    return {k: P[i] + res[i] for i, k in enumerate(ids)}


def find_swaps(ids, P, predicted, sx):
    """Name the landmarks whose dot looks like it belongs to a *different* point.

    The test that works: a landmark's measured pixel position should be nearer its
    own predicted position than anybody else's.  When it is not, the dot was almost
    certainly clicked on the wrong thing — which is what happened to 3 (A's dot), 22
    (23's), 16 (C's) and 12 (24's) on this plate.

    An earlier version of this compared the *residual direction* against the other
    landmarks and caught none of the four, because least squares absorbs a chunk of a
    single bad landmark and leaves the residual pointing somewhere in between.
    Comparing positions rather than directions is both simpler and the thing actually
    being asked.
    """
    found = []
    for k in ids:
        mine = predicted.get(k)
        if mine is None:
            continue
        here = P[ids.index(k)]
        own = np.hypot(*(here - mine))
        better = [(np.hypot(*(here - q)), o) for o, q in predicted.items() if o != k]
        if not better:
            continue
        gap, other = min(better)
        if gap < own and own > 0.12 * sx:
            found.append({"id": k, "other": other, "gap_in": gap / sx, "own_in": own / sx})
    return found


def overlay(landmark_path, points_path, out_path):
    from PIL import Image, ImageDraw, ImageFont

    doc = load(landmark_path)
    sol = fit(doc["landmarks"])[3]
    pts = load(points_path)

    base = landmark_path.rsplit("/", 1)[0] + "/" + doc["image"]
    im = Image.open(base).convert("RGB")
    d = ImageDraw.Draw(im)
    try:
        font = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial Bold.ttf", 46)
    except (OSError, ImportError):  # a Pillow without freetype raises ImportError
        font = ImageFont.load_default()

    def to_px(p):
        # The draft's own space is y-UP; the fit is stated y-DOWN.
        x, y = p["x"], -p["y"]
        return (sol[0, 0] * x + sol[1, 0] * y + sol[2, 0], sol[0, 1] * x + sol[1, 1] * y + sol[2, 1])

    for k, p in pts.items():
        X, Y = to_px(p)
        d.ellipse([X - 13, Y - 13, X + 13, Y + 13], outline=(255, 0, 0), width=6)
        d.text((X + 16, Y - 52), k, fill=(220, 0, 0), font=font)

    im.save(out_path)
    print(f"wrote {out_path} — every red ring should sit on the engraved dot it names.")
    print("A ring off its dot is either a misread instruction or a plate that is not to scale;")
    print("the residuals from `calibrate` say which, because they say what the plate is worth.")


def convert(direction, path, coords):
    """px2in / in2px against the file's fitted transform, one pair per line.

    Inches are in the fit's own space, which is y-DOWN from the plate's origin —
    the same convention the landmark file's `in` values use.  The drafts' own
    space is y-UP, so a draft coordinate goes in (and comes out) with its y
    negated; both lines of output say which they are so nobody has to remember.
    """
    doc = load(path)
    sol = fit(doc["landmarks"])[3]
    if len(coords) < 2 or len(coords) % 2:
        raise SystemExit(f"{direction} needs coordinate pairs: X Y [X Y ...]")
    for i in range(0, len(coords), 2):
        x, y = float(coords[i]), float(coords[i + 1])
        if direction == "px2in":
            ix, iy = to_inches(sol, [x, y])
            print(f"  ({x:.1f}, {y:.1f})px  =  ({ix:.3f}, {iy:.3f})in y-down  =  ({ix:.3f}, {-iy:.3f})in draft y-up")
        else:
            X = sol[0, 0] * x + sol[1, 0] * y + sol[2, 0]
            Y = sol[0, 1] * x + sol[1, 1] * y + sol[2, 1]
            print(f"  ({x:.3f}, {y:.3f})in y-down  =  ({X:.1f}, {Y:.1f})px      (draft y-up would be y = {-y:.3f})")


def measure(path):
    """The predict-then-measure harness (mistakes §12c as a mechanism).

    Reads the landmark file's `expects` — [{"from": id, "to": id, "stated": inches,
    "note": ...}] — and measures each span between the two landmarks' *plate*
    positions, mapped back to inches through the inverse fit so the plate's own
    stretch cannot masquerade as a figure.  The stated value is committed to in the
    file, before the measurement, which is the whole point: a prediction that can
    fail rather than a rubber stamp.

    A delta well past the calibration's mean residual is a finding — a misread
    fraction, a misidentified dot, or the plate not being to scale *along that
    line* (a ratio of two spans on one line survives the stretch; one span does
    not).  The 0.69in that identified `29 from 16` as 1/6 and not 1/8 is the model.
    """
    doc = load(path)
    expects = doc.get("expects", [])
    if not expects:
        raise SystemExit(
            'no "expects" in this file — add entries like '
            '{"from": "10", "to": "11", "stated": 0.75, "note": "11 from 10 is 3/4in"}'
        )
    lm = doc["landmarks"]
    a = analyse(doc)
    sol = fit(lm)[3]
    print(f"\n{doc.get('image', path)} — {len(expects)} stated spans, measured on the plate")
    print(f"(calibration residuals: mean {a['residual_mean_in']:.3f}in, worst {a['residual_worst_in']:.3f}in "
          f"— a delta inside that is the plate, not a finding)")
    print("=" * 78)
    print(f"  {'span':>10}   {'stated':>7}   {'drawn':>7}   {'delta':>7}   note")
    for e in expects:
        if "from" not in e:  # a comment entry — an "_observed" note, say — not a span
            continue
        frm, to = e["from"], e["to"]
        missing = [k for k in (frm, to) if k not in lm]
        if missing:
            print(f"  {frm + '->' + to:>10}   cannot measure: {', '.join(missing)} not in the landmark set")
            continue
        pa = to_inches(sol, lm[frm]["px"])
        pb = to_inches(sol, lm[to]["px"])
        drawn = float(np.hypot(*(pb - pa)))
        stated = float(e["stated"])
        flag = "  !!" if abs(drawn - stated) > max(2 * a["residual_mean_in"], 0.1) else ""
        print(f"  {frm + '->' + to:>10}   {stated:7.3f}   {drawn:7.3f}   {drawn - stated:+7.3f}{flag}   {e.get('note', '')}")
    print()


def construction_frame(image_path, x_spec, y_spec, note):
    """The frame proved from the engraving's own construction lines, not from a fit.

    A landmark frame is fitted to this repo's drafted points, so its scale is a
    restatement of the draft and cannot be evidence about the engraving. A frame built
    from lines the BOOK fixes — the chest line's stations across, the squared
    construction lines down — never looked at the draft, which is what turns a
    disagreement into a finding about the plate rather than a residual.

    That fit has now been hand-rolled three times (the reefer's, and twice in one
    session on the First Course lounge), each time as the same six lines of least
    squares in a scratch heredoc. Stations go in as `<draft inches>:<pixel>`: `--x`
    across, `--y` DOWN from the top construction line, which is how a book states a
    depth. Leaving a station OUT is a claim about the plate, so `--note` is required and
    goes into the file's `from`.

    What it should show, on a frame already committed: give it the First Course lounge's
    stations — `--x 0:537.4,6:1401.5,8:1665.6,10.5:1994.7,16.5:2902.5,20.75:3453.3,22.25:3659.6
    --y 0:314.1,9:1590.4,16.75:2628.0,30:4429.0` — and it returns
    `docs/sources/first-course/lounge-jacket/diagram-p72-frame.json` to the digit:
    sx 140.6467, bx 542.896, sy -136.8324, by 333.274, worst residual 0.2768in.
    """
    def stations(spec, flag):
        out = []
        for pair in spec.split(","):
            try:
                a, b = pair.split(":")
                out.append((float(a), float(b)))
            except ValueError:
                raise SystemExit(f"plate.py: {flag} wants <draft inches>:<pixel> pairs, not {pair!r}")
        if len(out) < 2:
            raise SystemExit(f"plate.py: {flag} needs at least two stations to fit a line")
        return out

    def fit(pts):
        n = len(pts)
        sx = sum(p[0] for p in pts)
        sy = sum(p[1] for p in pts)
        sxx = sum(p[0] ** 2 for p in pts)
        sxy = sum(p[0] * p[1] for p in pts)
        a = (n * sxy - sx * sy) / (n * sxx - sx * sx)
        b = (sy - a * sx) / n
        return a, b, [p[1] - (a * p[0] + b) for p in pts]

    hx = stations(x_spec, "--x")
    vy = stations(y_spec, "--y")
    ax, bx, rx = fit(hx)
    ay, by, ry = fit(vy)
    res = [abs(r) / ax for r in rx] + [abs(r) / ay for r in ry]

    out = {
        "plate": image_path.rsplit("/", 1)[-1],
        "what": "draft inches to the pixels of the committed plate: px = sx*x + bx, py = sy*y + by, draft y UP",
        "from": (
            "the plate's OWN construction lines, not a landmark fit — so the scale is independent "
            "evidence about the engraving rather than a restatement of this repo's points. "
            + note
        ),
        "sx": round(ax, 4),
        "bx": round(bx, 3),
        # The stations are given y DOWN, the way a book states a depth; the frame is
        # stated y UP, so the vertical scale flips sign and the intercept does not.
        "sy": round(-ay, 4),
        "by": round(by, 3),
        "px_per_in": {"horizontal": round(ax, 2), "vertical": round(ay, 2)},
        "axis_deg": {"horizontal": 0.0, "vertical": 0.0},
        "residual_mean_in": round(sum(res) / len(res), 4),
        "residual_worst_in": round(max(res), 4),
        "stations": {
            "x": [[a, b] for a, b in hx],
            "y_down": [[a, b] for a, b in vy],
        },
    }
    out_path = image_path.rsplit(".", 1)[0] + "-frame.json"
    with open(out_path, "w") as fh:
        json.dump(out, fh, indent=1)
        fh.write("\n")
    print(f"wrote {out_path}")
    print(f"  {out['px_per_in']['horizontal']} px/in across, {out['px_per_in']['vertical']} down "
          f"({100 * (ax / ay - 1):+.1f}% aspect)")
    print(f"  residuals in inches, across: " + ", ".join(f"{abs(r) / ax:.3f}" for r in rx))
    print(f"  residuals in inches, down:   " + ", ".join(f"{abs(r) / ay:.3f}" for r in ry))
    print(f"  worst {out['residual_worst_in']}in — a station far worse than the rest is either a "
          "misread dot or a finding about the plate; decide which BEFORE committing this")


def frame(path, force=False):
    """Write the plate's `<image>-frame.json`: the affine fit reduced to axis-aligned.

    The frame is the shape `plate-p13-frame.json` established — draft inches
    (y UP) to the plate's pixels, `px = sx*x + bx`, `py = sy*y + by` — which is
    what the viewer's overlay and the Shaper page draw with.  A plate whose
    scan is genuinely rotated (MTOC's Diagram 10 sits 1.9° over, axes square)
    additionally gets the cross terms `sxy`/`syx` (`px += sxy*y`,
    `py += syx*x`); absent means zero, so the original 4-number files read
    unchanged.  A *large* rotation is still refused without --force, because
    past a few degrees it is usually a misread landmark, not the plate.

    **A landmark fit is a fit to this repo's drafted points.**  The frame file
    says so in `from`: scale along the fitted axes is then not independent
    evidence about the engraving — unlike a construction-grid frame
    (`trace-english-seam.py`), which never looked at the draft.  Shape
    deviations off the fitted axes are still real, which is what the overlay
    is for.
    """
    doc = load(path)
    a = analyse(doc)

    worst_axis = max(abs(a["horizontal_deg"]), abs(a["vertical_deg"]))
    if worst_axis > 3 and not force:
        raise SystemExit(
            f"the fitted axes are up to {worst_axis:.2f}° off the image axes — that is "
            "usually a misread landmark, not the plate. Check `calibrate` (it names "
            "suspects); --force if the rotation is truly the scan's."
        )

    # The fit is stated y-DOWN: px = px0*x + px1*yd + px2. The frame is stated
    # y-UP (yd = -y), so every y coefficient flips sign.
    out = {
        "plate": doc["image"],
        "what": "draft inches to the pixels of the committed plate: px = sx*x + sxy*y + bx, py = syx*x + sy*y + by, draft y UP",
        "from": (
            f"landmark fit (plate.py frame, {a['count']} landmarks) — fitted to this repo's "
            "drafted points, so scale along the fitted axes is not independent evidence "
            "about the engraving; a construction-grid frame would be"
        ),
        "sx": round(a["px"][0], 4),
        "bx": round(a["px"][2], 3),
        "sy": round(-a["py"][1], 4),
        "by": round(a["py"][2], 3),
        "px_per_in": {"horizontal": round(a["px_per_in_horizontal"], 2), "vertical": round(a["px_per_in_vertical"], 2)},
        "axis_deg": {"horizontal": round(a["horizontal_deg"], 3), "vertical": round(a["vertical_deg"], 3)},
        "residual_mean_in": round(a["residual_mean_in"], 4),
        "residual_worst_in": round(a["residual_worst_in"], 4),
    }
    # Cross terms only when the axes measurably lean — the common case stays
    # the 4-number frame the format started as.
    if worst_axis > 0.25:
        out["sxy"] = round(-a["px"][1], 4)
        out["syx"] = round(a["py"][0], 4)
    out_path = path.rsplit("/", 1)[0] + "/" + doc["image"].rsplit(".", 1)[0] + "-frame.json"
    with open(out_path, "w") as fh:
        json.dump(out, fh, indent=1)
        fh.write("\n")
    print(f"wrote {out_path}")
    print(f"  {out['px_per_in']['horizontal']} px/in across, {out['px_per_in']['vertical']} down, "
          f"axes {out['axis_deg']['horizontal']:+.2f}°/{out['axis_deg']['vertical']:+.2f}°, "
          f"residuals mean {out['residual_mean_in']}in worst {out['residual_worst_in']}in")


def init(path, image, draft):
    """Write a skeleton landmark file, so the Plate page has something to open."""
    import os

    if os.path.exists(path):
        raise SystemExit(f"{path} already exists — init refuses to overwrite a landmark file")
    doc = {
        "_comment": [
            "Where each drafted point is DRAWN on the plate, in that file's own pixels.",
            "Fill it by clicking in the Plate page, or by hand: {id: {px: [x, y], in: [x, y]}},",
            "with `in` the draft's coordinate y-DOWN. The fit needs at least 3 landmarks.",
            "Optional: an `expects` list of stated spans for `plate.py measure` —",
            '{"from": id, "to": id, "stated": inches, "note": "the book\'s words"}.',
        ],
        "image": image,
        "draft": draft,
        "landmarks": {},
    }
    with open(path, "w") as fh:
        json.dump(doc, fh, indent=1)
        fh.write("\n")
    print(f"wrote {path} — now the Plate page, open it, and click the dots.")


def ink(image_path, mode, args):
    """Read the raw ink of a plate, before any landmark file exists.

    The two questions every fresh plate gets asked, as commands rather than as a
    scratch script each time (the reefer's whole frame was hand-rolled from exactly
    these two measurements before this existed):

        # the runs of ink along one pixel row — where does an edge cross height y?
        python3 scripts/plate.py ink <image> row <y> [x0 x1]

        # the centroid of the ink near (x, y) — where is this drawn dot, exactly?
        python3 scripts/plate.py ink <image> dot <x> <y> [radius]

        # EVERY drawn dot in a box — the blobs, with the hairlines eroded away
        python3 scripts/plate.py ink <image> dots [x0 y0 x1 y1] [min-thickness-px]

    `row` prints each run as centre±half-width so a curve can be traced height by
    height; `dot` prints the centroid and the pixel count, and a count far off the
    other dots' (~1200-1500 at 600 dpi on the MTOC scans) means the window caught a
    label or a line — move it or shrink it.

    `dots` answers the question a fresh plate actually opens with — *where are the
    drawn points* — which is what the landmark picker then wants named. It works by
    thickness, not by shape: an engraved dot is 20-30 px across at 600 dpi and every
    construction line on the page is a hairline, so eroding by half the dot's radius
    leaves the dots and erases the drawing. That beats template matching here because
    the dots are inked by hand and no two are the same round.

    What it should show, on a plate whose landmarks are already committed: run it over
    Diagram 15's box (300, 500)-(1400, 1600) and it returns fourteen dots, twelve of
    which are within 12 px of a named landmark in
    `docs/sources/mtoc/lounge-jacket/landmarks.json`. The two that are not are the
    plate's two RINGS — point 0 says so in its own note, *"drawn as a ring; its
    centroid is not its centre"* — where the centroid lands off the drawn centre and
    the core count runs an order of magnitude high. A ring reads as a fat blob here;
    that is the tell, not a fault.
    """
    import numpy as np
    from PIL import Image

    mask = np.asarray(Image.open(image_path).convert("L")) < 128
    if mode == "row":
        y = int(args[0])
        x0, x1 = (int(args[1]), int(args[2])) if len(args) > 2 else (0, mask.shape[1])
        xs = np.nonzero(mask[y, x0:x1])[0] + x0
        if len(xs) == 0:
            print(f"y={y}: no ink in [{x0}, {x1})")
            return
        runs, start, prev = [], xs[0], xs[0]
        for x in xs[1:]:
            if x - prev > 4:
                runs.append((start, prev))
                start = x
            prev = x
        runs.append((start, prev))
        print(f"y={y}: " + "  ".join(f"{(a + b) / 2:.1f}±{(b - a) / 2:.1f}" for a, b in runs))
        return
    if mode == "dot":
        cx, cy = int(args[0]), int(args[1])
        r = int(args[2]) if len(args) > 2 else 22
        window = mask[cy - r : cy + r, cx - r : cx + r]
        ys, xs = np.nonzero(window)
        if len(xs) == 0:
            print(f"no ink within {r}px of ({cx}, {cy})")
            return
        print(f"centroid ({cx - r + xs.mean():.1f}, {cy - r + ys.mean():.1f})   {len(xs)} px")
        return
    if mode == "dots":
        x0, y0, x1, y1 = (
            (int(args[0]), int(args[1]), int(args[2]), int(args[3]))
            if len(args) >= 4
            else (0, 0, mask.shape[1], mask.shape[0])
        )
        thick = int(args[4]) if len(args) > 4 else (int(args[0]) if len(args) == 1 else 13)
        window = mask[y0:y1, x0:x1]
        # Erode by a square of `thick`: a run of ink narrower than that in either
        # direction disappears, which is every construction line and every stroke of
        # every numeral, and no dot.
        eroded = window.copy()
        for axis in (0, 1):
            shifted = np.ones_like(eroded)
            for d in range(thick):
                shifted &= np.roll(eroded, d - thick // 2, axis=axis)
            eroded = shifted
        # Label the survivors by flood fill, breadth-first over a stack — no scipy, which
        # is not a dependency of this repo and was hand-installed the last time this was
        # needed.
        seen = np.zeros_like(eroded)
        found = []
        ys, xs = np.nonzero(eroded)
        for sy, sx in zip(ys, xs):
            if seen[sy, sx]:
                continue
            stack = [(sy, sx)]
            seen[sy, sx] = True
            blob = []
            while stack:
                cy, cx = stack.pop()
                blob.append((cy, cx))
                for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
                    if 0 <= ny < eroded.shape[0] and 0 <= nx < eroded.shape[1] and eroded[ny, nx] and not seen[ny, nx]:
                        seen[ny, nx] = True
                        stack.append((ny, nx))
            by = sum(b[0] for b in blob) / len(blob)
            bx = sum(b[1] for b in blob) / len(blob)
            found.append((x0 + bx, y0 + by, len(blob)))
        # A blob whose core is a handful of pixels is a numeral stroke or a line crossing
        # that happened to be as wide as the erosion, not a dot. Dropped rather than
        # printed, and counted: a list that has to be filtered by eye is no better
        # than no list.
        core_floor = max(20, thick * 2)
        dropped = [f for f in found if f[2] < core_floor]
        found = [f for f in found if f[2] >= core_floor]
        found.sort(key=lambda f: (f[1], f[0]))
        print(f"{len(found)} dots in ({x0}, {y0})-({x1}, {y1}), eroded by {thick}px"
              f" ({len(dropped)} blobs under {core_floor}px of core dropped as strokes):")
        for bx, by, n in found:
            # The centroid is re-taken on the UNERODED ink, because erosion shifts a
            # centroid whenever the dot is not symmetric, and the dot's real centre is
            # what a landmark file wants.
            r = 22
            sub = mask[max(0, int(by) - r) : int(by) + r, max(0, int(bx) - r) : int(bx) + r]
            sys_, sxs = np.nonzero(sub)
            cx = max(0, int(bx) - r) + sxs.mean() if len(sxs) else bx
            cy = max(0, int(by) - r) + sys_.mean() if len(sys_) else by
            print(f"   ({cx:8.1f}, {cy:8.1f})   core {n:>5} px")
        return
    raise SystemExit("ink needs: <image> row <y> [x0 x1]  |  <image> dot <x> <y> [radius]  |  <image> dots [x0 y0 x1 y1] [thickness]")


def main(argv):
    as_json = "--json" in argv
    argv = [a for a in argv if a != "--json"]
    commands = ("calibrate", "overlay", "px2in", "in2px", "measure", "init", "frame", "ink")
    if len(argv) < 3 or argv[1] not in commands:
        print(__doc__)
        return 1
    if argv[1] == "calibrate":
        calibrate(argv[2], argv[3] if len(argv) > 3 else None, as_json)
        return 0
    if argv[1] in ("px2in", "in2px"):
        convert(argv[1], argv[2], argv[3:])
        return 0
    if argv[1] == "measure":
        measure(argv[2])
        return 0
    if argv[1] == "frame":
        if "--construction" in argv:
            def opt(name):
                return argv[argv.index(name) + 1] if name in argv and len(argv) > argv.index(name) + 1 else None
            x_spec, y_spec, note = opt("--x"), opt("--y"), opt("--note")
            if not (x_spec and y_spec and note):
                print("frame --construction needs: <image.png> --x in:px,... --y in:px,... --note '<which lines, and which were left out>'")
                return 1
            construction_frame(argv[2], x_spec, y_spec, note)
            return 0
        frame(argv[2], force="--force" in argv)
        return 0
    if argv[1] == "init":
        if len(argv) < 5:
            print("init needs: <landmarks.json> <image-filename> <draft-name>")
            return 1
        init(argv[2], argv[3], argv[4])
        return 0
    if argv[1] == "ink":
        if len(argv) < 4:
            print("ink needs: <image> row <y> [x0 x1]  |  <image> dot <x> <y> [radius]  |  <image> dots [x0 y0 x1 y1] [thickness]")
            return 1
        ink(argv[2], argv[3], argv[4:])
        return 0
    if len(argv) < 5:
        print("overlay needs: <landmarks.json> <points.json> <out.png>")
        return 1
    overlay(argv[2], argv[3], argv[4])
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
