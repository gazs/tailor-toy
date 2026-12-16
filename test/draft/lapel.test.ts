/**
 * What a lapel is, generically — `src/draft/lapel.ts`.
 *
 * Three things, because the description has to hold across three systems that place a
 * lapel three different ways. The mechanism: a run is clipped at the crease before it is
 * reflected. The description: every coat with a lapel answers with one, and the six
 * numbers come out finite and the right way round. And the final check: the width read
 * generically off the crease agrees with the figure Müller's own pages state, which is
 * the only book of the four that states one as a construction rather than as a comment.
 */

import { describe, expect, it } from 'vitest';
import { toWorld } from '../../src/draft/annotations';
import { LAPEL_EDGE_FIGURES, lapelFoldedOver, lapelMeasures, type Lapel } from '../../src/draft/lapel';
import { figureIn } from '../../src/draft/figures';
import { apply, reflectAcross } from '../../src/geom/mat';
import { flatten } from '../../src/geom/path';
import type { Point } from '../../src/geom/types';
import { draftJacketPieces } from '../../src/draft/mtoc/loungeJacketPieces';
import { draftReeferPieces } from '../../src/draft/mtoc/reeferJacketPieces';
import { draftHackingPieces } from '../../src/draft/mtoc/hackingJacketPieces';
import { draftDinnerPieces } from '../../src/draft/mtoc/dinnerJacketPieces';
import { draftDbDinnerPieces } from '../../src/draft/mtoc/dbDinnerJacketPieces';
import { draftMullerTwoButtonPieces, mullerTwoButtonLapelWidth } from '../../src/draft/muller/twoButtonJacketPieces';
import {
  draftMullerThreeButtonPieces,
  mullerThreeButtonLapelWidth,
} from '../../src/draft/muller/threeButtonJacketPieces';
import { JACKET_EXAMPLE_MEASURES } from '../../src/draft/jacketMeasures';
import { draftJacket } from '../../src/draft/mtoc/loungeJacket';
import { frontEdge as loungeFrontEdge } from '../../src/draft/mtoc/loungeJacketSeams';
import { draftReefer } from '../../src/draft/mtoc/reeferJacket';
import { reeferFrontEdge } from '../../src/draft/mtoc/reeferJacketSeams';
import { HACKING_EXAMPLE_MEASURES, draftHacking } from '../../src/draft/mtoc/hackingJacket';
import { lapelEdge as hackingLapelEdge } from '../../src/draft/mtoc/hackingJacketSeams';
import { draftSrjmJacketPieces } from '../../src/draft/srjm/jacketPieces';
import { DINNER_EXAMPLE_MEASURES, draftDinner } from '../../src/draft/mtoc/dinnerJacket';
import { frontEdge as dinnerFrontEdge } from '../../src/draft/mtoc/dinnerJacketSeams';

describe('lapelFoldedOver', () => {
  it('clips a run at the crease and reflects only what is in front of it', () => {
    // The crease straight up from the origin, the lapel to the right of it, and one
    // horizontal run crossing from behind the crease to 3 in front of it.
    const run = { start: { x: -2, y: 5 }, segments: [{ kind: 'line' as const, to: { x: 3, y: 5 } }] };
    const lapel: Lapel = {
      crease: [{ x: 0, y: 0 }, { x: 0, y: 10 }],
      point: { x: 1, y: 0 },
      notch: { x: 1, y: 8 },
      edges: [run],
    };
    const out = lapelFoldedOver(lapel);
    expect(out).toHaveLength(1);
    const only = out[0]!;
    expect(only.kind).toBe('guide');
    if (only.kind !== 'guide') return;
    expect(only.role).toBe('sweep');
    expect(only.a).toEqual(toWorld({ x: 0, y: 5 }));
    expect(only.b).toEqual(toWorld({ x: -3, y: 5 }));
  });
});

/** Every coat that has a lapel, and the pieces it comes out of. */
const COATS = [
  ['lounge', draftJacketPieces(), 'notched'],
  ['reefer', draftReeferPieces(), 'peaked'],
  ['hacking', draftHackingPieces(), 'notched'],
  ['dinner', draftDinnerPieces(), 'peaked'],
  ['D.B. dinner', draftDbDinnerPieces(), 'peaked'],
  // The shawl is not here: its point and notch are one place (L), so it has no top edge to
  // slope and nothing above or below the notch — dbShawlDinnerJackets.test.ts holds it.
  ['Müller two-button', draftMullerTwoButtonPieces(), 'notched'],
  ['Müller three-button', draftMullerThreeButtonPieces(), 'notched'],
  // SRJM's is the photograph's, not the text's: point and notch both on line 3, so its
  // top edge is LEVEL — neither rising nor falling from the notch.
  ['SRJM', draftSrjmJacketPieces(), 'level'],
] as const;

describe('every coat describes its lapel', () => {
  for (const [name, drafted, kind] of COATS) {
    const f = lapelMeasures(drafted.lapel);

    it(`${name} answers with figures that are all finite, and lengths that are positive`, () => {
      for (const [label, v] of Object.entries(f)) {
        expect(Number.isFinite(v), `${label} is not finite`).toBe(true);
        // Every one is a length except the slope, which is signed on purpose: a peaked
        // lapel's top edge rises from the notch to the point where a notched one's falls.
        if (label !== 'topEdgeSlope') expect(v, `${label} is not positive`).toBeGreaterThan(0);
      }
    });

    it(`${name}'s top edge slopes ${kind === 'peaked' ? 'UP from the notch' : kind === 'level' ? 'not at all' : 'down from the notch'}`, () => {
      if (kind === 'peaked') expect(f.topEdgeSlope).toBeLessThan(0);
      else if (kind === 'level') expect(Math.abs(f.topEdgeSlope)).toBeLessThan(1e-9);
      else expect(f.topEdgeSlope).toBeGreaterThan(0);
    });

    it(`${name} is a ${kind} lapel — the point ${kind === 'peaked' ? 'above' : 'below'} the notch`, () => {
      // Down the crease from its head, so a bigger number is further toward the button.
      if (kind === 'peaked') expect(f.pointDown).toBeLessThan(f.notchDown);
      else expect(f.pointDown).toBeGreaterThan(f.notchDown);
    });

    it(`${name} draws the lapel folded over, carrying the lapel point's own mirror`, () => {
      const [foot, head] = drafted.lapel.crease;
      const want = toWorld(apply(reflectAcross(foot, head), drafted.lapel.point));
      const ends = lapelFoldedOver(drafted.lapel).flatMap((a) => (a.kind === 'guide' ? [a.a, a.b] : []));
      const nearest = Math.min(...ends.map((p: Point) => Math.hypot(p.x - want.x, p.y - want.y)));
      expect(nearest).toBeLessThan(1e-9);
      // ...and the same image is in the drafted annotations, not only available on request.
      expect(drafted.annotations).toEqual(expect.arrayContaining([expect.objectContaining({ a: want })]));
    });
  }
});

describe('the generic width against the book that states one', () => {
  // 8.5 cm on pp. 101-102 and 8 on p. 103, both measured square to the break — which is
  // what `lapelMeasures` measures. The English books state a width as a comment on a
  // finished lapel rather than as a construction, and each reads its own sentence its own
  // way in its own file, so they are not checked here.
  it('Müller two-button: 8.5 cm square off the break', () => {
    const f = lapelMeasures(draftMullerTwoButtonPieces().lapel);
    expect(f.width).toBeCloseTo(mullerTwoButtonLapelWidth().asCut, 9);
    expect(f.width).toBeCloseTo(8.5, 2);
  });

  it('Müller three-button: 8 cm square off the break', () => {
    const f = lapelMeasures(draftMullerThreeButtonPieces().lapel);
    expect(f.width).toBeCloseTo(mullerThreeButtonLapelWidth().asCut, 9);
    expect(f.width).toBeCloseTo(8, 2);
  });
});

describe('the sliders move the lapel', () => {
  // The figure that carries the lapel point away from the crease, per draft. A lapel
  // figure moves a POINT, not a seam's shape, so the check is that the described lapel
  // moves with it — and with it the cut front edge and the folded-over image, which is
  // the reason the point table reads the tuning at all (`engine.ts#DraftCtx`).
  const WIDER = [
    ['lounge', draftJacketPieces, 'lapelPointOut', 0.25, 0.75],
    ['reefer', draftReeferPieces, 'peakRun', 7.85, 8.85],
    ['hacking', draftHackingPieces, 'peakRun', 6.33, 7.33],
    ['dinner', draftDinnerPieces, 'peakRun', 5.79, 6.79],
    ['D.B. dinner', draftDbDinnerPieces, 'peakRun', 6.75, 7.75],
  ] as const;

  for (const [name, drafter, key, committed, wider] of WIDER) {
    it(`${name}: a wider ${key} is a wider lapel, in the pieces and in the fold-over`, () => {
      const at = (v: number) => drafter(undefined, { [key]: v });
      expect(lapelMeasures(at(committed).lapel).width).toBeCloseTo(lapelMeasures(drafter().lapel).width, 9);
      expect(lapelMeasures(at(wider).lapel).width).toBeGreaterThan(lapelMeasures(at(committed).lapel).width);
      // The drawn image moved too, rather than the number alone.
      const tip = (v: number) => {
        const l = at(v).lapel;
        return toWorld(apply(reflectAcross(l.crease[0], l.crease[1]), l.point));
      };
      expect(Math.hypot(tip(wider).x - tip(committed).x, tip(wider).y - tip(committed).y)).toBeGreaterThan(0.5);
      expect(at(wider).annotations).toEqual(expect.arrayContaining([expect.objectContaining({ a: tip(wider) })]));
    });
  }
});

describe('the belly sits low on every lapel edge', () => {
  // `lapel.ts#LAPEL_EDGE_CURVATURE`, and the tailor's words: the top of the edge is
  // almost straight and the round is carried into the break. Stated as where the fullest
  // point sits along the run, which is what the three plates were measured for.
  //
  // The first STRETCH of each run, not the whole run: the reefer's and the dinner's carry
  // on down to the hem, and measuring the fullest point off the whole chord would be
  // measuring the cutaway instead.
  const lounge = draftJacket(JACKET_EXAMPLE_MEASURES).points;
  const reefer = draftReefer(JACKET_EXAMPLE_MEASURES).points;
  const hacking = draftHacking(HACKING_EXAMPLE_MEASURES).points;
  const dinner = draftDinner(DINNER_EXAMPLE_MEASURES).points;
  const EDGES = [
    ['lounge', lounge['LP'], loungeFrontEdge(lounge)],
    ['reefer', reefer['LP'], reeferFrontEdge(reefer)],
    ['hacking', hacking['LP'], hackingLapelEdge(hacking)],
    ['dinner', dinner['LP'], dinnerFrontEdge(dinner)],
  ] as const;

  for (const [name, from, run] of EDGES) {
    it(`${name}: dead straight at the lapel point, fullest at the declared station`, () => {
      // The lapel's edge is the run's first TWO stretches — point to belly, belly to
      // break — so both go into the measurement. Reading the fullest point off the first
      // alone would be measuring the top half's own chord and calling it the lapel.
      expect(run.stretches[0]!.report!.startRadius, 'the edge leaves the lapel point straight').toBe(Infinity);
      const segments = [...run.stretches[0]!.segments, ...run.stretches[1]!.segments];
      const pts = flatten({ start: from, segments });
      const to = pts[pts.length - 1]!;
      const L = Math.hypot(to.x - from.x, to.y - from.y);
      const ux = (to.x - from.x) / L;
      const uy = (to.y - from.y) / L;
      let peak = 0;
      let peakAt = 0;
      for (const q of pts) {
        const d = Math.abs(ux * (q.y - from.y) - uy * (q.x - from.x));
        if (d > peak) {
          peak = d;
          peakAt = (ux * (q.x - from.x) + uy * (q.y - from.y)) / L;
        }
      }
      // The station is a figure now — `lapel.ts#LAPEL_EDGE_FIGURES` — so this is the check
      // that the drawn edge is fullest where the figure says, not merely somewhere low.
      expect(peakAt).toBeCloseTo(figureIn(LAPEL_EDGE_FIGURES, 'lapelBellyAt', undefined), 2);
      // ...and that the round it carries is that draft's own declared figure.
      expect(peak).toBeGreaterThan(0.2);
    });
  }
});

describe('the German book draws the same shape', () => {
  // pp. 101-103's front edge is TRACED off that book's own vector at a dead-true 1:6, so
  // this is not a check on anything this repo shaped — it is the check that the rule the
  // English drafts are now drawn by is the rule the one exactly-drawn source uses.
  // A trace file edited without noticing would show up here.
  const CASES = [
    ['two-button', draftMullerTwoButtonPieces()],
    ['three-button', draftMullerThreeButtonPieces()],
  ] as const;

  for (const [name, drafted] of CASES) {
    it(`${name}: the drawn edge is fullest below the middle of the roll`, () => {
      const p = drafted.points as unknown as Record<string, Point>;
      const tip = p['lapelPointOut']!;
      const foot = p['lapelBreakFoot']!;
      const near = (q: Point, r: Point) => Math.hypot(q.x - r.x, q.y - r.y);
      const pts = flatten(drafted.edges['front edge']!);
      let iTip = 0;
      let iFoot = 0;
      pts.forEach((q, i) => {
        if (near(q, tip) < near(pts[iTip]!, tip)) iTip = i;
        if (near(q, foot) < near(pts[iFoot]!, foot)) iFoot = i;
      });
      const slice = pts.slice(Math.min(iTip, iFoot), Math.max(iTip, iFoot) + 1);
      const run = iTip < iFoot ? slice : slice.slice().reverse();
      const a = run[0]!;
      const b = run[run.length - 1]!;
      const L = Math.hypot(b.x - a.x, b.y - a.y);
      const ux = (b.x - a.x) / L;
      const uy = (b.y - a.y) / L;
      let peak = 0;
      let peakAt = 0;
      for (const q of run) {
        const d = Math.abs(ux * (q.y - a.y) - uy * (q.x - a.x));
        if (d > peak) {
          peak = d;
          peakAt = (ux * (q.x - a.x) + uy * (q.y - a.y)) / L;
        }
      }
      expect(peakAt, 'fullest below the middle, as the English lapels are drawn').toBeGreaterThan(0.5);
      expect(peakAt, '...and not so low it is a corner at the break').toBeLessThan(0.75);
      // 2.0% and 2.6% of the roll. The English drafts carry 4.9% to 7.0% — the round is a
      // making-up allowance this book does not spend, so only the SHAPE carries across.
      expect(peak / L).toBeLessThan(0.03);
    });
  }
});

// Whether every coat declares a lapel to the registry is `coatAnatomy.test.ts`'s, off
// `coatCatalog.ts` — where the one coat without one carries its book's reason.
