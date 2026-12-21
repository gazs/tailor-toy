// Whife, A First Course, pp. 91–93, sections A–C. Standard (50/50)
// forearm and the dropped pitch A. Rotate the plate so the cuff is down.
import { edgeLength, runPointAtLength } from '../../geom/arclen';
import type { Path, Point, Segment } from '../../geom/types';
import { reverseRun } from '../../geom/path';
import { dist, lerp } from '../../geom/vec';
import { FINISHED_EDGE, type AllowedRing } from '../allowances';
import { deriveJacket, JACKET_SEAM_ALLOWANCE as seam, type JacketMeasures } from '../jacketMeasures';
import { flipRing } from '../pieces';
import type { FcJacketPoints } from './loungeJacket';

function pitch(edge: Path, y: number) {
  let lo = 0, hi = edgeLength(edge);
  for (let i = 0; i < 32; i++) {
    const s = (lo + hi) / 2;
    if (runPointAtLength(edge.start, edge.segments, s).y > y) lo = s;
    else hi = s;
  }
  return { at: runPointAtLength(edge.start, edge.segments, hi), length: hi };
}

export function draftFcSleeve(m: JacketMeasures, p: FcJacketPoints, edges: Readonly<Record<string, Path>>) {
  const back = edges['back scye']!, front = edges['front scye']!;
  const P = pitch(back, p['12'].y - 2.5);
  const A = pitch(back, P.at.y - 0.75);
  const B = pitch(front, p['18'].y + 0.75);
  const below = edgeLength(front) - B.length + edgeLength(back) - A.length;
  const { workingScale: scale } = deriveJacket(m);
  const depth = dist(p['10X'], P.at);
  const diagonal = dist(P.at, p['12']) + dist(p['25'], B.at) - 0.5;
  const width = Math.sqrt(diagonal ** 2 - depth ** 2);
  const elbow = m.toElbow - m.xBack + 0.5, cuff = m.toCuff - m.xBack + 0.5;
  const at = (x: number, down: number): Point => ({ x: 27 + x, y: -down });
  const O = at(0, 0), four = at(width, depth);
  const six = at(0, cuff - (scale / 6 - 0.75)), seven = at(width - scale / 12 + 0.25, cuff);
  const nine = at(width - 1, elbow);
  const ten = scale / 6 + 0.25, eleven = at(2 * ten, 0), twelve = at(ten, -scale / 12 - 0.25);
  // Carry P–A beyond 0 along the crown tangent, about 45° on the plate.
  const drop = dist(P.at, A.at) / Math.SQRT2;
  const thirteen = at(-drop, drop);
  const inset = (q: Point) => ({ x: q.x - 0.375, y: q.y });
  const under = inset(four);
  // Apply the under-scye straight, leaving fullness in the curved run.
  const fourteen = at(width - 0.375 - Math.sqrt(below ** 2 - (depth - drop) ** 2), drop);
  const line = (to: Point): Segment => ({ kind: 'line', to });
  const curve = (c1: Point, c2: Point, to: Point): Segment => ({ kind: 'cubic', c1, c2, to });
  const path = (start: Point, ...segments: Segment[]): Path => ({ start, segments });
  // Fair the unmeasured curves through the stations as in section B.
  const cap = path(thirteen, line(O),
    curve(at(1, -1), at(ten - 1.2, twelve.y), twelve),
    curve(at(ten + 1.3, twelve.y), at(2 * ten - 0.7, -1), eleven),
    curve(at(2 * ten + 0.8, 1.2), at(width - 0.55, depth - 1), four));
  const low = path(fourteen, curve(at(width * 0.65, depth - 0.35), at(width - 2.4, depth + 0.65), under));
  const fore = (a: Point, b: Point, c: Point) => path(a,
    curve(lerp(a, b, 0.35), { x: b.x, y: b.y + 3 }, b),
    curve({ x: b.x, y: b.y - 3 }, lerp(b, c, 0.65), c));
  const hind = (a: Point, x: number) => path(a,
    curve(lerp(a, at(x, elbow), 0.4), at(x, elbow - 3), at(x, elbow)),
    curve(at(x, elbow + 3), lerp(at(x, elbow), six, 0.65), six));
  const topFore = fore(four, nine, seven), underFore = fore(under, inset(nine), inset(seven));
  const topHind = hind(thirteen, -0.15), underHind = hind(fourteen, 0.15);
  const ring = (head: Path, f: Path, h: Path): AllowedRing => flipRing({
    start: head.start, stretches: [
      { by: seam, segments: head.segments }, { by: seam, segments: f.segments },
      { by: FINISHED_EDGE, segments: [line(six)] }, { by: seam, segments: reverseRun(h).segments },
    ],
  });
  return {
    rings: { topsleeve: ring(cap, topFore, topHind), undersleeve: ring(low, underFore, underHind) },
    edges: { 'top sleeve cap': cap, 'under sleeve cap': low, 'top sleeve forearm': topFore,
      'under sleeve forearm': underFore, 'top sleeve hindarm': topHind, 'under sleeve hindarm': underHind },
    scye: { forearmPitch: B.at, backPitch: A.at },
  };
}
