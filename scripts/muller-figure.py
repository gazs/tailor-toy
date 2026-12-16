#!/usr/bin/env python3
"""Calibrate a Müller raster figure from its own construction lines, then measure in it.

`plate.py`'s sibling for the third book. The English plates are stretched engravings, so
they get clicked landmarks and an anisotropic affine fit; Müller's figures are rasters
placed at a *stated* 1:6, so the instrument is different: prove each figure's frame from
its own construction lines, and only then believe a measured span. This tool is that
workflow, which was hand-rolled in scratch scripts for three chapters running (one-pleat,
two-pleat, dart) before landing here.

    # render the pages first (PDF page = book page + 1)
    pdftoppm -f 30 -l 33 -r 400 -png sources/muller/Fundamentals_Menswear.pdf /tmp/mf/p

    # what long lines are in this region of the page? (positions, coverage, extents)
    python3 scripts/muller-figure.py lines /tmp/mf/p-030.png --region 1700,300,2700,3300

    # prove the frame: identify hem/knee/crotch/waist by the chart's own spans,
    # report px-per-body-cm per span, the verdict against stated 1:6, and the
    # hipline against both the text's 8.1 and the stale artwork's 7.1
    python3 scripts/muller-figure.py calibrate /tmp/mf/p-030.png \
        --region 1700,300,2700,3300 --save /tmp/fig2.json

    # bold vertical ticks crossing a horizontal line (creaseline shift, Bcw division)
    python3 scripts/muller-figure.py vtick /tmp/fig2.json --across hipline --window 900,1200

    # bold horizontal ticks in a column band (the 2-3 cm centre-back raise)
    python3 scripts/muller-figure.py htick /tmp/fig2.json --band 420,520 --between 900,1005

    # a drawn dart: fit both legs of the V and intersect them for the tip
    python3 scripts/muller-figure.py dart /tmp/fig2.json --center 2440 --top waistline

    # convert a pixel position to cm against the proven frame
    python3 scripts/muller-figure.py where /tmp/fig2.json 926.5 815

    # the regression: re-measure the dart chapter's known answers from the PDF
    python3 scripts/muller-figure.py selftest

Three lessons are built in rather than remembered.

**The book's 1:6 promise fails per chapter, and per figure.** The one-pleat chapter's
rasters measure dead-on; the two-pleat's are 4.5-6.5% oversize varying figure to figure;
the dart chapter is mostly true with one figure 2.9% over. So `calibrate` never trusts
the nominal scale: it identifies the construction lines by trying to explain them with
the chart's own spans (crotch->hem = Is, knee->hem = Kh, waist->hem = Sl), reports the
px/cm each span implies, and calls the frame proven only when they agree. A figure is
measured in its own frame or not at all.

**The hipline is never calibrated on.** Every block-chapter raster measured so far draws
it at the stale ~7.1 above the crotch line while the text formula computes 8.1 — the
`docs/mistakes.md` §21 stale-artwork cohort. `calibrate` finds it (it is faint as well as
wrong, so the scan drops to a low threshold) and reports it against both readings, as a
cohort check rather than an anchor.

**A dart tip cannot be read off the strokes.** The V's legs merge with the creaseline
stroke ~2.5 cm above the drawn tip at 200 dpi — reading the last separable row gave 6.9
for a dart the label calls "9 - 10". `dart` fits a line to each leg over its clean
stretch and intersects them: 9.50 and 9.41 on the dart block's two figures, dead centre
of the stated range, and the two legs' own mouth width comes back as a check.

Needs numpy and Pillow, as plate.py.
"""

import argparse
import json
import sys

import numpy as np


# ---------------------------------------------------------------------------
# loading and line-finding
# ---------------------------------------------------------------------------

def load_gray(path):
    """The page as float darkness: 0 = paper, 255 = ink."""
    from PIL import Image

    im = Image.open(path).convert("L")
    return 255.0 - np.asarray(im, dtype=np.float32)


def parse_region(spec, shape):
    if spec is None:
        return 0, 0, shape[1], shape[0]
    x0, y0, x1, y1 = (int(v) for v in spec.split(","))
    return x0, y0, x1, y1


def group_runs(indices, gap=3):
    """Cluster sorted indices into runs separated by more than `gap`."""
    groups = []
    for i in indices:
        if groups and i - groups[-1][-1] <= gap:
            groups[-1].append(i)
        else:
            groups.append([i])
    return groups


def find_lines(a, region, axis, min_frac, thresh):
    """Long dark lines across the region: [(position, coverage, lo, hi)] on `axis`.

    axis 'h': horizontal lines (positions are y); axis 'v': vertical (positions are x).
    """
    x0, y0, x1, y1 = region
    band = a[y0:y1, x0:x1] > thresh
    if axis == "v":
        band = band.T
    cov = band.mean(axis=1)
    rows = np.where(cov > min_frac)[0]
    out = []
    for g in group_runs(rows):
        pos = (y0 if axis == "h" else x0) + sum(g) / len(g)
        best = max(cov[i] for i in g)
        on = np.where(band[g[len(g) // 2]])[0]
        base = x0 if axis == "h" else y0
        out.append((pos, float(best), int(base + on.min()), int(base + on.max())))
    return out


# ---------------------------------------------------------------------------
# the frame
# ---------------------------------------------------------------------------

# The construction lines a Müller trouser figure hangs off, by the span each
# makes with the hemline. Values come from the draft's own chart (flags below).
SPAN_ROLES = ("waistline", "crotchLine", "kneeLine")


def nominal_px_per_cm(dpi):
    """px per BODY cm at the book's stated 1:6: one body-cm is 1/6 drawn cm."""
    return dpi / 2.54 / 6.0


def identify_frame(lines, spans, dpi, scale_window=0.20, agree=0.01):
    """Try to explain the detected horizontals with the chart's spans.

    Every line is a hemline candidate (not just the lowest — a caption row can sit
    below the figure); every (candidate, other, role) seeds a scale, and the seed
    explaining the most lines within `agree` wins. Returns (assignments, pxPerCm).
    """
    nominal = nominal_px_per_cm(dpi)
    best = None
    for hem, *_ in lines:
        for other, *_ in lines:
            if other >= hem:
                continue
            for role in SPAN_ROLES:
                seed = (hem - other) / spans[role]
                if abs(seed / nominal - 1) > scale_window:
                    continue
                got = {"hemline": hem}
                scales = []
                for cand, *_ in lines:
                    if cand >= hem:
                        continue
                    for r in SPAN_ROLES:
                        if r in got:
                            continue
                        s = (hem - cand) / spans[r]
                        if abs(s / seed - 1) <= agree:
                            got[r] = cand
                            scales.append(s)
                            break
                if best is None or len(got) > len(best[0]):
                    best = (got, scales)
    if best is None or len(best[0]) < 2:
        raise SystemExit(
            "could not identify the frame: no pair of long lines matches the chart's "
            "spans within the scale window — tighten --region, or pass lines explicitly "
            "with --line role=y"
        )
    got, scales = best
    return got, float(np.mean(scales))


def find_hipline(a, region, got, px_per_cm, thresh=30):
    """The faint hipline, sought between the crotch line and 10 cm above it."""
    if "crotchLine" not in got:
        return None
    x0, _, x1, _ = region
    crotch = got["crotchLine"]
    lo, hi = int(crotch - 10 * px_per_cm), int(crotch - 3 * px_per_cm)
    sub = a[lo:hi, x0:x1]
    cov = (sub > thresh).mean(axis=1)
    if cov.max() < 0.5:
        return None
    return lo + int(np.argmax(cov))


def cmd_lines(args):
    a = load_gray(args.image)
    region = parse_region(args.region, a.shape)
    for axis, name in (("h", "horizontal"), ("v", "vertical")):
        print(f"-- {name} lines (coverage > {args.min_frac}, ink > {args.thresh})")
        for pos, cov, lo, hi in find_lines(a, region, axis, args.min_frac, args.thresh):
            print(f"   {pos:8.1f}   cov {cov:.2f}   extent {lo}..{hi}")


def cmd_calibrate(args):
    a = load_gray(args.image)
    region = parse_region(args.region, a.shape)
    spans = {"waistline": args.sl, "crotchLine": args.inseam, "kneeLine": args.kh}

    horizontals = find_lines(a, region, "h", args.min_frac, args.thresh)
    overrides = dict(kv.split("=") for kv in args.line)
    if overrides:
        got = {role: float(y) for role, y in overrides.items()}
        scales = [
            (got["hemline"] - got[r]) / spans[r] for r in SPAN_ROLES if r in got
        ]
        px_per_cm = float(np.mean(scales))
    else:
        got, px_per_cm = identify_frame(horizontals, spans, args.dpi)
        scales = [(got["hemline"] - got[r]) / spans[r] for r in SPAN_ROLES if r in got]

    nominal = nominal_px_per_cm(args.dpi)
    print(f"frame: {args.image}  region {region}")
    for role in ("hemline", *SPAN_ROLES):
        if role in got:
            note = "" if role == "hemline" else (
                f"   span {got['hemline'] - got[role]:7.1f} px / {spans[role]:5.1f} cm"
                f" = {(got['hemline'] - got[role]) / spans[role]:.3f} px/cm"
            )
            print(f"   {role:<12} y {got[role]:8.1f}{note}")
    spread = (max(scales) - min(scales)) / px_per_cm if len(scales) > 1 else 0.0
    print(f"   px/cm {px_per_cm:.3f} (spans agree to {spread * 100:.2f}%)"
          f"   vs stated 1:6 = {nominal:.3f} -> {(px_per_cm / nominal - 1) * 100:+.1f}%")
    if abs(px_per_cm / nominal - 1) > 0.01:
        print("   !! this figure is NOT at the stated 1:6 — measure in ITS frame only")

    hip = find_hipline(a, region, got, px_per_cm)
    if hip is not None and "crotchLine" in got:
        rise = (got["crotchLine"] - hip) / px_per_cm
        print(f"   hipline      y {hip:8.1f}   drawn {rise:.2f} above the crotch line"
              f"   (text formula 8.1, stale artwork ~7.1 — NEVER calibrated on)")
        got["hipline"] = float(hip)

    verticals = find_lines(a, region, "v", args.vertical_min_frac, args.thresh)
    if verticals:
        print("   verticals:")
        for pos, cov, *_ in verticals:
            print(f"      x {pos:8.1f}   cov {cov:.2f}")
        for i in range(1, len(verticals)):
            gap = (verticals[i][0] - verticals[0][0]) / px_per_cm
            print(f"      gap x{i}-x0: {gap:.2f} cm")

    if args.save:
        frame = {
            "image": args.image,
            "region": list(region),
            "dpi": args.dpi,
            "pxPerCm": px_per_cm,
            "lines": {k: float(v) for k, v in got.items()},
            "verticals": [float(p) for p, *_ in verticals],
        }
        with open(args.save, "w") as fh:
            json.dump(frame, fh, indent=2)
        print(f"   saved {args.save}")


# ---------------------------------------------------------------------------
# measuring inside a frame
# ---------------------------------------------------------------------------

def load_frame(path):
    with open(path) as fh:
        return json.load(fh)


def frame_line(frame, name):
    try:
        return frame["lines"][name]
    except KeyError:
        raise SystemExit(f"frame has no line '{name}' — it has {sorted(frame['lines'])}")


def describe_x(frame, x):
    parts = []
    for i, v in enumerate(frame.get("verticals", [])):
        parts.append(f"{(x - v) / frame['pxPerCm']:+.2f} of x{i}@{v:.0f}")
    return "; ".join(parts) if parts else "(no verticals in frame)"


def cmd_vtick(args):
    """Bold vertical strokes crossing a horizontal frame line, within an x window."""
    frame = load_frame(args.frame)
    a = load_gray(frame["image"])
    y = frame_line(frame, args.across)
    x0, x1 = (int(v) for v in args.window.split(","))
    half = args.reach
    band = a[int(y - half): int(y + half), x0:x1] > args.bold
    colfrac = band.mean(axis=0)
    cols = np.where(colfrac > 0.8)[0]
    if not len(cols):
        raise SystemExit("no bold vertical strokes cross that line in that window")
    for g in group_runs(cols):
        x = x0 + sum(g) / len(g)
        print(f"tick x {x:.1f}  width {len(g)}px   {describe_x(frame, x)}")


def cmd_htick(args):
    """Bold horizontal strokes in a column band, placed against the frame lines."""
    frame = load_frame(args.frame)
    a = load_gray(frame["image"])
    x0, x1 = (int(v) for v in args.band.split(","))
    y0, y1 = (int(v) for v in args.between.split(","))
    band = a[y0:y1, x0:x1] > args.bold
    rowfrac = band.mean(axis=1)
    rows = np.where(rowfrac > 0.3)[0]
    if not len(rows):
        raise SystemExit("no bold horizontal strokes in that band")
    for g in group_runs(rows):
        y = y0 + sum(g) / len(g)
        rel = "; ".join(
            f"{(v - y) / frame['pxPerCm']:+.2f} above {k}" for k, v in frame["lines"].items()
        )
        print(f"tick y {y:.1f}   {rel}")


def cmd_dart(args):
    """Fit the V's legs over their clean stretch and intersect them for the tip.

    Reading the strokes to the bottom instead under-reads the dart by ~2.5 cm: the
    legs merge with the centre-line stroke well above the drawn tip (the docstring's
    third lesson).
    """
    frame = load_frame(args.frame)
    a = load_gray(frame["image"])
    px = frame["pxPerCm"]
    top = frame_line(frame, args.top)
    d = fit_dart(
        a, top, args.center, px,
        thresh=args.thresh, half=args.halfwidth, margin=args.margin,
        skip=args.skip, depth_cm=args.scan_depth,
    )
    print(f"legs fitted over {d['rows'][0]}/{d['rows'][1]} rows")
    print(f"tip   ({d['x_tip']:.1f}, {d['y_tip']:.1f})  ->  {d['depth_cm']:.2f} cm below {args.top}")
    print(f"mouth {d['mouth_px']:.1f} px = {d['mouth_px'] / px:.2f} cm wide, "
          f"centre {d['mouth_centre_off'] / px:+.2f} cm of x={args.center}")


def cmd_where(args):
    frame = load_frame(args.frame)
    px = frame["pxPerCm"]
    x, y = args.x, args.y
    print(f"({x}, {y}) at {px:.3f} px/cm:")
    print(f"   x: {describe_x(frame, x)}")
    for k, v in frame["lines"].items():
        print(f"   y: {(v - y) / px:+.2f} above {k}")


# ---------------------------------------------------------------------------
# the regression — the dart chapter's known answers, re-measured from the PDF
# ---------------------------------------------------------------------------

def cmd_selftest(args):
    """Re-derive the dart chapter's committed readings from the source PDF.

    Fails if line-finding, frame identification, tick detection or the dart fit
    drift. Needs `sources/muller/Fundamentals_Menswear.pdf` and pdftoppm; skips
    (exit 0, loudly) when the gitignored source is absent, so this never breaks a
    checkout without the books.
    """
    import os
    import shutil
    import subprocess
    import tempfile

    pdf = os.path.join(os.path.dirname(__file__), "..", "sources", "muller", "Fundamentals_Menswear.pdf")
    if not os.path.exists(pdf) or shutil.which("pdftoppm") is None:
        print("selftest SKIPPED: sources/muller PDF or pdftoppm not available")
        return
    tmp = tempfile.mkdtemp(prefix="muller-figure-")
    subprocess.run(
        ["pdftoppm", "-f", "30", "-l", "33", "-r", "400", "-png", pdf, os.path.join(tmp, "p")],
        check=True,
    )
    spans = {"waistline": 103.0, "crotchLine": 81.0, "kneeLine": 46.6}
    failures = []

    def check(name, got, want, tol):
        ok = abs(got - want) <= tol
        print(f"   {'ok ' if ok else 'FAIL'} {name}: {got:.3f} (want {want} ±{tol})")
        if not ok:
            failures.append(name)

    def frame_of(page, region):
        a = load_gray(os.path.join(tmp, f"p-0{page}.png"))
        got, px = identify_frame(find_lines(a, region, "h", 0.4, 80), spans, 400)
        hip = find_hipline(a, region, got, px)
        if hip is not None:
            got["hipline"] = hip
        return a, got, px

    # Front fig. 2 (book p. 29): true 1:6, dart drawn 9.50 on the creaseline.
    print("front fig. 2, p. 29:")
    a, got, px = frame_of(30, (1700, 300, 2700, 3300))
    check("px/cm", px, 26.27, 0.05)
    check("hip rise (stale)", (got["crotchLine"] - got["hipline"]) / px, 7.10, 0.1)
    tip = fit_dart(a, got["waistline"], 2440, px, thresh=40)
    check("dart tip depth", tip["depth_cm"], 9.50, 0.1)
    check("dart mouth width", tip["mouth_px"] / px, 2.0, 0.15)

    # Front fig. 3 (book p. 30): true 1:6 within 0.5%, dart 9.41.
    print("front fig. 3, p. 30:")
    a, got, px = frame_of(31, (250, 900, 1250, 4100))
    check("px/cm", px, 26.32, 0.1)
    tip = fit_dart(a, got["waistline"], 713, px, thresh=80)
    check("dart tip depth", tip["depth_cm"], 9.41, 0.1)

    # Back fig. 1 (book p. 31): the chapter's one oversize figure, and both ticks.
    print("back fig. 1, p. 31:")
    a, got, px = frame_of(32, (350, 300, 1350, 3300))
    check("px/cm (2.9% oversize)", px, 27.02, 0.05)
    y = got["hipline"]
    band = a[int(y - 20): int(y + 20), 900:1200] > 120
    ticks = [900 + sum(g) / len(g) for g in group_runs(np.where(band.mean(axis=0) > 0.8)[0]) if len(g) >= 4]
    check("crease-shift tick", (ticks[0] - 899.0) / px, 1.02, 0.05)
    check("Bcw division tick", (ticks[1] - 899.0) / px, 8.01, 0.05)
    band2 = a[900:1005, 420:520] > 120
    rows = [900 + sum(g) / len(g) for g in group_runs(np.where(band2.mean(axis=1) > 0.3)[0])]
    check("CB slant raise", (got["crotchLine"] - rows[0]) / px, 2.50, 0.05)

    print("selftest:", "FAILED " + ", ".join(failures) if failures else "all readings reproduced")
    if failures:
        sys.exit(1)


def fit_dart(a, top, cx, px, thresh, half=55, margin=3, skip=4, depth_cm=12):
    """The dart fit, shared by the `dart` command and the selftest.

    Only rows where BOTH legs are present and continuous with the row above are
    used, and the scan stops at the first break after a real run: below the merge
    point one-sided ink is not a leg — it is the centre line, a dimension line's
    dashes, or a label — and feeding it to the fit is what turned a 9.5 dart into
    19.9 in this function's first draft.
    """
    band = a[int(top) + skip: int(top + depth_cm * px), int(cx - half): int(cx + half)] > thresh
    left_pts, right_pts = [], []
    prev_l = prev_r = None
    misses = 0
    for i, row in enumerate(band):
        cols = np.where(row)[0]
        centers = [cx - half + sum(g) / len(g) for g in group_runs(cols, gap=2)]
        lefts = [c for c in centers if c < cx - margin and (prev_l is None or abs(c - prev_l) <= 4)]
        rights = [c for c in centers if c > cx + margin and (prev_r is None or abs(c - prev_r) <= 4)]
        if lefts and rights:
            prev_l, prev_r = max(lefts), min(rights)
            left_pts.append((top + skip + i, prev_l))
            right_pts.append((top + skip + i, prev_r))
            misses = 0
        elif len(left_pts) >= 10:
            misses += 1
            if misses > 8:
                break  # the legs have merged; everything further down is not the dart
    if len(left_pts) < 10 or len(right_pts) < 10:
        raise SystemExit(
            f"not enough leg pixels to fit ({len(left_pts)}/{len(right_pts)} rows) — "
            "check --center, or lower --thresh"
        )
    fl = np.polyfit([p[0] for p in left_pts], [p[1] for p in left_pts], 1)
    fr = np.polyfit([p[0] for p in right_pts], [p[1] for p in right_pts], 1)
    if abs(fl[0] - fr[0]) < 1e-9:
        raise SystemExit("the legs are parallel — that is not a dart")
    y_tip = (fr[1] - fl[1]) / (fl[0] - fr[0])
    mouth_l, mouth_r = np.polyval(fl, top), np.polyval(fr, top)
    return {
        "y_tip": float(y_tip),
        "x_tip": float(np.polyval(fl, y_tip)),
        "depth_cm": float((y_tip - top) / px),
        "mouth_px": float(mouth_r - mouth_l),
        "mouth_centre_off": float((mouth_l + mouth_r) / 2 - cx),
        "rows": (len(left_pts), len(right_pts)),
    }


# ---------------------------------------------------------------------------

def main():
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    sub = ap.add_subparsers(dest="cmd", required=True)

    common = argparse.ArgumentParser(add_help=False)
    common.add_argument("--min-frac", type=float, default=0.4, help="line coverage floor")
    common.add_argument("--thresh", type=float, default=80, help="ink darkness floor")

    p = sub.add_parser("lines", parents=[common], help="report long lines in a region")
    p.add_argument("image")
    p.add_argument("--region", help="x0,y0,x1,y1")
    p.set_defaults(fn=cmd_lines)

    p = sub.add_parser("calibrate", parents=[common], help="prove a figure's frame")
    p.add_argument("image")
    p.add_argument("--region", help="x0,y0,x1,y1")
    p.add_argument("--dpi", type=float, default=400)
    p.add_argument("--sl", type=float, default=103.0, help="side length Sl (chart)")
    p.add_argument("--inseam", type=float, default=81.0, help="inseam Is (chart)")
    p.add_argument("--kh", type=float, default=46.6, help="knee height Kh (chart)")
    p.add_argument("--line", action="append", default=[], metavar="role=y",
                   help="override auto-identification, e.g. --line hemline=3132")
    p.add_argument("--vertical-min-frac", type=float, default=0.6)
    p.add_argument("--save", help="write the frame JSON here for the other commands")
    p.set_defaults(fn=cmd_calibrate)

    p = sub.add_parser("vtick", help="bold vertical strokes crossing a frame line")
    p.add_argument("frame")
    p.add_argument("--across", required=True, help="frame line name, e.g. hipline")
    p.add_argument("--window", required=True, help="x0,x1")
    p.add_argument("--reach", type=int, default=20, help="half-height the stroke must span")
    p.add_argument("--bold", type=float, default=120, help="ink floor — ticks are heavy")
    p.set_defaults(fn=cmd_vtick)

    p = sub.add_parser("htick", help="bold horizontal strokes in a column band")
    p.add_argument("frame")
    p.add_argument("--band", required=True, help="x0,x1")
    p.add_argument("--between", required=True, help="y0,y1")
    p.add_argument("--bold", type=float, default=120)
    p.set_defaults(fn=cmd_htick)

    p = sub.add_parser("dart", help="fit a drawn dart's legs and intersect for the tip")
    p.add_argument("frame")
    p.add_argument("--center", type=float, required=True, help="the dart axis x, px")
    p.add_argument("--top", default="waistline", help="frame line the mouth sits on")
    p.add_argument("--halfwidth", type=int, default=55, help="scan band half-width, px")
    p.add_argument("--margin", type=int, default=3, help="px around the axis stroke to ignore")
    p.add_argument("--skip", type=int, default=4, help="rows under the mouth line to skip")
    p.add_argument("--scan-depth", type=float, default=12.0, help="cm below the top line to scan")
    p.add_argument("--thresh", type=float, default=80)
    p.set_defaults(fn=cmd_dart)

    p = sub.add_parser("where", help="a pixel position in cm, against the frame")
    p.add_argument("frame")
    p.add_argument("x", type=float)
    p.add_argument("y", type=float)
    p.set_defaults(fn=cmd_where)

    p = sub.add_parser("selftest", help="re-measure the dart chapter's known answers")
    p.set_defaults(fn=cmd_selftest)

    args = ap.parse_args()
    args.fn(args)


if __name__ == "__main__":
    main()
