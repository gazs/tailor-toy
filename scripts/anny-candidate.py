#!/usr/bin/env python3
"""Export an experimental Anny mesh and its horizontal torso sections.

Requires Anny, numpy, scipy and trimesh in a separate Python environment. Example:
  ANNY_CACHE_DIR=/tmp/anny-cache WARP_CACHE_PATH=/tmp/warp-cache \
    python scripts/anny-candidate.py /tmp/anny-candidate

The sections are exploratory, not tailoring tape measurements. In particular the
chart's across-back measurement has different endpoints from section width.
"""
import argparse
import json
from pathlib import Path

import anny
import numpy as np
from scipy.spatial import ConvexHull
import trimesh
import torch
from scipy.spatial.transform import Rotation

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('output', type=Path, help='output directory for mesh and report')
parser.add_argument('--width', type=float, default=0, help='Anny torso horizontal change, -1 to 1')
parser.add_argument('--depth', type=float, default=0, help='Anny torso depth change, -1 to 1')
parser.add_argument('--lower-arms', action='store_true',
                    help='Rotate the shoulders 4° and upper arms 28° towards the sides for a fitting trial')
args = parser.parse_args()
if not (-1 <= args.width <= 1 and -1 <= args.depth <= 1):
    parser.error('width and depth must be between -1 and 1')

model = anny.Anny(local_changes='default')
pose = None
if args.lower_arms:
    # Anny local-ref rotations about the fore-aft axis. Leave elbow flexion unchanged.
    pose = torch.eye(4, dtype=torch.float64)[None, None].repeat(1, model.bone_count, 1, 1)
    for side, sign in [('L', 1), ('R', -1)]:
        for name, angle in [('shoulder01', 4), ('upperarm01', 28)]:
            i = model.bone_labels.index(f'{name}.{side}')
            pose[0, i, :3, :3] = torch.from_numpy(Rotation.from_euler('y', sign * angle, degrees=True).as_matrix())
result = model(pose_parameters=pose, phenotype_kwargs={'gender': 0., 'age': .67}, local_changes_kwargs={
    'torso-scale-horiz-incr': args.width, 'torso-scale-depth-incr': args.depth,
})
# Anny is in metres, z up. The editor uses centimetres, y up, z forward.
v = result['vertices'][0].detach().cpu().numpy()[:, [0, 2, 1]] * 100
v[:, 2] *= -1
v[:, 1] -= v[:, 1].min()
faces = model.faces.detach().cpu().numpy()[:, [0, 2, 1]]
mesh = trimesh.Trimesh(vertices=v, faces=faces, process=False)
heads = result['bone_poses'][0, :, :3, 3].detach().cpu().numpy()[:, [0, 2, 1]] * 100
heads[:, 2] *= -1
# Move joint heights by the same floor offset as vertices.
heads[:, 1] -= result['vertices'][0, :, 2].min().item() * 100
nape = heads[model.bone_labels.index('neck01'), 1]
# Comparison levels use the source form's ratios to nape, not inferred landmarks.
# They are retained in the report so a later tape-based calibration can replace them.
levels = {'seat': 91.5 / 149.17, 'waist': 108.5 / 149.17, 'chest': 126 / 149.17}
sections = {}
for name, ratio in levels.items():
    y = nape * ratio
    path = mesh.section(plane_origin=[0, y, 0], plane_normal=[0, 1, 0])
    if path is None:
        raise RuntimeError(f'No section at {name} height {y:.2f} cm')
    # Choose the closed contour containing the centre line, avoiding separate arms.
    contours = [p[:, [0, 2]] for p in path.discrete if len(p) >= 4 and p[:, 0].min() < 0 < p[:, 0].max()]
    if not contours:
        raise RuntimeError(f'No central contour at {name} height {y:.2f} cm')
    p = max(contours, key=lambda p: len(p))
    hull = ConvexHull(p)
    sections[name] = {'height_cm': round(float(y), 2), 'convex_girth_cm': round(float(hull.area), 2),
                      'width_cm': round(float(np.ptp(p[:, 0])), 2), 'depth_cm': round(float(np.ptp(p[:, 1])), 2)}
args.output.mkdir(parents=True, exist_ok=True)
mesh.export(args.output / 'anny.obj')
report = {'source': 'Anny 0.6.2, default topology, male, age parameter 0.67',
          'torso_width_parameter': args.width, 'torso_depth_parameter': args.depth,
          'nape_proxy_cm': round(float(nape), 2), 'sections': sections,
          'note': 'Sections use approximate heights; widths are not tailoring across-back measurements.'}

if args.lower_arms:
    # Register with the unposed 36-inch reference at its chest scale. Moving
    # the arm changes the section, so report the actual chest separately.
    rest = model(phenotype_kwargs={'gender': 0., 'age': .67}, local_changes_kwargs={
        'torso-scale-horiz-incr': args.width, 'torso-scale-depth-incr': args.depth,
    })
    rv = rest['vertices'][0].detach().cpu().numpy()[:, [0, 2, 1]] * 100
    rv[:, 1] -= rv[:, 1].min()
    rest_mesh = trimesh.Trimesh(vertices=rv, faces=faces, process=False)
    path = rest_mesh.section(plane_origin=[0, nape * levels['chest'], 0], plane_normal=[0, 1, 0])
    torso = max((p for p in path.discrete if p[:, 0].min() < 0 < p[:, 0].max()), key=len)
    unit = ConvexHull(torso[:, [0, 2]]).area / 36

    def slices(drop):
        section = mesh.section(plane_origin=[0, nape - drop * unit, 0], plane_normal=[0, 1, 0])
        return [p[:, [0, 2]] / unit for p in section.discrete if len(p) >= 4]

    def central(parts):
        return max((p for p in parts if p[:, 0].min() < 0 < p[:, 0].max()), key=len)

    def rear(p, x):
        a, b = p[:-1], p[1:]
        cut = (a[:, 0] > x) != (b[:, 0] > x)
        a, b = a[cut], b[cut]
        return (a[:, 1] + (x - a[:, 0]) * (b[:, 1] - a[:, 1]) / (b[:, 0] - a[:, 0])).min()

    origin = rear(central(slices(0)), 0)
    profile = []
    for drop in [2, 3, 4, 4.5, *range(5, 16)]:
        parts = slices(drop)
        trunk = central(parts)
        row = {'below_nape': drop}
        if drop <= 9:
            row['blade_hollow'] = round(float(rear(trunk, 0) - trunk[abs(trunk[:, 0]) < 5, 1].min()), 3)
        # A deltoid and torso share a contour near the crown. The lateral
        # crop there is a support estimate, not an anatomical arm boundary.
        separate = [p for p in parts if p[:, 0].min() > 0]
        arm = max(separate, key=len) if separate else trunk[trunk[:, 0] > 6.5]
        if len(arm):
            centre = (arm.max(0) + arm.min(0)) / 2 - [0, origin]
            row.update(separate=bool(separate), centre_xz=centre.round(3).tolist(),
                       radii_xz=(np.ptp(arm, axis=0) / 2).round(3).tolist())
        profile.append(row)
    report['pose_trial'] = {'units': 'inches relative to rear neck01 section at unposed chest 36',
                            'cm_per_reference_inch': float(unit), 'sections': profile}
(args.output / 'measurements.json').write_text(json.dumps(report, indent=2) + '\n')
print(json.dumps(report, indent=2))
