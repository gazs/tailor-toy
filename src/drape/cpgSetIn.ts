import type { SewingHelpers } from './garments';
import type { GarmentJoins, PieceRun } from '../draft/sewingPlan';
import { flipPoint } from '../draft/pieces';
import type { AllowedRing } from '../draft/allowances';
import type { measureSetIn } from '../draft/cpg/overcoats/setIn';
import type { Drawing } from '../draft/cpg/overcoats/drawing';
import { insetStretches } from '../geom/offset';
import { edgeLength, runPointAtLength } from '../geom/arclen';
import { reverseRun } from '../geom/path';
import type { Path, Point } from '../geom/types';

/** The same fit on the stitching lines, front and back both walked down from the shoulder. */
export function sewnFit(fit: ReturnType<typeof measureSetIn>, front: Path, back: Path) {
  // Divide on a shared stitch. Between samples, some of the crown fullness would shift below the pitch.
  const near = (run: Path, q: Point) => run.segments.reduce((k, s, i) =>
    Math.hypot(s.to.x - q.x, s.to.y - q.y) < Math.hypot(run.segments[k]!.to.x - q.x, run.segments[k]!.to.y - q.y) ? i : k, 0) + 1;
  type Run = (typeof fit)['upperFront'];
  const divide = (run: Path, q: Point): [Run, Run] => {
    const i = near(run, q);
    return [{ start: run.start, segments: run.segments.slice(0, i) },
      { start: run.segments[i - 1]!.to, segments: run.segments.slice(i) }];
  };
  const [upperFront, lowerFront] = divide(front, fit.frontPitch);
  const [upperBack, lowerBack] = divide(back, fit.backPitch);
  const under = edgeLength(lowerFront) + edgeLength(lowerBack);
  return { upperFront, lowerFront, upperBack, lowerBack, under,
    frontShoulder: front.start, backShoulder: back.start,
    front: front.segments[near(front, fit.front) - 1]!.to,
    frontPitch: lowerFront.start, backPitch: lowerBack.start,
    scye: edgeLength(upperFront) + edgeLength(upperBack) + under };
}

export function setInSleeves(h: SewingHelpers, coat: Pick<Drawing, 'outline' | 'rings'>,
  fit: Record<'upperFront' | 'lowerFront' | 'upperBack' | 'lowerBack', Path>,
  seams: GarmentJoins['seams'][number][]) {
  const rings: Record<string, AllowedRing> = {};
  const on = (piece: string, run: Path): PieceRun => ({ piece, run, within: 0.35 });
  const pair = (join: 'armhole', onto: PieceRun, moving: PieceRun) => seams.push({ join, onto, moving });
  const half = (name: string) => {
    const path = coat.outline(name);
    rings[name] = coat.rings[name]!;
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
        ...[...a.segments, ...b.segments].map(seg => ({ by: rim.stretches[5]!.by, segments: [seg] })),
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
