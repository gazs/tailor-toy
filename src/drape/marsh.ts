import { CM_PER_IN } from '../units';
import { crownRuns, isCoatFront } from './coatSleeves';
import type { DrapeMesh } from './mesh';

const inch = CM_PER_IN / 100;
const clamp = (x: number) => Math.min(1, Math.max(0, x));

// Lee Marsh, eIhatMDDOLo, 29:00–33:00 and 39:54–41:41. Widths flat in
// inches. The front bite, angle of the cut, thickness and material
// coefficients are fitting estimates. The 1/4" is a stitch offset, not loft.
export const domette = { outer: 2.25, inner: 1.75, fold: 5/8, machine: 3/8, bite: 1/4 };
const ply = inch / 32;
const foundation = 0.875;

// Section measured from the folded edge. The double return sits on the
// shorter and longer tails. Feather each raw edge over a mesh interval.
export function foldedSection(x: number, bite: number) {
  const { outer, inner, fold, machine } = domette;
  const ends = [outer-fold, inner-fold, fold, fold];
  const layers = ends.reduce((sum, end) => sum + clamp((end-x)/0.20), 0);
  const compression = 1 - 0.35*clamp(1-Math.abs(x-machine)/0.10);
  const rope = 0.8 + 0.2*clamp(bite/domette.bite);
  return layers * ply * compression * rope;
}

export interface RollContact {
  a: number; b: number; v: number;
  t: number; rise: number; side: number;
}

export interface HeadStrip {
  vertices: number[];
  // Effective bending widths in metres, one per stitch station.
  widths: number[];
}

/** Reduced strip model. The canvas and the folded strip each bend along
 * their own stitched lip. Free tails provide clearance and effective
 * bending resistance without changing the in-plane stretch of the shell. */
export function marshHead(mesh: DrapeMesh, amount = domette.bite) {
  const padded = amount > 0;
  const { panelOf, rest } = mesh;
  const field = () => new Float32Array(panelOf.length);
  const loft = field(), coverage = field(), canvas = field(), bite = field();
  const nearest = new Float64Array(panelOf.length).fill(Infinity);
  const backing = field();
  const contact = new Map<number, RollContact>();
  const strips: HeadStrip[] = [];
  const runs = crownRuns(mesh.seams);
  const rolls = new Map<string, HeadStrip>();
  for (const seam of runs) {
    const front = isCoatFront(seam.a);
    const body = seam.pairs.map(([u]) => u);
    const sleeve = seam.pairs.map(([,v]) => v);
    const peak = Math.max(...runs.filter(r => r.b === seam.b)
      .flatMap(r => r.pairs.map(([,v]) => rest[2*v+1]!)));
    let walked = 0;
    const widths: number[] = [];
    const canvasWidths: number[] = [];
    // Across the crown the roll continues through the shoulder match.
    // Finish square at the hindarm seam, without a second front taper.
    for (let i=0; i<sleeve.length; i++) {
      const v = sleeve[i]!, u = body[i]!;
      const prev = sleeve[i-1] ?? v;
      walked += Math.hypot(rest[2*v]!-rest[2*prev]!, rest[2*v+1]!-rest[2*prev+1]!);
      const rise = front ? clamp((2.25 - (peak-rest[2*v+1]!))/0.65) : 1;
      const caught = amount * (0.25 + 0.75*rise);
      if (padded) bite[v] = caught;
      // A bias canvas on the body lip, independent of the back stay.
      canvasWidths.push(inch * foundation * 12);
      // Four sliding plies at the fold. Only the caught part resists
      // changes of tangent along the sleeve lip.
      widths.push(inch * caught * 4);
      if (!i) continue;
      for (const [a,b,base] of [[body[i-1]!,u,true],[prev,v,false]] as const) {
        if (!base && !padded) continue;
        const x = rest[2*a]!, y = rest[2*a+1]!;
        const dx = rest[2*b]!-x, dy = rest[2*b+1]!-y;
        const len = Math.hypot(dx,dy);
        if (!len) continue;
        for (let k=0; k<panelOf.length; k++) {
          if (panelOf[k] !== panelOf[a]) continue;
          const rx = rest[2*k]!-x, ry = rest[2*k+1]!-y;
          const t = clamp((rx*dx+ry*dy)/(len*len));
          const d = Math.hypot(rx-t*dx, ry-t*dy);
          if (base) {
            canvas[k] = Math.max(canvas[k]!,clamp((foundation-d)/0.18));
            continue;
          }
          if (d >= nearest[k]!) continue;
          nearest[k] = d;
          const take = bite[a]!*(1-t)+bite[b]!*t;
          const along = walked-(1-t)*len;
          const trim = front ? clamp((along-0.65*d)/0.25) : 1;
          // Shape the rope over the rounds, easing out toward the hindarm.
          // The folded strip itself continues right through to the back seam.
          const taper = front ? 1 : clamp((seam.lengthB-along)/1.35);
          // A compressed fold bears against the sleeve from the seam out.
          // Approximate the rolled cross section by a circular arc of
          // radius equal to the bite plus half the four-ply thickness.
          contact.delete(k);
          // A shallower bite flattens the folded edge. It still has to
          // carry the cloth out over the same piece of domette. Shrinking
          // both axes here drops whole rows of contacts on a coarse cut.
          const radius = Math.max(take + 2*ply/inch, domette.fold/2);
          const height = take + 2*ply/inch;
          const support = trim*taper*clamp((take/amount-0.25)/0.75);
          // Continue the outward reaction onto the free tails. A hard
          // cutoff here lets the cloth double back underneath the roll.
          const turn = 2.7*radius;
          const end = Math.max(turn + 0.25, domette.outer-domette.fold-take);
          if (support && d>1e-5 && d<end) {
            const angle = Math.min(Math.PI/2,Math.max(0,d/radius-1.05));
            const fade = clamp((end-d)/(end-turn));
            const across = (0.7*radius + 0.3*height)*(1-Math.cos(Math.min(2.7,d/radius)))*fade;
            const up = height*Math.sin(d/radius);
            const rise = support*inch*(up*Math.cos(angle)+across*Math.sin(angle));
            const side = seam.b.endsWith(' mirrored') ? -1 : 1;
            contact.set(k,{a,b,v:k,t,rise,side:side*Math.sin(angle)});
          }
          // Approximate the loose plies sliding against the shell by
          // adding bending resistance across the tails only. Leave the
          // turned edge free to roll and fade out to the raw edge.
          backing[k] = trim*taper*clamp(d/0.55)*clamp((domette.outer-domette.fold-take-d)/0.85);
          loft[k] = trim * foldedSection(d+take,take);
          coverage[k] = trim * clamp((domette.outer-domette.fold-take-d)/0.24);
        }
      }
    }
    strips.push({vertices:body, widths:canvasWidths});
    if (padded) {
      const other = rolls.get(seam.b);
      if (!other) rolls.set(seam.b, {vertices:sleeve, widths});
      else {
        // The two sleeve runs share one shoulder vertex. Retain the
        // bending triple across it, irrespective of seam enumeration.
        const run = {vertices:sleeve, widths};
        const [first, last] = front ? [run, other] as const : [other, run] as const;
        rolls.set(seam.b, {
          vertices: first.vertices.concat(last.vertices.slice(1)),
          widths: first.widths.concat(last.widths.slice(1)),
        });
      }
    }
  }
  strips.push(...rolls.values());
  const bending = new Float32Array(mesh.faces.length/3).fill(1);
  for (let i=0; i<mesh.faces.length; i+=3) {
    const sum = backing[mesh.faces[i]!]! + backing[mesh.faces[i+1]!]! + backing[mesh.faces[i+2]!]!;
    bending[i/3] = 1 + 14*sum/3;
  }
  return { strips, canvas, bite, loft, coverage, contacts:[...contact.values()], bending };
}

/** Signed gap to the fold in metres. In the upright jacket the tangent
 * from FP to BP runs towards -Z at the shoulder. Its perpendicular in
 * the armhole plane points up there and turns with the stitches. The
 * second component directs pressure out along the arm on the return.
 * Differentiate the moving normal too, so both lips can move freely. */
export function rollGap(P: Float64Array, {a,b,v,t,rise,side}: RollContact, gradient?: Float64Array) {
  const dy = P[3*b+1]!-P[3*a+1]!, dz = P[3*b+2]!-P[3*a+2]!;
  const len = Math.hypot(dy,dz);
  if (len < 1e-6) {
    gradient?.fill(0);
    return 0;
  }
  const radial = Math.sqrt(1-side*side);
  const ny = -radial*dz/len, nz = radial*dy/len;
  const x = P[3*v]! - (1-t)*P[3*a]! - t*P[3*b]!;
  const y = P[3*v+1]!-P[3*a+1]!, z = P[3*v+2]!-P[3*a+2]!;
  if (gradient) {
    const along = (y*dy+z*dz)/(len*len);
    for (let i=0; i<3; i++) {
      const w = i===2 ? 1 : i===1 ? -along : along-1;
      gradient[3*i] = side*(i===2 ? 1 : i===1 ? -t : t-1);
      gradient[3*i+1] = w*ny;
      gradient[3*i+2] = w*nz;
    }
  }
  return x*side+y*ny+z*nz-rise;
}
