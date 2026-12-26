/**
 * Where each panel starts round the form: what the solver sews from.
 *
 * Nothing here is tailoring. It is the starting position of a simulation, and a bad one
 * shows as seams that cannot close or cloth caught inside the form, not as a different
 * garment. The rules that worked:
 *
 * - **Trousers.** Each panel is wrapped round a tube following its own leg below the
 *   crotch, blending into a wrap round the torso above. A panel's stretch past the centre
 *   line (the fork extension) turns the corner and runs between the legs, never across to
 *   the other side. The four panels are layered so no two start in the same place. Legs
 *   pinned along their creases while sewing.
 * - **Torso garments.** Each panel is wrapped round an upright elliptic cylinder a little
 *   wider than the form from the waist to above the armpit, centred on the chest, its centre line (the centre back, or the buttons) on the
 *   figure's centre, widened until no vertex starts inside the form, and started at the height it
 *   hangs, its waist line at the form's: the shoulder seams close down onto the shoulders, and
 *   there is no drop for the cloth's friction on the form to hold it short of. Pinned along the
 *   centre lines while sewing.
 *
 * Inches, y up, z forward, x to the figure's left, as `body.ts`; the solver gets metres.
 */

import { relaxWrap } from './relaxWrap';
import { backSection } from './backPleat';
import { ROLL_END } from './lapelRoll';
import type { DrapeFamily } from './garments';
import { gorgeDarts, type DrapeMesh } from './mesh';
import { KNEE_FRACTION, type Form } from './body';
import { PLEAT_ANGLE, smooth } from './newton';
import { CM_PER_IN } from '../units';
import { isCoatFront } from './coatSleeves';
import { CATCH } from './buttonFly';
import { isCollarCentre, unmirrored } from '../draft/sewingPlan';

export const IN = CM_PER_IN / 100;

/** The garment's fork starts at least this far below the form's crotch. */
const FORK_CLEAR = 0.25;
/** Clearance every vertex is nudged out to, so nothing starts in contact. */
const CLEARANCE = 0.15;
/** A held neck point's height above his shoulder: about the cloth's thickness. */
const NECK_CLEAR = 0.03;
/** How far one trouser half stands out from the other where the two could touch. */
const LAYER = 0.6;
/** Each leg's wrap stays this far off the centre line between the legs. */
const LEG_GAP = 0.25;
/** How much of each trouser dart's wedge is taken out where the panels start; the stitches close the rest. */
const DART_START_CLOSED = 0.7;
/** A torso garment's wrap stands this far outside the chest. */
const TORSO_EASE = 0.75;
/** The most a torso garment's wrap is widened past `TORSO_EASE` to start clear of the form. */
const MAX_WIDER = 3;
/** How far a sleeve starts clear of the coat beside it, inches. */
const SLEEVE_CLEAR = 0.75;
/** How far a sleeve's hindarm seam starts open at its widest, inches: halves whose hindarms differ in length do not start on each other. */
const SLEEVE_GAP = 0.25;
/**
 * How far inside the upper half the under half starts, inches: it lies beneath it at the forearm
 * seam. Wrapped on one cylinder from the forearm corner, two forearm seams curved unlike start
 * an upper-half vertex over the under half's seam, 1.9mm off on the MTOC dinner jacket.
 */
const SLEEVE_UNDER = 1 / 8;
/** How far a collar starts leaning back from upright, radians: clear of the neck. */
const COLLAR_LEAN = 0.3;
/**
 * How far round a collar starts, each half as a share of half a turn: wrapped round a ring behind
 * the neck, its farthest point clear of the other half's. Laid flat, a collar cut in two pieces
 * pulls the neckline straight before its stitches can curl it round.
 */
const COLLAR_WRAP = 0.8;
/** A turned point lies `TURN_CLEAR` outside the cloth within `TURN_REACH` of it, inches (`turnFolds`). */
const TURN_REACH = 1;
const TURN_CLEAR = 0.1;
// Leave every fall open while its edge comes into contact with the shoulders.
// An estimate. Newton still presses the roll to 165°.
const COLLAR_TURN = 130 * Math.PI / 180;

// Estimated pad stitching. At the break the lapel turns almost flat.
// At the gorge allow more room for the roll to run into the collar.
const lapelOpening = (along: number) => (2 + 4 * smooth(0, 1, along)) * Math.PI / 180;
// Estimated transverse curvature of the pad-stitched facing, radians
// per inch. Its free edge turns back towards the forepart.
const FACING_CURVATURE = 0.45;
// Estimated natural turn per inch across the padded fall, from roll to edge.
const COLLAR_CURVATURE = 0.3;

export interface Dressing {
  /** x,y,z per vertex, inches. */
  readonly start: Float64Array;
  readonly pins: readonly number[];
  /** Local pleat number for contact within a stack of folded cloth, zero elsewhere. */
  readonly pleatOf?: Uint8Array;
}

// The unvented lounge developed more collar crossings with a local lap.
// Keep the original wrap for other cuts until their settled fits are verified.
export function useLocalLap(garment: { key: string; vent?: string }): boolean {
  // Both entries hang the same Diagram 40/41 coat. Separate the wrap
  // only at the overlap so the high front clears the opposite collar point.
  return (garment.key === 'mtoc-lounge-jacket' && garment.vent === 'side')
    || garment.key === 'cpg-deep-scye-raglan' || garment.key === 'cpg-pivot-raglan-sleeve';
}

/**
 * `waist` is a torso garment's waist line in the mesh's own heights (the draft's, y up,
 * inches): it starts level with the form's waist.
 */
export function dress(family: DrapeFamily, mesh: DrapeMesh, form: Form, waist?: number, localLap = false): Dressing {
  const cape = isCape(mesh);
  const out = cape ? dressCape(mesh, form, waist ?? 0)
    : family === 'skirt' ? dressSkirt(mesh, form, waist ?? 0)
    : family === 'trousers' ? dressTrousers(mesh, form, waist) : dressTorso(mesh, form, waist ?? 0, localLap);
  clearOf(form, out.start);
  if (family === 'trousers') relaxWrap(mesh, out.start, v => clearVertex(form, out.start, v));
  if (mesh.backPleat) {
    settleBackFolds(mesh, out.start);
    clearOf(form, out.start);
  }
  return out;
}

/** Each garter holds the dart mouths and both seam ends under the fall. */
export function garterVertices(mesh: DrapeMesh): number[] {
  if (!mesh.fallBelowKnee) return [];
  const y = (v: number) => mesh.rest[2 * v + 1]!;
  return mesh.seams.flatMap(s => {
    const first = s.pairs[0], last = s.pairs.at(-1);
    if (!first || !last) return [];
    if (s.join === 'dart' && y(first[0]) < y(last[0])) return [...first];
    if (s.join === 'sideSeam' || s.join === 'inseam') return [...(y(first[0]) < y(last[0]) ? first : last)];
    return [];
  });
}

export function garterHeight(form: Form) {
  return form.levels.fork.y * KNEE_FRACTION;
}

function isCape(mesh: DrapeMesh) {
  return mesh.seams.some(s => s.join === 'centreFold' && s.a === 'collar');
}

// Distance across the grain from the sloping row, positive towards the opening.
export function capeButtonLine(mesh: DrapeMesh) {
  const buttons = mesh.seams.find(s => s.join === 'fastening')?.pairs;
  const first = buttons?.[0]?.[0], last = buttons?.at(-1)?.[0];
  if (first === undefined || last === undefined || first === last) return;
  const { rest } = mesh;
  const slope = (rest[2*last]! - rest[2*first]!) / (rest[2*last+1]! - rest[2*first+1]!);
  return (v: number) => Math.abs(rest[2*v]!) - rest[2*first]! - slope * (rest[2*v+1]! - rest[2*first+1]!);
}

// Diagram 66 has no armhole. Keep both shoulders inside the same tube,
// with the stands already overlapping in fastening order at centre front.
// The tube needs no pins: held at the back neck alone, its fronts tangle.
function dressCape(mesh: DrapeMesh, form: Form, waist: number): Dressing {
  const start = new Float64Array(mesh.panelOf.length * 3);
  const fold = mesh.seams.find(s => s.join === 'centreFold' && s.a === 'collar')!;
  const base = fold.pairs[0]![0];
  const foldX = mesh.rest[2*base]!, foldY = mesh.rest[2*base+1]!;
  const front = mesh.panels.indexOf('front');
  const row = capeButtonLine(mesh);
  const centre = row ? 0 : Math.max(...Array.from(mesh.panelOf, (panel,v) =>
    panel === front ? mesh.rest[2*v]! : 0)) - 1.5;
  const tube = ellipseArc(19,7.5);
  const neck = ellipseArc(4,4);
  mesh.panelOf.forEach((panel,v) => {
    const label = mesh.panels[panel]!;
    const x = Math.abs(mesh.rest[2*v]!), y = mesh.rest[2*v+1]!;
    const collar = label.startsWith('collar');
    const arc = collar ? neck : tube;
    const d = label.startsWith('front') ? (row ? -row(v) : centre - x)
      : arc.perimeter/2 - (collar ? x-foldX : x) - CLEARANCE;
    const [u,z] = arc(d);
    const height = collar ? form.levels.nape.y + 3 + y-foldY : form.levels.waist.y+y-waist;
    const lap = label.startsWith('front') ? (panel === front ? CLEARANCE : -CLEARANCE) : 0;
    start.set([label.endsWith(' mirrored') ? -u : u,height,z+lap+(collar ? form.levels.nape.z : form.levels.chest.z)],3*v);
  });
  return {start,pins:[]};
}

// One tube around both legs. Preserve arc length along each panel and leave
// the side seams open for sewing, even where the hem is wider than the seat.
function dressSkirt(mesh: DrapeMesh, form: Form, waist: number): Dressing {
  const { seat } = form.levels;
  const start = new Float64Array(mesh.panelOf.length * 3);
  const pins: number[] = [];
  let width = 0;
  for (let i = 0; i < mesh.rest.length; i += 2) width = Math.max(width, Math.abs(mesh.rest[i]!));
  const k = Math.max(1.08, (width + CLEARANCE * 2) * 4 / ellipseArc(seat.a, seat.b).perimeter);
  const ring = ellipseArc(seat.a * k, seat.b * k);
  mesh.panelOf.forEach((panel, v) => {
    const label = mesh.panels[panel]!;
    const d = Math.abs(mesh.rest[2 * v]!) + CLEARANCE;
    const [x, z] = ring(label.startsWith('front') ? d : ring.perimeter / 2 - d);
    const h = mesh.rest[2 * v + 1]! - waist;
    start.set([label.endsWith('mirrored') ? -x : x, form.levels.waist.y + h, seat.z + z], 3 * v);
    if (Math.abs(h) < 0.2 && d < 0.5) pins.push(v);
  });
  return { start, pins };
}

function dressTrousers(mesh: DrapeMesh, form: Form, waist: number | undefined): Dressing {
  const n = mesh.rest.length / 2;
  const start = new Float64Array(3 * n);
  const pins: number[] = [];
  const pleats = mesh.pleats.topside ?? [];
  const pleatOf = new Uint8Array(n);
  const crotch = form.levels.fork.y;
  const thigh = form.thigh;
  const garters = new Set(garterVertices(mesh));
  const small = garterHeight(form);
  const bottom = small - (mesh.fallBelowKnee ?? 0);
  // Front and back leg wraps: the back fuller, so it lies outside the front at the seams,
  // and each standing clear of the centre so the two legs' wraps never meet between them.
  const wrap = (out: number, r: number) => ({ cx: Math.max(thigh.x + out, r + LEG_GAP), r });
  /** The leg's centre at height y against its centre just under the crotch: across, and front to back. */
  const legAt = (y: number) => {
    const c = form.centres(Math.min(y, crotch - 0.1)).at(-1)!;
    return { dx: Math.abs(c.x) - thigh.x, z: c.z };
  };

  // Across, in the right-hand panel's own terms: a mirrored panel's rest is the right's flipped.
  const u = (v: number): number => {
    const label = mesh.panels[mesh.panelOf[v]!]!;
    return (label === CATCH || label.endsWith('mirrored') ? -1 : 1) * mesh.rest[2 * v]!;
  };
  const w = (v: number): number => mesh.rest[2 * v + 1]!;
  const seam = (join: string, label: string): number[] => {
    const s = mesh.seams.find((q) => q.join === join && (q.a === label || q.b === label));
    if (s === undefined) return [];
    return s.pairs.map(([a, b]) => (mesh.panels[mesh.panelOf[a]!] === label ? a : b));
  };
  // A run of a panel's seam as u against height, to read the seam's u at any height.
  const byHeight = (vs: readonly number[]) => vs.map((v) => ({ x: w(v), at: [u(v), 0, 0] as const })).sort((p, q) => p.x - q.x);
  const centreSeam = (label: string): number[] =>
    [...(label === 'topside' ? mesh.flyOpening?.slice(0,-1).map(([v]) => v) ?? [] : []),
      ...mesh.seams.filter((q) => q.a === label && q.b === `${label} mirrored`).flatMap((q) => q.pairs.map(([p]) => p))];

  // Hung by the side seam: its top at the form's waist, as the side length is measured from
  // the band's bottom at the side; or, where the draft says where its waist line is, by that.
  // The fork falls where the draft puts it, but never closer than FORK_CLEAR under the form's crotch.
  const under = mesh.underForkEase;
  const forkV = Math.max(...seam('inseam', 'topside').map(w),
    under ? Math.max(...seam('inseam', 'underside').map(w)) + under : -Infinity);
  const sideTop = waist ?? Math.max(...seam('sideSeam', 'topside').map(w));
  const lift = Math.min(form.levels.waist.y - sideTop, crotch - FORK_CLEAR - forkV);

  // Above the crotch every panel wraps one ellipse from its centre seam, at its own arc
  // length: the front from the centre front, the back from the centre back, so the fly and
  // the seat seam start closed and no cloth starts stretched. At each height the ellipse is
  // the garment's own girth there, or the form's plus a little if that is more, in which case
  // the side seams start that much open. Darts start closed: across is measured with each
  // dart's wedge at that height taken out.
  const sides = (label: string) => ({
    centre: byHeight(centreSeam(label)),
    side: byHeight(seam('sideSeam', label)),
    darts: mesh.seams
      .filter((q) => q.join === 'dart' && q.a === label)
      .filter(q => !garters.has(q.pairs[0]![0]))
      .map((q) => {
        const legA = byHeight(q.pairs.map(([p]) => p));
        const legB = byHeight(q.pairs.map(([, r]) => r));
        return { legA, legB, lo: Math.min(legA[0]!.x, legB[0]!.x) };
      }),
  });
  const F = sides('topside');
  const B = sides('underside');
  /** A leg panel's crease, across: halfway between its side seam and its inseam. */
  const creaseOf = (label: string): number => {
    const ins = seam('inseam', label);
    const side = seam('sideSeam', label);
    return (u(side[side.length >> 1]!) + u(ins[ins.length >> 1]!)) / 2;
  };
  /** A leg panel's wider half at height `y` (the pattern's), crease to inseam or to side seam. */
  const halfOf = (label: string) => {
    const c = creaseOf(label);
    const ins = byHeight(seam('inseam', label));
    const side = byHeight(seam('sideSeam', label));
    return (y: number) => Math.max(Math.abs(interpolate(ins, y)[0] - c), Math.abs(interpolate(side, y)[0] - c));
  };
  const halfF = halfOf('topside');
  const halfB = halfOf('underside');
  // Each wrap is a half circle round the thigh that holds its panel's wider half: a panel wider
  // than its quarter circle wraps past the side onto the other panel. The back's 0.4 fuller.
  const LEG = (y: number) => {
    const rf = Math.max(thigh.r + 0.8, (2 / Math.PI) * halfF(y));
    const rb = Math.max(thigh.r + 1.2, rf + 0.4, (2 / Math.PI) * halfB(y));
    return { front: wrap(0.6, rf), back: wrap(0.9, rb) };
  };
  /** Across with the darts sewn: `x` less every dart wedge it lies past at height `y`. */
  const sewnAcross = (p: typeof F, x: number, y: number): number => {
    let taken = 0;
    for (const d of p.darts) {
      // Below the tip nothing is taken; above the last stitch, at the waist, the mouth's width.
      if (y < d.lo) continue;
      const a = interpolate(d.legA, y)[0];
      const b = interpolate(d.legB, y)[0];
      taken += DART_START_CLOSED * Math.min(Math.max(x - Math.min(a, b), 0), Math.abs(a - b));
    }
    return x - taken;
  };
  // The centre seam is read only down to the seat: below it the seam curves into the fork,
  // and what lies past its line there is the fork extension.
  const seatW = form.levels.seat.y - lift;
  const centreAt = (p: typeof F, y: number): number => sewnAcross(p, interpolate(p.centre, Math.max(y, seatW))[0], y);
  const width = (p: typeof F, y: number): number => Math.abs(sewnAcross(p, interpolate(p.side, y)[0], y) - centreAt(p, y));
  // How far each fork extension reaches past its centre seam: between the legs the front's
  // and the back's are laid end to end through the torso's depth, so the fork tips meet.
  const reachOf = (label: string): number => {
    const own = label === 'topside' ? F : B;
    const side = seam('sideSeam', label);
    const ins = seam('inseam', label);
    const direction = Math.sign(u(side[side.length >> 1]!) - u(ins[ins.length >> 1]!)) || 1;
    return Math.max(...ins.map((v) => (centreAt(own, w(v)) - sewnAcross(own, u(v), w(v))) * direction));
  };
  const ring = torsoRing(form, reachOf('topside') + reachOf('underside'));
  // Leave the entire crown of the separate calf clear of the upper leg,
  // including the low point of its curved knee seam.
  const knee = mesh.seams.find(s => s.join === 'kneeGore');
  const calfDrop = knee ? Math.max(...knee.pairs.map(([, v]) => w(v)))
    - Math.min(...knee.pairs.map(([v]) => w(v))) + 0.15 : 0;

  for (const [pi, label] of mesh.panels.entries()) {
    if (label.startsWith('waistband') || label.startsWith('garter')) continue;
    const catchPanel = label === CATCH;
    const base = catchPanel ? 'topside' : unmirrored(label);
    const front = base === 'topside';
    const left = catchPanel || label.endsWith('mirrored');
    const own = front ? F : B;
    const ins = seam('inseam', base);
    const side = seam('sideSeam', base);
    const direction = u(side[side.length >> 1]!) > u(ins[ins.length >> 1]!) ? 1 : -1;
    const uCrease = creaseOf(base);
    const hem = [...garters].filter(v => mesh.panelOf[v] === pi);
    const end = hem.length ? hem.reduce((sum, v) => sum + w(v), 0) / hem.length : 0;
    const inside = byHeight(ins);
    // The two halves stand a layer apart only where they could touch: right back and left
    // front out, so neither centre seam's neighbours start on the other's.
    const off = front === left && !catchPanel ? LAYER : 0;
    for (let v = 0; v < n; v += 1) {
      if (mesh.panelOf[v] !== pi) continue;
      // The bottom is sewn back up inside the leg. Start the return
      // inside the outer layer so contact keeps the fold the right way round.
      if (hem.length && w(v) + lift < small + 5) {
        const h = w(v);
        const turn = bottom - lift;
        const back = Math.max(0, (turn - h) / (turn - end));
        const y = Math.max(h + lift, bottom + back * (small - bottom));
        const c = form.centres(y).at(-1)!;
        const outer = LEG(h)[front ? 'front' : 'back'];
        const t = smooth(small, small + 5, y);
        // Starting radii in inches. Leave the back 0.2in outside the
        // front and narrow onto the calf as the cloth turns inward.
        const r = (front ? 3.85 : 4.05) - 1.45 * smooth(-0.8, 1.6, turn - h) + 0.72 * back;
        const radius = r + t * (outer.r - r);
        const cx = Math.max(Math.abs(c.x), radius + LEG_GAP) * (1 - t) + (outer.cx + legAt(y).dx) * t;
        const a = interpolate(inside, h)[0], b = interpolate(own.side, h)[0];
        const angle = ((u(v) - a) / (b - a) - 0.5) * (Math.PI - 0.08);
        const arc = angle + t * ((u(v) - uCrease) * direction / radius - angle);
        const x = cx + radius * Math.sin(arc);
        start.set([left ? -x : x, y, c.z + (front ? 1 : -1) * radius * Math.cos(arc)], 3 * v);
        if (garters.has(v) || (Math.abs(u(v) - uCrease) < 0.8 && h > turn)) pins.push(v);
        continue;
      }
      const { cx, r } = LEG(w(v))[front ? 'front' : 'back'];
      const y = w(v) + lift - (base === 'underside calf' ? calfDrop : 0);
      if (Math.abs(u(v) - uCrease) < 0.8 && y < crotch - 2) pins.push(v);
      const s = (u(v) - uCrease) * direction;
      // Round the leg's own centre at this height: the legs stand apart, wider at the feet.
      const leg = legAt(y);
      const lx = cx + leg.dx + r * Math.sin(s / r);
      const lz = r * Math.cos(s / r);
      // Arc from the centre seam, past it (the fork extension) negative.
      let d = (sewnAcross(own, u(v), w(v)) - centreAt(own, w(v))) * direction;
      let takeUp = 0;
      let stand = 0;
      // A knife pleat in cross-section is a Z. Rotate the strip between
      // the return and ridge back on itself, translating the rest of the
      // panel by the same amount. Let the fold open towards its lower end.
      for (let i = 0; i < pleats.length; i += 1) {
        const q = pleats[i]!;
        const down = Math.max(0, q.ridge.y - w(v));
        if (down >= q.depth) continue;
        const angle = PLEAT_ANGLE * (1 - smooth(0.25 * q.depth, q.depth, down));
        const ridge = q.ridge.x + (q.end.x - q.ridge.x) * down / (q.ridge.y - q.end.y);
        const half = (q.ridge.x - q.under.x) / 2;
        const width = Math.abs(half);
        const past = (u(v) - ridge) * Math.sign(half);
        const across = Math.min(width, Math.max(0, past + width));
        const shorten = 1 - Math.cos(angle);
        takeUp += width * shorten;
        if (front) {
          d -= (direction * half > 0 ? across : width - across) * shorten;
          // The under layer, return and visible layer each span one half-width.
          if (past >= -2 * width - 1e-6 && past <= width + 1e-6) pleatOf[v] = i + 1;
          stand += across * Math.sin(angle) * (1 - smooth(0, 3 * width, past));
        }
      }
      const girth = 2 * (width(F, w(v)) + width(B, w(v)) - takeUp);
      const [tx, tz] = ring(y, girth, off, d, front, stand);
      const t = smooth(crotch - 4, crotch - 0.5, y);
      const x = (1 - t) * lx + t * tx;
      const z = (1 - t) * (leg.z + (front ? lz : -lz)) + t * tz;
      start.set([left ? -x : x, y, z], 3 * v);
    }
  }

  // The solver takes the sign of a press from its starting bend. Seed
  // an outward ridge through the change from torso to leg and the return.
  if (mesh.fallBelowKnee) {
    for (const v of new Set(mesh.creaseEdges.flat())) {
      const front = mesh.panels[mesh.panelOf[v]!]!.startsWith('topside');
      start[3*v+2] = start[3*v+2]! + (front ? 0.1 : -0.1);
    }
  }

  // Wrap Section B from the outer seam over the front and round
  // the back. The free tongue passes out through the buckle.
  for (const [pi, label] of mesh.panels.entries()) {
    if (!label.startsWith('garter')) continue;
    const side = label.endsWith('mirrored') ? -1 : 1;
    const buckle = mesh.seams.find(s => s.join === 'buckle' && s.a === label)!;
    const girth = u(buckle.pairs[0]![1]);
    for (let v = 0; v < n; v++) {
      if (mesh.panelOf[v] !== pi) continue;
      const y = small + w(v);
      const c = form.centres(y).at(-1)!;
      const angle = (2 * Math.PI - 0.06) * u(v) / girth;
      const radius = girth / (2 * Math.PI) + 0.08 + 0.27 * smooth(girth - 0.25, girth + 0.55, u(v));
      start.set([side * (Math.abs(c.x) + radius * Math.cos(angle)), y, c.z + radius * Math.sin(angle)], 3*v);
      if (u(v) <= girth) pins.push(v);
    }
  }

  // The band: along its own waist, each band vertex over the waist vertex it is sewn to,
  // interpolated between stitches and raised by its height in the band.
  for (const label of ['waistband', 'waistband mirrored']) {
    const sewn = mesh.seams
      .filter((s) => s.join === 'waistband' && s.a === label)
      .flatMap((s) => s.pairs)
      .map(([b, v]) => ({ x: u(b), at: [start[3 * v]!, start[3 * v + 1]! - w(b), start[3 * v + 2]!] as const }))
      .sort((p, q) => p.x - q.x);
    if (sewn.length === 0) continue;
    const pi = mesh.panels.indexOf(label);
    for (let v = 0; v < n; v += 1) {
      if (mesh.panelOf[v] !== pi) continue;
      const lap = u(v) < -1e-6;
      const q = interpolate(sewn, Math.abs(u(v)));
      start.set([lap ? -q[0] : q[0], q[1] + 0.35 + w(v), q[2] + (lap ? 0.25 : 0)], 3 * v);
    }
  }
  return { start, pins, pleatOf };
}

/**
 * The trousers' torso wrap at height `y`: an ellipse of the form's proportions there, of the
 * garment's own `girth` but never inside the form, stood `off` out. `d` is arc length from
 * the panel's centre seam toward the side: the front's from the front, the back's from the
 * back. `d` < 0 is the fork extension, which turns between the legs: front and back
 * extensions, `reach` together, laid across the torso's depth.
 */
function torsoRing(form: Form, reach: number): (y: number, girth: number, off: number, d: number, front: boolean, stand: number) => [number, number] {
  const knots = (['fork', 'seat', 'waist', 'chest'] as const).map((k) => form.levels[k]).map((l) => ({ x: l.y, at: [l.a, l.b, l.girth, l.z] }));
  return (y, girth, off, d, front, stand) => {
    const [a, b, g, zc] = interpolate(knots, y);
    const k = Math.max(girth, g + 2 * Math.PI * (CLEARANCE + 0.02)) / g;
    const depth = b * k + off;
    // Between the legs, depth runs along the fork. Separate the two
    // panels across it too, or unstitched neighbours can start coincident.
    if (d < 0) return [front ? LEG_GAP / 2 : LEG_GAP, zc + (front ? 1 : -1) * depth * (1 + (2 * d) / reach)];
    const ring = ellipseArc(a * k + off, depth);
    const [x, z] = ring(front ? d : ring.perimeter / 2 - d);
    if (stand === 0) return [x, z + zc];
    // Separate the folded layers along the normal of the ellipse.
    const nx = x / (a * k + off) ** 2, nz = z / depth ** 2;
    const offset = stand / Math.hypot(nx, nz);
    return [x + offset * nx, z + zc + offset * nz];
  };
}

/** Signed distance along the flat forepart is negative beyond the button
 * line. Each such sample gives the reach of the opposite edge at that
 * height. Keep ⅛″ separation through the lap and ¼″ beyond it,
 * then taper over ¾″. Compute once across all wrap attempts. */
function frontOverlap(mesh: DrapeMesh, panel: number, across: (v: number) => number): Float64Array {
  const lift = new Float64Array(mesh.panelOf.length);
  const overlap: [number, number][] = [];
  mesh.panelOf.forEach((id, v) => {
    if (id !== panel) return;
    const reach = -across(v);
    // The curved skirt can stop just shy of centre. Treat a mirrored
    // gap smaller than the 2 mm contact thickness as overlap too.
    if (reach >= -0.001 / IN) overlap.push([Math.max(0, reach), mesh.rest[2 * v + 1]!]);
  });
  mesh.panelOf.forEach((id, v) => {
    if (id !== panel) return;
    const x = across(v), y = mesh.rest[2 * v + 1]!;
    let gap = 1;
    for (const [reach, level] of overlap) {
      if (Math.abs(level - y) >= gap || x - reach >= gap) continue;
      gap = Math.min(gap, Math.hypot(level - y, Math.max(0, x - reach)));
    }
    lift[v] = (1 - smooth(0.25, 1, gap)) / 8;
  });
  return lift;
}

// A cutaway can cross centre front below the fastening even though the
// skirt has no buttons of its own. Find the outermost waist stitch on
// the forepart, including the stretch beyond a sewn waist dart.
function skirtOverlap(mesh: DrapeMesh) {
  const button = mesh.seams.find(s => s.join === 'fastening' && s.a === 'forepart')?.pairs[0];
  if (!button) return;
  const across = (v: number) => Math.abs(mesh.rest[2 * v]!);
  const centre = (across(button[0]) + across(button[1])) / 2;
  let reach = centre;
  let corner: readonly [number, number] | undefined;
  for (const seam of mesh.seams) {
    if (seam.join !== 'waistSeam' || seam.a !== 'forepart' || seam.b !== 'skirt') continue;
    for (const pair of seam.pairs) {
      if (across(pair[0]) <= reach) continue;
      reach = across(pair[0]);
      corner = pair;
    }
  }
  return corner && { corner, overlap: reach - centre };
}

function fullSkirtFront(mesh: DrapeMesh) {
  const u = (v: number) => Math.abs(mesh.rest[2*v]!);
  const w = (v: number) => mesh.rest[2*v+1]!;
  // A full front still crosses centre at seat level. Cutaways
  // have already swept away from the fastening line there.
  const lap = skirtOverlap(mesh);
  return lap && mesh.panelOf.some((id, v) =>
    mesh.panels[id] === 'skirt' && w(v) < w(lap.corner[1]) - 9 &&
    u(v) >= u(lap.corner[1]) - lap.overlap) ? lap : undefined;
}

// At a folded return the ideal cross-section changes faster than the
// cloth can turn, especially across a diagonal vent. Share that motion
// between adjacent rows before sewing. Only constrain extension, so a
// fold remains free to close. Keep each half on its own side of centre.
function settleBackFolds(mesh: DrapeMesh, start: Float64Array) {
  const { faces, rest, panels, panelOf } = mesh;
  const edges: [number, number, number][] = [];
  for (let i = 0; i < faces.length; i += 3) {
    if (unmirrored(panels[panelOf[faces[i]!]!]!) !== 'back') continue;
    for (let k = 0; k < 3; k++) {
      const a = faces[i+k]!, b = faces[i+(k+1)%3]!;
      const length = Math.hypot(rest[2*a]! - rest[2*b]!, rest[2*a+1]! - rest[2*b+1]!);
      edges.push([3*a, 3*b, length]);
    }
  }
  // The small pleat is already caught at the belt. Let the cloth
  // around the tack move as the return closes.
  for (const seam of mesh.seams) {
    if (seam.join !== 'centreFold' || seam.a !== seam.b || seam.pairs.length !== 1) continue;
    const [a,b] = seam.pairs[0]!;
    if (rest[2*a+1] === -mesh.backPleat!.waist) edges.push([3*a, 3*b, 0.15]);
  }
  for (let pass = 0; pass < 240; pass++) {
    let changed = false;
    for (const [a,b,length] of edges) {
      const dx = start[b]! - start[a]!, dy = start[b+1]! - start[a+1]!, dz = start[b+2]! - start[a+2]!;
      const span = Math.sqrt(dx*dx + dy*dy + dz*dz);
      if (span <= 1.015 * length) continue;
      const shift = (span - length) / (2 * span);
      start[a]! += shift*dx;
      start[b]! -= shift*dx;
      start[a+1]! += shift*dy;
      start[b+1]! -= shift*dy;
      start[a+2]! += shift*dz;
      start[b+2]! -= shift*dz;
      changed = true;
    }
    if (!changed) break;
  }
}

function dressTorso(mesh: DrapeMesh, form: Form, waist: number, localLap: boolean): Dressing {
  const n = mesh.rest.length / 2;
  const start = new Float64Array(3 * n);
  const pins: number[] = [];
  const u = (v: number): number => Math.abs(mesh.rest[2 * v]!);
  const w = (v: number): number => mesh.rest[2 * v + 1]!;
  // Round the chest and the waist, centred on the chest's centre front to back, and as wide
  // as the form anywhere from the waist to where the armpit starts, the cut arms included.
  const { chest: c, waist: wl, armpit } = form.levels;
  let a = Math.max(c.a, wl.a);
  for (let y = wl.y; y <= armpit.y; y += 0.25) {
    let x = a;
    while (form.distance({ x, y, z: c.z }) < 0) x += 0.05;
    a = x;
  }
  const b = Math.max(c.b, wl.b + Math.abs(wl.z - c.z));
  const lift = form.levels.waist.y - waist;
  const pleatOf = mesh.pleats.sleeve && new Uint8Array(n);
  const mean = (vs: readonly number[]): number => vs.reduce((sum, v) => sum + u(v), 0) / vs.length;

  const darts = gorgeDarts(mesh);
  const wholeBack = mesh.panels.includes('back') && !mesh.panels.includes('back mirrored');
  const lapLifts: Float64Array[] = [];
  const blouse = mesh.panels.includes('waistband');

  // Start the covering panel outside the extension. A centre underlap
  // crosses x=0 in the pattern and must retain its signed distance.
  const vent = mesh.vents?.[0]?.underlap[0];
  // A crosswise tack joins the folded head of the tail to the skirt.
  // Use the sewn edges for both halves so the mirrored folds agree.
  const tailTack = mesh.seams.find(s => s.join === 'centreFold' && s.a === 'back' && s.b === 'skirt');
  const fullSkirt = fullSkirtFront(mesh);
  const tailCorner = tailTack?.pairs[0]?.[0];
  const covers = new Set(mesh.vents?.map(v => mesh.panelOf[v.edge[0]!]!));
  const ventLift = (pi: number, v: number) => vent !== undefined && covers.has(pi)
    ? Math.min(1, Math.max(0, (w(vent) + 2 - w(v)) / 2)) * (centreVent ? 0.15 : 0.4) : 0;
  const centreVent = vent !== undefined && unmirrored(mesh.panels[mesh.panelOf[vent]!]!) === 'back';

  // Wide enough that nothing starts inside the form: the shoulder blades and the backs of
  // the arms stand outside the chest's ellipse, and pushing them out one vertex at a time
  // stretches the back across.
  for (let tenths = 0; ; tenths += 1) {
    const extra = tenths / 10;
    wrapPanels(extra);
    let inside = false;
    for (let v = 0; v < n && !inside; v += 1) {
      inside = form.distance({ x: start[3 * v]!, y: start[3 * v + 1]!, z: start[3 * v + 2]! }) < CLEARANCE;
    }
    if (!inside || extra >= MAX_WIDER) break;
  }
  return { start, pins, ...(pleatOf && { pleatOf }) };

  function wrapPanels(extra: number): void {
    pins.length = 0;
    const orphans: number[] = [];
    for (const [pi, label] of mesh.panels.entries()) {
      const base = unmirrored(label);
      const left = label.endsWith('mirrored');
      if (blouse && base === 'cuff') continue; // placed on its own upper sleeve's cylinder
      if (blouse && base === 'waistband') {
        // CPG 26 gathers the blouse into a shorter, folded waistband.
        // Wrap the strip at its own length below the hem. Leave the gap
        // at both ends for the centre fold and fastening to close.
        const ring = ellipseArc(a + TORSO_EASE + extra, b + TORSO_EASE + extra);
        const strip = [...mesh.panelOf.keys()].filter(v => mesh.panelOf[v] === pi);
        const hem = mesh.seams.filter(s => s.join === 'waistband' && s.a === label)
          .flatMap(s => s.pairs.map(([, v]) => w(v)));
        const y = Math.min(...hem) + lift - 0.25;
        const gap = (ring.perimeter / 2 - Math.max(...strip.map(u))) / 2;
        for (const v of strip) {
          const [x, z] = ring(gap + u(v));
          start.set([left ? -x : x, y + w(v), c.z - z], 3 * v);
        }
        continue;
      }
      // The centre line: what the panel's mirror join or buttons hold to the other side.
      const pairs = mesh.seams.filter((q) => q.join !== 'ventTack' && q.a === base && q.b === `${base} mirrored`).flatMap((q) => q.pairs);
      const line = pairs.map(([p]) => p);
      const side = mesh.seams.filter((q) => q.join === 'sideSeam' && (q.a === base || q.b === base)).flatMap((q) => q.pairs.map(([p, r]) => (q.a === base ? p : r)));
      // On the backless dress waistcoat the upper back is just the neck
      // strap. Its shoulder seam gives the direction away from centre back.
      if (base === 'back' && mesh.panels.includes('waist strap')) {
        side.push(...mesh.seams.filter(s => s.join === 'shoulderSeam' && s.a === base).flatMap(s => s.pairs.map(pair => pair[0])));
      }
      // A shirt yoke continues the back's wrap above the horizontal seam.
      if (base === 'yoke') side.push(...mesh.seams.filter(s => s.join === 'yoke' && s.b === base).flatMap(s => s.pairs.map(pair => pair[1])));
      if (base === 'skirt') {
        // Swing the sloping skirt back onto the upright tail, then wrap
        // the rotated pattern by arc length on a single ellipse.
        const seam = mesh.seams.find(s => s.join === 'sideSeam' && s.a === 'back' && s.b === base)!;
        const [top, head] = seam.pairs[0]!, [, foot] = seam.pairs.at(-1)!;
        const tilt = Math.atan2(u(head) - u(foot), w(head) - w(foot));
        const cos = Math.cos(tilt), sin = Math.sin(tilt);
        // Start the long fronts hanging straight down from their own
        // waist corners. Rotating the whole skirt onto the back seam
        // lifts the front by several inches on the sprung hunting skirt.
        const placeFront = (v: number) => {
          if (!fullSkirt) return;
          const [body, skirt] = fullSkirt.corner;
          const blend = tailTack ? smooth(0, 14, u(v) - u(head)) : 1;
          start[3*v+1]! += blend * (lift + w(body) + w(v) - w(skirt) - start[3*v+1]!);
          if (!left) start[3*v+2]! += blend * 0.25;
        };
        if (tailTack && tailCorner !== undefined) {
          // Follow the sprung edge down the tail. The narrow skirt
          // return continues the back inlay towards centre, then turns
          // under it. Open the three layers slightly for contact.
          const seamLine = seam.pairs.map(([v, k]) => ({ x: w(k), at: [u(k), w(v)] })).reverse();
          const backWidth = u(top) - u(tailCorner);
          const skirtWidth = u(tailTack.pairs[0]![1]) - u(head);
          const turn = (skirtWidth - backWidth) / 2;
          const cb = mesh.seams.find(s => s.join === 'centreBackSeam' && s.a === 'back')!;
          const seamX = u(tailCorner) - backWidth - u(cb.pairs.at(-1)![0]);
          const backPanel = mesh.panels.indexOf(left ? 'back mirrored' : 'back');
          const radius = TORSO_EASE + extra;
          const wrap = ellipseArc(a + radius, b + radius);
          const outer = ellipseArc(a + radius + 0.6, b + radius + 0.6);
          for (let v = 0; v < n; v++) {
            if (mesh.panelOf[v] !== pi) continue;
            const [edge, height] = interpolate(seamLine, w(v));
            const across = u(v) - edge;
            const depth = Math.min(across, turn);
            const free = Math.max(0, across - turn);
            const [x, z] = wrap(seamX - depth + free);
            const layer = -0.18 * (backWidth + depth) - 0.18 * Math.min(1, free) +
              ventLift(backPanel, v) - 0.04;
            const scale = 1 + layer / Math.hypot(x, z);
            // Blend out to the free swing over the hip, keeping both
            // wraps at their own arc length and the fronts separated.
            const dx = u(v) - u(head), dy = w(v) - w(head);
            const [ox, oz] = outer(seamX + (fullSkirt ? dx - 2 * turn : dx * cos - dy * sin));
            const lap = (left ? -0.2 : 0.2) * smooth(12, 17, free);
            const opening = smooth(1.5, 10, free);
            const blend = (inner: number, outer: number) => inner + opening * (outer - inner);
            start.set([
              (left ? -1 : 1) * blend(x * scale, ox),
              lift + blend(height + across * sin, dx * sin + dy * cos + w(top)),
              c.z - blend(z * scale, oz) + lap,
            ], 3 * v);
            placeFront(v);
          }
          continue;
        }
        // Leave the swinging front clear of both lap layers until
        // the waist stitches draw it in. The stand-off is estimated.
        const ease = TORSO_EASE + extra + 0.6;
        const ring = ellipseArc(a + ease, b + ease);
        // A revers continuing down the skirt turns a corner at the waist.
        // Start that corner against its own forepart, or the underlap can
        // get caught between the two pieces as the buttons draw together.
        const extension = mesh.seams.find(s => {
          if (s.join !== 'waistSeam' || s.a !== 'forepart' || s.b !== base) return false;
          const [first] = s.pairs[0]!, [last] = s.pairs.at(-1)!;
          return Math.abs(u(first) - u(last)) < 1e-5 && w(first) > w(last);
        });
        const corner = extension?.pairs[0];
        const button = mesh.seams.find(s => s.join === 'fastening' && s.a === 'forepart')?.pairs[0];
        const cf = button && (u(button[0]) + u(button[1])) / 2;
        const radius = TORSO_EASE + extra + (left ? 0.125 : 0.25);
        const frontRing = corner && ellipseArc(a + radius, b + radius);
        for (let v = 0; v < n; v++) {
          if (mesh.panelOf[v] !== pi) continue;
          const dx = u(v) - u(head), dy = w(v) - w(head);
          let [x, z] = ring(u(top) + (fullSkirt ? dx : dx * cos - dy * sin));
          let y = w(top) + dx * sin + dy * cos;
          if (corner && frontRing && cf !== undefined) {
            const [body, skirt] = corner;
            const across = u(skirt) - u(v);
            // Walk from the front corner around the same ellipse.
            // Interpolating between two different centres stretched the hip.
            [x, z] = frontRing(cf - u(body) + across);
            z = -z;
            y = w(body) + w(v) - w(skirt);
          }
          start.set([left ? -x : x, y + lift, c.z - z], 3 * v);
          placeFront(v);
        }
        continue;
      }
      // A whole back spans both sides. Its signed grain coordinates
      // measure arc length directly from centre, with no stitch row.
      if (base === 'back' && wholeBack && side.length) {
        const ring = ellipseArc(a + TORSO_EASE + extra, b + TORSO_EASE + extra);
        for (let v = 0; v < n; v++) {
          if (mesh.panelOf[v] !== pi) continue;
          const across = mesh.rest[2 * v]!;
          const [x, z] = ring(across);
          start.set([x, w(v) + lift, c.z - z], 3 * v);
          if (Math.abs(across) < 0.25) pins.push(v);
        }
        continue;
      }
      const openCentre = base === 'forepart' ? mesh.openFrontX : undefined;
      if ((line.length === 0 && openCentre === undefined) || side.length === 0) {
        orphans.push(pi);
        continue;
      }
      // At each height: a centre back drafted as an S is on the figure's centre all the way down.
      // A double-breasted button and eye straddle the centre. Wrap both
      // fronts about their midpoint and pin each panel's own fastening.
      const along = pairs.map(([v, r]) => ({ x: w(v), at: [(u(v) + u(r)) / 2, 0, 0] as const })).sort((p, q) => p.x - q.x);
      // On a short, sharply suppressed waist above a centre vent, forcing
      // the whole back to follow the seam shears the side seam. Leave a
      // small gap at centre for the stitches to draw up instead.
      if (centreVent && base === 'back') {
        for (let i = 1; i < along.length; i++) {
          const last = along[i - 1]!, next = along[i]!;
          const limit = last.at[0] + 0.14 * (next.x - last.x);
          if (next.at[0] > limit) next.at = [limit, 0, 0];
        }
      }
      // The evening coat has no buttons holding the fronts in register.
      // Its break at 42 extends ¾″ past centre. Start each break ½″
      // clear of centre and let the fronts settle freely as the seams close.
      const uCentre = (v: number): number => openCentre !== undefined ? openCentre + 1.25 : interpolate(along, w(v))[0];
      const toward = Math.sign(mean(side) - (openCentre ?? mean(line)));
      const front = base !== 'back' && base !== 'waist strap' && base !== 'yoke';
      // Keep the two shoulders on the same ellipse and separate only
      // the overlapping cloth. Allow extra radius for the open wrap
      // (estimated) so the side seams still start near the sides.
      const coverFront = front && !left;
      const lap = openCentre !== undefined || (localLap && base === 'forepart');
      // Keep the long raglan skirt clear of the back at the side seams.
      const lapEase = lap && mesh.seams.some(s => s.join === 'collar' && s.b.includes('sleeve')) ? 0.25 : 3 / 16;
      const out = openCentre !== undefined ? 0.5 : lap ? lapEase : !front ? 0 : coverFront ? 0.25 : 0.125;
      if (lap) lapLifts[pi] ??= frontOverlap(mesh, pi, v => (u(v) - uCentre(v)) * toward);
      const lapLift = lapLifts[pi];
      const ring = ellipseArc(a + TORSO_EASE + out + extra, b + TORSO_EASE + out + extra);
      const pinned = new Set(pairs.map(([v, r]) => left ? r : v));
      for (let v = 0; v < n; v += 1) {
        if (mesh.panelOf[v] !== pi) continue;
        // Arc length from the centre line toward the side; past the centre (the lap), negative.
        const across = centreVent && base === 'back' ? (left ? -1 : 1) * mesh.rest[2 * v]! : u(v);
        let distance = (across - uCentre(v)) * toward;
        let pleatLift = 0;
        if (base === 'back' && tailCorner !== undefined) {
          const depth = w(v) <= w(tailCorner) ? Math.max(0, across - u(tailCorner)) : 0;
          distance -= 2 * depth;
          // The vent underlap crosses the opposite pleat. Start it
          // inside both returns so contact cannot trap it between them.
          const underlap = left ? Math.max(0, -distance) : 0;
          distance += 0.235 * underlap;
          pleatLift = -0.18 * depth - 0.64 * underlap;
        }
        const box = base === 'back' && mesh.backPleat;
        if (box) {
          // Wrap the centre seam under the back. Open the two folds a
          // little to give contact a consistent order before sewing.
          const raw = (left ? -1 : 1) * mesh.rest[2*v]!;
          const y = -w(v);
          // The diagonal cut lets the vent facing turn independently
          // of the narrower upper return, even just above the waist.
          const vent = box.vent;
          const lower = vent && y >= box.waist - 1.5 * (vent.suppression - raw) / (box.hem + vent.suppression) - 1e-6;
          const { centre, width } = backSection(box, lower ? Math.max(y, box.waist) : y);
          const acrossFold = raw - centre;
          const releaseAt = box.vent?.release ?? box.start;
          // Separate the lips away from the tack so the two coincident
          // creases do not cross on the first contact step. The joined
          // edge stays on centre and the gap fades towards the side seam.
          const opening = y > box.waist
            ? 0.45 * Math.min(1, (y - box.waist) / 12)
            : 0.10 * Math.sin(Math.PI * Math.max(0, y - releaseAt) / (box.waist - releaseAt));
          distance = acrossFold + opening * Math.max(0, 1 - raw / box.waistPleat);
          if (box.shortReturn && y > box.shortReturn.end) {
            // Close the centre seam, then turn each vent facing inside.
            distance = Math.abs(acrossFold);
            pleatLift = Math.min(0, acrossFold) * 0.2;
          } else if (acrossFold < 0) {
            const depth = -acrossFold;
            const facing = Math.max(0, depth - width);
            distance = Math.min(depth, Math.abs(width - depth)) + opening * Math.max(0, 1 - depth / width);
            pleatLift = -0.32 * Math.min(1, depth / width) - 0.075 * facing;
          } else if (raw > box.waistPleat) {
            const release = Math.min(1, 2 * Math.abs(y - box.waist) / box.waistLength);
            const turn = (1 - release) * 2.78;
            const lap = Math.min(box.intake / 2, raw - box.waistPleat);
            distance -= lap * (1 - Math.cos(turn));
            pleatLift = lap * Math.sin(turn);
          }
        }
        if (box) distance = Math.max(0.05, distance);
        const [x, z] = ring(distance);
        const offset = (ventLift(pi, v) + pleatLift) / Math.hypot(x, z);
        const depth = (lapLift?.[v] ?? 0) * (left ? -0.5 : 0.5);
        start.set([(left ? -x : x) * (1 + offset), w(v) + lift, c.z + (front ? z : -z) * (1 + offset) + depth], 3 * v);
        if (pinned.has(v)) pins.push(v);
      }
    }
    // Ease the lapel toward the closed dart before pinching the
    // lips together. Moving just the mouth stretches its first triangle.
    for (const dart of darts) {
      const [a, b] = dart.pairs[0]!;
      const x = (u(a) + u(b)) / 2, y = (w(a) + w(b)) / 2;
      const [tip] = dart.pairs.at(-1)!;
      // The cut can be oblique to its mouth. Use the cut axis to identify each lip.
      const cross = (du: number, dw: number) => du * (w(tip) - y) - dw * (u(tip) - x);
      for (let v = 0; v < n; v++) {
        if (mesh.panelOf[v] !== mesh.panelOf[a] || v === a || v === b) continue;
        const dx = u(v) - x, dy = w(v) - y;
        const side = Math.sign(cross(dx, dy) * cross(u(a) - x, w(a) - y));
        // Displacement is maximal at each lip. Measuring from the empty
        // middle of the mouth would leave a jump at the first stitch.
        const lip = side > 0 ? a : b;
        const reach = Math.hypot(u(tip) - u(lip), w(tip) - w(lip));
        const t = Math.hypot(u(v) - u(lip), w(v) - w(lip)) / reach;
        const weight = 1 - t;
        if (!(weight > 0)) continue;
        for (let k = 0; k < 3; k++)
          start[3*v+k]! += side * weight * (start[3*b+k]! - start[3*a+k]!) / 2;
      }
    }
    // Sew the V first. The two legs stay distinct in the cut cloth, but
    // every stitch is closed before the collar is placed on the neckline.
    if (darts.length) {
      const fronts = new Set(darts.map(s => mesh.panelOf[s.pairs[0]![0]]));
      const patch: [number, number, number][] = [];
      for (let i = 0; i < mesh.faces.length; i += 3) for (let j = 0; j < 3; j++) {
        const a = mesh.faces[i+j]!, b = mesh.faces[i+(j+1)%3]!;
        if (fronts.has(mesh.panelOf[a])) patch.push([a, b, 1.06 * Math.hypot(mesh.rest[2*a]! - mesh.rest[2*b]!, w(a) - w(b))]);
      }
      // A short, wide dart can still strain the first triangles. Alternate
      // closing the two lips and sharing excess extension with neighbours.
      // Only initial positions change. Keep the flat pattern untouched.
      let worst = Infinity;
      for (let pass = 0; ; pass++) {
        for (const dart of darts) for (const [a, b] of dart.pairs) {
          for (let k = 0; k < 3; k++) {
            const middle = (start[3 * a + k]! + start[3 * b + k]!) / 2;
            start[3 * a + k] = start[3 * b + k] = middle;
          }
        }
        // Always finish with the paired stitches coincident.
        if (pass === 128 || worst < 0.01) break;
        worst = 0;
        for (const [a, b, limit] of patch) {
          const gap = Math.hypot(start[3*a]! - start[3*b]!, start[3*a+1]! - start[3*b+1]!, start[3*a+2]! - start[3*b+2]!);
          if (gap <= limit + 1e-5) continue;
          worst = Math.max(worst, gap / limit - 1);
          for (let k = 0; k < 3; k++) {
            const shift = (1 - limit / gap) * (start[3*b+k]! - start[3*a+k]!) / 2;
            start[3*a+k]! += shift;
            start[3*b+k]! -= shift;
          }
        }
      }
    }
    for (const pi of orphans) {
      if (mesh.panels.includes('yoke')) placeShirtPiece(pi, a + TORSO_EASE + extra);
      else placeBySeams(pi);
    }
  }

  // A one-piece shirt sleeve wraps from the outside round to the underarm.
  // Both cuff and sleeve open on the inside until their stitches close.
  function placeShirtPiece(pi: number, outside: number): void {
    const label = mesh.panels[pi]!;
    const base = unmirrored(label);
    const sign = label === base ? 1 : -1;
    const vs = [...mesh.panelOf.keys()].filter(v => mesh.panelOf[v] === pi);
    const xs = vs.map(u);
    const left = Math.min(...xs), right = Math.max(...xs);
    const top = Math.max(...vs.map(w));
    if (base === 'sleeve' || base === 'cuff') {
      const sleeve = mesh.panels.indexOf('sleeve');
      const arm = [...mesh.panelOf.keys()].filter(v => mesh.panelOf[v] === sleeve);
      const radius = (Math.max(...arm.map(u)) - Math.min(...arm.map(u))) / (1.96 * Math.PI);
      const centre = outside + radius + 0.65;
      const cuff = mesh.panels.indexOf('cuff');
      const band = [...mesh.panelOf.keys()].filter(v => mesh.panelOf[v] === cuff);
      const wristRadius = (Math.max(...band.map(u)) - Math.min(...band.map(u))) / (1.96 * Math.PI);
      const pit = Math.max(...mesh.seams.find(s => s.join === 'forearmSeam')!.pairs.map(([v]) => w(v)));
      const wrist = Math.min(...arm.map(w));
      const y = armpit.y - pit + (base === 'sleeve' ? 0 : wrist - top - 0.3);
      const folds = mesh.pleats[label] ?? [];
      if (base === 'cuff') pins.push(...vs);
      for (const v of vs) {
        let along = u(v) - (left + right) / 2;
        let stand = 0;
        // Lay each return back on itself at the cuff. Spread the take-up
        // symmetrically so the centre of the sewn wrist stays on the cuff.

        for (const [i, fold] of folds.entries()) {
          const rise = Math.max(0, w(v) - fold.ridge.y);
          const half = Math.abs(fold.ridge.x - fold.under.x) / 2;
          const past = u(v) - Math.abs(fold.ridge.x);
          const across = Math.max(0, Math.min(half, past + half));
          const turn = PLEAT_ANGLE * (1 - smooth(0.15 * fold.depth, 1.45 * fold.depth, rise));
          along -= (across - half / 2) * (1 - Math.cos(turn));
          stand += (across - half / 2) * Math.sin(turn);
          if (pleatOf && rise <= fold.depth && past >= -2 * half - 1e-6 && past <= half + 1e-6) { pleatOf[v] = i + 1; pins.push(v); }
        }
        const t = base === 'cuff' ? 0 : Math.max(0, Math.min(1, (w(v)-wrist)/(pit-wrist)));
        const r = wristRadius + t * (radius-wristRadius);
        const angle = -along / r;
        start.set([sign * (centre + (r + stand) * Math.cos(angle)), y + w(v), c.z + (r + stand) * Math.sin(angle)], 3 * v);
      }
      return;
    }
    // Stand and turned-down fall are separate pieces. Nest two open rings
    // outside the neck before pulling the lower ring to the neckline.
    const fall = base === 'collar';
    const radius = fall ? 4.1 : 3.45;
    const bottom = Math.min(...vs.map(w));
    for (const v of vs) {
      const angle = (right - u(v)) / radius;
      const height = fall ? 1.85 - (w(v) - bottom) : w(v) - bottom;
      start.set([sign * radius * Math.sin(angle), form.levels.nape.y + 1.45 + height,
        form.levels.nape.z - radius * Math.cos(angle)], 3 * v);
    }
  }

  /** Where a vertex is, as an angle round the chest's centre and a distance from it. */
  function polar(v: number): [number, number] {
    const x = start[3 * v]!;
    const z = start[3 * v + 2]! - c.z;
    return [Math.atan2(x, z), Math.hypot(x, z)];
  }

  /**
   * A panel with no centre line of its own, placed off the pieces it is sewn to. A side panel,
   * round the body at each height, centred between the two it is seamed to. A collar, round a
   * ring behind the neck (`COLLAR_WRAP`), leaning back `COLLAR_LEAN`.
   */
  function placeBySeams(pi: number): void {
    const label = mesh.panels[pi]!;
    const base = unmirrored(label);
    // Sewn to other pieces: not to itself, nor to its own reflection, which is placed after it.
    const own = mesh.seams.filter((q) => unmirrored(q.a) !== base || unmirrored(q.b) !== base).filter((q) => q.a === label || q.b === label);
    const ends = (q: (typeof own)[number]) => q.pairs.map(([p, r]) => (q.a === label ? [p, r] : [r, p]) as [number, number]);
    const sides = new Map<string, [number, number][]>();
    for (const q of own.filter((s) => s.join === 'sideSeam')) {
      const other = q.a === label ? q.b : q.a;
      sides.set(other, [...(sides.get(other) ?? []), ...ends(q)]);
    }
    const vs = [...Array(n).keys()].filter((v) => mesh.panelOf[v] === pi);
    if (own.some((q) => q.join === 'forearmSeam')) {
      placeSleeve(pi, vs);
      return;
    }
    if (sides.size === 2) {
      const [A, B] = [...sides.values()].map((pairs) =>
        pairs.map(([p, r]) => ({ x: w(p), at: [u(p), ...polar(r)] as const })).sort((a, b) => a.x - b.x),
      );
      // Wrapped whole at its own width, centred between the two: they may start farther apart.
      const mean = (q: readonly { at: readonly number[] }[], i: number) => q.reduce((m, e) => m + e.at[i]!, 0) / q.length;
      const [ua, ta, ub, tb] = [mean(A!, 0), mean(A!, 1), mean(B!, 0), mean(B!, 1)];
      const sign = Math.sign((tb - ta) * (ub - ua));
      const mid = vs.reduce((m, v) => m + u(v), 0) / vs.length;
      for (const v of vs) {
        const ra = interpolate(A!, w(v))[2], rb = interpolate(B!, w(v))[2];
        const r = (ra + rb) / 2;
        // A narrow sidebody can start inside the wider forepart. Lift its
        // cover clear of both panels over the last 5 inches above the tack.
        // Use the lifted radius for arc length to avoid stretching the cloth.
        const t = vent !== undefined && covers.has(pi) ? Math.min(1, Math.max(0, 1 + (w(vent) - w(v)) / 5)) : 0;
        const radius = r + t * (Math.max(ra, rb) - r + 0.4);
        const th = (ta + tb) / 2 + (sign * (u(v) - mid)) / radius;
        start.set([radius * Math.sin(th), w(v) + lift, c.z + radius * Math.cos(th)], 3 * v);
      }
      return;
    }
    // The collar round a ring behind the neck, leaning back: its centre back on the back's, its
    // length round the ring. Its stitches draw the neckline in to it as the shoulders close.
    // A stand by its neck seam; an upper collar cut off its stand, by its seam to the stand.
    const onNeck = own.filter((q) => q.join === 'collar');
    const neck = (onNeck.length > 0 ? onNeck : own.filter((q) => q.join === 'collarStand')).flatMap(ends);
    if (neck.length < 2) throw new Error(`dress: "${label}" needs a centre line and a side seam, two side seams, or a neck seam to stand on`);
    const rx = (q: number) => mesh.rest[2 * q]!;
    const ry = (q: number) => mesh.rest[2 * q + 1]!;
    const [cb] = neck.reduce((a, b) => (Math.abs(start[3 * b[1]]!) < Math.abs(start[3 * a[1]]!) ? b : a));
    const back = neck.find(([q]) => q === cb)![1];
    const off = (q: number) => Math.hypot(rx(q) - rx(cb), ry(q) - ry(cb));
    const [far] = neck.reduce((a, b) => (off(b[0]) > off(a[0]) ? b : a));
    // Up is the collar's centre back, so the two halves meet there; along is square to it.
    const centre = mesh.seams.find((q) => q.join === 'centreBackSeam' && (q.a === label || q.b === label));
    if (centre === undefined) throw new Error(`dress: "${label}" has no centre back seam`);
    const [top] = ends(centre).reduce((a, b) => (off(b[0]) > off(a[0]) ? b : a));
    const height = off(top);
    const upDir = { x: (rx(top) - rx(cb)) / height, y: (ry(top) - ry(cb)) / height };
    const turn = upDir.x * (ry(far) - ry(cb)) - upDir.y * (rx(far) - rx(cb)) > 0 ? 1 : -1;
    const along = { x: -turn * upDir.y, y: turn * upDir.x };
    const side = Math.sign(neck.reduce((sum, [, r]) => sum + start[3 * r]!, 0)) || 1;
    const alongOf = (v: number) => (rx(v) - rx(cb)) * along.x + (ry(v) - ry(cb)) * along.y;
    const radius = Math.max(...vs.map(alongOf)) / (COLLAR_WRAP * Math.PI);
    // A sloping neckline can start the stand against the next row of back
    // vertices. Raise both halves as one until the neck stitches close.
    const clearance = neck.some(([v, body]) => mesh.panels[mesh.panelOf[body]!]!.startsWith('back')
      && (rx(v) - rx(cb)) * upDir.x + (ry(v) - ry(cb)) * upDir.y < -0.4) ? 0.125 : 0;
    for (const v of vs) {
      const up = (rx(v) - rx(cb)) * upDir.x + (ry(v) - ry(cb)) * upDir.y;
      // Round an upright ring, then the whole ring tipped back about its centre back.
      const phi = alongOf(v) / radius;
      const forward = radius * (1 - Math.cos(phi));
      const [cos, sin] = [Math.cos(COLLAR_LEAN), Math.sin(COLLAR_LEAN)];
      start.set([side * radius * Math.sin(phi), start[3 * back + 1]! + clearance + up * cos + forward * sin, start[3 * back + 2]! - up * sin + forward * cos], 3 * v);
    }
  }

  /**
   * A sleeve half, as a tube hanging straight down beside the coat, clear of it: its biceps
   * line level with the bottom of the armhole it is set in, the upper half outward, the forearm
   * seam forward and the hindarm seam behind, the under half toward the body. Wrapped as cut,
   * round a cylinder as wide as the sleeve at its widest, each half from its forearm corner at
   * the biceps line, so nothing is stretched: where the sleeve narrows its hindarm seam starts
   * open, and its stitches close it as the cap's draw it into the armhole.
   */
  function placeSleeve(pi: number, vs: readonly number[]): void {
    const label = mesh.panels[pi]!;
    const upper = label.startsWith('topsleeve');
    const partner = label.replace(upper ? 'topsleeve' : 'undersleeve', upper ? 'undersleeve' : 'topsleeve');
    const seamVertices = (join: string, of: string): number[] =>
      mesh.seams.filter((q) => q.join === join && (q.a === of || q.b === of)).flatMap((q) => q.pairs.map(([a, b]) => (q.a === of ? a : b)));
    // A seam's rest x at each height, on one half.
    const xAlong = (join: string, of: string) => {
      const knots = seamVertices(join, of).map((v) => ({ x: w(v), at: [mesh.rest[2 * v]!] as const })).sort((a, b) => a.x - b.x);
      return (y: number): number => interpolate(knots, y)[0];
    };
    const [fore, hind, foreP, hindP] = [xAlong('forearmSeam', label), xAlong('hindarmSeam', label), xAlong('forearmSeam', partner), xAlong('hindarmSeam', partner)];
    const widths = (y: number): [number, number] => [Math.abs(hind(y) - fore(y)), Math.abs(hindP(y) - foreP(y))];
    // The armhole it is set in, on the coat: which side, how low, how far forward.
    const body = mesh.seams
      .filter((q) => q.join === 'armhole' && (q.a === label || q.b === label || q.a === partner || q.b === partner))
      .flatMap((q) => q.pairs.map(([a, b]) => (mesh.panels[mesh.panelOf[a]!]!.includes('sleeve') ? b : a)));
    const side = Math.sign(body.reduce((sum, v) => sum + start[3 * v]!, 0)) || 1;
    const bottom = Math.min(...body.map((v) => start[3 * v + 1]!));
    const zc = body.reduce((sum, v) => sum + start[3 * v + 2]!, 0) / body.length;
    let out = 0;
    for (let v = 0; v < n; v += 1) {
      const name = mesh.panels[mesh.panelOf[v]!]!;
      if (!name.includes('sleeve') && !(blouse && name.startsWith('cuff'))) out = Math.max(out, Math.abs(start[3 * v]!));
    }
    // The biceps line: the top of the forearm seam, on the upper half.
    const upperLabel = upper ? label : partner;
    const biceps = Math.max(...seamVertices('forearmSeam', upperLabel).map(w));
    const heights = [...seamVertices('forearmSeam', label), ...seamVertices('hindarmSeam', label)].map(w);
    const r = (Math.max(...heights.map((y) => widths(y)[0] + widths(y)[1])) + SLEEVE_GAP) / (2 * Math.PI);
    const centre = side * (out + r + SLEEVE_CLEAR);
    const [mine, theirs] = widths(biceps);
    const wu = upper ? mine : theirs;
    // Round from the forearm corner, toward the hindarm: the upper over the top, the under beneath.
    // When both halves reach the collar (two-piece and pivot raglans),
    // they are front and back halves. The forearm seam is the inner seam
    // and the hindarm seam runs down the outside of the shoulder.
    const splitRaglan = mesh.seams.some(s => s.join === 'collar' && s.b === upperLabel.replace('topsleeve', 'undersleeve'));
    const [x0, toward] = [fore(biceps), Math.sign(hind(biceps) - fore(biceps)) || 1];
    for (const v of vs) {
      const y = w(v);
      const along = (mesh.rest[2 * v]! - x0) * toward;
      const phi = wu / (2 * r) + (upper ? -along : along) / r + (splitRaglan ? Math.PI / 2 : 0);
      const ru = upper ? r : r - SLEEVE_UNDER;
      start.set([centre + side * ru * Math.cos(phi), bottom + (y - biceps), zc + ru * Math.sin(phi)], 3 * v);
    }
    if (blouse && upper) {
      // The cuff runs from the forearm around the top half first. Start
      // slightly open and clear of the wrist until its stitches gather it.
      const cuff = mesh.panels.indexOf(label.replace('topsleeve', 'cuff'));
      const band = [...mesh.panelOf.keys()].filter(v => mesh.panelOf[v] === cuff);
      const radius = Math.max(...band.map(u)) / (2 * Math.PI - 0.12);
      const wrist = Math.min(...vs.map(w));
      const angle = (wu / 2 - (fore(wrist) - x0) * toward) / r;
      for (const v of band) {
        const phi = angle - u(v) / radius;
        start.set([centre + side * radius * Math.cos(phi), bottom + wrist - biceps - 0.25 + w(v),
          zc + radius * Math.sin(phi)], 3 * v);
      }
    }
  }
}

/**
 * Turn each lapel and collar out from the body about its roll line in `P`
 * (x,y,z per vertex, inches): the side with fewer stitches on it (a lapel, against the body's
 * seams; a collar's fall, against the stand sewn to the neck). A tailor's order: the garment
 * is made up, then the lapel and collar turned.
 */
export function turnFolds(mesh: DrapeMesh, form: Form, P: Float64Array, dinner = false): void {
  const n = mesh.rest.length / 2;
  const c = form.levels.chest;
  const turnedAll = new Set<number>();
  const stitched = new Set(mesh.seams.filter((q) => !isCollarCentre(q)).flatMap((q) => q.pairs.flat()));
  for (const { side, on, along, across } of foldSides(mesh)) {
    const pos = (v: number): [number, number, number] => [P[3 * v]!, P[3 * v + 1]!, P[3 * v + 2]!];
    const label = mesh.panels[mesh.panelOf[side[0]!]!]!;
    const collar = label.includes('collar');
    const turning = new Set([...side, ...on]);
    const length = on.slice(1).reduce((t, v, i) => t + Math.hypot(mesh.rest[2 * v]! - mesh.rest[2 * on[i]!]!, mesh.rest[2 * v + 1]! - mesh.rest[2 * on[i]! + 1]!), 0);
    const stand = collar ? [...Array(n).keys()].filter((v) => mesh.panelOf[v] === mesh.panelOf[side[0]!] && !turning.has(v)) : [];
    // The two halves share a horizontal tangent at centre back. Turning
    // about separate sloping axes pulls the sewn ends apart before the
    // solver can settle the roll. Blend to the common axis round the nape.
    const cb = collar && mesh.seams.find((s) => isCollarCentre(s) && (s.a === label || s.b === label));
    const nape = cb ? on.find((v) => cb.pairs.some((pair) => pair.includes(v))) : undefined;
    /** One at centre back, fading to nothing 3in along the crease. */
    const fromNape = (v: number) => nape === undefined ? 0 : 1 - smooth(0, 3, Math.abs(along(v) - along(nape)) * length);
    const neck = collar ? mesh.seams.flatMap(q => {
      const column = q.join === 'collar' && q.a === label ? 0 : q.join === 'collarStand' && q.b === label ? 1 : undefined;
      if (column === undefined) return [];
      return q.pairs.slice(1).map((pair, i) => [q.pairs[i]![column], pair[column]] as const);
    }) : [];
    // Sewn, a stand can have sunk under its own fall. Stand it up again above
    // the neck seam at its cut height before anything is turned over it.
    if (neck.length) {
      const raised = [...on, ...stand].filter((v) => !stitched.has(v) || on.includes(v)).map((v) => {
        const at = (w: number) => [mesh.rest[2 * w]!, mesh.rest[2 * w + 1]!] as const;
        const [x, y] = at(v);
        let height = Infinity, base = pos(v);
        for (const [a, b] of neck) {
          const [ax, ay] = at(a), [bx, by] = at(b), dx = bx - ax, dy = by - ay;
          const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
          const h = Math.hypot(ax + t * dx - x, ay + t * dy - y);
          if (h < height) [height, base] = [h, pos(a).map((q, i) => q + t * (pos(b)[i]! - q)) as typeof base];
        }
        const p = { x: base[0], y: base[1] + height, z: base[2] };
        const { distance, normal } = form.closest(p), by = Math.max(0, TURN_CLEAR - distance);
        return [v, [p.x + by * normal.x, p.y + by * normal.y, p.z + by * normal.z]] as const;
      });
      for (const [v, q] of raised) P.set(q, 3 * v);
    }
    const turn = (v: number, angle: number): [number, number, number] => {
      let j = 1;
      while (j < on.length - 1 && along(on[j]!) < along(v)) j += 1;
      // Estimate the local roll direction over several stitches. A tiny kink
      // between adjacent stitches otherwise swings the lapel tip by inches.
      const p0 = pos(on[Math.max(0, j - 3)]!);
      const k = pos(on[Math.min(on.length - 1, j + 2)]!).map((x, i) => x - p0[i]!);
      if (neck.length && nape !== undefined) {
        const w = fromNape(v);
        k[0] = k[0]! + w * (Math.sign(k[0]!) * Math.hypot(...k) - k[0]!);
        k[1] = k[1]! * (1 - w); k[2] = k[2]! * (1 - w);
      }
      const kl = Math.hypot(...k);
      const [kx, ky, kz] = k.map((x) => x / kl) as [number, number, number];
      // Swing it about the crease itself, though: round the neck that chord
      // cuts inside the crease, and the fall would pass through its stand.
      const [e, f] = [pos(on[j - 1]!), pos(on[j]!)], run = along(on[j]!) - along(on[j - 1]!);
      const t = Math.max(0, Math.min(1, (along(v) - along(on[j - 1]!)) / (run || 1)));
      const pivot = e.map((q, i) => q + t * (f[i]! - q));
      let [x, y, z] = [0, 1, 2].map((i) => P[3 * v + i]! - pivot[i]!) as [number, number, number];
      if (neck.length) {
        // The fall is laid by its cut depth from the stand carried straight on past the
        // crease, not from the buckles it was sewn with.
        const up = [0, 0, 0];
        for (const s of stand) {
          const w = 1 / (0.05 + ((along(s) - Math.max(0, Math.min(1, along(v)))) * length) ** 2);
          for (let i = 0; i < 3; i++) up[i] = up[i]! + w * (pivot[i]! - P[3 * s + i]!);
        }
        const lie = kx * up[0]! + ky * up[1]! + kz * up[2]!;
        const u = [up[0]! - lie * kx, up[1]! - lie * ky, up[2]! - lie * kz], l = Math.hypot(...u);
        if (l > 1e-6) {
          const past = (Math.max(1, along(v)) - 1 + Math.min(0, along(v))) * length;
          [x, y, z] = [0, 1, 2].map((i) => u[i]! / l * Math.abs(across(v)) + past * [kx, ky, kz][i]!) as [number, number, number];
        }
      }
      const [c, sn] = [Math.cos(angle), Math.sin(angle)];
      const dot = kx * x + ky * y + kz * z;
      const [cx, cy, cz] = [ky * z - kz * y, kz * x - kx * z, kx * y - ky * x];
      return [0, 1, 2].map((i) => pivot[i]! + [x, y, z][i]! * c + [cx, cy, cz][i]! * sn + [kx, ky, kz][i]! * dot * (1 - c)) as [number, number, number];
    };
    // The lapel turns away from the body at its widest point.
    const far = side.reduce((p, q) => (Math.abs(across(q)) > Math.abs(across(p)) ? q : p));
    const radius = ([x, , z]: readonly number[]) => Math.hypot(x!, z! - c.z);
    // A collar point can extend past the roll and swing towards the
    // chest even when the fall turns out. Read its direction at the nape.
    const probe = cb && neck.length ? cb.pairs.flat().find(v => side.includes(v)) ?? far : far;
    const sign = radius(turn(probe, 0.1)) > radius(turn(probe, -0.1)) ? 1 : -1;
    // A rigid flip of the wrapped front bows the tip away from the chest.
    // Compensate for the reversed curvature as the lapel is first laid.
    // A wide peak or shawl sweeps through the collar if given the
    // full lounge correction. Only adjust the initial turn.
    const wrap = dinner ? 0.02 : 0.14;
    const turned3 = side.map((v) => {
      const angle = collar ? COLLAR_TURN : Math.PI - lapelOpening(along(v)) + wrap * Math.abs(across(v));
      const q = turn(v, sign * angle);
      if (nape !== undefined && !neck.length) {
        const [x, y, z] = pos(v);
        const [cx, cy, cz] = pos(nape);
        const w = 1 - smooth(0, 3, Math.hypot(x - cx, z - cz));
        // Start the fall clear of the upper back. Closing it to the full
        // press angle here can trap a fold on one side of the centre seam.
        // The solver closes the remaining angle after contact is established.
        const napeAngle = angle;
        const sn = Math.sin(napeAngle), cs = Math.cos(napeAngle);
        const back = [x, cy + cs * (y - cy) + sn * (z - cz), cz - sn * (y - cy) + cs * (z - cz)];
        for (let k = 0; k < 3; k++) q[k] = q[k]! + w * (back[k]! - q[k]!);
      }
      return q;
    });
    side.forEach((v, i) => P.set(turned3[i]!, 3 * v));
    for (const v of side) turnedAll.add(v);
  }
  // Turned stiff, a fold's far side passes into the cloth under it where the body rounds out
  // (a collar's fall into the back below the neck): lifted off the form to lie on that cloth.
  const under = [...Array(n).keys()].filter((v) => !turnedAll.has(v)).map((v) => {
    const p = { x: P[3 * v]!, y: P[3 * v + 1]!, z: P[3 * v + 2]! };
    return { ...p, d: form.distance(p), stand: mesh.panels[mesh.panelOf[v]!]!.includes('collar') };
  });
  for (const v of turnedAll) {
    const p = { x: P[3 * v]!, y: P[3 * v + 1]!, z: P[3 * v + 2]! };
    let floor = -Infinity;
    const collar = mesh.panels[mesh.panelOf[v]!]!.includes('collar');
    // A raised stand is not the shoulder surface. Lifting the fall
    // to its height along the form normal can push it through the roll.
    // layCollarFall handles that clearance along the stand normal.
    for (const q of under) {
      if (collar && q.stand) continue;
      if (Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z) < TURN_REACH) floor = Math.max(floor, q.d);
    }
    const { distance, normal } = form.closest(p);
    const lift = floor + TURN_CLEAR - distance;
    if (lift > 0) P.set([p.x + lift * normal.x, p.y + lift * normal.y, p.z + lift * normal.z], 3 * v);
  }
  layCollarFall(mesh, P, turnedAll);
}

// The smoothed axis can turn the fall through its own stand near the
// gorge. Newton reads each hinge's press direction from this pose, so
// separate the first row before it measures those angles.
/** Clearance of the fall off its stand as it is turned, inches, released as soon as the roll settles. */
const STAND_LIFT = 0.08;
export function layCollarFall(mesh: DrapeMesh, P: Float64Array, turned: ReadonlySet<number>): void {
  const panels = new Set<number>();
  for (const seam of mesh.seams) {
    if (!isCollarCentre(seam)) continue;
    panels.add(mesh.panels.indexOf(seam.a));
    panels.add(mesh.panels.indexOf(seam.b));
  }
  if (!panels.size) return;
  const n = mesh.panelOf.length;
  const key = (a: number, b: number) => Math.min(a, b) * n + Math.max(a, b);
  const hinges = new Map<number, { a: number; b: number; stand?: number; fall?: number; sign?: number }>();
  for (const [a, b] of mesh.foldEdges)
    if (panels.has(mesh.panelOf[a]!)) hinges.set(key(a, b), { a: Math.min(a, b), b: Math.max(a, b) });
  for (let i = 0; i < mesh.faces.length; i += 3) {
    if (!panels.has(mesh.panelOf[mesh.faces[i]!]!)) continue;
    for (let j = 0; j < 3; j++) {
      const a = mesh.faces[i + j]!, b = mesh.faces[i + (j + 1) % 3]!;
      const hinge = hinges.get(key(a, b));
      if (!hinge) continue;
      const v = mesh.faces[i + (j + 2) % 3]!;
      if (turned.has(v)) hinge.fall = v;
      else {
        hinge.stand = v;
        // Faces run counter-clockwise in the flat mesh. The outside
        // of the stand is its reverse, including on the mirrored half.
        hinge.sign = a === hinge.a ? -1 : 1;
      }
    }
  }
  for (const { a, b, stand, fall, sign } of hinges.values()) {
    if (stand === undefined || fall === undefined || sign === undefined) continue;
    const delta = (v: number) => [0, 1, 2].map(k => P[3 * v + k]! - P[3 * a + k]!) as [number, number, number];
    const [x, y, z] = delta(b), [u, r, s] = delta(stand);
    const normal = [y * s - z * r, z * u - x * s, x * r - y * u];
    const length = Math.hypot(...normal);
    if (length < 1e-9) continue;
    const out = normal.map(q => sign * q / length);
    const height = delta(fall).reduce((d, q, k) => d + q * out[k]!, 0);
    const lift = STAND_LIFT - height;
    if (lift > 0) out.forEach((q, k) => { P[3 * fall + k] = P[3 * fall + k]! + q * lift; });
  }
}

// Every ring samples the same angles, even when each vertex has a different girth.
const arcSteps = 720;
const arcSin = Float64Array.from({ length: arcSteps + 1 }, (_, k) => Math.sin((2 * Math.PI * k) / arcSteps));
const arcCos = Float64Array.from({ length: arcSteps + 1 }, (_, k) => Math.cos((2 * Math.PI * k) / arcSteps));

/** An ellipse x²/a² + z²/b² = 1, as a function of arc length from (0, b) toward +x. */
function ellipseArc(a: number, b: number): ((s: number) => [number, number]) & { perimeter: number } {
  const N = arcSteps;
  const cum = new Float64Array(N + 1);
  let x0 = a * arcSin[0]!, z0 = b * arcCos[0]!;
  for (let k = 1; k <= N; k += 1) {
    const x1 = a * arcSin[k]!, z1 = b * arcCos[k]!;
    cum[k] = cum[k - 1]! + Math.hypot(x1 - x0, z1 - z0);
    x0 = x1;
    z0 = z1;
  }
  const total = cum[N]!;
  const along = (s: number): [number, number] => {
    const m = ((s % total) + total) % total;
    let lo = 0;
    let hi = N;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (cum[mid]! <= m) lo = mid;
      else hi = mid;
    }
    const f = (m - cum[lo]!) / (cum[hi]! - cum[lo]! || 1);
    const angle = (2 * Math.PI * (lo + f)) / N;
    return [a * Math.sin(angle), b * Math.cos(angle)];
  };
  return Object.assign(along, { perimeter: total });
}

/** Linear between knots, held past the ends. `at` may be three values or four; the fourth is then undefined. */
function interpolate(knots: readonly { x: number; at: readonly number[] }[], x: number): [number, number, number, number] {
  if (x <= knots[0]!.x) return [...knots[0]!.at] as [number, number, number, number];
  const last = knots[knots.length - 1]!;
  if (x >= last.x) return [...last.at] as [number, number, number, number];
  let k = 1;
  while (knots[k]!.x < x) k += 1;
  const p = knots[k - 1]!;
  const q = knots[k]!;
  const t = (x - p.x) / (q.x - p.x || 1);
  return p.at.map((v, i) => v + t * (q.at[i]! - v)) as [number, number, number, number];
}

/**
 * Anything starting on or in the form moved out along its normal to `CLEARANCE`. A few
 * times over: in a corner (the crotch) one step along the normal falls short.
 */
function clearOf(form: Form, start: Float64Array): void {
  for (let v = 0; v < start.length / 3; v += 1) clearVertex(form, start, v);
}

function clearVertex(form: Form, start: Float64Array, v: number): void {
  for (let pass = 0; pass < 20; pass += 1) {
    const p = { x: start[3 * v]!, y: start[3 * v + 1]!, z: start[3 * v + 2]! };
    if (form.distance(p) >= CLEARANCE) break;
    const { distance, normal } = form.closest(p);
    if (distance >= CLEARANCE) break;
    const by = CLEARANCE - distance;
    start.set([p.x + by * normal.x, p.y + by * normal.y, p.z + by * normal.z], 3 * v);
  }
}

// A sleeve can travel right through the coat before the next contact
// search. During sewing keep the two panels on opposite sides of the
// scye, leaving the stitch line itself free to close. Coordinates in metres.
function sleeveDivider(mesh: DrapeMesh, start: Float64Array, nape: number, stayed: boolean) {
  const panels = mesh.panels.map(unmirrored);
  if (!panels.includes('topsleeve') || !(panels.includes('forepart') || panels.includes('front'))) return;
  const body = new Set(mesh.seams.filter(s => s.join === 'armhole').map(s => unmirrored(s.a)));
  const sleeve = panels.map(p => p === 'topsleeve' || p === 'undersleeve');
  const stitched = new Set<number>();
  const centres = new Map<number, { sum: number; count: number }>();
  for (const seam of mesh.seams) {
    if (seam.join !== 'armhole') continue;
    for (const pair of seam.pairs) for (const v of pair) {
      if (stitched.has(v)) continue;
      stitched.add(v);
      if (sleeve[mesh.panelOf[v]!]) continue;
      const x = start[3 * v]!;
      const side = Math.sign(x);
      const centre = centres.get(side) ?? { sum: 0, count: 0 };
      centre.sum += x;
      centre.count++;
      centres.set(side, centre);
    }
  }
  if (!centres.size) return;
  const limit = new Float32Array(mesh.panelOf.length);
  const direction = new Int8Array(limit.length);
  for (let v = 0; v < limit.length; v++) {
    const i = mesh.panelOf[v]!;
    const x = start[3 * v]!, down = nape - start[3 * v + 1]!;
    if (stitched.has(v) || down < 3 || down > 16 || Math.abs(x) < 4) continue;
    if (!sleeve[i] && !body.has(panels[i]!)) continue;
    const centre = centres.get(Math.sign(x));
    if (!centre) continue;
    const sign = Math.sign(x) * (sleeve[i] ? 1 : -1);
    direction[v] = sign;
    limit[v] = (centre.sum / centre.count + sign * (stayed ? 0.2 : 0.08)) * IN;
  }
  return { limit, direction };
}

/**
 * The wide starting cylinder clears the arms, but its front is much too
 * far out to serve as a pin target. Baste at the depth of the chest at
 * the same height, without fixing the cloth laterally.
 * Allowances and extent of this temporary support are estimates in inches.
 */
export function torsoSupport(mesh: DrapeMesh, form: Form, start: Float64Array, stayed = false) {
  const depth = new Float32Array(mesh.panelOf.length).fill(NaN);
  const { waist, nape } = form.levels;
  for (let v = 0; v < depth.length; v++) {
    const panel = unmirrored(mesh.panels[mesh.panelOf[v]!]!);
    if (!isCoatFront(panel)) continue;
    const x = start[3 * v]!, y = start[3 * v + 1]!, z = start[3 * v + 2]!;
    if (Math.abs(x) > 4.5 || y < waist.y - 3 || y > nape.y - 1) continue;
    // March from the clear wrap towards the body. Leave a pin alone
    // if its ray misses the form above the shoulder.
    for (let i = 0; i < 6; i += 0.04) {
      const target = z - i;
      if (form.distance({ x, y, z: target }) >= 0.14) continue;
      depth[v] = target * IN;
      break;
    }
  }
  // Baste the loose long edge underneath while the body seams close.
  // Match by height and distance in from the back's edge. These guides
  // are released with the dressing pins, unlike the diagonal stitches.
  const ventBasting: [number, number, number, number, number][] = [];
  for (const { edge, underlap } of mesh.vents ?? []) {
    const [tack, top, bottom, foot] = underlap as [number, number, number, number];
    const centre = unmirrored(mesh.panels[mesh.panelOf[tack]!]!) === 'back';
    const back = mesh.panelOf[edge[0]!]!;
    // A back cut whole carries both vents, so there the skirt says which side this is.
    const sign = mesh.panels[back]!.endsWith(' mirrored') || mesh.panels[mesh.panelOf[tack]!]!.endsWith(' mirrored') ? -1 : 1;
    const x = (v: number) => mesh.rest[2 * v]!;
    const y = (v: number) => mesh.rest[2 * v + 1]!;
    // A drafted lap opens from nothing at the tack. One cut on keeps its width.
    const width = (level: number) => (x(foot) - x(bottom)) * (top === tack ? (y(tack) - level) / (y(tack) - y(foot)) : 1);
    const vertices = (panel: number) => Array.from(mesh.panelOf.keys()).filter(v => mesh.panelOf[v] === panel);
    const nearest = (vs: number[], across: number, level: number) => {
      const error = (i: number) => (x(i) - across) ** 2 + (y(i) - level) ** 2;
      return vs.reduce((p, q) => error(p) < error(q) ? p : q);
    };
    // Compensate for the distance from the sewing point to its nearest
    // mesh vertex. Pulling those vertices together puckers the margins.
    const baste = (a: number, b: number, dx: number, dy: number) => {
      const along = dx * IN * Math.SQRT1_2;
      const clearance = 0.005;
      ventBasting.push([a, b, sign * clearance + along, dy * IN, sign * along - clearance]);
    };
    const inner = vertices(mesh.panelOf[tack]!);
    if (centre) {
      // Keep the vent under both narrow tails while the waist draws in.
      // Guide only the centre line. The inlay and the folded pleat
      // need to be free to settle independently under the cover.
      // A tail cut on past the centre (`ventHook`) lies that far over it.
      for (const v of edge.slice(1)) {
        const across = x(tack) + x(v) - x(edge[0]!);
        const target = nearest(inner, across, y(v));
        ventBasting.push([v, target, (across - x(target)) * IN, (y(v) - y(target)) * IN, -0.005]);
      }
      continue;
    }
    const outer = vertices(back);
    // Guide the whole overlap. On a wide vent the mesh has interior
    // rows that can pass through the back even with both margins held.
    // The long underlap edge follows the skirt. A straight tack-to-foot
    // chord misses interior vertices where that edge bows outwards.
    // Foreparts walked from hem to scye number the underlap in reverse.
    // Follow the long edge towards the foot, never the short head to the tack.
    const step = Math.sign(bottom - top);
    const foldAt = (level: number) => {
      let j = top + step;
      while (j !== bottom && y(j) > level) j += step;
      const prev = j - step;
      const dy = y(j) - y(prev);
      return x(prev) + (x(j) - x(prev)) * (level - y(prev)) / (dy || 1) + width(level);
    };
    for (const v of inner) {
      const fraction = (y(tack) - y(v)) / (y(tack) - y(foot));
      const inset = foldAt(y(v)) - x(v);
      const margin = (v - top) * step > 0 && (bottom - v) * step >= 0;
      // Include the triangle above the opening, skipping the diagonal
      // itself because its vertices already have permanent stitches.
      const sewnHead = (v - tack) * step >= 0 && (top - v) * step >= 0;
      if (!margin && (y(v) >= y(top) || sewnHead || fraction >= 1 || inset / width(y(v)) <= 0 || inset / width(y(v)) >= 1)) continue;
      const level = y(edge[0]!) + fraction * (y(edge.at(-1)!) - y(edge[0]!));
      let j = 1;
      while (j < edge.length - 1 && y(edge[j]!) > level) j++;
      const a = edge[j - 1]!, b = edge[j]!;
      const across = x(a) + (x(b) - x(a)) * (level - y(a)) / (y(b) - y(a) || 1) - (margin ? width(y(v)) : inset);
      const target = nearest(outer, across, level);
      baste(target, v, x(target) - across, y(target) - level);
    }
    // Also baste the opposite margin, or the free back can tuck
    // inside between the tack and the first cloth contacts.
    for (const v of edge.slice(1)) {
      const t = (y(v) - y(edge[0]!)) / (y(edge.at(-1)!) - y(edge[0]!));
      const level = y(tack) + t * (y(foot) - y(tack));
      const across = foldAt(level);
      const target = nearest(inner, across, level);
      baste(v, target, across - x(target), level - y(target));
    }
  }
  const ventTacks = mesh.seams.filter(s => s.join === 'ventTack').flatMap(s =>
    s.pairs.map(([, v]) => [v, s.a.endsWith(' mirrored') ? -1 : 1] as const));
  const divider = sleeveDivider(mesh, start, nape.y, stayed);
  return { depth, ventBasting, ventTacks, ...(divider && { divider }) };
}

/**
 * A torso garment's neck points, held where the shoulder seam meets the neck: its drafted width
 * out from the centre back, level front to back with the centre of his neck at the nape, on his
 * shoulder. The top of the shoulder there is 3 cm further back: a neck point held on it tips the
 * garment back, the back down and the front up. Hung free, a waistcoat whose fronts hold nothing
 * below (cut off above the buttons) slides back off the shoulders under the back's weight.
 * Returns the two vertices of each shoulder seam's neck end, and their targets, inches.
 */
export function neckPoints(mesh: DrapeMesh, form: Form): { vertices: number[]; targets: number[] } {
  const vertices: number[] = [];
  const targets: number[] = [];
  const z = form.levels.nape.z;
  // The cape's continuous side seam starts at the neck on the back.
  const cape = isCape(mesh);
  for (const seam of mesh.seams.filter((s) => s.join === (cape ? 'sideSeam' : 'shoulderSeam'))) {
    const [a, b] = seam.pairs.reduce((p, q) => (mesh.rest[2 * q[0] + 1]! > mesh.rest[2 * p[0] + 1]! ? q : p));
    const x = mesh.rest[2 * a]!;
    let y = form.levels.neckTop.y;
    while (y > form.levels.armpit.y && form.distance({ x, y, z }) > 0) y -= 0.01;
    vertices.push(a, b);
    targets.push(x, y + NECK_CLEAR, z, x, y + NECK_CLEAR, z);
  }
  return { vertices, targets };
}

/**
 * Each fold in pattern space: its turned side (the side with fewer stitches on it — a lapel,
 * against the body's seams; a collar's fall, against the stand sewn to the neck), the fold's
 * own vertices in order along it, and each vertex's fraction along the fold and signed
 * distance off it.
 */
export function foldSides(
  mesh: DrapeMesh,
): { side: number[]; on: number[]; along: (v: number) => number; across: (v: number) => number }[] {
  const n = mesh.rest.length / 2;
  const stitched = new Set(mesh.seams.flatMap((q) => q.pairs.flat()));
  // A crease can cross an open V. Classify both lips by their sewn
  // midpoint so turning the lapel cannot pull a dart stitch apart.
  const mate = new Map<number, number>();
  for (const dart of gorgeDarts(mesh)) for (const [a, b] of dart.pairs) {
    mate.set(a, b);
    mate.set(b, a);
  }
  const out: { side: number[]; on: number[]; along: (v: number) => number; across: (v: number) => number }[] = [];
  for (const [label, lines] of Object.entries(mesh.folds)) {
    const pi = mesh.panels.indexOf(label);
    if (pi < 0) continue;
    for (const line of lines) {
      // Where a vertex is off the line: the fraction along it and the signed distance from it,
      // to the nearest of its stretches (a stretch at either end runs on past it).
      const nearest = (v: number): [number, number] => {
        const other = mate.get(v) ?? v;
        const x = (mesh.rest[2 * v]! + mesh.rest[2 * other]!) / 2;
        const y = (mesh.rest[2 * v + 1]! + mesh.rest[2 * other + 1]!) / 2;
        let [best, at, side, run] = [Infinity, 0, 0, 0];
        const total = line.slice(1).reduce((t, q, i) => t + Math.hypot(q.x - line[i]!.x, q.y - line[i]!.y), 0);
        for (let i = 1; i < line.length; i += 1) {
          const [a, b] = [line[i - 1]!, line[i]!];
          const len = Math.hypot(b.x - a.x, b.y - a.y);
          const raw = ((x - a.x) * (b.x - a.x) + (y - a.y) * (b.y - a.y)) / (len * len);
          const t = i === 1 && raw < 0 ? raw : i === line.length - 1 && raw > 1 ? raw : Math.min(1, Math.max(0, raw));
          const d = Math.hypot(a.x + t * (b.x - a.x) - x, a.y + t * (b.y - a.y) - y);
          if (d < best - 1e-9)
            [best, at, side] = [
              d,
              (run + t * len) / total,
              Math.sign((b.x - a.x) * (y - a.y) - (b.y - a.y) * (x - a.x)),
            ];
          run += len;
        }
        return [at, side * best];
      };
      const along = (v: number) => nearest(v)[0];
      const across = (v: number) => nearest(v)[1];
      const vs = [...Array(n).keys()].filter((v) => mesh.panelOf[v] === pi);
      const count = (sign: number) => vs.filter((v) => stitched.has(v) && across(v) * sign > 1e-4).length;
      // The nape is always on the stand. A long shawl or a divided
      // gorge can put more stitched vertices on the fall than the stand.
      const nape = mesh.seams.find(s => s.a === label && s.join === 'collar' && unmirrored(s.b) === 'back')?.pairs[0]?.[0];
      const turned = nape !== undefined && Math.abs(across(nape)) > 1e-4
        ? -Math.sign(across(nape)) : count(1) <= count(-1) ? 1 : -1;
      // Resampling leaves some axis vertices a rounding error off the line.
      // They belong to both faces and must stay still during the turn.
      const side = vs.filter((v) => across(v) * turned > 1e-4);
      // The axis: the stretch of the fold, as its own vertices lie now, beside the point turned.
      const on = vs.filter((v) => Math.abs(across(v)) <= 1e-4).sort((p, q) => along(p) - along(q));
      if (side.length === 0 || on.length < 2) continue;
      out.push({ side, on, along, across });
    }
  }
  return out;
}

/** Estimated ironwork along the MTOC step collar. The short lounge
 * fall takes up about 2% along the edge. On the longer dinner collars
 * concentrate the shaping behind the shoulder, clear of the peaks.
 * The symmetric tensor is in the draft axes, reflected on the other half. */
export function shapeCollar(mesh: DrapeMesh, key: string, layer: Int8Array, take: Float32Array) {
  const lounge = key === 'mtoc-lounge-jacket';
  if (!lounge && key !== 'mtoc-dinner-jacket' && key !== 'mtoc-db-dinner-jacket' && key !== 'mtoc-evening-dress-coat') return;
  const { faces, panelOf, panels, rest, folds } = mesh;
  for (let i = 0; i < faces.length; i += 3) {
    const a = faces[i]!, b = faces[i+1]!, c = faces[i+2]!;
    // Taper to zero where the roll ends inside a triangle. A stand
    // vertex cancels a fall vertex, leaving the stand itself unshaped.
    const fall = (Math.sign(layer[a]!) + Math.sign(layer[b]!) + Math.sign(layer[c]!)) / 3;
    if (fall <= 0) continue;
    const label = panels[panelOf[a]!]!;
    const axis = folds[label]![0]!;
    const y = (rest[2*a+1]! + rest[2*b+1]! + rest[2*c+1]!) / 3;
    const fromBack = axis[0]!.y - y;
    const amount = fall * (lounge ? 1 : 2 * (1 - smooth(3.5, 4.5, fromBack)));
    take[i] = 0.006 * amount;
    take[i+1] = (label.endsWith(' mirrored') ? 1 : -1) * 0.009 * amount;
    take[i+2] = 0.015 * amount;
  }
}

/** Follow the fold from its centre-back stitch, stopping short of the
 * shoulder. Measure on the cut so changing mesh spacing preserves the run. */
function napeRoll(mesh: DrapeMesh) {
  const seam = mesh.seams.find(s => isCollarCentre(s) && s.a === 'collar');
  const next = new Map(mesh.foldEdges);
  const start = seam?.pairs.find(([a, b]) => next.has(a) && next.has(b));
  const run = (v: number) => {
    const row = [{ v, arc: 0, step: 0 }];
    let arc = 0;
    while (next.has(v)) {
      const w = next.get(v)!;
      const step = Math.hypot(mesh.rest[2*w]! - mesh.rest[2*v]!, mesh.rest[2*w+1]! - mesh.rest[2*v+1]!);
      arc += step;
      if (!(step > 0 && arc <= 2.35)) break;
      row.push({ v: w, arc, step });
      v = w;
    }
    return row;
  };
  return start && [run(start[0]), run(start[1])] as const;
}

/** Approximate the longitudinal set of a steamed, canvassed collar.
 * Matching stitches on the two halves span a chord of the shaped stand.
 * Blend the half-width with the equivalent circular radius to account
 * for the oval neck. All lengths in inches until passed to the solver. */
export function collarSet(mesh: DrapeMesh, neckline: readonly number[], nape: Form['levels']['nape'], rigidity: number, lounge = false) {
  const set: { a: number; b: number; span: number; stiffness: number; diagonal?: boolean }[] = [];
  const radius = (nape.a + nape.girth / (2 * Math.PI)) / 2;
  if (!(radius > 0 && rigidity > 0)) return set;
  const stand = new Set(neckline);
  function path(label: string) {
    const seams = mesh.seams.filter(s => s.join === 'collar' && s.a === label);
    const back = seams.find(s => unmirrored(s.b) === 'back');
    const front = seams.filter(s => isCoatFront(s.b) || s.b.includes('sleeve'));
    if (!back || !front.length) return [];
    const vertices = back.pairs.map(([v]) => v);
    // Include the sleeve horns and any runs divided by a gorge dart.
    for (const run of front) {
      if (vertices.at(-1) !== run.pairs[0]?.[0]) return [];
      vertices.push(...run.pairs.slice(1).map(([v]) => v));
    }
    return vertices.filter(v => stand.has(v));
  }
  const piece = mesh.panels.includes('upper collar') ? 'collar stand' : 'collar';
  const left = path(piece), right = path(piece + ' mirrored');
  if (left.length !== right.length) return set;
  const length = (a: number, b: number) => Math.hypot(mesh.rest[2*a]! - mesh.rest[2*b]!,
    mesh.rest[2*a+1]! - mesh.rest[2*b+1]!);
  const roll = lounge && napeRoll(mesh);
  const back: { left: number; right: number; step: number; angle: number }[] = [];
  let arc = 0;
  for (let i = 1; i < left.length; i++) {
    const a = left[i]!, b = right[i]!;
    const step = (length(a, left[i-1]!) + length(b, right[i-1]!)) / 2;
    arc += step;
    const angle = arc / radius;
    if (angle < Math.PI / 3) {
      back.push({ left: a, right: b, step, angle });
      continue;
    }
    // The lounge stand ends well before the throat. Start sharing its
    // load with the nape at 120 degrees, with a lighter pull per stitch.
    // The fitted shawl roll meets the gorge earlier. Support the last
    // stand stitches before the fold without pulling on the facing.
    const shawlEnd = mesh.shawlFacing && i === left.length - 1;
    if (shawlEnd || angle > (lounge ? 120 : mesh.shawlFacing ? 150 : 165) * Math.PI / 180) {
      // Near the throat a width constraint would close the opening.
      // Resist forward flare instead, spreading the load over the
      // opposite back neck. Only the stand participates, never the lapel.
      // Share the pull with the upper edge of the lounge stand too.
      // The estimated diagonal grows with distance from centre back.
      // Keep the last segment free to turn towards the shoulder.
      if (roll) for (let side = 0; side < 2; side++) {
        const row = roll[side]!;
        for (let j = 1; j + 1 < row.length; j++) {
          const { v, arc, step: spacing } = row[j]!;
          const span = (1.7 * nape.b + 0.04 + 0.31 * arc) * IN;
          const stiffness = 450 * step * rigidity * spacing;
          set.push({ a: side ? a : v, b: side ? v : b, span, stiffness, diagonal: true });
        }
      }
      for (const rear of back) {
        // Estimate the pressed depth at 90% of the neck diameter,
        // allowing extra length as the diagonal runs farther sideways.
        const span = (1.8 * nape.b + radius * (1 - Math.cos(rear.angle)) * 0.3) * IN;
        const stiffness = (lounge ? 450 : 900) * step * rigidity * rear.step;
        set.push({ a, b: rear.right, span, stiffness, diagonal: true },
          { a: rear.left, b, span, stiffness, diagonal: true });
      }
      continue;
    }
    // Estimated restoring stiffness per inch of supported seam.
    set.push({ a, b, span: 2 * radius * Math.sin(angle) * IN, stiffness: 500 * step * rigidity });
  }
  return set;
}

/** Effective widths in metres include canvas reinforcement. The back
 * seam can flex more than the front. The folded edge has two plies. */
export function loungeStandStrips(mesh: DrapeMesh, neckline: readonly number[], rigidity: number) {
  const strips: { vertices: number[]; width: number; fold: boolean }[] = [];
  if (!(rigidity > 0)) return strips;
  const stand = new Set(neckline);
  for (const s of mesh.seams) {
    if (s.join !== 'collar' || unmirrored(s.a) !== 'collar') continue;
    const back = unmirrored(s.b) === 'back';
    if (!back && !isCoatFront(s.b)) continue;
    const vertices: number[] = [];
    for (const [v] of s.pairs) {
      if (!stand.has(v)) break;
      vertices.push(v);
    }
    if (vertices.length >= 3) strips.push({ vertices, width: (back ? 38.1 : 76.2) * rigidity, fold: false });
  }
  for (const row of napeRoll(mesh) ?? []) {
    if (row.length >= 3) strips.push({ vertices: row.map(p => p.v), width: 100 * rigidity, fold: true });
  }
  return strips;
}

/** Front order from the dressing wrap. Turned lapels sit over their own
 * forepart, with the whole underlap beneath the other front. */
export function jacketLayers(mesh: DrapeMesh, lounge = false, collarUp = false, paddedCollar = true): {
  neckline?: number[];
  collarOverShoulders?: boolean;
  collarShoulders?: number[];
  collarLayer?: Int8Array;
  frontLayer?: Uint8Array;
  faced?: Uint8Array;
  paddedShape?: Float64Array;
  rollAngle?: Float32Array;
  freeRoll?: Uint8Array;
} {
  const folds = foldSides(mesh);
  const layers = new Uint8Array(mesh.panelOf.length);
  // A front closed to the neck has no lapel, and laps like any other.
  const lapped = isCape(mesh) ? 'front' : 'forepart';
  mesh.panelOf.forEach((panel, v) => {
    const label = mesh.panels[panel];
    if (label === lapped) layers[v] = 3;
    if (label === `${lapped} mirrored`) layers[v] = 1;
  });
  const collarLayer = new Int8Array(layers.length);
  if (mesh.panels.includes('upper collar')) {
    mesh.panelOf.forEach((panel, v) => {
      if (unmirrored(mesh.panels[panel]!) === 'collar stand') collarLayer[v] = -1;
    });
  }
  const faced = new Uint8Array(layers.length);
  const paddedShape = new Float64Array(3 * layers.length);
  const rollAngle = new Float32Array(layers.length);
  const freeRoll = new Uint8Array(layers.length);
  for (const { on, side, across, along } of folds) {
    const panel = mesh.panelOf[on[0]!]!;
    const label = mesh.panels[panel]!;
    if (!/collar/.test(label)) {
      const base = label.endsWith(' mirrored') ? 1 : 3;
      mesh.panelOf.forEach((p, i) => {
        if (p === panel) layers[i] = base;
      });
      for (const v of side) layers[v] = base + 1;
      for (const v of [...side, ...on]) rollAngle[v] = Math.PI - lapelOpening(along(v));
      for (const v of on) if (along(v) < ROLL_END) freeRoll[v] = 1;
    } else {
      // Only a collar joined at centre back has a known outward direction at the nape.
      const centre = mesh.seams.find(s => isCollarCentre(s) && (s.a === label || s.b === label));
      // The gorge is also near the centre plane in the dressed pose.
      // Only the back neck can use the fixed rearward contact direction.
      const back = centre?.pairs.map(pair => pair[centre.a === label ? 0 : 1]);
      mesh.panelOf.forEach((p, i) => {
        if (p !== panel) return;
        const nape = back?.some(v => Math.hypot(mesh.rest[2*i]! - mesh.rest[2*v]!,
          mesh.rest[2*i+1]! - mesh.rest[2*v+1]!) < 3);
        collarLayer[i] = nape ? -2 : -1;
      });
      for (const v of on) collarLayer[v] = 0;
      for (const v of side) collarLayer[v] = -collarLayer[v]!;
    }
    // After turning, negative local Z points towards the coat on both
    // mirrored pieces. Curve the fall across the roll, leaving the stand
    // and the roll hinge itself alone. Only rest dihedrals use this arc.
    const curvature = label.includes('collar') ? (paddedCollar ? COLLAR_CURVATURE : 0) : FACING_CURVATURE;
    const axis = mesh.folds[label]![0]!;
    const dx = axis.at(-1)!.x - axis[0]!.x, dy = axis.at(-1)!.y - axis[0]!.y;
    const length = Math.hypot(dx, dy);
    for (const v of [...on, ...side]) {
      faced[v] = 1;
      const distance = across(v);
      const angle = curvature * distance;
      const delta = curvature ? Math.sin(angle) / curvature - distance : 0;
      paddedShape.set([
        mesh.rest[2 * v]! - dy / length * delta,
        mesh.rest[2 * v + 1]! + dx / length * delta,
        curvature ? (Math.cos(angle) - 1) / curvature : 0,
      ], 3 * v);
    }
  }
  // Carry the fastening order across the waist. Only the front few
  // inches of a cutaway face forwards. Leave the tails free to swing.
  const corner = skirtOverlap(mesh)?.corner;
  if (corner) {
    const u = (v: number) => Math.abs(mesh.rest[2 * v]!);
    const front = mesh.panels.indexOf('skirt'), under = mesh.panels.indexOf('skirt mirrored');
    mesh.panelOf.forEach((panel, v) => {
      if (panel !== front && panel !== under) return;
      if (u(corner[1]) - u(v) < 4) layers[v] = panel === front ? 3 : 1;
    });
  }
  if (!folds.length) return layers.some(Boolean) ? { frontLayer: layers } : {};
  // With the fronts unfolded, retain the facing masks and front overlap
  // order, but omit the rolled rest shape and fall-on-stand contact.
  // cutFacings uses rollAngle to identify the facing even when unpressed.
  if (collarUp) return { frontLayer: layers, faced, rollAngle };
  const collarShoulders = collarLayer.includes(2)
    ? mesh.seams.flatMap(s => {
        if (s.join === 'shoulderSeam') return s.pairs.flat();
        if (!isCape(mesh) || s.join !== 'sideSeam') return [];
        // Diagram 66 continues straight into the side. Only the shoulder
        // section can meet the fall, which is 3¼ inches deep.
        const neck = s.pairs[0]![0];
        return s.pairs.filter(([v]) => Math.hypot(mesh.rest[2*v]! - mesh.rest[2*neck]!,
          mesh.rest[2*v+1]! - mesh.rest[2*neck+1]!) <= 4.5).flat();
      })
    : undefined;
  // Smooth both lips together. A shoulder junction shared by adjacent
  // seam runs must receive the same pressure as any other stitch.
  const neckline = new Set<number>();
  for (const seam of mesh.seams) {
    if (seam.join !== 'collar') continue;
    for (const [a, b] of seam.pairs) {
      // The same stitch run continues past the break onto the lapel.
      // Pulling that part inward traps the collar tip under the front.
      if (collarLayer[a]! >= 0 || (layers[b]! && layers[b]! % 2 === 0)) continue;
      neckline.add(a);
      neckline.add(b);
    }
  }
  return { frontLayer: layers, collarLayer, faced, paddedShape, rollAngle, freeRoll,
    ...(neckline.size && { neckline: [...neckline].sort((a, b) => a - b) }),
    ...(collarShoulders && { collarShoulders, collarOverShoulders: true }) };
}

/** Turn down the separate shirt collar after sewing. Positions are in metres. */
export function liftShirtCollar(mesh: DrapeMesh, form: Form, p: Float32Array) {
  // Lift the free edge over the newly sewn shoulders. The first
  // turn already set the sleeve hinges, so only the pose changes.
  const z0 = form.levels.nape.z * IN;
  const roll = mesh.seams.filter((s) => s.join === 'collarStand').flatMap((s) => s.pairs.map(([, b]) => b));
  for (let v = 0; v < mesh.panelOf.length; v++) {
    if (unmirrored(mesh.panels[mesh.panelOf[v]!]!) !== 'collar') continue;
    const drop = Math.min(
      ...roll.map((r) =>
        Math.hypot(mesh.rest[2 * v]! - mesh.rest[2 * r]!, mesh.rest[2 * v + 1]! - mesh.rest[2 * r + 1]!),
      ),
    );
    const x = p[3 * v]!,
      z = p[3 * v + 2]! - z0;
    const push = Math.min(1, drop / 1.3) * IN;
    p[3 * v] = x + (push * x) / Math.hypot(x, z);
    p[3 * v + 1] = p[3 * v + 1]! + push * 0.65;
    p[3 * v + 2] = z0 + z + (push * z) / Math.hypot(x, z);
  }
}

/** Only the mouth is pressed flat. Fade the press into the free sleeve
 * instead of forcing a closed return to end in a single triangle. */
export function sleevePress(mesh: DrapeMesh) {
  const press = new Float32Array(mesh.panelOf.length);
  for (const [a, b] of mesh.foldEdges) {
    for (const v of [a, b]) {
      const folds = mesh.pleats[mesh.panels[mesh.panelOf[v]!]!];
      if (!folds) continue;
      for (const { ridge, under, depth } of folds) {
        const x = mesh.rest[2 * v]!;
        if (Math.min(Math.abs(x - ridge.x), Math.abs(x - (ridge.x + under.x) / 2)) > 1e-5) continue;
        const rise = (mesh.rest[2 * v + 1]! - ridge.y) / depth;
        press[v] = 1 - smooth(0.1, 1, rise);
      }
    }
  }
  return press;
}
