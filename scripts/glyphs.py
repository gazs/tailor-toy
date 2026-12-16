#!/usr/bin/env python3
"""Montage glyph crops from a page scan, side by side at high magnification.

Given a page image and a list of positions, crop each and lay them out in one
image, labelled (finding the positions automatically is still wanted —
`docs/tooling-wanted.md` §2). What settled every
doubtful fraction in this repo was never magnification alone — it was **comparison
against a glyph of known value at the same size** (`docs/reading-tailoring-drafts.md`
§6 method 13: a 6 has a thin slit above the bowl; an 8 has a second round counter) —
and assembling that comparison was a manual crop-and-montage each time. This is that
assembly, as one command.

    python3 scripts/glyphs.py page.png out.png 512,1080,known-6 733,1080 1502,988,doubtful

Each argument is X,Y[,label] in the page's own pixels, centred on the glyph. Every
crop is cut at the same size and shown at the same zoom, which is the point: two
glyphs can only be compared when nothing about their presentation differs. Zoom is
nearest-neighbour, because these scans are 1-bit and smoothing invents ink.

    --box N    crop N x N pixels around each position (default 96)
    --zoom N   magnification (default 8)

The finding-the-positions half of §5 (locate every stacked fraction on a page) is
not built; positions come from the reader, who knows which figure is in doubt.
"""

import sys

from PIL import Image, ImageDraw, ImageFont


def parse(args):
    box, zoom = 96, 8
    spots, rest = [], []
    it = iter(args)
    for a in it:
        if a == "--box":
            box = int(next(it))
        elif a == "--zoom":
            zoom = int(next(it))
        else:
            rest.append(a)
    if len(rest) < 3:
        print(__doc__)
        raise SystemExit(1)
    page, out = rest[0], rest[1]
    for spec in rest[2:]:
        parts = spec.split(",")
        if len(parts) < 2:
            raise SystemExit(f"bad position {spec!r} — want X,Y or X,Y,label")
        spots.append((int(parts[0]), int(parts[1]), ",".join(parts[2:]) or f"{parts[0]},{parts[1]}"))
    return page, out, spots, box, zoom


def main(argv):
    page, out, spots, box, zoom = parse(argv[1:])
    im = Image.open(page).convert("L")
    cell = box * zoom
    pad, caption = 12, 40
    try:
        font = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial Bold.ttf", 28)
    except (OSError, ImportError):  # a Pillow without freetype raises ImportError
        font = ImageFont.load_default()

    sheet = Image.new("L", (pad + len(spots) * (cell + pad), cell + caption + 2 * pad), 200)
    d = ImageDraw.Draw(sheet)
    for i, (x, y, label) in enumerate(spots):
        crop = im.crop((x - box // 2, y - box // 2, x + box // 2, y + box // 2))
        crop = crop.resize((cell, cell), Image.NEAREST)
        left = pad + i * (cell + pad)
        sheet.paste(crop, (left, pad))
        d.rectangle([left - 1, pad - 1, left + cell, pad + cell], outline=0)
        d.text((left, pad + cell + 8), label, fill=0, font=font)

    sheet.save(out)
    print(f"wrote {out} — {len(spots)} glyphs at {zoom}x, {box}px boxes, one scale for all.")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
