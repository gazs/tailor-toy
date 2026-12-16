#!/usr/bin/env python3
"""Walk a drawn side seam down the plate, row by row, and write it in draft inches.

    python3 scripts/trace-side-seam.py <frame.json> --start X,Y --to-y Y --out run.json

Starts at the ink nearest draft point (X, Y), then for each pixel row toward --to-y (down or UP) takes
the dark run nearest the previous row's centre. A run wider than DOT_PX is an
engraved dot: its centre is reported separately, so the drawn stations on the
seam come out of the same walk as the seam. Output: {"run": [[x,y],...],
"dots": [[x,y],...]} in draft inches, y up. Dashed construction lines are skipped
by the width test on the far side (a dash is a run too, but it is not where the
seam was on the row above).
"""
import argparse, json, os
import numpy as np
from PIL import Image


ap = argparse.ArgumentParser()
ap.add_argument('frame'); ap.add_argument('--start', required=True); ap.add_argument('--to-y', type=float, required=True)
ap.add_argument('--out', required=True)
a = ap.parse_args()
fr = json.load(open(a.frame))
ppi = abs(fr['sx'])
DOT_PX = max(6, int(0.2 * ppi))   # an engraved dot is about 0.25in; a line under 0.1
JUMP_PX = max(4, int(0.12 * ppi))
im = np.array(Image.open(os.path.join(os.path.dirname(a.frame), fr['plate'])).convert('L')) < 128
sxy, syx = fr.get('sxy', 0), fr.get('syx', 0)
px = lambda x, y: (fr['sx'] * x + sxy * y + fr['bx'], syx * x + fr['sy'] * y + fr['by'])
det = fr['sx'] * fr['sy'] - sxy * syx
toin = lambda u, v: ((fr['sy'] * (u - fr['bx']) - sxy * (v - fr['by'])) / det, (-syx * (u - fr['bx']) + fr['sx'] * (v - fr['by'])) / det)

def runs(row):
    out, s = [], None
    for i, d in enumerate(row):
        if d and s is None: s = i
        if not d and s is not None: out.append((s, i - 1)); s = None
    if s is not None: out.append((s, len(row) - 1))
    return out

x0, y0 = map(float, a.start.split(','))
u, v = px(x0, y0); v = int(round(v)); vend = int(round(px(0, a.to_y)[1]))
cx = min(runs(im[v]), key=lambda r: abs((r[0] + r[1]) / 2 - u)); cx = (cx[0] + cx[1]) / 2
run, dots, indot = [], [], None
for r in range(v, vend + (1 if vend >= v else -1), 1 if vend >= v else -1):
    rs = [q for q in runs(im[r]) if abs((q[0] + q[1]) / 2 - cx) < JUMP_PX + (q[1] - q[0]) / 2]
    if not rs: continue
    q = min(rs, key=lambda q: abs((q[0] + q[1]) / 2 - cx))
    c = (q[0] + q[1]) / 2; w = q[1] - q[0] + 1
    if w > DOT_PX:
        if indot is None: indot = []
        indot.append((c, r, w)); continue
    if indot is not None:
        best = max(indot, key=lambda t: t[2]); dots.append(toin(best[0], best[1])); indot = None
    cx = c; run.append(toin(c, r))
json.dump({'what': 'drawn side seam off the plate, draft inches y up; dots are the engraved stations met on the walk', 'run': run, 'dots': dots}, open(a.out, 'w'), indent=0)
print(len(run), 'samples;', 'dots at', [(round(x, 2), round(y, 2)) for x, y in dots])
