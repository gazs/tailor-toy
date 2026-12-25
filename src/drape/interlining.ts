import { canvasWeight, type CanvasSettings } from './lapelRoll';
import { coatArmhole, crownRuns, isCoatFront } from './coatSleeves';
import { unmirrored } from '../draft/sewingPlan';
import { surfaceNets } from '../geom/surfaceNets';
import { insidePolygon } from '../geom/triangulate';
import { CM_PER_IN } from '../units';
import type { Form } from './body';
import type { DrapeGarment } from './garments';
import { rgb, type Surface } from './glView';
import type { DrapeMesh } from './mesh';

export const interliningColours = { linen: '#6ebcde', canvas: '#e4c48f', chest: '#b87848', collar: '#789a70', pads: '#47828a', roll: '#a95c74', hem: '#2ab5a5', neck: '#a78bd6', scye: '#e69b53' };

/** Distance in inches above each panel's hem. A two-piece sleeve ends
 * on the line joining its forearm and hindarm stitches, often oblique. */
export function hemHeights(mesh: DrapeMesh) {
  const { rest, panels, panelOf } = mesh;
  const bottom = panels.map(() => Infinity);
  panelOf.forEach((panel, v) => { bottom[panel] = Math.min(bottom[panel]!, rest[2*v+1]!); });
  const corners = new Map<number, number[]>();
  for (const { join, pairs } of mesh.seams) {
    if ((join !== 'forearmSeam' && join !== 'hindarmSeam') || !pairs.length) continue;
    for (const lip of [0, 1] as const) {
      const a = pairs[0]![lip], b = pairs.at(-1)![lip];
      const panel = panelOf[a]!;
      const ends = corners.get(panel) ?? [];
      ends[join === 'forearmSeam' ? 0 : 1] = rest[2*a+1]! < rest[2*b+1]! ? a : b;
      corners.set(panel, ends);
    }
  }
  return Float64Array.from(panelOf, (panel, v) => {
    const [a, b] = corners.get(panel) ?? [];
    const x = rest[2*v]!, y = rest[2*v+1]!;
    if (a !== undefined && b !== undefined && a !== b) {
      const dx = rest[2*b]! - rest[2*a]!, dy = rest[2*b+1]! - rest[2*a+1]!;
      return Math.abs(dx * (y - rest[2*a+1]!) - dy * (x - rest[2*a]!)) / Math.hypot(dx, dy);
    }
    return y - bottom[panel]!;
  });
}

// The lone corner on one side of a straight cut forms a smaller triangle.
// Its area fraction is the product of the two cut edge fractions.
function coveredArea(a: number, b: number, c: number) {
  const lo = Math.min(a, b, c), hi = Math.max(a, b, c);
  if (hi <= 0) return 0;
  if (lo >= 0) return 1;
  const mid = a + b + c - lo - hi;
  return mid <= 0 ? hi * hi / ((hi - lo) * (hi - mid))
    : 1 - lo * lo / ((hi - lo) * (mid - lo));
}

export function edgeDistance(mesh: DrapeMesh, v: number, edge: readonly number[]) {
  let best = Infinity;
  for (let i = 1; i < edge.length; i++) {
    const a = edge[i-1]!, b = edge[i]!;
    const dx = mesh.rest[2*b]! - mesh.rest[2*a]!, dy = mesh.rest[2*b+1]! - mesh.rest[2*a+1]!;
    const t = Math.max(0, Math.min(1, ((mesh.rest[2*v]! - mesh.rest[2*a]!) * dx + (mesh.rest[2*v+1]! - mesh.rest[2*a+1]!) * dy) / (dx*dx + dy*dy || 1)));
    best = Math.min(best, Math.hypot(mesh.rest[2*v]! - mesh.rest[2*a]! - t*dx, mesh.rest[2*v+1]! - mesh.rest[2*a+1]! - t*dy));
  }
  return best;
}

/** Cut the stay on the two back panels, following the sewn neckline
 * from centre back to each shoulder. Width is measured in flat inches. */
export function backNeckStay(mesh: DrapeMesh, width: number) {
  return backStay(mesh, width, 'collar');
}

/** Divide the draw-in over the whole back scye on each side, including
 * both sleeve runs. Only the body tape is cut short. */
export function backScyeStay(mesh: DrapeMesh, width: number, drawIn: number) {
  const band = backStay(mesh, width, 'armhole');
  if (!band) return;
  const scale = mesh.panels.map(() => 1);
  // Each half has one tape, even when it crosses a blade seam. An
  // unfolded back carries both armholes on the same panel.
  const whole = !mesh.panels.includes('back mirrored');
  for (const mirrored of [false, true]) {
    if (whole && mirrored) continue;
    const panels = [...band.lengths.keys()].filter(i => whole || mesh.panels[i]!.endsWith(' mirrored') === mirrored);
    const length = panels.reduce((sum, i) => sum + band.lengths.get(i)!, 0);
    const take = whole ? 2 * drawIn : drawIn;
    if (length > take) for (const panel of panels) scale[panel] = 1 - take / length;
  }
  return { ...band, scale };
}

function boundaryNeighbours(mesh: DrapeMesh, piece: string) {
  const boundary = new Map<number, [number, number]>();
  const { faces, panelOf, panels } = mesh;
  for (let i = 0; i < faces.length; i += 3) {
    if (unmirrored(panels[panelOf[faces[i]!]!]!) !== piece) continue;
    for (let j = 0; j < 3; j++) {
      const a = faces[i+j]!, b = faces[i+(j+1)%3]!;
      const key = Math.min(a,b) * panelOf.length + Math.max(a,b);
      if (!boundary.delete(key)) boundary.set(key, [a,b]);
    }
  }
  const neighbours = new Map<number, number[]>();
  for (const [a,b] of boundary.values()) {
    neighbours.set(a, [...neighbours.get(a) ?? [], b]);
    neighbours.set(b, [...neighbours.get(b) ?? [], a]);
  }
  return neighbours;
}

/** The turned outer edge carries the topcloth and undercollar together.
 * Follow each half from centre back to the first sharp corner. Leave
 * the point and notch free of the additional bending resistance. */
export function collarFallStrips(mesh: DrapeMesh, neckline: readonly number[], rigidity: number) {
  const centre = mesh.seams.find(s => s.join === 'centreBackSeam' && s.a === 'collar');
  if (!centre || !(rigidity > 0)) return [];
  const neighbours = boundaryNeighbours(mesh, 'collar');
  const { rest } = mesh;
  const distance = (a: number, b: number) => Math.hypot(rest[2*a]! - rest[2*b]!, rest[2*a+1]! - rest[2*b+1]!);
  const strips = [];
  for (const side of [0, 1] as const) {
    const seam = centre.pairs.map(p => p[side]);
    const start = seam.find(v => !neckline.includes(v) && neighbours.get(v)?.some(w => !seam.includes(w)));
    if (start === undefined) continue;
    const vertices = [start];
    while (true) {
      const b = vertices.at(-1)!, a = vertices.at(-2);
      const c = neighbours.get(b)?.find(v => v !== a && !seam.includes(v));
      if (c === undefined || vertices.includes(c)) break;
      // A sharp turn shortens the chord relative to the two cut edges.
      if (a !== undefined && distance(a, c) < 0.91 * (distance(a, b) + distance(b, c))) break;
      vertices.push(c);
    }
    if (vertices.length >= 3) strips.push({ vertices, width: 20 * rigidity, fold: false });
  }
  return strips;
}

// Fitting blocks can have a bare scye or neckline. Walk the unsewn
// boundary between the shoulder and the side or centre-back stitching.
function openBackEdges(mesh: DrapeMesh, join: 'collar' | 'armhole', piece = 'back') {
  const starts = new Set<number>(), end = new Set<number>(), sewn = new Set<number>();
  const target = join === 'collar' ? 'centreBackSeam' : 'sideSeam';
  for (const s of mesh.seams) {
    if (piece !== 'back' && s.join === 'sideSeam' && unmirrored(s.a) === 'back' && unmirrored(s.b) === piece) {
      // Only the upper end of the blade seam can lead into the scye.
      starts.add(s.pairs[0]![1]);
      for (const [, v] of s.pairs) sewn.add(v);
      continue;
    }
    const vertices = s.join === target ? end : s.join === 'shoulderSeam' ? starts : sewn;
    for (const [a, b] of s.pairs) {
      if (unmirrored(s.a) === piece) vertices.add(a);
      if (unmirrored(s.b) === piece) vertices.add(b);
    }
  }
  const neighbours = boundaryNeighbours(mesh, piece);
  const edges: number[][] = [];
  for (const start of starts) {
    for (const next of neighbours.get(start) ?? []) {
      if (starts.has(next)) continue;
      const run = [start, next];
      // Stop at the first seam to avoid walking around the hem.
      while (!end.has(run.at(-1)!) && !sewn.has(run.at(-1)!)) {
        const v = neighbours.get(run.at(-1)!)?.find(q => q !== run.at(-2));
        if (v === undefined || starts.has(v) || run.includes(v)) break;
        run.push(v);
      }
      if (end.has(run.at(-1)!)) edges.push(run);
    }
  }
  return edges;
}

function backStay(mesh: DrapeMesh, width: number, join: 'collar' | 'armhole') {
  if (width <= 0) return;
  const margin = new Float64Array(mesh.panelOf.length).fill(-Infinity);
  const lengths = new Map<number, number>();
  const pieces = new Set(['back']);
  // A side panel can also be a front panel on a four-piece jacket.
  // Only follow a panel sewn directly to the back.
  if (join === 'armhole') for (const s of mesh.seams) {
    const piece = unmirrored(s.b);
    if (s.join === 'sideSeam' && unmirrored(s.a) === 'back' && (piece === 'sidebody' || piece === 'side panel'))
      pieces.add(piece);
  }
  const edges: number[][] = [];
  for (const seam of mesh.seams) {
    if (seam.join !== join || seam.pairs.length < 2 || (join === 'armhole' && !coatArmhole(seam))) continue;
    const lip = pieces.has(unmirrored(seam.b)) ? 1 : pieces.has(unmirrored(seam.a)) ? 0 : undefined;
    if (lip === undefined) continue;
    edges.push(seam.pairs.map(pair => pair[lip]));
  }
  const open = edges.length ? [] : [...pieces].flatMap(piece => openBackEdges(mesh, join, piece));
  for (const edge of [...edges, ...open]) {
    const panel = mesh.panelOf[edge[0]!]!;
    let length = lengths.get(panel) ?? 0;
    for (let i = 1; i < edge.length; i++) {
      const a = edge[i-1]!, b = edge[i]!;
      length += Math.hypot(mesh.rest[2*a]! - mesh.rest[2*b]!, mesh.rest[2*a+1]! - mesh.rest[2*b+1]!);
    }
    lengths.set(panel, length);
    mesh.panelOf.forEach((p, v) => {
      if (p === panel) margin[v] = Math.max(margin[v]!, width - edgeDistance(mesh, v, edge));
    });
  }
  if (lengths.size) return { ...bandCoverage(mesh, margin), lengths, open, edges: [...edges, ...open] };
}

/** A positive distance is inside the band. The simulation and the
 * structure view share the same zero crossing on each triangle edge. */
// Practical Tailoring, pp. 16–17 and 50–51. Model the 2½″ linen
// astride the finished pleat line, plus a 1″ stay across the back.
// Whife p. 112 leaves the front inlay as a turning down the cutaway.
function tailcoatBands(mesh: DrapeMesh, key: string) {
  if (!['cpg-hunt-tail-coat', 'cpg-morning-coat', 'cpg-corpulent-morning-coat', 'cpg-dress-coat', 'cpg-corpulent-dress-coat', 'mtoc-evening-dress-coat'].includes(key)) return;
  const margin = new Float64Array(mesh.panelOf.length).fill(-1);
  const turning = new Float64Array(mesh.panelOf.length).fill(-1);
  const boundary = boundaryNeighbours(mesh, 'skirt');
  for (const suffix of ['', ' mirrored']) {
    const back = 'back' + suffix, skirt = 'skirt' + suffix;
    const seam = mesh.seams.find(s => s.a === back && s.b === skirt && s.join === 'sideSeam')!;
    const tail = seam.pairs.map(p => p[0]), pleat = seam.pairs.map(p => p[1]);
    const waist = mesh.seams.filter(s => s.b === skirt && s.join === 'waistSeam');
    const sewn = new Set(waist.flatMap(s => s.pairs.map(p => p[1])));
    const edge = [waist.at(-1)!.pairs.at(-1)![1]];
    while (edge.at(-1) !== pleat.at(-1)) {
      const next = boundary.get(edge.at(-1)!)?.find(v => !sewn.has(v) && v !== edge.at(-2));
      if (next === undefined || edge.includes(next)) break;
      edge.push(next);
    }
    const level = mesh.rest[2 * tail[0]! + 1]!;
    mesh.panelOf.forEach((id, v) => {
      const label = mesh.panels[id];
      if (label === back) {
        margin[v] = Math.max(0.5 - Math.abs(mesh.rest[2*v+1]! - level), 1.25 - edgeDistance(mesh, v, tail));
      } else if (label === skirt) {
        margin[v] = 1.25 - edgeDistance(mesh, v, pleat);
        turning[v] = 1.25 - edgeDistance(mesh, v, edge);
      }
    });
  }
  return { linen: bandCoverage(mesh, margin), turning };
}

export function hemBands(mesh: DrapeMesh, key = '') {
  const tails = tailcoatBands(mesh, key);
  const height = hemHeights(mesh);
  // On a body-coat the forepart and sidebody end in a sewn waist,
  // not a turned hem. The hem reinforcement belongs to the skirt.
  const waist = new Set(mesh.seams.filter(s => s.join === 'waistSeam').map(s => s.a));
  const ventEdges = mesh.vents?.flatMap(v => [v.edge, v.underlap]) ?? [];
  const margin = height.map((h, v) => {
    const panel = mesh.panelOf[v]!, label = mesh.panels[panel]!;
    if (label.includes('collar') || waist.has(label)) return -1;
    let inside = (label.includes('sleeve') ? 1.5 : 1.75) - h;
    for (const edge of ventEdges) {
      if (mesh.panelOf[edge[0]!] === panel) inside = Math.max(inside, 1 - edgeDistance(mesh, v, edge));
    }
    return Math.max(inside, tails?.turning[v] ?? -Infinity);
  });
  return { ...bandCoverage(mesh, margin), linen: tails?.linen };
}

export function bandCoverage(mesh: DrapeMesh, margin: Float64Array) {
  const coverage = Float64Array.from({ length: mesh.faces.length / 3 }, (_, t) =>
    coveredArea(margin[mesh.faces[3*t]!]!, margin[mesh.faces[3*t+1]!]!, margin[mesh.faces[3*t+2]!]!));
  return { margin, coverage };
}

/** Canvas runs through the stand and fall, even where no separate
 * topcollar surface is drawn. Shirt interfacing is handled separately. */
export function collarCanvas(label: string) {
  return /^(collar|collar stand|upper collar|under collar|stand collar)$/.test(unmirrored(label));
}

/** Interlining contributes its own mass without doubling shell stretch.
 * On the fronts it lies between the cloth and the wearer. The collar
 * canvas sits outward of the undercollar, behind the topcloth. */
export function canvasStack(mesh: DrapeMesh, layers: number[], settings: CanvasSettings) {
  const { canvasMM, chestMM, collarMM } = settings;
  const body = canvasWeight('canvasMM', canvasMM);
  const shield = canvasWeight('chestMM', chestMM);
  const collar = canvasWeight('collarMM', collarMM);
  const loft = new Float32Array(mesh.panelOf.length);
  const density = Float32Array.from(layers, (layer, t) => {
    const panel = mesh.panels[mesh.panelOf[mesh.faces[3 * t]!]!]!;
    if (collarCanvas(panel)) return collar / 1000;
    if (!layer) return 0;
    const depth = (canvasMM + (layer === 2 ? chestMM : 0)) / 1000;
    for (let k = 0; k < 3; k++) {
      const v = mesh.faces[3 * t + k]!;
      loft[v] = Math.max(loft[v]!, depth);
    }
    return (body + (layer === 2 ? shield : 0)) / 1000;
  });
  return { density, loft };
}

function panelCanvas(garment: DrapeGarment, mesh: DrapeMesh) {
  const front = garment.canvas;
  return mesh.panels.map(label => {
    const piece = unmirrored(label);
    return front?.piece === piece ? front : front?.sidePanel?.piece === piece ? front.sidePanel : undefined;
  });
}

/** Assign stiffness per cloth triangle using its centre on the flat cut. */
export function canvasLayers(garment: DrapeGarment, mesh: DrapeMesh) {
  const cuts = panelCanvas(garment, mesh);
  const scale = garment.plan.units === 'cm' ? CM_PER_IN : 1;
  return Array.from({ length: mesh.faces.length / 3 }, (_, t) => {
    const a = mesh.faces[3 * t]!,
      b = mesh.faces[3 * t + 1]!,
      c = mesh.faces[3 * t + 2]!;
    const label = mesh.panels[mesh.panelOf[a]!]!;
    const canvas = cuts[mesh.panelOf[a]!];
    if (!canvas) return 0;
    const x =
      ((mesh.rest[2 * a]! + mesh.rest[2 * b]! + mesh.rest[2 * c]!) / 3) * scale * (label === canvas.piece ? 1 : -1);
    const y = ((mesh.rest[2 * a + 1]! + mesh.rest[2 * b + 1]! + mesh.rest[2 * c + 1]!) / 3) * scale;
    if (!insidePolygon(canvas.main, { x, y })) return 0;
    return insidePolygon(canvas.chest, { x, y }) ? 2 : 1;
  });
}

type CutPoint = { x: number; y: number; weights: number[] };
type Point = { x: number; y: number };

// Split convex fragments along each outline edge. This also works for a
// concave canvas and leaves every new vertex attached to its cloth triangle.
function split(poly: CutPoint[], a: Point, b: Point) {
  const side = poly.map((p) => (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x));
  return splitBySign(poly, side);
}

function splitBySign(poly: CutPoint[], side: number[]) {
  if (Math.min(...side) >= -1e-8 || Math.max(...side) <= 1e-8) return [poly];
  const left: CutPoint[] = [],
    right: CutPoint[] = [];
  poly.forEach((p, i) => {
    const j = (i + 1) % poly.length,
      q = poly[j]!;
    const d = side[i]!,
      e = side[j]!;
    if (d >= 0) left.push(p);
    if (d <= 0) right.push(p);
    if (d * e < 0) {
      const t = d / (d - e);
      const v = {
        x: p.x + t * (q.x - p.x),
        y: p.y + t * (q.y - p.y),
        weights: p.weights.map((w, k) => w + t * (q.weights[k]! - w)),
      };
      left.push(v);
      right.push(v);
    }
  });
  return [left, right];
}

/** Work out excess length under the shoulder so the chest canvas can
 * bridge the hollow beside the lapel. The take-up is along the forepart
 * grain, with the pattern, mass and seam matches left intact. Distances
 * from the neck point are in inches in the flat cut. */
export function shapeLoungeChest(mesh: DrapeMesh, layers: readonly number[], take: Float32Array) {
  const { rest, faces, seams, panelOf } = mesh;
  for (const seam of seams) {
    if (seam.join !== 'collar' || !isCoatFront(seam.b)) continue;
    const neck = seam.pairs[0]?.[1];
    if (neck === undefined) continue;
    const panel = panelOf[neck]!;
    const centre = Math.abs(rest[2*neck]!) - 0.625;
    const level = rest[2*neck+1]! - 3.75;
    for (let t = 0; t < layers.length; t++) {
      if (layers[t] !== 2) continue;
      const i = 3*t, a = faces[i]!, b = faces[i+1]!, c = faces[i+2]!;
      if (panelOf[a] !== panel) continue;
      const x = Math.abs((rest[2*a]! + rest[2*b]! + rest[2*c]!) / 3);
      const y = (rest[2*a+1]! + rest[2*b+1]! + rest[2*c+1]!) / 3;
      // Estimated ironwork, feathering out towards the armhole and waist.
      take[i+2]! += 0.015 * Math.exp(-((y - level)**2 / 9 + (x - centre)**2 / 6));
    }
  }
}

/** Represent the sleeve maker working the excess into the head before
 * setting it. Shorten the relaxed tangent of the topsleeve only. The
 * paper, stitch matches, mass and length across the seam stay intact. */
export function sleeveHeadShape(mesh: DrapeMesh, stayScale?: readonly number[]) {
  const { faces, rest, panelOf } = mesh;
  const tensor = new Float32Array(faces.length);
  const nearest = new Float32Array(faces.length / 3).fill(Infinity);
  for (const seam of mesh.seams) {
    if (seam.join !== 'armhole' || unmirrored(seam.b) !== 'topsleeve') continue;
    for (let i = 1; i < seam.pairs.length; i++) {
      const [u, a] = seam.pairs[i - 1]!, [v, b] = seam.pairs[i]!;
      const x = rest[2*a]!, y = rest[2*a+1]!;
      const dx = rest[2*b]! - x, dy = rest[2*b+1]! - y;
      const length = Math.hypot(dx, dy);
      const body = Math.hypot(rest[2*v]! - rest[2*u]!, rest[2*v+1]! - rest[2*u+1]!);
      if (!length || !body) continue;
      const tx = dx / length, ty = dy / length;
      for (let k = 0; k < faces.length; k += 3) {
        const l = 2 * faces[k]!, m = 2 * faces[k+1]!, n = 2 * faces[k+2]!;
        if (panelOf[l/2] !== panelOf[a]) continue;
        const rx = (rest[l]! + rest[m]! + rest[n]!) / 3 - x;
        const ry = (rest[l+1]! + rest[m+1]! + rest[n+1]!) / 3 - y;
        const t = Math.min(length, Math.max(0, rx*tx + ry*ty));
        const d = Math.hypot(rx - t*tx, ry - t*ty);
        if (d >= nearest[k/3]!) continue;
        nearest[k/3] = d;
        // Fade the imposed gathering smoothly into unworked cloth.
        const w = Math.min(1, d / 1.25);
        const take = Math.max(0, 1 - body * (stayScale?.[panelOf[u]!] ?? 1) / length) * (1 - w*w*(3 - 2*w));
        const gain = take / (1 - take);
        tensor.set([gain*tx*tx, gain*tx*ty, gain*ty*ty], k);
      }
    }
  }
  return tensor;
}

/** Wadding on the tailored topsleeve. Measure in flat inches so the
 * support follows the sleeve as it moves. The seam compresses the roll,
 * which fills out just inside the crown and feathers towards the arm.
 * Width, loft and bending are modelling choices, not draft dimensions. */
export function sleeveHeadRoll(mesh: DrapeMesh) {
  const { rest, panelOf, seams, faces } = mesh;
  const loft = new Float32Array(panelOf.length);
  const nearest = new Float32Array(panelOf.length).fill(Infinity);
  const coverage = new Float32Array(panelOf.length);
  const support = new Float32Array(panelOf.length);
  const clamp = (t: number) => Math.max(0, Math.min(1, t));
  for (const seam of crownRuns(seams)) {
    // Walk each half from its pitch to the shoulder junction.
    const edge = seam.pairs.map(pair => pair[1]);
    if (unmirrored(seam.a) === 'back') edge.reverse();
    let walked = 0;
    for (let i = 1; i < edge.length; i++) {
      const a = edge[i - 1]!, b = edge[i]!;
      const x = rest[2*a]!, y = rest[2*a+1]!;
      const dx = rest[2*b]! - x, dy = rest[2*b+1]! - y;
      const length = Math.hypot(dx, dy);
      if (!length) continue;
      for (let v = 0; v < panelOf.length; v++) {
        if (panelOf[v] !== panelOf[a]) continue;
        const u = rest[2*v]! - x, w = rest[2*v+1]! - y;
        const t = clamp((u*dx + w*dy) / (length*length));
        const d = Math.hypot(u - t*dx, w - t*dy);
        if (d >= nearest[v]!) continue;
        nearest[v] = d;
        const fade = clamp((walked + t*length - 0.1) / 0.8);
        coverage[v] = fade * clamp(1 - d / 1.6);
        support[v] = fade * clamp(1 - d / 2.25);
        loft[v] = (CM_PER_IN / 100) * 0.125 * fade * clamp(d / 0.4) * clamp((1.6 - d) / 1.2);
      }
      walked += length;
    }
  }
  // The worked cloth and wadding resist bending over a wider band
  // than the padding itself. This effective stiffness is a fitted
  // simulation parameter, tapering from 55 times the cloth rigidity to one.
  const bending = new Float32Array(faces.length / 3);
  for (let t = 0; t < bending.length; t++) {
    const a = faces[3*t]!, b = faces[3*t+1]!, c = faces[3*t+2]!;
    bending[t] = 1 + 18 * (support[a]! + support[b]! + support[c]!);
  }
  return { loft, bending, coverage };
}

export function canvasView(mesh: DrapeMesh, garment: DrapeGarment, roll?: ReturnType<typeof sleeveHeadRoll>, hems?: ReturnType<typeof hemBands>, neck?: ReturnType<typeof backNeckStay>, scye?: ReturnType<typeof backScyeStay>, settings?: CanvasSettings,
  trousers?: Record<'fork' | 'fly' | 'pocket' | 'bag' | 'waist' | 'hem', ReturnType<typeof bandCoverage>>) {
  const cuts = panelCanvas(garment, mesh);
  const scale = garment.plan.units === 'cm' ? CM_PER_IN : 1;
  const source: { ids: number[]; weights: number[] }[] = [],
    faces: number[] = [],
    colours: number[] = [];
  const palette = [rgb(interliningColours.canvas), rgb(interliningColours.chest), rgb(interliningColours.roll), rgb(interliningColours.hem), rgb(interliningColours.neck), rgb(interliningColours.scye), rgb(interliningColours.collar), rgb(interliningColours.linen)];
  const seen = new Map<string, number>();
  const lines = cuts.map(canvas => (canvas ? [canvas.main, canvas.chest] : []).flatMap((loop) =>
    loop.map((a, i) => [a, loop[(i + 1) % loop.length]!] as const),
  ));
  function addPatch(ids: number[], poly: CutPoint[], layer: number) {
    const vertices = poly.map((p) => {
      const key =
        layer +
        '|' +
        ids
          .flatMap((id, k) => (p.weights[k]! > 1e-8 ? [id + '@' + p.weights[k]!.toFixed(8)] : []))
          .sort()
          .join(',');
      if (!seen.has(key)) {
        seen.set(key, source.length);
        source.push({ ids, weights: p.weights });
        colours.push(...palette[layer]!);
      }
      return seen.get(key)!;
    });
    for (let j = 2; j < vertices.length; j++) faces.push(vertices[0]!, vertices[j - 1]!, vertices[j]!);
  }
  function prepare() {
    for (let t = 0; t < mesh.faces.length; t += 3) {
      const ids = [mesh.faces[t]!, mesh.faces[t + 1]!, mesh.faces[t + 2]!];
      const panel = mesh.panelOf[ids[0]!]!;
      const label = mesh.panels[panel]!;
      const canvas = cuts[panel];
      const sleeve = roll && unmirrored(label) === 'topsleeve';
      const hem = hems?.coverage[t / 3];
      const stay = neck?.coverage[t / 3] ? neck : scye?.coverage[t / 3] ? scye : hems?.linen?.coverage[t / 3] ? hems.linen : undefined;
      const collar = settings?.collarMM && garment.canvas && collarCanvas(label);
      if (!trousers && !stay && !hem && !sleeve && !canvas && !collar) continue;
      let triangle = ids.map((v, i) => ({
        x: mesh.rest[2 * v]! * scale * (label === canvas?.piece ? 1 : -1),
        y: mesh.rest[2 * v + 1]! * scale,
        weights: ids.map((_, j) => Number(i === j)),
      }));
      if (trousers) {
        for (const k of ['bag', 'waist', 'hem', 'fork', 'fly', 'pocket'] as const) {
          const band = trousers[k];
          if (band.coverage[t/3]! > 0) addPatch(ids, splitBySign(triangle, ids.map(v => band.margin[v]!))[0]!,
            k === 'waist' ? 0 : k === 'hem' ? 3 : 7);
        }
        continue;
      }
      if (collar) { addPatch(ids, triangle, 6); continue; }
      if (stay) {
        addPatch(ids, splitBySign(triangle, ids.map(v => stay.margin[v]!))[0]!, stay === neck ? 4 : stay === scye ? 5 : 7);
        continue;
      }
      if (hem) {
        const [band, remainder] = splitBySign(triangle, ids.map(v => hems!.margin[v]!));
        addPatch(ids, band!, 3);
        if (!remainder || !canvas) continue;
        triangle = remainder;
      }
      if (sleeve) {
        // Clip the illustration at 10% reinforcement along the feathered edge.
        const side = ids.map(v => roll.coverage[v]! - 0.1);
        if (Math.max(...side) > 1e-8) addPatch(ids, splitBySign(triangle, side)[0]!, 2);
        continue;
      }
      if (!canvas) continue;
      let fragments = [triangle];
      for (const [a, b] of lines[panel]!) fragments = fragments.flatMap((poly) => split(poly, a, b));
      for (const poly of fragments) {
        const centre = {
          x: poly.reduce((s, p) => s + p.x, 0) / poly.length,
          y: poly.reduce((s, p) => s + p.y, 0) / poly.length,
        };
        if (!insidePolygon(canvas.main, centre)) continue;
        const layer = Number(settings?.chestMM !== 0 && insidePolygon(canvas.chest, centre));
        if (!layer && settings?.canvasMM === 0) continue;
        addPatch(ids, poly, layer);
      }
    }
    seen.clear();
    return { colours: Float32Array.from(colours), faces: Uint32Array.from(faces) };
  }
  let fixed: ReturnType<typeof prepare> | undefined;
  let previous: Float32Array | undefined;
  let surface: Surface;
  return (P: Float32Array) => {
    if (P !== previous) {
      fixed ??= prepare();
      const positions = new Float32Array(3 * source.length);
      source.forEach(({ ids, weights }, i) => {
        for (let k = 0; k < 3; k++)
          positions[3 * i + k] = ids.reduce((s, v, j) => s + weights[j]! * P[3 * v + k]!, 0) / (CM_PER_IN / 100);
      });
      surface = { ...fixed, positions };
      previous = P;
    }
    return surface;
  };
}

const pads = new WeakMap<Form, Surface>();

/** Sample the padded surface, keeping just the region lifted off the bare shoulder.
 * Pair each outer vertex with its projection on the wearer. Sampling the two skins
 * separately preserves the taper where the pad is thinner than one grid cell. */
export function shoulderPads(form: Form): Surface | undefined {
  const bare = form.unpadded;
  if (!bare) return;
  const cached = pads.get(form);
  if (cached) return cached;
  const { nape, armpit } = form.levels;
  const width = Math.max(13, 2 * armpit.a + 2);
  const { positions: points, faces: triangles } = surfaceNets(
    (x, y, z) => form.distance({ x, y, z }),
    [-width, armpit.y - 0.5, armpit.z - armpit.b - 3],
    [width, nape.y + 2, armpit.z + armpit.b + 3],
    0.14,
  );
  const positions: number[] = [],
    faces: number[] = [];
  const index = new Map<number, number>();
  const colour = rgb(interliningColours.pads);
  for (let k = 0; k < points.length; k += 3) {
    const p = { x: points[k]!, y: points[k + 1]!, z: points[k + 2]! };
    if (bare.distance(p) - form.distance(p) <= 0.001) continue;
    // Surface nets average crossing points and can sink below a thin tip.
    let outer = form.closest(p).point;
    // At the steep trimmed edge the gradient projection may oscillate.
    // Bracket the crossing along the skin normal there.
    if (Math.abs(form.distance(outer)) > 0.005) {
      const { normal: n } = bare.closest(p);
      let lo = -0.15, hi = 0.15;
      for (let i = 0; i < 12; i++) {
        const t = (lo + hi) / 2;
        outer = { x: p.x + t * n.x, y: p.y + t * n.y, z: p.z + t * n.z };
        if (form.distance(outer) < 0) lo = t;
        else hi = t;
      }
    }
    const q = bare.closest(outer).point;
    index.set(k / 3, positions.length / 3);
    positions.push(outer.x, outer.y, outer.z, q.x, q.y, q.z);
  }
  const border = new Map<number, [number, number]>();
  function edge(a: number, b: number) {
    const key = Math.min(a, b) * positions.length + Math.max(a, b);
    if (!border.delete(key)) border.set(key, [a, b]);
  }
  for (let k = 0; k < triangles.length; k += 3) {
    const a = index.get(triangles[k]!),
      b = index.get(triangles[k + 1]!),
      c = index.get(triangles[k + 2]!);
    if (a === undefined || b === undefined || c === undefined) continue;
    faces.push(a, b, c, c + 1, b + 1, a + 1);
    edge(a, b);
    edge(b, c);
    edge(c, a);
  }
  for (const [a, b] of border.values()) faces.push(b, a, a + 1, b, a + 1, b + 1);
  const colours = new Float32Array(positions.length);
  for (let k = 0; k < colours.length; k += 3) colours.set(colour, k);
  const result = { positions: Float32Array.from(positions), faces: Uint32Array.from(faces), colours };
  pads.set(form, result);
  return result;
}

/** Sample contact between cloth vertices over the front wing of each pad.
 * Measure on the cut so the same edges stay active as the wearer moves. */
export function shoulderContact(mesh: DrapeMesh): number[] {
  const shoulder = mesh.seams.filter(s => s.join === 'shoulderSeam' && isCoatFront(s.b))
    .flatMap(s => s.pairs.map(([, v]) => v));
  const seeds: number[] = [];
  const r = mesh.rest;
  mesh.panelOf.forEach((panel, v) => {
    if (shoulder.some(w => panel === mesh.panelOf[w] &&
        Math.hypot(r[2*v]! - r[2*w]!, r[2*v+1]! - r[2*w+1]!) < 4)) seeds.push(v);
  });
  return seeds;
}

/** Check form contact across both top sleeves, including edges away from the scye. */
export function sleeveContact(mesh: DrapeMesh): number[] {
  const vertices: number[] = [];
  mesh.panelOf.forEach((panel, v) => {
    if (unmirrored(mesh.panels[panel]!) === 'topsleeve') vertices.push(v);
  });
  return vertices;
}
