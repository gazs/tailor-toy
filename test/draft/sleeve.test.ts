import { describe, expect, it } from 'vitest';

import { JACKET_EXAMPLE_MEASURES } from '../../src/draft/jacketMeasures';
import { draftJacketPieces } from '../../src/draft/mtoc/loungeJacketPieces';
import { draftSleeve } from '../../src/draft/mtoc/sleeve';
import { draftSleevePieces, sleeveEase } from '../../src/draft/mtoc/sleevePieces';
import { sleeveJoins } from '../../src/draft/mtoc/sleeveJoins';
import { breakAcross } from '../../src/draft/joins';
import { sleeveScye } from '../../src/draft/mtoc/sleeveScye';
import { sewnFlat } from '../../src/draft/joins';
import { FLIP, flipPoint } from '../../src/draft/pieces';
import { apply, applyToPath } from '../../src/geom/mat';
import { reverseRun } from '../../src/geom/path';
import type { Path, Point } from '../../src/geom/types';
import { sample } from '../../src/draft/plateTrace';
import { edgeLength } from '../../src/geom/arclen';

const m = JACKET_EXAMPLE_MEASURES;
const { points: p, d } = draftSleeve(m);

describe('Section A — the coat measured for the sleeve', () => {
  /**
   * Every figure the sleeve takes comes off the jacket's own armhole, so the first thing to
   * check is that the pitch marks are **on** it rather than near it. A pitch mark that misses
   * the scye is a sleeve that does not fit, and nothing else in the draft would say so.
   */
  it('puts all three pitch marks on the drafted scye', () => {
    const s = sleeveScye(m);
    const { edges } = draftJacketPieces(m);
    const onEdge = (name: string, q: { x: number; y: number }): number => {
      const pts = sample(edges[name]!.segments, edges[name]!.start);
      let best = Infinity;
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1]!;
        const b = pts[i]!;
        const vx = b.x - a.x;
        const vy = b.y - a.y;
        const l2 = vx * vx + vy * vy;
        const t = l2 === 0 ? 0 : Math.max(0, Math.min(1, ((q.x - a.x) * vx + (q.y - a.y) * vy) / l2));
        best = Math.min(best, Math.hypot(a.x + vx * t - q.x, a.y + vy * t - q.y));
      }
      return best;
    };
    expect(onEdge('back scye', s.backPitch)).toBeLessThan(1e-6);
    expect(onEdge('back scye', s.droppedPitch)).toBeLessThan(1e-6);
    expect(onEdge('front scye', s.frontPitch)).toBeLessThan(1e-6);
  });

  /**
   * **The check that the two runs are a partition of the armhole**, which is what they are
   * meant to be: upper + under + the ¾in between the two back pitches = the whole scye, to a
   * ten-thousandth.
   *
   * It is here because it caught the step being counted as armhole. *"The step at the top of
   * the side seam is just the seam allowances made visible… measure the armsyce once its sewn
   * up."* With the ⅝in step added in, the parts came to 0.63in MORE than the whole — and the
   * first version of this test had the same wrong term in it, so it passed. `docs/mistakes.md`
   * §14.
   */
  it('splits the whole scye into the upper run, the under run and the ¾in between the pitches', () => {
    const s = sleeveScye(m);
    const back = draftJacketPieces(m).edges['back scye']!;
    const pts = sample(back.segments, back.start);
    // The stretch between the two back pitches, clipped to the band rather than summed over
    // whole segments — a band sum runs a few thousandths short and the partition is exact.
    const cut = (a: { x: number; y: number }, b: { x: number; y: number }, y: number) => ({
      x: a.x + ((b.x - a.x) * (y - a.y)) / (b.y - a.y),
      y,
    });
    let bToE = 0;
    for (let i = 1; i < pts.length; i++) {
      let a = pts[i - 1]!;
      let b = pts[i]!;
      if (Math.min(a.y, b.y) > s.backPitch.y || Math.max(a.y, b.y) < s.droppedPitch.y) continue;
      if (Math.max(a.y, b.y) > s.backPitch.y) (a.y > s.backPitch.y ? (a = cut(a, b, s.backPitch.y)) : (b = cut(b, a, s.backPitch.y)));
      if (Math.min(a.y, b.y) < s.droppedPitch.y) (a.y < s.droppedPitch.y ? (a = cut(a, b, s.droppedPitch.y)) : (b = cut(b, a, s.droppedPitch.y)));
      bToE += Math.hypot(b.x - a.x, b.y - a.y);
    }
    expect(s.upperScye + s.underScye + bToE).toBeCloseTo(s.scye, 4);
  });
});

describe('the sleeve, Diagram 24 Section B', () => {
  /** *"12 from 10 is the cuff width … ⅓ working scale plus ¼″"* and the elbow the same way. */
  it('takes its cuff and elbow widths from the working scale', () => {
    expect(d.cuffWidth).toBeCloseTo(18 / 3 + 0.25, 9);
    expect(d.elbowWidth).toBeCloseTo(18 / 3 + 2.25, 9);
    expect(Math.hypot(p['12'].x - p['10'].x, p['12'].y - p['10'].y)).toBeCloseTo(d.cuffWidth, 6);
    expect(Math.hypot(p['15'].x - p['14'].x, p['15'].y - p['14'].y)).toBeCloseTo(d.elbowWidth, 6);
  });

  /**
   * *"Deduct the across-back width from the measure taken to cuff…"* — and the length is a
   * **sweep from 3**, not a distance along the sleeve, so both cuff points are that far from
   * the hindarm end of the head.
   */
  it('measures its length from 3, to both ends of the cuff', () => {
    expect(d.sleeveLength).toBeCloseTo(m.toCuff - m.xBack - 0.5, 9);
    expect(Math.hypot(p['10'].x - p['3'].x, p['10'].y - p['3'].y)).toBeCloseTo(d.sleeveLength, 6);
    expect(Math.hypot(p['12'].x - p['3'].x, p['12'].y - p['3'].y)).toBeCloseTo(d.sleeveLength, 6);
  });

  /**
   * **Both run-lengths are applied as straight lines**, which is the one word this draft turned
   * on twice. 3 takes the upper run less ¾in, and the book says straight in as many words:
   * *"from 2 to 3—in a direct line."* 19 takes the under run *"direct from 16 to 19"* — the same
   * word, and it is the same thing.
   *
   * What settles it is that the book's other two clauses for 19 then agree with it: the point
   * lands on the line 3–2 (0.0in, since that is where it is put) and level with 7 across the
   * sleeve to 0.07in. Read the other way — *"direct"* as *without the ¾in the other runs are
   * given*, 19 solved so the under head **measures** the run — and those two clauses miss by
   * 0.29in and 2.7in. `sleeveHead.ts#hindarmEnd` has the argument.
   */
  it('sets 3 and 19 alike, by their runs applied straight', () => {
    expect(Math.hypot(p['3'].x - p['2'].x, p['3'].y - p['2'].y)).toBeCloseTo(d.scye.upperScye - 0.75, 6);
    expect(Math.hypot(p['19'].x - p['16'].x, p['19'].y - p['16'].y)).toBeCloseTo(d.scye.underScye, 6);
    // On the line 3–2, and level with 7 — the two clauses that make the reading believable.
    const along = { x: p['2'].x - p['3'].x, y: p['2'].y - p['3'].y };
    const n = Math.hypot(along.x, along.y);
    const off = Math.abs((p['19'].x - p['3'].x) * along.y - (p['19'].y - p['3'].y) * along.x) / n;
    expect(off).toBeLessThan(1e-9);
    // 0.10in since the coat's front scye became one fair curve; the other reading misses by 2.7.
    expect(Math.abs(p['19'].x - p['7'].x)).toBeLessThan(0.12);
  });

  /**
   * **The check the whole draft exists for, measured the way the tailor asks for it**: *"measure
   * the length of the armhole a seam in (with the sideseam notch overlapping) and compare it
   * with the sleevehead length, a seam in."*
   *
   * A seam in, both edges move — and they move **opposite ways**, which is why the cut lines
   * cannot be compared. The armhole is a hole, so its stitching line stands a quarter inch
   * outside the cut edge and is 0.83in the longer. The sleevehead is a bulge over the top and a
   * hollow underneath, so its two halves lose 0.44in and gain 0.46in and it hardly moves at all.
   * Cut against cut the ease reads 2.39in; sewn against sewn it is **1.58in**, 8.7% of the
   * armhole.
   *
   * Where it sits is what the tailor ruled on — *"the ease in the topsleeve will be put in
   * between roughly evenly from P to B"* — and 0.44in of it is still under the arm, which is
   * the book's own doing and `sleeveHead.ts#hindarmEnd` has the argument.
   */
  it('leaves 1.58in of ease, measured a seam in on both', () => {
    const e = sleeveEase(m);
    expect(e.scye).toBeCloseTo(18.17, 1);
    expect(e.head).toBeCloseTo(19.75, 1);
    expect(e.ease).toBeCloseTo(1.58, 1);
    // The cut lines flatter it by three quarters of an inch, all of it the armhole's.
    expect(e.cut.ease - e.ease).toBeCloseTo(0.81, 1);
    expect(e.scye - e.cut.scye).toBeCloseTo(0.83, 1);
    // ...and the split, which adds back up.
    expect(e.overTheTop).toBeCloseTo(1.14, 1);
    expect(e.underTheArm).toBeCloseTo(0.44, 1);
    expect(e.overTheTop + e.underTheArm).toBeCloseTo(e.ease, 9);
  });

  /**
   * The under-half is set ¾in inside the top-half at all three of the points the book names,
   * which is what puts the forearm seam out of sight.
   */
  it('sets the under-half ¾in inside the top-half at the forearm', () => {
    for (const [top, under] of [
      ['2', '16'],
      ['14', '17'],
      ['10', '18'],
    ] as const) {
      expect(Math.hypot(p[under].x - p[top].x, p[under].y - p[top].y)).toBeCloseTo(0.75, 6);
    }
  });

  /**
   * The two forearm edges are sewn to each other, and the under-half is **0.25in the longer**
   * — which is the book's own instruction rather than a fault: *"the under-half is
   * represented as being eased in slightly between the marks."*
   */
  it('leaves a quarter inch of ease on the under-half forearm', () => {
    const { edges } = draftSleevePieces(m);
    const gap = edgeLength(edges['under forearm']!) - edgeLength(edges['top forearm']!);
    expect(gap).toBeGreaterThan(0.1);
    expect(gap).toBeLessThan(0.4);
  });

  /**
   * The two hindarm edges are sewn to each other, so they should measure the same — the
   * tailor's rule on the coat's own side seams — and **no rule in this draft aims at it**: 19
   * is placed by the under run applied straight and 7 by the ¾in the back pitch was dropped.
   * They come to 0.10in, the under-half the longer, on a seam of 23.9in.
   *
   * Diagram 24's own two do the same thing, and by nearly the same amount: its 19 and 7 stand
   * 13.41in and 13.47in from 15, 0.4% apart, against 0.4% here. So the small mismatch is the
   * book's construction rather than this reading of it — which is exactly what an unequal seam
   * pair is worth keeping as an instrument for. It was 0.65in apart while C was misread as 13.
   */
  it('closes the hindarm pair to a tenth of an inch, which nothing asked it to', () => {
    const { points: q, edges } = draftSleevePieces(m);
    const gap = edgeLength(edges['under hindarm']!) - edgeLength(edges['top hindarm']!);
    expect(Math.abs(gap)).toBeLessThan(0.15);
    const ratio =
      Math.hypot(q['19'].x - q['15'].x, q['19'].y - q['15'].y) /
      Math.hypot(q['7'].x - q['15'].x, q['7'].y - q['15'].y);
    expect(Math.abs(ratio - 1)).toBeLessThan(0.01);
  });
});

describe('the sleevehead, lifted off Section C', () => {
  /**
   * The head is the engraving's own line now, not a spline through the book's four points —
   * *"the sleevehead shape is wrong. try using the diagram as a shaper."* So the check is the
   * one the trace-and-deform always gets: it lands on its anchors exactly, and it is worth
   * knowing how near it passes the two points that are **not** anchors.
   *
   * **3 is an anchor now** and 7 is not: the run is registered on 2, 6 and 3, and 7 is laid
   * off 3 along the drawing's own tail. So the head lands on 3 exactly — 3 is a knot of the run
   * here — where anchored at 7 instead it passed 0.16in from the point the book shapes it *to*.
   *
   * 5 is still the book's own and still not anchored, and the drawn line passes 0.29in from
   * it. That is the drawing disagreeing with the construction by about a quarter inch, left
   * standing rather than anchored away: 5's only job in the book is to be passed through, and
   * the tailor asked for the drawing.
   */
  it('lands on 2, 6 and 7, and passes near 5 and 3', () => {
    const { points: q, edges } = draftSleevePieces(m);
    const head = sample(edges['top sleevehead']!.segments, edges['top sleevehead']!.start);
    const off = (id: '2' | '5' | '6' | '3' | '7'): number => {
      let best = Infinity;
      for (let i = 1; i < head.length; i++) {
        const a = head[i - 1]!;
        const b = head[i]!;
        const vx = b.x - a.x;
        const vy = b.y - a.y;
        const l2 = vx * vx + vy * vy;
        const t = l2 === 0 ? 0 : Math.max(0, Math.min(1, ((q[id].x - a.x) * vx + (q[id].y - a.y) * vy) / l2));
        best = Math.min(best, Math.hypot(a.x + vx * t - q[id].x, a.y + vy * t - q[id].y));
      }
      return best;
    };
    expect(off('2')).toBeLessThan(1e-6);
    expect(off('6')).toBeLessThan(1e-6);
    expect(off('7')).toBeLessThan(1e-6);
    expect(off('5')).toBeLessThan(0.4);
    expect(off('3')).toBeLessThan(1e-6);
  });

  /**
   * The two notches. The under-half's head runs **between them** — *"the underarm curve
   * should be from S19 to S16"* — so each is a ¼in jog in the outline, net, exactly as the
   * coat's step at 18 is.
   *
   * They spiked at 19 for one commit, and the cause was 19's direction rather than the
   * device: cut along the sleeve instead of across it, the jog ran back the way the outline
   * had just come. *"There is something odd at point 19."*
   */
  it('marks ¼in notches at 16 and at 19, square to the forearm and flat', () => {
    const { points: q } = draftSleevePieces(m);
    expect(Math.hypot(q['S16'].x - q['16'].x, q['S16'].y - q['16'].y)).toBeCloseTo(0.25, 6);
    expect(Math.hypot(q['S19'].x - q['19'].x, q['S19'].y - q['19'].y)).toBeCloseTo(0.25, 6);
    // Flat at 19 means flat ACROSS the sleeve, which is square to the draft's own axis in
    // this lying-down frame — and so NOT square to the hindarm seam, which leans 5°.
    expect(q['S19'].x).toBeCloseTo(q['19'].x, 9);
    expect(q['S19'].y).toBeGreaterThan(q['19'].y);
    const hx = q['15'].x - q['19'].x;
    const hy = q['15'].y - q['19'].y;
    const nx = q['S19'].x - q['19'].x;
    const ny = q['S19'].y - q['19'].y;
    const off = Math.abs(90 - (Math.acos((hx * nx + hy * ny) / Math.hypot(hx, hy) / Math.hypot(nx, ny)) * 180) / Math.PI);
    expect(off).toBeGreaterThan(3);
    expect(off).toBeLessThan(15);
    // Square at 16: the notch IS perpendicular to 16-17.
    const fx = q['17'].x - q['16'].x;
    const fy = q['17'].y - q['16'].y;
    const sx = q['S16'].x - q['16'].x;
    const sy = q['S16'].y - q['16'].y;
    expect((fx * sx + fy * sy) / Math.hypot(fx, fy) / Math.hypot(sx, sy)).toBeCloseTo(0, 9);
  });

  /**
   * 7 is a point **on** the drawn head, ¾in past 3 — *"7 is slightly in the wrong place btw,
   * it is a point along the topsleeve curve, continuing along 3."* So the distance is the
   * book's and the direction is the drawing's, at 53.6°, rather than a 45° chord laid off 3.
   * Three other readings of it bracket that —
   * Section B's own dots at 48.8°, Section C's line at 51.7°, and the 46.7° that would put 19
   * exactly level with 7 — so the spread is 7° and a twentieth of an inch.
   */
  it('carries the head past 3 to 7, along the drawing', () => {
    const { points: q } = draftSleevePieces(m);
    const dx = q['7'].x - q['3'].x;
    const dy = q['7'].y - q['3'].y;
    expect(Math.hypot(dx, dy)).toBeCloseTo(d.scye.eBelowB, 6);
    // Read off the coat's drafted front scye, so it moved with it: 53.6 while the scye was five
    // pinned clothoids, 53.8 as one fair curve.
    expect((Math.atan2(-dy, dx) * 180) / Math.PI).toBeCloseTo(53.8, 1);
  });
});

describe('the armhole, once the sleeve is sewn up', () => {
  /**
   * **The check the tailor asked for**: *"it should be a continous shape when sewn up, did you
   * check that?"* — and no, it had not been. The two halves' heads were measured separately
   * and each was fair on its own; sewn together they met at a **23.6° corner** at the forearm
   * and 7.3° at the hindarm.
   *
   * The armhole is one curve crossing two seams, so the under-half's head has to *continue*
   * the top-half's across each. The book gives that run four points and no direction at all,
   * which is what left the ends free; the join is what supplies them. The direction is carried
   * through the sewn transform — the halves are drafted one over the other, so opening them
   * reflects one across the seam — which is `docs/mistakes.md` §19's rule, and the reason it
   * is not hand-rolled here either.
   *
   * It is **nothing at all** now, at both seams, and measured through the registered join
   * rather than by hand: `breakAcross` puts the top-half's tangent through the same transform
   * `sewnFlat` lays the pieces with, so what it reports is the corner the finished armhole has.
   * Two things got it there — reading each seam's own frame off its drafted run over
   * `JOIN_ALIGNMENT_CHORD`, the 2in the join is actually fitted on, and taking the head's own
   * tangent from the curve instead of a chord across its first samples. The first was worth
   * 4.5° at the hindarm and the second half a degree at the forearm.
   */
  it('runs the head on across both seams', () => {
    const { edges } = draftSleevePieces(m);
    const joins = sleeveJoins(m);
    const world = (path: Path): Path => applyToPath(FLIP, path);
    const top = world(edges['top sleevehead']!);
    const under = world(edges['under sleevehead']!);
    const sewn = (name: 'forearmSeam' | 'hindarmSeam') => {
      const def = joins[name]!;
      return sewnFlat(def.onto.side, def.moving.side, def.overlap);
    };
    // Walked from 7 round to 2 and on into the under-half at S16, then the same the other way
    // round at 7 — each time the piece that stays put is the one the armhole arrives on.
    expect(breakAcross(reverseRun(top), under, sewn('forearmSeam'))).toBeLessThan(0.2);
    expect(breakAcross(top, reverseRun(under), sewn('hindarmSeam'))).toBeLessThan(0.2);
  });

  /**
   * ...and no curvature step where the under-half's own three spans meet, which is what
   * `fairThrough` solves for. A Catmull-Rom through the same four points steps by 0.09/in at 21.
   */
  it('crosses 21 and 20 with no step in the curvature', () => {
    const { edges } = draftSleevePieces(m);
    const q = sample(edges['under sleevehead']!.segments, edges['under sleevehead']!.start);
    const k = (i: number, w: number): number => {
      const a = q[i - w]!;
      const b = q[i]!;
      const c = q[i + w]!;
      const A = Math.hypot(b.x - a.x, b.y - a.y);
      const B = Math.hypot(c.x - b.x, c.y - b.y);
      const C = Math.hypot(c.x - a.x, c.y - a.y);
      const area = ((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)) / 2;
      return A * B * C < 1e-12 ? 0 : (4 * area) / (A * B * C);
    };
    let worst = 0;
    for (let i = 4; i < q.length - 5; i++) worst = Math.max(worst, Math.abs(k(i + 1, 3) - k(i, 3)));
    expect(worst).toBeLessThan(0.03);
  });

  /**
   * ...and which end lands on which, which is the join's whole content and the tailor's own
   * words: *"when you flip the underarm shape over, 7 and S19 are going to be overlapping.
   * […] point 2 and S16 (with the shape mirrored) would be overlapping."*
   *
   * A cut edge onto a **notch**, not a corner onto a corner — the top-half's head is drawn out
   * to 2 and 7, the under-half's between S16 and S19 — and it is the whole reason the two
   * halves' heads read as one armhole rather than as two curves a quarter inch out of step.
   * The determinant is −1 because the halves are drafted one over the other, so opening them
   * reflects one; `docs/mistakes.md` §19.
   */
  it('lands the under-half\'s notches on the top-half\'s corners', () => {
    const joins = sleeveJoins(m);
    for (const [join, [corner, notch]] of [
      ['forearmSeam', ['2', 'S16']],
      ['hindarmSeam', ['7', 'S19']],
    ] as const) {
      const def = joins[join]!;
      const sewn = sewnFlat(def.onto.side, def.moving.side, def.overlap);
      const landed = apply(sewn, flipPoint(p[notch]));
      const onto = flipPoint(p[corner]);
      expect(Math.hypot(landed.x - onto.x, landed.y - onto.y)).toBeLessThan(1e-9);
      expect(sewn.a * sewn.d - sewn.b * sewn.c).toBeCloseTo(-1, 9);
    }
  });
});

it('fairs the whole trial crown while preserving the tangent at 2 and rear stations', () => {
  const base = draftSleevePieces(m);
  const original = base.edges['top sleevehead']!;
  for (const amount of [-0.125, 0.125, 0.25, 0.375]) {
    const trial = draftSleevePieces(m, undefined, amount);
    const head = trial.edges['top sleevehead']!;
    expect(trial.points).toEqual(base.points);
    expect(trial.rings.undersleeve).toEqual(base.rings.undersleeve);
    expect(head.start).toEqual(original.start);
    const direction = (a: Point, b: Point) => Math.atan2(b.y - a.y, b.x - a.x);
    const curvature = (a: Point, b: Point, c: Point) => {
      const x = b.x - a.x, y = b.y - a.y;
      return 2 * (x * (c.y - b.y) - y * (c.x - b.x)) / (3 * Math.hypot(x, y) ** 3);
    };
    let previous = head.start;
    let k: number | undefined;
    let rear = false;
    const offsets = head.segments.map((s, i) => {
      const old = original.segments[i]!;
      if (s.kind !== 'cubic' || old.kind !== 'cubic') throw new Error('Expected cubic sleevehead');
      if (!i) expect(direction(previous, s.c1)).toBeCloseTo(direction(previous, old.c1), 9);
      if (k !== undefined) expect(curvature(previous, s.c1, s.c2)).toBeCloseTo(k, 8);
      k = -curvature(s.to, s.c2, s.c1);
      previous = s.to;
      if (s.to.x === base.points['6'].x) rear = true;
      if (rear) expect(s.to).toEqual(old.to);
      return (s.to.y - old.to.y) / amount;
    });
    expect(rear).toBe(true);
    expect(Math.max(...offsets)).toBeCloseTo(1, 2);
    expect(Math.min(...offsets)).toBeGreaterThanOrEqual(0);
  }
});


it('lowers the trial crown while keeping its pitch ends and shortening the head', () => {
  const original = draftSleevePieces().edges['top sleevehead']!;
  const lowered = draftSleevePieces(undefined, undefined, 'lower-quarter').edges['top sleevehead']!;
  expect(lowered.start).toEqual(original.start);
  expect(lowered.segments.at(-1)!.to).toEqual(original.segments.at(-1)!.to);
  expect(edgeLength(lowered)).toBeLessThan(edgeLength(original) - 0.1);
  const before = sample(original.segments, original.start);
  const after = sample(lowered.segments, lowered.start);
  expect(Math.min(...after.map(p => p.x))).toBeGreaterThan(Math.min(...before.map(p => p.x)) + 0.15);
});
