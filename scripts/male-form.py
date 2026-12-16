"""
The dress form's body: MakeHuman's default young man, baked to a signed distance grid.

    python3 scripts/male-form.py <makehuman>/makehuman/data /tmp/raw-male [--table]
    python3 scripts/calibrate-form.py /tmp/raw-male src/drape/male
    node_modules/.bin/vite-node scripts/precompute-forms.ts

reads `3dobjs/base.obj`, `targets/macrodetails/{african,asian,caucasian}-male-young.target`
and `rigs/default.mhskel` and `rigs/default_weights.mhw` from a MakeHuman checkout (github.com/makehumancommunity/makehuman, assets CC0) and writes:

- `sdf.ts`  — the signed distance (negative inside) on a 1 cm grid, as Int8 millimetres held
  at ±127, x fastest then y then z, base64 in a module so every runtime imports it alike
  (not rewritten with `--table`);
- `form.json` — the grid's frame, the landmark heights, and per half centimetre of height
  the torso's (or each leg's) convex-hull girth, half-width, half-depth and centre.

The man is MakeHuman's default: the base mesh with the three young-male race targets at a
third each, average muscle and weight (whose targets are empty), his legs turned in at the
hip until each ankle is plumb below its hip joint (`stand`). Centimetres, the floor at
y = 0, y up, z forward, x to the figure's left.

A dress form has no arms and no head. The arms are cut off at the shoulder joint, square to
the upper arm (ARM_CUT); the neck stops NECK_STUB above the nape.
"""

import json
import sys
from pathlib import Path

import numpy as np
from scipy.spatial import ConvexHull, cKDTree

GRID = 1.0          # cm
SAMPLE = 0.25       # surface sample spacing, cm: the unsigned distance's error bound
CLAMP = 12.7        # cm: what an Int8 of millimetres holds
ARM_RADIUS = 9.0    # cm: the region removed round the arm's axis, past the cut
NECK_STUB = 7.5     # cm above the nape: enough neck for a collar to stand against

src, out = Path(sys.argv[1]), Path(sys.argv[2])

V, F, joints, group = [], [], {}, None
for line in open(src / '3dobjs/base.obj'):
    if line.startswith('v '):
        V.append([float(t) for t in line.split()[1:4]])
    elif line.startswith('g '):
        group = line.split()[1]
    elif line.startswith('f '):
        ids = [int(t.split('/')[0]) - 1 for t in line.split()[1:]]
        if group == 'body':
            F.append(ids)
        elif group.startswith('joint-'):
            joints.setdefault(group, set()).update(ids)
V = np.array(V)
for race in ('african', 'asian', 'caucasian'):
    for line in open(src / f'targets/macrodetails/{race}-male-young.target'):
        if line.startswith('#') or not line.strip():
            continue
        i, x, y, z = line.split()
        V[int(i)] += np.array([float(x), float(y), float(z)]) / 3
V *= 10  # decimetres → cm


def stand(V):
    """
    Each leg turned in at the hip, about the axis front to back, until the ankle is plumb
    below the hip joint: MakeHuman's default man stands with his feet wide apart. Carried
    by the default rig's skin weights, so the hip's skin blends between pelvis and thigh.
    """
    rig = json.load(open(src / 'rigs/default.mhskel'))
    weights = json.load(open(src / 'rigs/default_weights.mhw'))['weights']
    at = lambda name: V[rig['joints'][name]].mean(0)
    parent = {b: rig['bones'][b]['parent'] for b in rig['bones']}

    def under(b, root):
        while b is not None:
            if b == root:
                return True
            b = parent[b]
        return False

    out = V.copy()
    for side in 'LR':
        hip = at(rig['bones'][f'upperleg01.{side}']['head'])
        ankle = at(rig['bones'][f'foot.{side}']['head'])
        d = ankle - hip
        a = np.arctan(d[0] / d[1])
        c, s_ = np.cos(a), np.sin(a)
        w = np.zeros(len(V))
        for b, vw in weights.items():
            if under(b, f'upperleg01.{side}'):
                for v, x in vw:
                    w[v] += x
        q = V - hip
        turned = np.stack([c * q[:, 0] - s_ * q[:, 1], s_ * q[:, 0] + c * q[:, 1], q[:, 2]], 1) + hip
        out += w[:, None] * (turned - V)
        print(f'{side} leg turned {np.degrees(a):.1f}°', file=sys.stderr)
    return out


V = stand(V)
used = np.unique(np.concatenate([np.array(f) for f in F]))
V[:, 1] -= V[used, 1].min()

T = []
for f in F:
    T.append([f[0], f[1], f[2]])
    if len(f) == 4:
        T.append([f[0], f[2], f[3]])
T = np.array(T)
T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]

joint = {k: V[list(v)].mean(0) for k, v in joints.items()}
nape = joint['joint-neck'][1]
neck_top = nape + NECK_STUB


def loops(h):
    """The mesh's horizontal section at height h, as closed polygons (x, z)."""
    s = V[:, 1] - h
    adj = {}
    for t in T:
        e = []
        for a, b in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])):
            if (s[a] < 0) != (s[b] < 0):
                e.append((min(a, b), max(a, b)))
        if len(e) == 2:
            adj.setdefault(e[0], []).append(e[1])
            adj.setdefault(e[1], []).append(e[0])

    def pt(e):
        a, b = e
        p = V[a] + (V[b] - V[a]) * (s[a] / (s[a] - s[b]))
        return p[[0, 2]]

    seen, out_ = set(), []
    for e0 in adj:
        if e0 in seen:
            continue
        run, prev, cur = [e0], None, e0
        seen.add(e0)
        while True:
            nxt = [n for n in adj[cur] if n != prev and n not in seen]
            if not nxt:
                break
            prev, cur = cur, nxt[0]
            seen.add(cur)
            run.append(cur)
        if len(run) >= 3:
            out_.append(np.array([pt(e) for e in run]))
    return out_


def inside(polys, q):
    """Inside any polygon of the section: where the turned thighs overlap, inside both."""
    any_ = np.zeros(len(q), bool)
    for P in polys:
        odd = np.zeros(len(q), bool)
        x0, z0 = P[:, 0], P[:, 1]
        x1, z1 = np.roll(x0, -1), np.roll(z0, -1)
        for a, b, c, d in zip(x0, z0, x1, z1):
            cross = (b > q[:, 1]) != (d > q[:, 1])
            xi = a + (q[:, 1] - b) * (c - a) / ((d - b) or 1e-12)
            odd ^= cross & (q[:, 0] < xi)
        any_ |= odd
    return any_


# Unsigned distance: to dense samples of every triangle.
A, B, C = V[T[:, 0]], V[T[:, 1]], V[T[:, 2]]
pts = []
longest = np.maximum.reduce([np.linalg.norm(B - A, axis=1), np.linalg.norm(C - B, axis=1), np.linalg.norm(A - C, axis=1)])
for n in np.unique(np.ceil(longest / SAMPLE).astype(int).clip(1)):
    sel = np.ceil(longest / SAMPLE).astype(int).clip(1) == n
    for i in range(n + 1):
        for j in range(n + 1 - i):
            u, v = i / n, j / n
            pts.append(A[sel] + u * (B[sel] - A[sel]) + v * (C[sel] - A[sel]))
tree = cKDTree(np.concatenate(pts))

# The arms' regions past the cut: square to the upper arm through the shoulder joint, and
# within ARM_RADIUS of the arm's bones, shoulder to elbow to past the fingertips.
def to_segment(p, a, b):
    ab = b - a
    t = np.clip(((p - a) @ ab) / (ab @ ab), 0, 1)
    return np.linalg.norm(p - (a + t[:, None] * ab), axis=1)


arms = []
for side in 'lr':
    s, e, h = (joint[f'joint-{side}-{k}'] for k in ('shoulder', 'elbow', 'hand'))
    arms.append((s, e, h + 0.8 * (h - e), (e - s) / np.linalg.norm(e - s)))


def arm_region(p):
    d = np.full(len(p), np.inf)
    for s, e, tip, n in arms:
        bone = np.minimum(to_segment(p, s, e), to_segment(p, e, tip))
        d = np.minimum(d, np.maximum(-((p - s) @ n), bone - ARM_RADIUS))
    return d


# The grid's box: the torso and legs, below the neck's top, arms removed.
keep = V[used]
keep = keep[(keep[:, 1] <= neck_top) & (arm_region(keep) > 0)]
lo = np.floor(keep.min(0) / GRID) * GRID - 3
hi = np.ceil(keep.max(0) / GRID) * GRID + 3
lo[1] = 0.0
nx, ny, nz = (np.round((hi - lo) / GRID).astype(int) + 1)
xs, ys, zs = (lo[k] + GRID * np.arange(n) for k, n in enumerate((nx, ny, nz)))
sdf = np.empty((nz, ny, nx), np.float32)
X, Z = np.meshgrid(xs, zs)
q2 = np.stack([X.ravel(), Z.ravel()], 1)
for j, y in enumerate(ys if '--table' not in sys.argv else []):
    p = np.stack([q2[:, 0], np.full(len(q2), y), q2[:, 1]], 1)
    d, _ = tree.query(p, distance_upper_bound=CLAMP)
    d = np.minimum(d, CLAMP)
    sec = loops(y) if 0 < y < V[used, 1].max() else []
    d = np.where(inside(sec, q2), -d, d)
    d = np.maximum(d, -arm_region(p))
    d = np.maximum(d, y - neck_top)
    sdf[:, j, :] = d.reshape(nz, nx)
    if j % 20 == 0:
        print(f'y {y:5.1f}', file=sys.stderr)

# Cropped to the form and 3 cm round it.
if '--table' not in sys.argv:
    k = np.argwhere(sdf < 0)
    a, b = np.maximum(k.min(0) - 3, 0), np.minimum(k.max(0) + 4, sdf.shape)
    sdf = sdf[a[0]:b[0], a[1]:b[1], a[2]:b[2]]
    lo = lo + GRID * a[::-1]
    nz, ny, nx = sdf.shape
else:
    grid = json.load(open(out / 'form.json'))['grid']
    lo, (nx, ny, nz) = np.array(grid['origin']), grid['size']

out.mkdir(parents=True, exist_ok=True)
if '--table' not in sys.argv:
    import base64
    data = base64.b64encode(np.round(sdf * 10).clip(-127, 127).astype('i1').tobytes()).decode()
    (out / 'sdf.ts').write_text(
        '// The dress form\'s signed distance, baked by scripts/male-form.py from MakeHuman (CC0).\n'
        '// Int8 millimetres, x fastest then y then z, on the grid form.json describes.\n'
        f"export default '{data}';\n")


def sections(h):
    """
    The torso's section (the polygon across x = 0), the arms cut away, and whether the arms
    joined it; below the crotch, the legs' sections.
    """
    polys = [P for P in loops(h) if len(P) >= 8]
    off_arm = [arm_region(np.stack([P[:, 0], np.full(len(P), h), P[:, 1]], 1)) > 0 for P in polys]
    torso = [(P[k], not k.all()) for P, k in zip(polys, off_arm) if P[:, 0].min() < 0 < P[:, 0].max() and k.sum() >= 8]
    legs = [P for P, k in zip(polys, off_arm) if k.all() and P[:, 0].min() > 0]
    return torso, legs


def describe(P):
    hull = ConvexHull(P)
    return {
        'girth': round(float(hull.area), 2),
        'halfWidth': round(float(np.ptp(P[:, 0]) / 2), 2),
        'halfDepth': round(float(np.ptp(P[:, 1]) / 2), 2),
        'x': round(float((P[:, 0].max() + P[:, 0].min()) / 2), 2),
        'z': round(float((P[:, 1].max() + P[:, 1].min()) / 2), 2),
    }


table = []
crotch = None
for h in np.arange(1.0, neck_top, 0.5):
    torso, legs = sections(h)
    if torso:
        if crotch is None:
            crotch = float(h)
        P, armed = max(torso, key=lambda t: len(t[0]))
        table.append({'y': float(h), 'torso': describe(P), 'arms': armed})
    else:
        if legs:
            table.append({'y': float(h), 'leg': describe(max(legs, key=len))})

girth = {r['y']: r['torso']['girth'] for r in table if 'torso' in r}
# The seat where the buttocks stand furthest back, as the seat is measured.
back = {r['y']: r['torso']['z'] - r['torso']['halfDepth'] for r in table if 'torso' in r}
seat = min((y for y in back if crotch <= y <= crotch + 25), key=back.get)
waist = min((y for y in girth if seat < y <= seat + 35), key=girth.get)
# The chest under the arms: the widest section below where the arm sections join the torso's.
armpit = min(r['y'] for r in table if r.get('arms') and r['y'] > waist)
chest = max((y for y in girth if waist + 10 <= y < armpit - 1), key=girth.get)

json.dump({
    'source': 'MakeHuman 1.x base mesh hm08 + {african,asian,caucasian}-male-young targets at 1/3 each (CC0)',
    'units': 'cm',
    'grid': {'origin': [float(v) for v in lo], 'step': GRID, 'size': [int(nx), int(ny), int(nz)], 'scale': 0.1},
    'stature': round(float(V[used, 1].max()), 2),
    'levels': {'crotch': crotch, 'seat': seat, 'waist': waist, 'chest': chest, 'armpit': armpit, 'nape': round(float(nape), 2), 'neckTop': round(float(neck_top), 2)},
    'joints': {k.removeprefix('joint-'): [round(float(c), 2) for c in joint[k]] for k in ('joint-l-shoulder', 'joint-l-upper-leg', 'joint-l-knee')},
    'sections': table,
}, open(out / 'form.json', 'w'), indent=1)
print(json.dumps({'crotch': crotch, 'seat': seat, 'waist': waist, 'chest': chest, 'armpit': armpit, 'nape': nape,
                  'grid': [int(nx), int(ny), int(nz)], 'girths': {k: girth[v] for k, v in (('seat', seat), ('waist', waist), ('chest', chest))}}))
