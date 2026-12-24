import type { SewingHelpers } from './garments';
import type { GarmentJoins, PieceRun } from '../draft/sewingPlan';
import { flipPoint } from '../draft/pieces';
import { setInRing } from '../draft/cpg/overcoats/setIn';
import type { Drawing } from '../draft/cpg/overcoats/drawing';
import { insetStretches } from '../geom/offset';
import { edgeLength, runPointAtLength } from '../geom/arclen';
import { reverseRun } from '../geom/path';
import type { Path } from '../geom/types';

export function setInSleeves(h: SewingHelpers, coat: Pick<Drawing, 'outline'>,
  fit: Record<'upperFront' | 'lowerFront' | 'upperBack' | 'lowerBack', Path>,
  seams: GarmentJoins['seams'][number][]) {
  const rings: Record<string, ReturnType<typeof setInRing>> = {};
  const on = (piece: string, run: Path): PieceRun => ({ piece, run, within: 0.35 });
  const pair = (join: 'armhole', onto: PieceRun, moving: PieceRun) => seams.push({ join, onto, moving });
  const half = (name: string) => {
    const path = coat.outline(name);
    rings[name] = setInRing(path);
    return { name, fore: { start: path.start, segments: path.segments.slice(0, 2) },
      hind: reverseRun({ start: path.segments[2]!.to, segments: path.segments.slice(3, 5) }) };
  };
  const top = half('topsleeve'), bottom = half('undersleeve');
  // Match 12 to 13 and 18 to 18. Keep both elbow marks as stitches.
  for (const [join, edge] of [['forearmSeam', 'fore'], ['hindarmSeam', 'hind']] as const) {
    seams.push({ join, onto: on(top.name, top[edge]), moving: on(bottom.name, bottom[edge]),
      marks: [top[edge].segments[0]!.to.y], construction: { kind: 'pressedOpen' } });
  }
  // Walk the stitching line between the pitches. Project the shoulder
  // and side seam matches back to the cut edge before sampling the rim.
  const match = (name: string, first: PieceRun, second: PieceRun) => {
    const rim = rings[name]!;
    const inset = insetStretches(rim.start, rim.stretches);
    const cap = (r: typeof inset | typeof rim): Path => ({
      start: r.stretches[4]!.segments.at(-1)!.to,
      segments: r.stretches.slice(5).flatMap(s => s.segments),
    });
    const net = cap(inset), cut = cap(rim);
    const fraction = edgeLength(first.run) / (edgeLength(first.run) + edgeLength(second.run));
    const at = runPointAtLength(net.start, net.segments, fraction * edgeLength(net));
    const splitAt = (length: number) => {
      const a = h.head(cut, length), b = h.tail(cut, length);
      const split = { ...rim, stretches: [
        ...rim.stretches.slice(0, 5),
        ...[...a.segments, ...b.segments].map(seg => ({ by: 0.25, segments: [seg] })),
      ] };
      return { a, b, split };
    };
    let length = h.lengthTo(cut, at);
    let parts = splitAt(length);
    // Splitting a cubic changes its offset approximation. Walk the actual
    // split stitching line again to place the side seam between the pitches.
    if (name === bottom.name) {
      for (let i = 0; i < 2; i++) {
        const sewn = insetStretches(rim.start, parts.split.stretches);
        const run = cap(sewn);
        const firstRun = { start: run.start, segments: sewn.stretches.slice(5, 5 + parts.a.segments.length).flatMap(s => s.segments) };
        // Share any residual length equally, including on a short back scye.
        const correction = (edgeLength(run) + edgeLength(first.run) - edgeLength(second.run)) / 2 - edgeLength(firstRun);
        if (Math.abs(correction) < 0.001) break;
        length += correction;
        parts = splitAt(length);
      }
    }
    const { a, b, split } = parts;
    rings[name] = split;
    const up = (run: Path) => h.mapPath(run, flipPoint);
    if (name === top.name) {
      pair('armhole', second, on(name, reverseRun(up(b))));
      pair('armhole', first, on(name, reverseRun(up(a))));
    } else {
      pair('armhole', first, on(name, up(a)));
      pair('armhole', second, on(name, up(b)));
    }
  };
  match(top.name, on('back', fit.upperBack), on('forepart', reverseRun(fit.upperFront)));
  match(bottom.name, on('back', fit.lowerBack), on('forepart', reverseRun(fit.lowerFront)));
  return { rings, sleeveMatch: { piece: top.name, at: top.fore.start } };
}
