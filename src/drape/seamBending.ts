import type { DrapeGarment } from './garments';
import { unmirrored, type SeamConstruction } from '../draft/sewingPlan';
import type { MeshSeam } from './mesh';

export interface SeamBend {
  readonly pairs: MeshSeam['pairs'];
  readonly multiplier: number;
  /** Effective strip width per lip in metres, including its stiffness multiplier. */
  readonly stripWidth?: number;
  /** Restrict the allowance strip to one side of the stitch pairs. */
  readonly stripLip?: 0 | 1;
  /** The sleeve roll spans the shoulder match on a continuous sleeve edge. */
  readonly crown?: boolean;
  readonly restAngle: number | 'sewn' | 'pressed';
}

// Effective stiffness in multiples of the cloth bending rigidity. These
// are estimates for the unresolved allowances, not measured cloth data.
const stiffness = { plain: 2, pressedOpen: 80, flatFelled: 8, dart: 1, shaped: 1, free: 0 };

const plain = { kind: 'plain' } as const;
const shaped = { kind: 'shaped' } as const;
const defaults: Partial<Record<MeshSeam['join'], SeamConstruction>> = {
  sideSeam: plain, inseam: plain, seatSeam: plain, sidePanelSeam: plain, frontPanelSeam: plain,
  forearmSeam: plain, hindarmSeam: plain, yoke: plain,
  shoulderSeam: { kind: 'shaped', multiplier: 2 },
  centreBackSeam: shaped, armhole: shaped, collar: shaped, collarStand: shaped, gorge: shaped,
  // A dart's wedge already supplies its shaping. Close its lips smoothly.
  dart: { kind: 'dart' },
};

export const CANVAS_BENDING = 20;

/** Effective bending width (metres × stiffness multiplier), fitted on
 * the 1938 reefer. The pad supports the canvas along the shoulder seam. */
export function shoulderSupport(garment: Pick<DrapeGarment, 'canvas' | 'form'>, bending: number) {
  if (!garment.canvas || !garment.form.unpadded || bending <= 1) return undefined;
  return { pieces: [garment.canvas.piece, garment.canvas.sidePanel?.piece], width: 75 * (bending - 1) / (CANVAS_BENDING - 1) };
}

/** Keep each stitched span independent, even if two spans have the same
 * join name. Tacks and fastenings never define continuous cloth edges. */
export function seamBending(seams: readonly MeshSeam[], backSeam = 0, pressCrown = false, support?: ReturnType<typeof shoulderSupport>): SeamBend[] {
  if (!Number.isFinite(backSeam) || backSeam < 0) throw new Error('Invalid back seam stiffness');
  const runs: SeamBend[] = [];
  for (const seam of seams) {
    if (seam.join === 'ventTack' || seam.join === 'fastening' || seam.pairs.length < 2) continue;
    const construction = seam.construction ?? defaults[seam.join];
    if (!construction || construction.kind === 'free') continue;
    const multiplier = construction.multiplier ?? stiffness[construction.kind];
    const restAngle = construction.restAngle ?? (construction.kind === 'shaped' ? 'sewn' : 0);
    if (!Number.isFinite(multiplier) || multiplier < 0 ||
        (restAngle !== 'sewn' && !(Math.abs(restAngle) <= Math.PI))) throw new Error('Invalid seam bending properties');
    // On the upper scye only. Both ¼″ allowances lie together
    // along the sleeve edge. Model them as two sliding plies and relax
    // the seam towards a smooth tangent once the stitches draw up.
    if (pressCrown && seam.join === 'armhole' && /^topsleeve( mirrored)?$/.test(seam.b) && !seam.construction) {
      runs.push({ pairs: seam.pairs, multiplier: 2, restAngle: 'pressed', crown: true, stripLip: 1, stripWidth: 2 * 0.00635 });
      continue;
    }
    // Resist changes of tangent along the padded shoulder, independently
    // of the hinge across it. The forepart carries the canvas. Each released
    // span ends its own strip, so no support bridges an unpicked section.
    if (support && seam.join === 'shoulderSeam') {
      const lip = support.pieces.includes(unmirrored(seam.a)) ? 0 : support.pieces.includes(unmirrored(seam.b)) ? 1 : undefined;
      if (lip !== undefined && multiplier > 0) {
        runs.push({ pairs: seam.pairs, multiplier, restAngle, stripLip: lip, stripWidth: support.width });
        continue;
      }
    }
    // The lounge back has a quarter-inch allowance on each half. Exclude
    // the collar, which also has a join named centreBackSeam.
    const strip = backSeam && seam.join === 'centreBackSeam' && seam.a === 'back'
      ? { stripWidth: 0.00635 * backSeam } : {};
    if (multiplier > 0) runs.push({ pairs: seam.pairs, multiplier, restAngle, ...strip });
  }
  return runs;
}


/** Four consecutive sleeve stitches define two adjacent curvatures.
 * Walk across the shoulder only when the runs share a sleeve vertex.
 * Each interval has its own pair of body vertices, even at a panel join. */
export function crownWindows(runs: readonly SeamBend[], boundary: (a: number, b: number) => boolean) {
  const edges = new Map<number, { next: number; body: [number, number] }>();
  for (const { pairs, crown } of runs) {
    if (!crown) continue;
    for (let j = 1; j < pairs.length; j++) {
      const [u, a] = pairs[j - 1]!, [v, b] = pairs[j]!;
      if (boundary(a, b) && boundary(u, v)) edges.set(a, { next: b, body: [u, v] });
    }
  }
  const windows = [];
  for (const start of edges.keys()) {
    const ids = [start], body: [number, number][] = [];
    while (ids.length < 4) {
      const edge = edges.get(ids.at(-1)!);
      if (!edge || ids.includes(edge.next)) break;
      ids.push(edge.next);
      body.push(edge.body);
    }
    if (ids.length === 4) windows.push({ ids, body, slots: [] as number[] });
  }
  return windows;
}
