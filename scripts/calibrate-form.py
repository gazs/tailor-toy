"""Fit the standing hm08 bake to the bare 36-inch Revised Table column.
Run male-form.py into a scratch directory first, then
python scripts/calibrate-form.py SCRATCH src/drape/male
node_modules/.bin/vite-node scripts/precompute-forms.ts

The knots below are fitted to the quantised surface (test/drape/body.test.ts).
Keep the original bake separate so rerunning never compounds a deformation.
"""
import base64
import json
import sys
from pathlib import Path

import numpy as np
from scipy.ndimage import map_coordinates, label
from scipy.spatial import ConvexHull, cKDTree

src, out = map(Path, sys.argv[1:])
m = json.loads((src / 'form.json').read_text())
grid = m['grid']
if src.resolve() == out.resolve():
    raise ValueError("Keep the original grid in a separate directory")
if (grid != dict(origin=[-49, 0, -12], size=[99, 160, 49], step=1, scale=.1)
        or m['levels']['waist'] != 108.5):
    raise ValueError("Expected the unmodified standing hm08 bake from male-form.py")
header, data = (src / 'sdf.ts').read_text().split("export default '")
raw = np.frombuffer(base64.b64decode(data.split("'")[0]), 'i1').reshape(49, 160, 99) * .1

# Floor, ankle, fork, fullest seat, waist, underarm, nape, collar top.
# Lengths below waist include a one inch floor allowance. The natural
# waist length follows the convex centre-back profile, not a plumb line.
source = [0, 16, 84.3, 88, 108.5, 127.5, 149.17, 156.67]
# Lower the nape and underarm together by 3.7 mm to compensate for
# the longer centre-back tape over the new curve.
target = [0, 16, 81.28, 86, 111.76, 129.97, 152.83, 160.33]
# More depth through the ribs, less flare towards the armpit. Width at
# blade height controls the back tape independently of chest girth.
knots = [0, 16, 55, 88, 108.5, 127.5, 132, 138.335, 142, 149.17]
width = [1, 1, 1, 1.045, 1.135, .931, .94, 1.056, .98, 1]
depth = [1, 1, 1, 1.067, 1.067, 1.02, 1, 1, 1, 1]
z, y, x = np.ogrid[-16:37, 0:165, -29:30]
h = np.interp(y, target, source)
w, d = (np.interp(h, knots, k) for k in (width, depth))

# Müller, Fundamentals Menswear p. 124: 4–6 cm from the plumb line
# touching the blades to the rear waist. Move the lumbar section forward
# and trade some waist depth for width to retain its tape circumference.
# Ease into the unchanged seat and rib cage with zero slope at the ends.
def lumbar_shift(height):
    t = np.clip(np.minimum((height-88)/20.5, (127.5-height)/19), 0, 1)
    return 2.1*t*t*(3-2*t)


def sagittal_centre(height):
    return np.interp(height, [16, 88, 108.5, 127.5, 138, 149], [0, 1, 3.8, 3, .8, 3])


centre = sagittal_centre(h)
# The front correction grows from zero at the section centre to its full
# value 8 cm forward. Redistribute depth towards the flanks, leaving the
# front waist just behind the chest in profile.
lumbar = lumbar_shift(h)
front = np.clip((z-centre-lumbar)/8, 0, 1)
flank = np.clip(np.abs(x)/12, 0, 1)
local_z = z-centre-lumbar + lumbar*front*(.71-.94*flank**2)
coords = np.broadcast_arrays(local_z/d + centre + 12, h, x/w + 49)
sdf = map_coordinates(raw, coords, order=1, mode='nearest') * np.sqrt(w*d)
# Replace the underside of the chin with a short 15-inch collar stand.
neck = np.hypot(x, z-3.2) - 15*2.54/(2*np.pi)
blend = np.clip((h-148)/3, 0, 1)
sdf = np.maximum(sdf*(1-blend) + neck*blend, y-target[-1])
# Discard isolated remnants of the fingers after cutting off the arms.
parts, _ = label(sdf < 0)
main = np.bincount(parts.ravel())[1:].argmax()+1
sdf[(parts != 0) & (parts != main)] = 1
# The collar blend and varying scales move the zero set. Restore distance
# away from it using the nearest interpolated crossing of a grid edge.
crossings = []
for axis in range(3):
    a = np.moveaxis(sdf, axis, 0)
    i, j, k = np.where((a[:-1] < 0) != (a[1:] < 0))
    t = a[i, j, k]/(a[i, j, k]-a[i+1, j, k])
    q = [j, k]
    q.insert(axis, i+t)
    crossings.append(np.column_stack(q))
dist, _ = cKDTree(np.concatenate(crossings)).query(np.indices(sdf.shape).reshape(3, -1).T)
dist = dist.reshape(sdf.shape)
sdf = np.where(dist > 1.2, np.copysign(dist, sdf), sdf)
sdf = np.rint(10*sdf).clip(-127, 127).astype('i1')
grid.update(origin=[-29, 0, -16], size=list(sdf.shape[::-1]))
m['source'] += ', fitted to Revised Table chest 36 by scripts/calibrate-form.py'
m['stature'] = round(m['stature'] + target[-1]-source[-1], 2)
for joint in m['joints'].values():
    a, b, c = joint
    mid = sagittal_centre(b)
    joint[:] = np.round([a*np.interp(b, knots, width), np.interp(b, source, target),
                         mid+lumbar_shift(b)+(c-mid)*np.interp(b, knots, depth)], 2).tolist()
m['levels'].update(crotch=target[2], seat=target[3], waist=target[4], chest=target[5],
                   armpit=target[5], nape=target[6], neckTop=target[7])

# Intersect each section with grid edges, using the same linear interpolation
# as the viewer. Below the fork keep only the positive-x leg.
table = []
for level in np.arange(1., target[-1], .5):
    j = int(level)
    plane = sdf[:, j]*(1-(level-j)) + sdf[:, j+1]*(level-j)
    points = []
    for dz, dx in [(0, 1), (1, 0)]:
        a, b = plane[:plane.shape[0]-dz, :plane.shape[1]-dx], plane[dz:, dx:]
        iz, ix = np.where((a < 0) != (b < 0))
        t = a[iz, ix]/(a[iz, ix]-b[iz, ix])
        points.extend(zip(ix-29+dx*t, iz-16+dz*t))
    p = np.array(points)
    leg = level < target[2]
    if leg:
        p = p[p[:, 0] > 0]
    if len(p) < 3:
        continue
    values = [ConvexHull(p).area, *(.5*np.ptp(p, axis=0)), *(.5*(p.max(0)+p.min(0)))]
    section = dict(zip(['girth', 'halfWidth', 'halfDepth', 'x', 'z'], np.round(values, 2).tolist()))
    table.append({'y': level, 'leg' if leg else 'torso': section})
m['sections'] = table
out.mkdir(parents=True, exist_ok=True)
(out/'form.json').write_text(json.dumps(m, indent=1))
(out/'sdf.ts').write_text(header + "// Fitted by scripts/calibrate-form.py\nexport default '" +
                          base64.b64encode(sdf.tobytes()).decode() + "';\n")
