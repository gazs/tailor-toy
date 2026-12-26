import type { Point, Segment, Path } from '../../../geom/types';
import { lerp } from '../../../geom/vec';
import type { Piece } from '../../../model/types';
import { makePiece } from '../../../model/scene';
import { buildAnnotations } from '../../annotations';
import type { AllowedRing } from '../../allowances';
import { englishSeams } from '../../englishSeams';
import { flipOutline, flipRing } from '../../pieces';
import type { DraftedPoint } from '../../registry';

// Front buttons in inches, 40 ligne. Cuff buttons are sized separately.
export const OVERCOAT_BUTTON_DIAMETER = 1;

export const at = (x: number, y: number): Point => ({ x, y });
export const shift = (a: Point, x: number, y: number) => at(a.x + x, a.y + y);
export const curve = (c1: Point, c2: Point, to: Point): Segment => ({ kind: 'cubic', c1, c2, to });
// Cubic equivalent of a quadratic with specified midpoint displacement.
export function bow(a: Point, b: Point, x: number, y: number): Segment {
  const c = shift(lerp(a, b, 0.5), 2 * x, 2 * y);
  return curve(lerp(a, c, 2 / 3), lerp(b, c, 2 / 3), b);
}

/** All constructions stay y-up until the two editor boundaries below. */
export class Drawing {
  readonly points: DraftedPoint[] = [];
  private readonly outlines: { label: string; path: Path }[] = [];
  /** Unflipped drawing order for the sewing plan, including the marks where seams meet. */
  outline(label: string): Path {
    const found = this.outlines.find((piece) => piece.label === label);
    if (!found) throw Error('CPG overcoat has no piece named ' + label);
    return found.path;
  }
  get pieces(): Piece[] {
    return this.outlines.map(({ path, label }) => makePiece(flipOutline(path), { label }));
  }
  /** Each piece with the seams its named edges carry (`englishSeams.ts`). */
  readonly rings: Record<string, AllowedRing> = {};
  edges(label: string, names: string) {
    this.rings[label] = flipRing(englishSeams(this.outline(label), names));
  }
  readonly guides: [string, string][] = [];
  readonly markings: [Point, Point][] = [];
  readonly optionals: [Point, Point][] = [];
  readonly buttons: Point[] = [];
  part = 'block';
  point = (id: number | string, p: Point, book: string, reading: string): Point => {
    this.points.push({ id: String(id), at: p, part: this.part, book, reading });
    return p;
  };
  mark(...ps: Point[]) {
    for (let i = 1; i < ps.length; i++) this.markings.push([ps[i - 1]!, ps[i]!]);
  }
  piece(label: string, start: Point, ...edges: (Point | Segment)[]) {
    const segments: Segment[] = edges.map((p) => ('kind' in p ? p : { kind: 'line', to: p }));
    const last = segments.at(-1)!.to;
    if (last.x !== start.x || last.y !== start.y) segments.push({ kind: 'line', to: start });
    this.outlines.push({ label, path: { start, segments } });
  }
  annotations() {
    return buildAnnotations(Object.fromEntries(this.points.map((q) => [q.id, q.at])), {
      labelled: this.points.map((q) => q.id),
      guides: this.guides,
      markings: this.markings,
      optionals: this.optionals,
      buttons: this.buttons,
      buttonDiameter: OVERCOAT_BUTTON_DIAMETER,
    });
  }
}
