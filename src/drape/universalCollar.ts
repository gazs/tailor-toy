import type { DrapeMesh } from './mesh';
import type { collarPattern } from './automaticCollar';

type Pattern = NonNullable<ReturnType<typeof collarPattern>>;
const mm = 25.4;

// Fig. 7.18, ruler-calibrated half blank, mm. Centre back runs from
// (0,0) to (93.455,0). Eighteen equal vertical intervals on each edge,
// ending at opposite corners of the sloping end. The long edge is the fall.
const outer = [0, .08, .141, .118, .047, .043, .161, .479, 1.05, 2.005, 3.569, 6.302,
  11.619, 19.396, 28.958, 39.916, 52.041, 65.223, 79.535];
const inner = [93.455, 93.975, 94.631, 95.427, 96.383, 97.504, 98.811, 100.344,
  102.149, 104.301, 106.927, 110.129, 113.789, 117.813, 122.145, 126.738, 131.567, 136.624, 141.878];

function edge(row: number[], u: number) {
  const t = u * (row.length - 1), i = Math.min(row.length - 2, Math.floor(t)), h = t - i;
  const a = row[i]!, b = row[i + 1]!;
  const p = i ? (b - row[i - 1]!) / 2 : b - a;
  const q = i + 2 < row.length ? (row[i + 2]! - a) / 2 : b - a;
  return a + (b - a) * h * h * (3 - 2 * h) + h * (1 - h) * ((1 - h) * p - h * q);
}

export function blankPoint(u: number, across: number) {
  const a = edge(outer, u), b = edge(inner, u);
  return [a + across * (b - a), u * (279.938 - 28.717 * across)] as const;
}

// Arc length along the middle of the stock, independent of garment size.
const run = [0];
for (let i = 1; i <= 90; i++) {
  const [x, y] = blankPoint(i / 90, .5), [a, b] = blankPoint((i - 1) / 90, .5);
  run.push(run[i - 1]! + Math.hypot(x - a, y - b));
}
const length = run.at(-1)!;
function at(s: number) {
  let i = 1;
  while (i < 90 && s > run[i]!) i++;
  return (i - 1 + (s - run[i - 1]!) / (run[i]! - run[i - 1]!)) / 90;
}

/** Inverse trim. The basting line and gorge are dictated by the coat.
 * Locate the finished mesh in the common blank, with the two hands on
 * opposite bias. Keep unused stock off the solver. For long or deep coats
 * record the initial bias stretch separately from the unworked stock. */
export function trimBlank(mesh: DrapeMesh, pattern: Pattern, cut = mesh.rest) {
  if (pattern.centre.a !== 'collar' || pattern.centre.join !== 'centreBackSeam') return;
  const material = new Float64Array(cut.length);
  const worked = new Float64Array(cut.length);
  const along = new Float64Array(mesh.panelOf.length);
  if (pattern.sides.some(({ roll, hem }, hand) => {
    const cb = pattern.centre.pairs.map(pair => pair[hand]!);
    return !cb.some(v => Math.hypot(cut[2 * v]! - cut[2 * hem[0]!]!, cut[2 * v + 1]! - cut[2 * hem[0]! + 1]!) > 1e-6) || roll.length < 2;
  })) return;
  const panels = pattern.sides.map(({ panel, roll, hem, station }, hand) => {
    const cb = pattern.centre.pairs.map(pair => pair[hand]!);
    const end = cb.reduce((a, b) => distance(b, hem[0]!) > distance(a, hem[0]!) ? b : a);
    function distance(a: number, b: number) {
      return Math.hypot(cut[2 * a]! - cut[2 * b]!, cut[2 * a + 1]! - cut[2 * b + 1]!);
    }
    const tip = hem[0]!, width = distance(tip, end);
    const nx = (cut[2 * tip]! - cut[2 * end]!) / width, ny = (cut[2 * tip + 1]! - cut[2 * end + 1]!) / width;
    const origin = roll[0]!;
    const axis = (v: number) => (cut[2 * v]! - cut[2 * origin]!) * ny - (cut[2 * v + 1]! - cut[2 * origin + 1]!) * nx;
    const sign = Math.sign(axis(roll.at(-1)!)) || 1;
    const tx = ny * sign, ty = -nx * sign;
    const points = pattern.vertices.filter(v => mesh.panelOf[v] === panel).map(v => ({
      v, s: axis(v) * sign * mm,
      d: ((cut[2 * v]! - cut[2 * origin]!) * nx + (cut[2 * v + 1]! - cut[2 * origin + 1]!) * ny) * mm,
    }));
    const start = Math.min(...points.map(p => p.s)), span = Math.max(1e-6, Math.max(...points.map(p => p.s)) - start);
    const lengthStretch = Math.max(1, (span + 5) / length);
    // Find a smooth bend that takes the least width out of this stock.
    // A quadratic leaves the back square, with no kink at the shoulder.
    const rows = points.map(({ v, s, d }) => {
      const u = at((s - start) / lengthStretch), [a, b] = blankPoint(u, 0), [x, y] = blankPoint(u, 1);
      const w = Math.hypot(x - a, y - b);
      return { v, s, d, u, w };
    });
    let bend = 0, offset = 0, scale = Infinity;
    for (let k = -40; k <= 40; k++) {
      const curve = k * span / 64;
      let low = Infinity, high = -Infinity;
      for (const { s, d, w } of rows) {
        const f = (d - curve * (s / span) ** 2) / w;
        low = Math.min(low, f); high = Math.max(high, f);
      }
      if (high - low < scale) { scale = high - low; bend = curve; offset = (low + high) / 2; }
    }
    const widthStretch = Math.max(1, scale + .035);
    for (const { v, s, d, u, w } of rows) {
      const fraction = .5 - ((d - bend * (s / span) ** 2) / w - offset) / widthStretch;
      const [x, y] = blankPoint(u, fraction);
      // Rotate back to the draft axes, so the existing +/-45 degree
      // grain rotations still describe the direction of the threads.
      material[2 * v] = (tx * y - nx * x) / mm;
      material[2 * v + 1] = (ty * y - ny * x) / mm;
      worked[2 * v] = (tx * y * lengthStretch - nx * x * widthStretch) / mm;
      worked[2 * v + 1] = (ty * y * lengthStretch - ny * x * widthStretch) / mm;
      along[v] = s;
    }
    return { panel, tx, ty, lengthStretch, widthStretch, shoulder: station * mm };
  });
  return { material, worked, along, panels };
}

export type Blank = NonNullable<ReturnType<typeof trimBlank>>;

/** Express ironwork in the solver's pressed coordinates. At each face
 * compare the length of a longitudinal thread in the blank and the
 * finished shape. Most of the set is permanent. Leave a small bounded
 * elastic recovery, and work extra length into the outside of the bend.
 * No spatial targets, pins or shortening of the basting line. */
export function pressBlank(mesh: DrapeMesh, layer: Int8Array, blank: Blank, radius: number,
  take: Float32Array, pad: Float64Array | undefined, bending: Float32Array, fallStretch = 1) {
  const { faces, panelOf, rest } = mesh;
  const { worked, along } = blank;
  for (const { panel, tx, ty, shoulder } of blank.panels) {
    const zone = (s: number) => Math.exp(-(((s - .82 * shoulder) / (.72 * shoulder)) ** 2));
    const depth = new Float64Array(panelOf.length);
    const roll = mesh.foldEdges.filter(([a]) => panelOf[a] === panel);
    for (let v = 0; v < layer.length; v++) if (panelOf[v] === panel && layer[v]! > 0) {
      let d = Infinity;
      for (const [a, b] of roll) {
        const x = rest[2 * v]! - rest[2 * a]!, y = rest[2 * v + 1]! - rest[2 * a + 1]!;
        const u = rest[2 * b]! - rest[2 * a]!, w = rest[2 * b + 1]! - rest[2 * a + 1]!;
        const f = Math.max(0, Math.min(1, (x * u + y * w) / Math.max(1e-12, u * u + w * w)));
        d = Math.min(d, Math.hypot(x - u * f, y - w * f));
      }
      depth[v] = Math.min(1, d / 1.65);
      if (pad) pad[3 * v + 2] = pad[3 * v + 2]! - .42 * zone(along[v]!) * Math.max(0, Math.min(d, 2) - .35) ** 2;
    }
    for (let i = 0; i < faces.length; i += 3) {
      const a = faces[i]!, b = faces[i + 1]!, c = faces[i + 2]!;
      if (panelOf[a] !== panel) continue;
      const x = rest[2 * b]! - rest[2 * a]!, y = rest[2 * b + 1]! - rest[2 * a + 1]!;
      const u = rest[2 * c]! - rest[2 * a]!, w = rest[2 * c + 1]! - rest[2 * a + 1]!;
      const det = x * w - y * u;
      if (Math.abs(det) < 1e-10) continue;
      const p = (tx * w - ty * u) / det, q = (ty * x - tx * y) / det;
      const thread = (j: number) => p * (worked[2 * b + j]! - worked[2 * a + j]!) + q * (worked[2 * c + j]! - worked[2 * a + j]!);
      const recovery = Math.max(-.02, Math.min(.02, .12 * (Math.hypot(thread(0), thread(1)) - 1)));
      const s = (along[a]! + along[b]! + along[c]!) / 3;
      const fall = (depth[a]! + depth[b]! + depth[c]!) / 3;
      const ease = fallStretch * fall * zone(s) * Math.min(.14, .32 / radius);

      const inv = 1 / (1 + ease + (fall ? recovery : Math.max(0, recovery))) - 1;
      take.set([inv * tx * tx, inv * tx * ty, inv * ty * ty], i);
      bending[i / 3] = bending[i / 3]! * (1 - .65 * fall);
    }
  }
}

// The pressed upper edge can open under load. Estimate the width of its
// relaxed arc from the neck tape. Only the two halves of the roll pull
// against each other. No vertical reference or attachment to the form.
export function rollChords(pattern: Pattern, radius: number, rigidity: number) {
  const [left, right] = pattern.sides;
  if (!left || !right || left.roll.length !== right.roll.length || !(radius > 0 && rigidity > 0)) return [];
  // A short roll terminating at the shoulder needs only the curvature
  // of the stand. Leave the turn into the lapel unrestrained.
  if (left.along.at(-1)! < 1.6 * left.station || left.along.at(-1)! < 1.9 * radius) return [];
  const springs = [];
  const ratio = Math.min(1, (Math.PI * radius + .25) / left.along.at(-1)!);
  for (let i = 1; i + 1 < left.roll.length; i++) {
    const s = (left.along[i]! + right.along[i]!) / 2;
    const step = (left.along[i + 1]! - left.along[i - 1]!) / 2;
    const angle = s / radius;
    const release = Math.min(1, Math.max(0, (2.75 - angle) / .65));
    if (!release) break;
    const span = 2 * radius * Math.sin(Math.min(angle, Math.PI / 2)) * .0254;
    springs.push({ a: left.roll[i]!, b: right.roll[i]!, span, stiffness: 220 * step * rigidity * release });
  }
  // For a long roll across the throat, a limit on width alone permits
  // the whole front to bow away. Spread the other diameter across
  // opposite points of the roll. Leave the opening and gorge free.
  if (ratio < 1) for (const [near, far] of [[left, right], [right, left]] as const) {
    for (let i = 1; i + 1 < near.roll.length; i++) {
      const target = near.along.at(-1)! - near.along[i]!;
      const j = far.along.reduce((k, s, n) => Math.abs(s - target) < Math.abs(far.along[k]! - target) ? n : k, 0);
      if (i >= j) continue;
      const step = (near.along[i + 1]! - near.along[i - 1]!) / 2;
      springs.push({ a: near.roll[i]!, b: far.roll[j]!, span: 1.86 * radius * .0254, stiffness: 105 * step * rigidity * Math.min(1, i / 4) });
    }
  }
  return springs;
}
