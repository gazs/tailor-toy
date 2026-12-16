#!/usr/bin/env python3
"""Lift a tailor's ruler template out of its PDF, as the file's own Bezier control points.

The International School of Tailoring's templates (`docs/sources/shapers/`) are vector
PDFs drawn at 1:1, so there is nothing to trace and nothing to threshold: the ruler's
outline is a stroked path in the page's own content, and `pdftocairo -svg` hands it over
with its control points intact. The only error in what comes out is the ruler's own
drawing.

Four of these were lifted by hand before this script existed. It exists because there are
eight more, and because a reading done twice by hand is a reading done two ways.

    python3 scripts/shaper-vector.py list <pdf>
    python3 scripts/shaper-vector.py write <pdf> <out.json> [--path N] [--name KEY]

`list` prints every stroked path on the page with its size and shape, which is how the
ruler's outline is told from the page furniture — the sheet also carries a border, a
printed 10 cm check bar and a caption, all of them strokes too. `write` takes one of them
(the longest by default, which is the outline on every sheet in this house) and writes the
JSON a `Stick` is loaded from.

The output is in **inches, y UP**, translated so the bounding box starts at the origin —
the drafting space the sticks are placed in. A straight run is written as a cubic with its
control points at the thirds, which is the same line exactly and means one loader
(`curveStick.ts#loadStick`) reads every shaper in the drawer, curve rulers and lapel
templates alike.

Checked against the two shapers that were lifted by hand: re-run on `long-curve-1.pdf` and
`long-curve-2.pdf` this reproduces their committed `curve.json` control points to 5 dp.
"""

import argparse
import json
import math
import re
import subprocess
import sys
import tempfile
from pathlib import Path

PT_PER_IN = 72.0


def svg_of(pdf: Path) -> str:
    with tempfile.TemporaryDirectory() as tmp:
        out = Path(tmp) / "page.svg"
        subprocess.run(["pdftocairo", "-svg", str(pdf), str(out)], check=True)
        return out.read_text()


def body_paths(svg: str):
    """Every path drawn on the page, with the attributes that say what it is.

    Only what follows `</defs>`: everything before it is the glyph outlines the captions
    are set in, and they are longer than the ruler.
    """
    body = svg.split("</defs>", 1)[1]
    for m in re.finditer(r"<path([^>]*?)/?>", body):
        attrs = m.group(1)
        d = re.search(r'd="([^"]*)"', attrs)
        if d is None:
            continue
        yield {
            "d": d.group(1),
            "stroked": 'stroke="' in attrs or "stroke-width" in attrs,
            "dashed": "stroke-dasharray" in attrs,
            "width": float((re.search(r'stroke-width="([\d.]+)"', attrs) or ["", "0"])[1]),
        }


def parse_d(d: str):
    """A path as its subpaths, each a start point and a list of segments.

    pdftocairo emits only M, L, C and Z, all absolute — no arcs, no relative commands, no
    implicit repeats. Anything else is a page this reading has not seen, and it says so
    rather than guessing.

    It also writes a bare `M` back to the start after every `Z`, which draws nothing. Those
    come out here as empty subpaths and are dropped; a subpath with segments in it is a
    second shape on the one path and the caller is told.
    """
    tokens = re.findall(r"[MLCZ]|-?[\d.]+(?:e-?\d+)?", d)
    i = 0
    subpaths = []
    here = None
    while i < len(tokens):
        op = tokens[i]
        i += 1
        if op == "M":
            here = (float(tokens[i]), float(tokens[i + 1]))
            i += 2
            subpaths.append((here, []))
        elif op == "L":
            to = (float(tokens[i]), float(tokens[i + 1]))
            i += 2
            subpaths[-1][1].append(("line", to))
            here = to
        elif op == "C":
            c1 = (float(tokens[i]), float(tokens[i + 1]))
            c2 = (float(tokens[i + 2]), float(tokens[i + 3]))
            to = (float(tokens[i + 4]), float(tokens[i + 5]))
            i += 6
            subpaths[-1][1].append(("cubic", c1, c2, to))
            here = to
        elif op == "Z":
            subpaths[-1][1].append(("close",))
        else:
            raise ValueError(f"unhandled path command {op!r}")
    return [s for s in subpaths if s[1]]


def as_cubics(start, segments):
    """Every segment as a cubic, so one loader reads them all.

    A straight run becomes a cubic with its handles at the thirds of the chord — the same
    line to the last decimal, not an approximation of one. `Z` becomes the closing segment
    it stands for, drawn straight back to the start.
    """
    out = []
    here = start
    for seg in segments:
        if seg[0] == "cubic":
            _, c1, c2, to = seg
            out.append((c1, c2, to))
        else:
            to = start if seg[0] == "close" else seg[1]
            if math.dist(here, to) < 1e-9:
                continue
            c1 = (here[0] + (to[0] - here[0]) / 3, here[1] + (to[1] - here[1]) / 3)
            c2 = (here[0] + 2 * (to[0] - here[0]) / 3, here[1] + 2 * (to[1] - here[1]) / 3)
            out.append((c1, c2, to))
        here = out[-1][2]
    return out


def bezier(p0, c1, c2, p3, t):
    u = 1 - t
    return (
        u**3 * p0[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t**3 * p3[0],
        u**3 * p0[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t**3 * p3[1],
    )


def walked(start, cubics, per=64):
    pts = [start]
    here = start
    for c1, c2, to in cubics:
        for k in range(1, per + 1):
            pts.append(bezier(here, c1, c2, to, k / per))
        here = to
    return pts


def length_of(pts):
    return sum(math.dist(a, b) for a, b in zip(pts, pts[1:]))


def described(path):
    subpaths = parse_d(path["d"])
    start, segments = subpaths[0]
    cubics = as_cubics(start, segments)
    pts = walked(start, cubics)
    # The extent is taken over the CONTROL points, not over the walked curve: that is the
    # convention the two shapers lifted by hand before this script are stored in, and the
    # origin a stored shaper is translated to has to be the same one or the numbers in the
    # older files and the newer ones are not comparable. It sits a little outside the
    # drawing, since a handle may lie off the curve it steers.
    hull = [start] + [p for c in cubics for p in c]
    xs = [p[0] for p in hull]
    ys = [p[1] for p in hull]
    return {
        "subpaths": len(subpaths),
        "hull": hull,
        "curves": sum(1 for s in segments if s[0] == "cubic"),
        "lines": sum(1 for s in segments if s[0] == "line"),
        "closed": any(s[0] == "close" for s in segments) or math.dist(start, pts[-1]) < 1e-6,
        "length_in": length_of(pts) / PT_PER_IN,
        "w_in": (max(xs) - min(xs)) / PT_PER_IN,
        "h_in": (max(ys) - min(ys)) / PT_PER_IN,
        "start": start,
        "cubics": cubics,
    }


def pick(paths, which):
    """The ruler's own outline: the longest stroked path on the sheet.

    True of every template in this house — the page furniture is a border, a printed check
    bar and a caption, none of them near the length of the ruler. `--path` overrides it,
    and `list` is how you check before trusting the default.
    """
    stroked = [p for p in paths if p["stroked"]]
    if not stroked:
        raise SystemExit("no stroked path on this page")
    if which is not None:
        return stroked[which], stroked
    return max(stroked, key=lambda p: described(p)["length_in"]), stroked


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("action", choices=["list", "write"])
    ap.add_argument("pdf", type=Path)
    ap.add_argument("out", type=Path, nargs="?")
    ap.add_argument("--path", type=int, default=None, help="which stroked path, as `list` numbers them")
    ap.add_argument("--name", default=None, help="the key the run is stored under (default: closedLoop / run)")
    ap.add_argument("--source", default=None, help="the `source` line for the JSON")
    args = ap.parse_args()

    paths = list(body_paths(svg_of(args.pdf)))
    if args.action == "list":
        stroked = [p for p in paths if p["stroked"]]
        print(f"{args.pdf.name}: {len(paths)} paths drawn, {len(stroked)} of them stroked")
        for i, p in enumerate(stroked):
            d = described(p)
            flags = ""
            if p["dashed"]:
                flags += "  DASHED"
            if d["subpaths"] > 1:
                flags += f"  ⚠ {d['subpaths']} SUBPATHS, only the first is read"
            print(
                f"  [{i}] {d['length_in']:8.3f}in long  {d['w_in']:6.2f} x {d['h_in']:6.2f}in  "
                f"{d['curves']:3d} curves {d['lines']:2d} lines  "
                f"{'closed' if d['closed'] else 'open  '}  stroke {p['width']}{flags}"
            )
        return 0

    if args.out is None:
        ap.error("write needs an output path")
    chosen, stroked = pick(paths, args.path)
    d = described(chosen)

    # Into drafting space: y up, and the bounding box's corner at the origin. In inches,
    # because the sheet is drawn at 1:1 and a point is 1/72 of one.
    x0 = min(p[0] for p in d["hull"])
    y1 = max(p[1] for p in d["hull"])

    def to_in(p):
        return [round((p[0] - x0) / PT_PER_IN, 5), round((y1 - p[1]) / PT_PER_IN, 5)]

    key = args.name or ("closedLoop" if d["closed"] else "run")
    doc = {
        "_comment": [
            f"{args.pdf.stem} — International School of Tailoring ruler template, lifted from the",
            "PDF's own vector path by scripts/shaper-vector.py: pdftocairo -svg, the one long",
            "stroked path read, y flipped UP and the bounding box translated to the origin.",
            "Points are 1/72in and the sheet is drawn 1:1, so these are inches.",
            "",
            "Nothing was traced and nothing was fitted. The only error in these numbers is the",
            "ruler's own drawing. A straight run is stored as a cubic with its handles at the",
            "thirds, which is that line exactly and lets one loader read every shaper.",
        ],
        "source": args.source
        or (
            "https://www.internationalschooloftailoring.com/tailoring-ruler-templates-free-pdf-download"
            f" ({args.pdf.stem}); the PDF is in sources/shapers/ (gitignored)"
        ),
        "units": f"inches, y up, bounding box corner at the origin{'; a closed outline' if d['closed'] else ''}",
        key: {
            "start": to_in(d["start"]),
            "cubics": [{"c1": to_in(c1), "c2": to_in(c2), "to": to_in(to)} for c1, c2, to in d["cubics"]],
        },
        "measured": {
            "length_in": round(d["length_in"], 3),
            "bboxWidth_in": round(d["w_in"], 3),
            "bboxHeight_in": round(d["h_in"], 3),
            "cubics": len(d["cubics"]),
            "_note": "measured off these control points, not off the sheet",
        },
    }
    args.out.write_text(json.dumps(doc, indent=1) + "\n")
    print(f"{args.out}: {key}, {len(d['cubics'])} cubics, {d['length_in']:.3f}in, {d['w_in']:.2f} x {d['h_in']:.2f}in")
    if len(stroked) > 1:
        print(f"  ({len(stroked) - 1} other stroked path(s) on the sheet — `list` says what they are)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
