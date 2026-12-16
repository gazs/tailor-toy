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

import type { DrapeFamily } from './garments';
import type { DrapeMesh } from './mesh';
import type { Form } from './body';
import { PLEAT_ANGLE, smooth } from './newton';
import { CM_PER_IN } from '../units';
import { unmirrored } from '../draft/sewingPlan';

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
/** Collar turn, radians, matching its rest angle in the solver. */
const FOLD_TILT = (165 * Math.PI) / 180;
// Leave the lounge fall open while it clears the gorge. The solver
// still presses to the same final angle after this initial placement.
const LOUNGE_TURN = (145 * Math.PI) / 180;

// The plain fitting block has additional shoulder contact samples and
// reinforcement. Keep its existing turn until that setup also clears.
function useCollarContact(mesh: DrapeMesh, lounge: boolean): boolean {
  return lounge && !!mesh.vents?.length;
}

// Estimated pad stitching. At the break the lapel turns almost flat.
// At the gorge allow more room for the roll to run into the collar.
const lapelOpening = (along: number) => (6 + 18 * smooth(0, 1, along)) * Math.PI / 180;
const LAPEL_RADIUS = 8; // inches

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
  return garment.key === 'mtoc-lounge-jacket' && garment.vent === 'side';
}

/**
 * `waist` is a torso garment's waist line in the mesh's own heights (the draft's, y up,
 * inches): it starts level with the form's waist.
 */
export function dress(family: DrapeFamily, mesh: DrapeMesh, form: Form, waist?: number, localLap = false): Dressing {
  const out = family === 'trousers' ? dressTrousers(mesh, form, waist) : dressTorso(mesh, form, waist ?? 0, localLap);
  clearOf(form, out.start);
  return out;
}

function dressTrousers(mesh: DrapeMesh, form: Form, waist: number | undefined): Dressing {
  const n = mesh.rest.length / 2;
  const start = new Float64Array(3 * n);
  const pins: number[] = [];
  const pleats = mesh.pleats.topside ?? [];
  const pleatOf = new Uint8Array(n);
  const crotch = form.levels.fork.y;
  const thigh = form.thigh;
  // Front and back leg wraps: the back fuller, so it lies outside the front at the seams,
  // and each standing clear of the centre so the two legs' wraps never meet between them.
  const wrap = (out: number, r: number) => ({ cx: Math.max(thigh.x + out, r + LEG_GAP), r });
  /** The leg's centre at height y against its centre just under the crotch: across, and front to back. */
  const legAt = (y: number) => {
    const c = form.centres(Math.min(y, crotch - 0.1)).at(-1)!;
    return { dx: Math.abs(c.x) - thigh.x, z: c.z };
  };

  // Across, in the right-hand panel's own terms: a mirrored panel's rest is the right's flipped.
  const u = (v: number): number => (mesh.panels[mesh.panelOf[v]!]!.endsWith('mirrored') ? -1 : 1) * mesh.rest[2 * v]!;
  const w = (v: number): number => mesh.rest[2 * v + 1]!;
  const seam = (join: string, label: string): number[] => {
    const s = mesh.seams.find((q) => q.join === join && (q.a === label || q.b === label));
    if (s === undefined) return [];
    return s.pairs.map(([a, b]) => (mesh.panels[mesh.panelOf[a]!] === label ? a : b));
  };
  // A run of a panel's seam as u against height, to read the seam's u at any height.
  const byHeight = (vs: readonly number[]) => vs.map((v) => ({ x: w(v), at: [u(v), 0, 0] as const })).sort((p, q) => p.x - q.x);
  const centreSeam = (label: string): number[] =>
    mesh.seams.filter((q) => q.a === label && q.b === `${label} mirrored`).flatMap((q) => q.pairs.map(([p]) => p));

  // Hung by the side seam: its top at the form's waist, as the side length is measured from
  // the band's bottom at the side; or, where the draft says where its waist line is, by that.
  // The fork falls where the draft puts it, but never closer than FORK_CLEAR under the form's crotch.
  const forkV = Math.max(...seam('inseam', 'topside').map(w));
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

  for (const [pi, label] of mesh.panels.entries()) {
    if (label.startsWith('waistband')) continue;
    const base = unmirrored(label);
    const front = base === 'topside';
    const left = label.endsWith('mirrored');
    const own = front ? F : B;
    const ins = seam('inseam', base);
    const side = seam('sideSeam', base);
    const direction = u(side[side.length >> 1]!) > u(ins[ins.length >> 1]!) ? 1 : -1;
    const uCrease = creaseOf(base);
    // The two halves stand a layer apart only where they could touch: right back and left
    // front out, so neither centre seam's neighbours start on the other's.
    const off = front === left ? LAYER : 0;
    for (let v = 0; v < n; v += 1) {
      if (mesh.panelOf[v] !== pi) continue;
      const { cx, r } = LEG(w(v))[front ? 'front' : 'back'];
      const y = w(v) + lift;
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

  // The band: along its own waist, each band vertex over the waist vertex it is sewn to,
  // interpolated between stitches and raised by its height in the band.
  for (const label of ['waistband', 'waistband mirrored']) {
    const sewn = mesh.seams
      .filter((s) => s.join === 'waistband' && s.a === label)
      .flatMap((s) => s.pairs)
      .map(([b, v]) => ({ x: u(b), at: [start[3 * v]!, start[3 * v + 1]!, start[3 * v + 2]!] as const }))
      .sort((p, q) => p.x - q.x);
    if (sewn.length === 0) continue;
    const pi = mesh.panels.indexOf(label);
    for (let v = 0; v < n; v += 1) {
      if (mesh.panelOf[v] !== pi) continue;
      const q = interpolate(sewn, u(v));
      start.set([q[0], q[1] + 0.35 + w(v), q[2]], 3 * v);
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

  const lapLifts: Float64Array[] = [];

  // Start the covering back outside the extension. A centre underlap
  // crosses x=0 in the pattern and must retain its signed distance.
  const vent = mesh.vents?.[0]?.underlap[0];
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
      // The centre line: what the panel's mirror join or buttons hold to the other side.
      const pairs = mesh.seams.filter((q) => q.a === base && q.b === `${base} mirrored`).flatMap((q) => q.pairs);
      const line = pairs.map(([p]) => p);
      const side = mesh.seams.filter((q) => q.join === 'sideSeam' && (q.a === base || q.b === base)).flatMap((q) => q.pairs.map(([p, r]) => (q.a === base ? p : r)));
      // A shirt yoke continues the back's wrap above the horizontal seam.
      if (base === 'yoke') side.push(...mesh.seams.filter(s => s.join === 'yoke' && s.b === base).flatMap(s => s.pairs.map(pair => pair[1])));
      if (line.length === 0 || side.length === 0) {
        orphans.push(pi);
        continue;
      }
      // At each height: a centre back drafted as an S is on the figure's centre all the way down.
      // A double-breasted button and eye straddle the centre. Wrap both
      // fronts about their midpoint and pin each panel's own fastening.
      const along = pairs.map(([v, r]) => ({ x: w(v), at: [(u(v) + u(r)) / 2, 0, 0] as const })).sort((p, q) => p.x - q.x);
      const uCentre = (v: number): number => interpolate(along, w(v))[0];
      const toward = Math.sign(mean(side) - mean(line));
      const front = base !== 'back' && base !== 'yoke';
      // Both lounge fronts start on the same ellipse, clear of the back.
      // Split the separation equally about the original mean radius.
      const coverFront = front && !left;
      const lap = localLap && base === 'forepart';
      const out = lap ? 3 / 16 : !front ? 0 : coverFront ? 0.25 : 0.125;
      if (lap) lapLifts[pi] ??= frontOverlap(mesh, pi, v => (u(v) - uCentre(v)) * toward);
      const lapLift = lapLifts[pi];
      const ring = ellipseArc(a + TORSO_EASE + out + extra, b + TORSO_EASE + out + extra);
      const pinned = new Set(pairs.map(([v, r]) => left ? r : v));
      for (let v = 0; v < n; v += 1) {
        if (mesh.panelOf[v] !== pi) continue;
        // Arc length from the centre line toward the side; past the centre (the lap), negative.
        const across = centreVent && base === 'back' ? (left ? -1 : 1) * mesh.rest[2 * v]! : u(v);
        const distance = (across - uCentre(v)) * toward;
        const [x, z] = ring(distance);
        const cover = vent !== undefined && base === 'back' && (!centreVent || !left);
        const height = cover ? Math.min(1, Math.max(0, (w(vent!) + 2 - w(v)) / 2)) : 0;
        const offset = height * (centreVent ? 0.15 : 0.4) / Math.hypot(x, z);
        const depth = (lapLift?.[v] ?? 0) * (left ? -0.5 : 0.5);
        start.set([(left ? -x : x) * (1 + offset), w(v) + lift, c.z + (front ? z : -z) * (1 + offset) + depth], 3 * v);
        if (pinned.has(v)) pins.push(v);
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
        const r = (interpolate(A!, w(v))[2] + interpolate(B!, w(v))[2]) / 2;
        const th = (ta + tb) / 2 + (sign * (u(v) - mid)) / r;
        start.set([r * Math.sin(th), w(v) + lift, c.z + r * Math.cos(th)], 3 * v);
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
    for (const v of vs) {
      const up = (rx(v) - rx(cb)) * upDir.x + (ry(v) - ry(cb)) * upDir.y;
      // Round an upright ring, then the whole ring tipped back about its centre back.
      const phi = alongOf(v) / radius;
      const forward = radius * (1 - Math.cos(phi));
      const [cos, sin] = [Math.cos(COLLAR_LEAN), Math.sin(COLLAR_LEAN)];
      start.set([side * radius * Math.sin(phi), start[3 * back + 1]! + up * cos + forward * sin, start[3 * back + 2]! - up * sin + forward * cos], 3 * v);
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
    for (let v = 0; v < n; v += 1) if (!mesh.panels[mesh.panelOf[v]!]!.includes('sleeve')) out = Math.max(out, Math.abs(start[3 * v]!));
    // The biceps line: the top of the forearm seam, on the upper half.
    const upperLabel = upper ? label : partner;
    const biceps = Math.max(...seamVertices('forearmSeam', upperLabel).map(w));
    const heights = [...seamVertices('forearmSeam', label), ...seamVertices('hindarmSeam', label)].map(w);
    const r = (Math.max(...heights.map((y) => widths(y)[0] + widths(y)[1])) + SLEEVE_GAP) / (2 * Math.PI);
    const centre = side * (out + r + SLEEVE_CLEAR);
    const [mine, theirs] = widths(biceps);
    const wu = upper ? mine : theirs;
    // Round from the forearm corner, toward the hindarm: the upper over the top, the under beneath.
    const [x0, toward] = [fore(biceps), Math.sign(hind(biceps) - fore(biceps)) || 1];
    for (const v of vs) {
      const y = w(v);
      const along = (mesh.rest[2 * v]! - x0) * toward;
      const phi = wu / (2 * r) + (upper ? -along : along) / r;
      const ru = upper ? r : r - SLEEVE_UNDER;
      start.set([centre + side * ru * Math.cos(phi), bottom + (y - biceps), zc + ru * Math.sin(phi)], 3 * v);
    }
  }
}

/**
 * Turn each lapel and collar out from the body about its roll line in `P`
 * (x,y,z per vertex, inches): the side with fewer stitches on it (a lapel, against the body's
 * seams; a collar's fall, against the stand sewn to the neck). A tailor's order: the garment
 * is made up, then the lapel and collar turned.
 */
export function turnFolds(mesh: DrapeMesh, form: Form, P: Float64Array, lounge = false): void {
  const n = mesh.rest.length / 2;
  const c = form.levels.chest;
  const turnedAll = new Set<number>();
  for (const { side, on, along, across } of foldSides(mesh)) {
    const pos = (v: number): [number, number, number] => [P[3 * v]!, P[3 * v + 1]!, P[3 * v + 2]!];
    const turn = (v: number, angle: number): [number, number, number] => {
      let j = 1;
      while (j < on.length - 1 && along(on[j]!) < along(v)) j += 1;
      // Estimate the local roll direction over several stitches. A tiny kink
      // between adjacent stitches otherwise swings the lapel tip by inches.
      const p0 = pos(on[Math.max(0, j - 3)]!);
      const k = pos(on[Math.min(on.length - 1, j + 2)]!).map((x, i) => x - p0[i]!);
      const kl = Math.hypot(...k);
      const [kx, ky, kz] = k.map((x) => x / kl) as [number, number, number];
      const [x, y, z] = [0, 1, 2].map((i) => P[3 * v + i]! - p0[i]!) as [number, number, number];
      const [c, sn] = [Math.cos(angle), Math.sin(angle)];
      const dot = kx * x + ky * y + kz * z;
      const [cx, cy, cz] = [ky * z - kz * y, kz * x - kx * z, kx * y - ky * x];
      return [0, 1, 2].map((i) => p0[i]! + [x, y, z][i]! * c + [cx, cy, cz][i]! * sn + [kx, ky, kz][i]! * dot * (1 - c)) as [number, number, number];
    };
    // Outward: the way the farthest point's distance from the body's centre grows.
    const far = side.reduce((p, q) => (Math.abs(across(q)) > Math.abs(across(p)) ? q : p));
    const radius = ([x, , z]: readonly number[]) => Math.hypot(x!, z! - c.z);
    const sign = radius(turn(far, 0.1)) > radius(turn(far, -0.1)) ? 1 : -1;
    const label = mesh.panels[mesh.panelOf[far]!]!;
    const collar = label.includes('collar');
    // The two halves share a horizontal tangent at centre back. Turning
    // about separate sloping axes pulls the sewn ends apart before the
    // solver can settle the roll. Blend to the common axis round the nape.
    const cb = collar && mesh.seams.find((s) => s.join === 'centreBackSeam' && (s.a === label || s.b === label));
    const nape = cb ? on.find((v) => cb.pairs.some((pair) => pair.includes(v))) : undefined;
    // A rigid flip of the wrapped front bows the tip away from the chest.
    // Compensate for the reversed curvature as the lapel is first laid.
    // Only this starting rotation includes the extra 0.14 radians per inch.
    const gorgeTurn = useCollarContact(mesh, lounge) ? LOUNGE_TURN : FOLD_TILT;
    const turned3 = side.map((v) => {
      const angle = !collar ? Math.PI - lapelOpening(along(v)) + 0.14 * Math.abs(across(v))
        : gorgeTurn;
      const q = turn(v, sign * angle);
      if (nape !== undefined) {
        const [x, y, z] = pos(v);
        const [cx, cy, cz] = pos(nape);
        const w = 1 - smooth(0, 3, Math.hypot(x - cx, z - cz));
        const sn = Math.sin(angle), cs = Math.cos(angle);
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
    return { ...p, d: form.distance(p) };
  });
  for (const v of turnedAll) {
    const p = { x: P[3 * v]!, y: P[3 * v + 1]!, z: P[3 * v + 2]! };
    let floor = -Infinity;
    for (const q of under) if (Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z) < TURN_REACH) floor = Math.max(floor, q.d);
    const { distance, normal } = form.closest(p);
    const lift = floor + TURN_CLEAR - distance;
    if (lift > 0) P.set([p.x + lift * normal.x, p.y + lift * normal.y, p.z + lift * normal.z], 3 * v);
  }
  if (lounge) layCollarFall(mesh, P, turnedAll);
}

// The smoothed axis can turn the fall through its own stand near the
// gorge. Newton reads each hinge's press direction from this pose, so
// separate the first row before it measures those angles.
export function layCollarFall(mesh: DrapeMesh, P: Float64Array, turned: ReadonlySet<number>): void {
  const panels = new Set<number>();
  for (const seam of mesh.seams) {
    if (seam.join !== 'centreBackSeam' || seam.a !== 'collar') continue;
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
    // Initial clearance in inches, released as soon as the roll settles.
    const lift = 0.08 - height;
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
  for (let v = 0; v < start.length / 3; v += 1) {
    for (let pass = 0; pass < 20; pass += 1) {
      const p = { x: start[3 * v]!, y: start[3 * v + 1]!, z: start[3 * v + 2]! };
      const { distance, normal } = form.closest(p);
      if (distance >= CLEARANCE) break;
      const by = CLEARANCE - distance;
      start.set([p.x + by * normal.x, p.y + by * normal.y, p.z + by * normal.z], 3 * v);
    }
  }
}

// A sleeve can travel right through the coat before the next contact
// search. During sewing keep the two panels on opposite sides of the
// scye, leaving the stitch line itself free to close. Coordinates in metres.
function sleeveDivider(mesh: DrapeMesh, start: Float64Array, nape: number) {
  const panels = mesh.panels.map(unmirrored);
  if (!panels.includes('topsleeve') || !panels.includes('forepart')) return;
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
    if (!sleeve[i] && panels[i] !== 'back' && panels[i] !== 'forepart') continue;
    const centre = centres.get(Math.sign(x));
    if (!centre) continue;
    const sign = Math.sign(x) * (sleeve[i] ? 1 : -1);
    direction[v] = sign;
    limit[v] = (centre.sum / centre.count + sign * 0.08) * IN;
  }
  return { limit, direction };
}

/**
 * The wide starting cylinder clears the arms, but its front and back
 * are much too far out to serve as pin targets. Baste at the depth of
 * the torso at the same height, without fixing the cloth laterally.
 * The back bridges the hollow between the blades. Leave less room at
 * the chest, where the fronts are smoothed down as the lapels turn.
 * Allowances and extent of this temporary support are estimates in inches.
 */
export function torsoSupport(mesh: DrapeMesh, form: Form, start: Float64Array) {
  const depth = new Float32Array(mesh.panelOf.length).fill(NaN);
  const chest = new Float32Array(depth.length).fill(NaN);
  const { waist, nape } = form.levels;
  for (let v = 0; v < depth.length; v++) {
    const panel = unmirrored(mesh.panels[mesh.panelOf[v]!]!);
    const back = panel === 'back';
    if (!back && panel !== 'front' && panel !== 'forepart') continue;
    const x = start[3 * v]!, y = start[3 * v + 1]!, z = start[3 * v + 2]!;
    if (Math.abs(x) > 4.5 || y < waist.y - 3 || y > nape.y - 1) continue;
    const ease = back ? 0.78 : 0.14;
    const sign = back ? -1 : 1;
    // March from the clear wrap towards the body. Leave a pin alone
    // if its ray misses the form above the shoulder.
    for (let i = 0; i < 6; i += 0.04) {
      const target = z - sign * i;
      if (form.distance({ x, y, z: target }) >= ease) continue;
      depth[v] = target * IN;
      if (!back) chest[v] = depth[v]!;
      break;
    }
  }
  // Baste the loose long edge underneath while the body seams close.
  // Match by height and distance in from the back's edge. These guides
  // are released with the dressing pins, unlike the diagonal stitches.
  const ventBasting: [number, number, number, number, number][] = [];
  for (const { edge, underlap } of mesh.vents ?? []) {
    const [tack, top, bottom, foot] = underlap as [number, number, number, number];
    if (unmirrored(mesh.panels[mesh.panelOf[tack]!]!) === 'back') continue;
    const back = mesh.panelOf[edge[0]!]!;
    const sign = mesh.panels[back]!.endsWith(' mirrored') ? -1 : 1;
    const x = (v: number) => mesh.rest[2 * v]!;
    const y = (v: number) => mesh.rest[2 * v + 1]!;
    const width = x(foot) - x(bottom);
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
    const outer = vertices(back);
    const inner = vertices(mesh.panelOf[tack]!);
    // Guide the whole overlap. On a wide vent the mesh has interior
    // rows that can pass through the back even with both margins held.
    // The long underlap edge follows the skirt. A straight tack-to-foot
    // chord misses interior vertices where that edge bows outwards.
    const foldAt = (level: number) => {
      let j = top + 1;
      while (j < bottom && y(j) > level) j++;
      const dy = y(j) - y(j - 1);
      return x(j - 1) + (x(j) - x(j - 1)) * (level - y(j - 1)) / (dy || 1) + width;
    };
    for (const v of inner) {
      const fraction = (y(tack) - y(v)) / (y(tack) - y(foot));
      const inset = foldAt(y(v)) - x(v);
      const margin = v > top && v <= bottom;
      // Include the triangle above the opening, skipping the diagonal
      // itself because its vertices already have permanent stitches.
      const sewnHead = v >= tack && v <= top;
      if (!margin && (y(v) >= y(top) || sewnHead || fraction >= 1 || inset / width <= 0 || inset / width >= 1)) continue;
      const level = y(edge[0]!) + fraction * (y(edge.at(-1)!) - y(edge[0]!));
      let j = 1;
      while (j < edge.length - 1 && y(edge[j]!) > level) j++;
      const a = edge[j - 1]!, b = edge[j]!;
      const across = x(a) + (x(b) - x(a)) * (level - y(a)) / (y(b) - y(a) || 1) - (margin ? width : inset);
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
  const divider = sleeveDivider(mesh, start, nape.y);
  return { depth, chest, ventBasting, ventTacks, ...(divider && { divider }) };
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
  for (const seam of mesh.seams.filter((s) => s.join === 'shoulderSeam')) {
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
  const out: { side: number[]; on: number[]; along: (v: number) => number; across: (v: number) => number }[] = [];
  for (const [label, lines] of Object.entries(mesh.folds)) {
    const pi = mesh.panels.indexOf(label);
    if (pi < 0) continue;
    for (const line of lines) {
      // Where a vertex is off the line: the fraction along it and the signed distance from it,
      // to the nearest of its stretches (a stretch at either end runs on past it).
      const nearest = (v: number): [number, number] => {
        const [x, y] = [mesh.rest[2 * v]!, mesh.rest[2 * v + 1]!];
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
      const turned = count(1) <= count(-1) ? 1 : -1;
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

/** Front order from the dressing wrap. Turned lapels sit over their own
 * forepart, with the whole underlap beneath the other front. */
export function jacketLayers(mesh: DrapeMesh, lounge = false, collarUp = false): {
  collarShoulders?: number[];
  collarLayer?: Int8Array;
  frontLayer?: Uint8Array;
  faced?: Uint8Array;
  lapelShape?: Float64Array;
  rollAngle?: Float32Array;
} {
  const folds = foldSides(mesh);
  if (!folds.length) return {};
  const layers = new Uint8Array(mesh.panelOf.length);
  const collarLayer = new Int8Array(layers.length);
  const faced = new Uint8Array(layers.length);
  const lapelShape = new Float64Array(3 * layers.length);
  const rollAngle = new Float32Array(layers.length);
  for (const { on, side, across, along } of folds) {
    const panel = mesh.panelOf[on[0]!]!;
    const label = mesh.panels[panel]!;
    if (!/collar/.test(label)) {
      const base = label.endsWith(' mirrored') ? 1 : 3;
      mesh.panelOf.forEach((p, i) => {
        if (p === panel) layers[i] = base;
      });
      for (const v of side) layers[v] = base + 1;
      for (const v of [...side, ...on]) {
        const d = Math.abs(across(v));
        const opening = lapelOpening(along(v));
        rollAngle[v] = Math.PI - opening;
        // A reference surface for bending only. Its slope starts at zero
        // and takes up the opening over roughly the first inch, then
        // follows the chest. Both mirrored patterns are wound alike.
        const drop = opening * (d + Math.expm1(-d)) + (d * d) / (2 * LAPEL_RADIUS);
        lapelShape.set([mesh.rest[2 * v]!, mesh.rest[2 * v + 1]!, -drop], 3 * v);
      }
    } else {
      // Only a collar joined at centre back has a known outward direction at the nape.
      const centre = mesh.seams.find(s => s.join === 'centreBackSeam' && (s.a === label || s.b === label));
      const layer = centre ? 2 : 1;
      mesh.panelOf.forEach((p, i) => {
        if (p === panel) collarLayer[i] = -layer;
      });
      for (const v of on) collarLayer[v] = 0;
      for (const v of side) collarLayer[v] = layer;
    }
    for (const v of [...on, ...side]) faced[v] = 1;
  }
  // With the fronts unfolded, retain the facing masks and front overlap
  // order, but omit the rolled rest shape and fall-on-stand contact.
  // cutFacings uses rollAngle to identify the facing even when unpressed.
  if (collarUp) return { frontLayer: layers, faced, rollAngle };
  const collarShoulders = useCollarContact(mesh, lounge) && collarLayer.includes(2)
    ? mesh.seams.filter(s => s.join === 'shoulderSeam').flatMap(s => s.pairs.flat())
    : undefined;
  return { frontLayer: layers, collarLayer, faced, lapelShape, rollAngle, ...(collarShoulders && { collarShoulders }) };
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
