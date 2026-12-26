/**
 * The inseams must come out the same length.
 *
 * Confirmed by the tailor as a rule of this system, not a quirk of one draft:
 * the topside's inseam and the underside's are sewn to each other, so if they
 * are not the same length one of them has to be eased or stretched to fit, and
 * a draft that needs that has been drafted wrong.
 *
 * So this file is generic over the draft, and every trouser draft is expected
 * to pass it. Not all do yet — see the `it.fails` cases, which locate the
 * discrepancy exactly.
 */

import { CPG18_NORMAL_TROUSER_POINTS } from '../../src/draft/cpg18/normalTrousers';
import { CPG18_CORPULENT_TROUSER_POINTS } from '../../src/draft/cpg18/corpulentTrousers';
import { CPG18_PLEATED_TROUSER_POINTS } from '../../src/draft/cpg18/pleatedTrousers';
import { describe, expect, it } from 'vitest';
import { EXAMPLE_MEASURES, SEAM_ALLOWANCE } from '../../src/draft/measures';
import { draftNormalTrousers, NORMAL_TROUSER_POINTS } from '../../src/draft/cpg/normalTrousers';
import { draftNormalTrouserPieces } from '../../src/draft/cpg/normalTrouserPieces';
import { CPG19_NORMAL_EXAMPLE_MEASURES, draftCpg19NormalTrousers } from '../../src/draft/cpg19/normalTrousers';
import { draftCpg19NormalTrouserPieces } from '../../src/draft/cpg19/normalTrouserPieces';
import { CPG19_CORPULENT_EXAMPLE_MEASURES, draftCpg19CorpulentTrousers } from '../../src/draft/cpg19/corpulentTrousers';
import { draftCpg19CorpulentPieces } from '../../src/draft/cpg19/corpulentTrouserPieces';
import { CPG19_PLEATED_EXAMPLE_MEASURES, draftCpg19PleatedTrousers } from '../../src/draft/cpg19/pleatedTrousers';
import { draftCpg19PleatedPieces } from '../../src/draft/cpg19/pleatedTrouserPieces';
import { PLEATED_EXAMPLE_MEASURES, draftPleatedTrousers } from '../../src/draft/cpg/pleatedTrousers';
import { draftPleatedTrouserPieces } from '../../src/draft/cpg/pleatedTrouserPieces';
import { CORPULENT_EXAMPLE_MEASURES, draftCorpulentTrousers } from '../../src/draft/cpg/corpulentTrousers';
import { draftCorpulentTrouserPieces } from '../../src/draft/cpg/corpulentTrouserPieces';
import { PLAIN_TOP_EXAMPLE_MEASURES, draftPlainTopTrousers } from '../../src/draft/mtoc/plainTopTrousers';
import { draftPlainTopTrouserPieces } from '../../src/draft/mtoc/plainTopTrouserPieces';
import { PLEATED_TOP_EXAMPLE_MEASURES, draftPleatedTopTrousers } from '../../src/draft/mtoc/pleatedTopTrousers';
import { draftPleatedTopTrouserPieces } from '../../src/draft/mtoc/pleatedTopTrouserPieces';
import {
  FC_PLAIN_TOP_EXAMPLE_MEASURES,
  draftFcPlainTopTrousers,
} from '../../src/draft/firstCourse/plainTopTrousers';
import { draftFcPlainTopPieces } from '../../src/draft/firstCourse/plainTopTrouserPieces';
import {
  FC_PLEATED_EXAMPLE_MEASURES,
  draftFcPleatedTrousers,
} from '../../src/draft/firstCourse/pleatedTrousers';
import { draftFcPleatedPieces } from '../../src/draft/firstCourse/pleatedTrouserPieces';
import {
  PLUS_FOURS_EXAMPLE_MEASURES,
  UNDERSIDE_WIDENING,
  draftPlusFours,
} from '../../src/draft/mtoc/plusFoursTrousers';
import { CUTS, CUT_EXCESS_A_SIDE, draftPlusFoursPieces } from '../../src/draft/mtoc/plusFoursTrouserPieces';
import {
  FC_PLUS_FOURS_EXAMPLE_MEASURES,
  UNDERSIDE_FULLNESS as FC_UNDERSIDE_FULLNESS,
  draftFcPlusFours,
} from '../../src/draft/firstCourse/plusFoursTrousers';
import { draftFcPlusFoursPieces } from '../../src/draft/firstCourse/plusFoursTrouserPieces';
import { ONE_PLEAT_EXAMPLE_MEASURES, BACK_INSEAM_SHORTEN, BACK_LEG_ADD, draftOnePleatTrousers } from '../../src/draft/muller/onePleatTrousers';
import { draftOnePleatTrouserPieces } from '../../src/draft/muller/onePleatTrouserPieces';
import {
  TWO_PLEAT_EXAMPLE_MEASURES,
  BACK_INSEAM_SHORTEN as TWO_PLEAT_SHORTEN,
  BACK_LEG_ADD as TWO_PLEAT_LEG_ADD,
  draftTwoPleatTrousers,
} from '../../src/draft/muller/twoPleatTrousers';
import { draftTwoPleatTrouserPieces } from '../../src/draft/muller/twoPleatTrouserPieces';
import {
  DART_EXAMPLE_MEASURES,
  BACK_INSEAM_SHORTEN as DART_SHORTEN,
  BACK_LEG_ADD as DART_LEG_ADD,
  draftDartTrousers,
} from '../../src/draft/muller/dartTrousers';
import { draftDartTrouserPieces } from '../../src/draft/muller/dartTrouserPieces';
import {
  NO_DART_EXAMPLE_MEASURES,
  BACK_INSEAM_SHORTEN as NO_DART_SHORTEN,
  BACK_LEG_ADD as NO_DART_LEG_ADD,
  draftNoDartTrousers,
} from '../../src/draft/muller/noDartTrousers';
import { draftNoDartTrouserPieces } from '../../src/draft/muller/noDartTrouserPieces';
import { WEST_END_EXAMPLE_MEASURES, draftWestEndTrousers } from '../../src/draft/mtoc/westEndTrousers';
import { VINCENT_EXAMPLE_MEASURES } from '../../src/draft/vincent/flyFrontTrousers';
import { draftVincentPieces } from '../../src/draft/vincent/flyFrontTrouserPieces';
import { draftWestEndTrouserPieces } from '../../src/draft/mtoc/westEndTrouserPieces';
import { runStart, type SeamRun } from '../../src/draft/seams';
import { DRAFT_MODULES } from '../../src/draft/modules';
import { runLength as lengthOf, runPointAtLength } from '../../src/geom/arclen';
import { dist, normalize, sub } from '../../src/geom/vec';
import { startTangent } from '../../src/geom/path';
import type { Point } from '../../src/geom/types';

const MULLER_KEYS = ['muller-one-pleat-trousers', 'muller-two-pleat-trousers', 'muller-dart-trousers', 'muller-no-dart-trousers'];

/**
 * The two plus-fours are enrolled in suites of their own at the bottom of this file,
 * and for a narrower reason than the Müller drafts: they *do* use the English sweep,
 * and three of the four rows above would hold for them. What they cannot join is the
 * fourth — "runs both lower legs at exactly the same length" — because both books
 * widen the underside more at the small than at the hem, so the two lower legs are
 * not translates of each other and are not meant to be. Nor can they join the
 * leg-widths suite, which is written against a knee and a bottom measure and these
 * drafts take neither.
 *
 * The First Course one has a second reason: it is the **only English draft here whose
 * leg seams come out the same length**, so the `it.fails` above would pass and turn
 * the suite red for the wrong reason.
 */
import { ENTRIES as trouserCatalog } from '../../src/draft/trouserCatalog';

// Diagrams 4–7 place the forks directly. The split calf and the ski catches
// leave different ends to the two upper runs. Measure up to those ends.
const sportsRuns = [
  { key: 'cpg-plus-fours-trousers', front: 25.2498, back: 25.3968 },
  { key: 'cpg-breeches-trousers', front: 15.2719, back: 18.0324 },
  { key: 'cpg-jodhpurs-trousers', front: 14.9981, back: 17.5857 },
  { key: 'cpg-ski-trousers', front: 30.7830, back: 27.5199 },
];
it.each(sportsRuns)('$key walks each inseam from the fork to its panel end', ({key, front, back}) => {
  const e = trouserCatalog.find(x => x.key === key)!;
  const built = e.build(e.example);
  const { onto, moving } = e.joins.inseamEdges(built.points, built.seams);
  expect(lengthOf(onto.start, onto.segments)).toBeCloseTo(front, 3);
  expect(lengthOf(moving.start, moving.segments)).toBeCloseTo(back, 3);
});

const PLUS_FOURS_KEYS = ['mtoc-plus-fours-trousers', 'first-course-plus-fours-trousers'];

/**
 * An inseam measured stretch by stretch, as drawn: `lowerLeg` is the ruled run
 * from hem to knee, `fork` the shaped run from knee up into the crotch. Kept
 * separate because that is where the discrepancy turns out to live, and a
 * total alone would not say so.
 */
interface Inseam {
  readonly total: number;
  readonly lowerLeg: number;
  readonly fork: number;
}

function measure<Id extends string>(points: Record<Id, Point>, run: SeamRun<Id>): Inseam {
  let from = runStart(points, run.from);
  const parts: number[] = [];
  for (const stretch of run.stretches) {
    parts.push(lengthOf(from, stretch.segments));
    from = points[stretch.to];
  }
  const [lowerLeg, fork] = parts;
  if (lowerLeg === undefined || fork === undefined || parts.length !== 2) {
    throw new Error(`measure: expected an inseam of two stretches, got ${parts.length}`);
  }
  return { total: lowerLeg + fork, lowerLeg, fork };
}

/** Each draft's two inseams, plus the points its length-matching sweep uses. */
const DRAFTS = [
  (() => {
    const points = draftNormalTrousers(EXAMPLE_MEASURES).points;
    const { seams } = draftNormalTrouserPieces(EXAMPLE_MEASURES);
    return {
      name: 'Normal Trousers',
      key: 'cpg-normal-trousers',
      topside: measure(points, seams['topside inseam']!),
      underside: measure(points, seams['underside inseam']!),
      points: points as Record<string, Point>,
      /** The pivot the book's length-matching sweep uses, and the points either side. */
      pivot: '14',
      topsideFork: '9',
      undersideFork: '16',
      undersideKnee: '17',
      // Its 16 is PLACED by the tailor (`cpg/normalTrousers.ts#FORK_FROM_O`),
      // 0.22in inside the sweep's arc, so the sweep device does not hold here and
      // the two tests that pin it are skipped for this draft.
      placedForkTable: NORMAL_TROUSER_POINTS,
      measures: EXAMPLE_MEASURES,
      knee: { topside: '14', underside: '17', side: '15' },
      bottom: { topside: '12', underside: '18', side: '13' },
    };
  })(),
  (() => {
    const points = draftCpg19NormalTrousers(CPG19_NORMAL_EXAMPLE_MEASURES).points;
    const { seams } = draftCpg19NormalTrouserPieces(CPG19_NORMAL_EXAMPLE_MEASURES);
    return {
      // The 19th edition's Diagram 1: the same sweep off the same pivot, on a leg
      // three inches narrower at the knee. If the gap this suite pins is a fact
      // about the construction rather than about one set of measures, it comes out
      // the same here.
      name: 'Normal Trousers (19th ed.)',
      key: 'cpg19-normal-trousers',
      topside: measure(points, seams['topside inseam']!),
      underside: measure(points, seams['underside inseam']!),
      points: points as Record<string, Point>,
      pivot: '14',
      topsideFork: '9',
      undersideFork: '16',
      undersideKnee: '17',
      measures: CPG19_NORMAL_EXAMPLE_MEASURES,
      knee: { topside: '14', underside: '17', side: '15' },
      bottom: { topside: '12', underside: '18', side: '13' },
    };
  })(),
  (() => {
    const points = draftCpg19CorpulentTrousers(CPG19_CORPULENT_EXAMPLE_MEASURES).points;
    const { seams } = draftCpg19CorpulentPieces(CPG19_CORPULENT_EXAMPLE_MEASURES);
    return {
      // The 19th edition's Diagram 2, on the same numbering as the 17th's.
      name: 'Corpulent Trousers (19th ed.)',
      key: 'cpg19-corpulent-trousers',
      topside: measure(points, seams['topside inseam']!),
      underside: measure(points, seams['underside inseam']!),
      points: points as Record<string, Point>,
      pivot: '18',
      topsideFork: '12',
      undersideFork: '31',
      undersideKnee: '32',
      measures: CPG19_CORPULENT_EXAMPLE_MEASURES,
      knee: { topside: '18', underside: '32', side: '17' },
      bottom: { topside: '16', underside: '33', side: '15' },
    };
  })(),
  (() => {
    const points = draftCpg19PleatedTrousers(CPG19_PLEATED_EXAMPLE_MEASURES).points;
    const { seams } = draftCpg19PleatedPieces(CPG19_PLEATED_EXAMPLE_MEASURES);
    return {
      // The 19th edition's Diagram 3, on the same numbering as the 17th's.
      name: 'Pleated Trousers (19th ed.)',
      key: 'cpg19-pleated-trousers',
      topside: measure(points, seams['topside inseam']!),
      underside: measure(points, seams['underside inseam']!),
      points: points as Record<string, Point>,
      pivot: '11',
      topsideFork: '13',
      undersideFork: '26',
      undersideKnee: '27',
      measures: CPG19_PLEATED_EXAMPLE_MEASURES,
      knee: { topside: '11', underside: '27', side: '12' },
      bottom: { topside: '9', underside: '28', side: '10' },
    };
  })(),
  (() => {
    const points = draftPleatedTrousers(PLEATED_EXAMPLE_MEASURES).points;
    const { seams } = draftPleatedTrouserPieces(PLEATED_EXAMPLE_MEASURES);
    return {
      name: 'Pleated Trousers',
      key: 'cpg-pleated-trousers',
      topside: measure(points, seams['topside inseam']!),
      underside: measure(points, seams['underside inseam']!),
      points: points as Record<string, Point>,
      pivot: '11',
      topsideFork: '13',
      undersideFork: '26',
      undersideKnee: '27',
      measures: PLEATED_EXAMPLE_MEASURES,
      knee: { topside: '11', underside: '27', side: '12' },
      bottom: { topside: '9', underside: '28', side: '10' },
    };
  })(),
  (() => {
    const points = draftCorpulentTrousers(CORPULENT_EXAMPLE_MEASURES).points;
    const { seams } = draftCorpulentTrouserPieces(CORPULENT_EXAMPLE_MEASURES);
    return {
      name: 'Corpulent Trousers',
      key: 'cpg-corpulent-trousers',
      topside: measure(points, seams['topside inseam']!),
      underside: measure(points, seams['underside inseam']!),
      points: points as Record<string, Point>,
      // "31 from 12 equals 2½ins." compresses the same sweep, exactly as Diagram
      // 3's "26 from 13" does — and inherits the same discrepancy.
      pivot: '18',
      topsideFork: '12',
      undersideFork: '31',
      undersideKnee: '32',
      measures: CORPULENT_EXAMPLE_MEASURES,
      knee: { topside: '18', underside: '32', side: '17' },
      bottom: { topside: '16', underside: '33', side: '15' },
    };
  })(),
  // The 18th edition's three: the 17th's tables with a few figures moved, so the
  // 17th's pieces over the 18th's points.
  (() => {
    const points = draftNormalTrousers(EXAMPLE_MEASURES, CPG18_NORMAL_TROUSER_POINTS).points;
    const { seams } = draftNormalTrouserPieces(EXAMPLE_MEASURES, {}, CPG18_NORMAL_TROUSER_POINTS);
    return {
      name: 'Normal Trousers (18th ed.)',
      key: 'cpg18-normal-trousers',
      topside: measure(points, seams['topside inseam']!),
      underside: measure(points, seams['underside inseam']!),
      points: points as Record<string, Point>,
      pivot: '14',
      topsideFork: '9',
      undersideFork: '16',
      undersideKnee: '17',
      // The 17th's placed 16, unchanged.
      placedForkTable: CPG18_NORMAL_TROUSER_POINTS,
      measures: EXAMPLE_MEASURES,
      knee: { topside: '14', underside: '17', side: '15' },
      bottom: { topside: '12', underside: '18', side: '13' },
    };
  })(),
  (() => {
    const points = draftCorpulentTrousers(CORPULENT_EXAMPLE_MEASURES, CPG18_CORPULENT_TROUSER_POINTS).points;
    const { seams } = draftCorpulentTrouserPieces(CORPULENT_EXAMPLE_MEASURES, {}, CPG18_CORPULENT_TROUSER_POINTS);
    return {
      name: 'Corpulent Trousers (18th ed.)',
      key: 'cpg18-corpulent-trousers',
      topside: measure(points, seams['topside inseam']!),
      underside: measure(points, seams['underside inseam']!),
      points: points as Record<string, Point>,
      pivot: '18',
      topsideFork: '12',
      undersideFork: '31',
      undersideKnee: '32',
      measures: CORPULENT_EXAMPLE_MEASURES,
      knee: { topside: '18', underside: '32', side: '17' },
      bottom: { topside: '16', underside: '33', side: '15' },
    };
  })(),
  (() => {
    const points = draftPleatedTrousers(PLEATED_EXAMPLE_MEASURES, CPG18_PLEATED_TROUSER_POINTS).points;
    const { seams } = draftPleatedTrouserPieces(PLEATED_EXAMPLE_MEASURES, {}, CPG18_PLEATED_TROUSER_POINTS);
    return {
      name: 'Pleated Trousers (18th ed.)',
      key: 'cpg18-pleated-trousers',
      topside: measure(points, seams['topside inseam']!),
      underside: measure(points, seams['underside inseam']!),
      points: points as Record<string, Point>,
      pivot: '11',
      topsideFork: '13',
      undersideFork: '26',
      undersideKnee: '27',
      measures: PLEATED_EXAMPLE_MEASURES,
      knee: { topside: '11', underside: '27', side: '12' },
      bottom: { topside: '9', underside: '28', side: '10' },
    };
  })(),
  (() => {
    const points = draftPlainTopTrousers(PLAIN_TOP_EXAMPLE_MEASURES).points;
    const { seams } = draftPlainTopTrouserPieces(PLAIN_TOP_EXAMPLE_MEASURES);
    return {
      // MTOC's draft, and it says **nothing new**: the
      // same sweep, the same shortfall, the same 1in of width at the knee. That is
      // the finding — "with point 18 as a pivot, sweep out from 5 to 23" is CPG's
      // "pivoting from 14, sweep from 9 to 16" in MTOC's words, down to inheriting
      // the flaw that the radius it matches is one the underside never walks.
      name: 'Plain-Top Trousers',
      key: 'mtoc-plain-top-trousers',
      topside: measure(points, seams['topside inseam']!),
      underside: measure(points, seams['underside inseam']!),
      points: points as Record<string, Point>,
      pivot: '18',
      topsideFork: '5',
      undersideFork: '23',
      undersideKnee: '24',
      measures: PLAIN_TOP_EXAMPLE_MEASURES,
      knee: { topside: '18', underside: '24', side: '19' },
      bottom: { topside: '15', underside: '25', side: '16' },
    };
  })(),
  (() => {
    const points = draftPleatedTopTrousers(PLEATED_TOP_EXAMPLE_MEASURES).points;
    const { seams } = draftPleatedTopTrouserPieces(PLEATED_TOP_EXAMPLE_MEASURES);
    return {
      // The plain-top's variation, and its inseams say nothing new either: "with
      // point 14 as a pivot, sweep out from 5 to 21" is the same device under new
      // numbers, inheriting the same flaw — the radius it matches is one the
      // underside never walks.
      name: 'Pleated-Top Trousers',
      key: 'mtoc-pleated-top-trousers',
      topside: measure(points, seams['topside inseam']!),
      underside: measure(points, seams['underside inseam']!),
      points: points as Record<string, Point>,
      pivot: '14',
      topsideFork: '5',
      undersideFork: '21',
      undersideKnee: '25',
      measures: PLEATED_TOP_EXAMPLE_MEASURES,
      knee: { topside: '14', underside: '25', side: '15' },
      bottom: { topside: '12', underside: '26', side: '13' },
    };
  })(),
  (() => {
    const points = draftFcPlainTopTrousers(FC_PLAIN_TOP_EXAMPLE_MEASURES).points;
    const { seams } = draftFcPlainTopPieces(FC_PLAIN_TOP_EXAMPLE_MEASURES);
    return {
      // First Course's plain top, and it says **nothing new here
      // either** — which is itself worth pinning. "With 15 as a pivot, sweep out
      // from 5 to 19, making the distance 1/12 scale plus ½in." is MTOC's own
      // instruction with the numbering shuffled, and it inherits the flaw whole:
      // the radius the sweep matches is anchored at the topside's knee, which is
      // a point the underside's inseam never walks from. Three books, three
      // wordings, one device, one shortfall.
      name: 'First Course Plain-Top Trousers',
      key: 'first-course-plain-top-trousers',
      topside: measure(points, seams['topside inseam']!),
      underside: measure(points, seams['underside inseam']!),
      points: points as Record<string, Point>,
      pivot: '15',
      topsideFork: '5',
      undersideFork: '19',
      undersideKnee: '20',
      measures: FC_PLAIN_TOP_EXAMPLE_MEASURES,
      knee: { topside: '15', underside: '20', side: '16' },
      bottom: { topside: '17', underside: '21', side: '18' },
    };
  })(),
] as const;

/**
 * Drafts with **no length-matching sweep at all**, which is a third mechanism and
 * needs its own row shape: no pivot, so none of the four sweep assertions above can
 * be written for them.
 *
 * The First Course pleated draft is the first. Its sibling on pp. 12–13 sweeps —
 * *"With 15 as a pivot, sweep out from 5 to 19, making the distance 1/12 scale plus
 * ½in."* — and this one steps the identical figure out flat along the fork line:
 * *"21 from 5 is 1/12 scale plus ½in."* Same distance, no arc, and therefore none of
 * the sweep's length-matching intent.
 *
 * **And the sign of the error flips**, which is the interesting part. Every sweeping
 * draft in this repo comes out with the **underside short**, because the sweep
 * matches a radius anchored at a point the underside never walks from. This one comes
 * out with the **topside** short. That is not a smaller version of the same fault; it
 * is the fault absent and a different, smaller one in its place — the flat step out
 * along the fork line adds a little more to the underside's fork stretch than the arc
 * would have. Whether the beginners' book simplified the instruction deliberately or
 * lost something in doing so is a question for the tailor.
 */
const NO_SWEEP_DRAFTS = [
  (() => {
    const points = draftFcPleatedTrousers(FC_PLEATED_EXAMPLE_MEASURES).points;
    const { seams } = draftFcPleatedPieces(FC_PLEATED_EXAMPLE_MEASURES);
    return {
      name: 'First Course Pleated Trousers',
      key: 'first-course-pleated-trousers',
      topside: measure(points, seams['topside inseam']!),
      underside: measure(points, seams['underside inseam']!),
      points: points as Record<string, Point>,
      measures: FC_PLEATED_EXAMPLE_MEASURES,
      knee: { topside: '12', underside: '22', side: '13' },
      bottom: { topside: '14', underside: '23', side: '15' },
    };
  })(),
] as const;

/**
 * The fixture above is hand-built, and a new trouser draft would pass this whole
 * suite by being absent from it — the registry-driven suites cover every draft
 * automatically, but this one cannot, because each row carries the draft's own
 * role-equivalent point ids. So the enrollment itself is asserted: every registered
 * trouser module must have a row here, by key, and registering a new draft turns
 * this red until its row is written.
 */
describe('the fixture itself', () => {
  it('enrolls every registered trouser draft', () => {
    const registered = DRAFT_MODULES.filter((m) => m.key.endsWith('-trousers')).map((m) => m.key);
    // The Müller drafts are enrolled in their own suite at the bottom of this
    // file: their forks are placed by a length *transfer*, not the English
    // sweep, so the sweep-shaped rows above cannot describe them.
    expect(
      new Set([
        ...DRAFTS.map((d) => d.key),
        ...NO_SWEEP_DRAFTS.map((d) => d.key),
        ...MULLER_KEYS,
        ...PLUS_FOURS_KEYS,
        ...sportsRuns.map(row => row.key),
        WEST_END.key,
        VINCENT.key,
      ]),
    ).toEqual(new Set(registered));
  });
});


describe.each(DRAFTS)('$name inseams', (d) => {
  const at = (id: string): Point => {
    const p = d.points[id];
    if (p === undefined) throw new Error(`no point ${id}`);
    return p;
  };

  const forkPlaced = 'placedForkTable' in d;

  if (forkPlaced) {
    it('keeps 16 at the tailor’s fixed offsets from O as the measures change', () => {
      const resized = { ...EXAMPLE_MEASURES, waist: 36, seat: 42, leg: 33, sideseam: 47 };
      for (const m of [EXAMPLE_MEASURES, resized]) {
        const { points } = draftNormalTrousers(m, d.placedForkTable);
        expect(points['16'].x - points.O.x).toBeCloseTo(-5.375, 9);
        expect(points['16'].y - points.O.y).toBeCloseTo(-0.5, 9);
      }
    });

    it('accounts for the extra inseam shortfall from placing 16 inside the sweep', () => {
      const radius = dist(at(d.pivot), at(d.topsideFork));
      const placed = dist(at(d.pivot), at(d.undersideFork));
      const walked = dist(at(d.undersideKnee), at(d.undersideFork));
      // On the book’s measures, placement and the knee offset both shorten the seam.
      expect(radius - placed).toBeCloseTo(0.22, 2);
      expect(placed).toBeGreaterThan(walked);
      expect(d.topside.total - d.underside.total).toBeCloseTo(0.36, 2);
    });
  }

  it.skipIf(forkPlaced)('has the book’s length-matching sweep set the underside fork at the topside inseam’s radius', () => {
    // This is the device: pivot at the knee, radius out to the topside's fork,
    // and the underside's fork lands on that arc. Exact, and the reason the
    // instruction is a sweep rather than a measurement.
    expect(dist(at(d.pivot), at(d.undersideFork))).toBeCloseTo(dist(at(d.pivot), at(d.topsideFork)), 9);
  });

  it('runs both lower legs, hem to knee, at exactly the same length', () => {
    // The underside's knee is a 1in sideways offset of the topside's, and its
    // hem likewise, so below the knee the two seams are translates of each
    // other. Whatever the discrepancy above the knee is, it is not from here.
    expect(d.underside.lowerLeg).toBeCloseTo(d.topside.lowerLeg, 9);
  });

  /**
   * Where the discrepancy comes from, pinned so that a change to any of it
   * shows up here rather than silently moving the fork.
   *
   * The sweep makes `|pivot -> undersideFork|` equal to `|pivot -> topsideFork|`
   * exactly. But the underside's inseam does not start at the pivot — it starts
   * at its own knee point, an inch to the side — so what the underside actually
   * walks is `|undersideKnee -> undersideFork|`, which is shorter. The book's
   * device matches a radius that one of the two seams never travels.
   */
  it('puts the whole discrepancy in the fork stretch, and none of it below the knee', () => {
    expect(d.underside.fork).toBeLessThan(d.topside.fork);
    expect(d.topside.total - d.underside.total).toBeCloseTo(d.topside.fork - d.underside.fork, 9);
  });

  it.skipIf(forkPlaced)('leaves the underside short by the gap between the sweep’s radius and the seam the underside walks', () => {
    const radius = dist(at(d.pivot), at(d.undersideFork));
    const walked = dist(at(d.undersideKnee), at(d.undersideFork));
    // Chords, against a difference of arcs — so this is close rather than exact,
    // and only as close as the shaping allows. On Normal and on Pleated the
    // underside is a placed shaper stretch (`NORMAL_LEG_FIGURES`,
    // `PLEATED_LEG_FIGURES` — Long Curve 2 face up) bowing fuller than the
    // plain topside, which lengthens it a sixteenth to an eighth more and hides
    // that much of the gap — Pleated's fuller lay hides 0.145. The residue is
    // shaping, not the cause.
    expect(Math.abs(d.topside.total - d.underside.total - (radius - walked))).toBeLessThan(0.16);
  });

  /**
   * The rule itself.
   *
   * `it.fails` because the drafts do not satisfy it yet, and the reason is a
   * question for the tailor rather than a bug to fix by moving a point. It is
   * *not* the 1in at the underside's knee — the tailor has settled that as
   * **width**, the four seams drafted onto the underside (the leg-widths suite
   * below pins the ruling) — and settling it killed the hope that the two
   * inseams would match once the right lines were compared: insetting both
   * edges by their ¼in leaves the gap about as drafted. What survives is that
   * the book's length-matching sweep is anchored at 14, a point the underside's
   * inseam never walks from. §8 of the reading doc has both halves.
   *
   * Marked this way rather than deleted so the suite goes **red the moment
   * someone makes it pass** — at which point this becomes a plain `it`, and the
   * two gap-pinning tests above it come out.
   */
  it.fails('comes out the same length on topside and underside', () => {
    expect(d.underside.total).toBeCloseTo(d.topside.total, 2);
  });
});

/**
 * The drafts with no sweep at all. Two of the four rows above still apply; the two
 * that name a pivot cannot.
 */
/**
 * The West End trousers, in a suite of their own, for two reasons at once. No
 * sweep and no transfer: 13 is stepped out flat along the fork line ("13 from 6
 * is ⅙ scale less ½″") and dropped ¼in, so the sweep-shaped rows cannot
 * describe it. And no knee measure: both leg seams are ruled straight to the
 * bottom and the knee falls where they cross the knee line, so the leg-widths
 * suite — written against a knee measure — cannot enroll it either; its bottom
 * arithmetic is asserted here instead.
 */
const WEST_END = (() => {
  const points = draftWestEndTrousers(WEST_END_EXAMPLE_MEASURES).points;
  const { seams } = draftWestEndTrouserPieces(WEST_END_EXAMPLE_MEASURES);
  return {
    key: 'mtoc-west-end-trousers',
    points,
    topside: measure(points, seams['topside inseam']!),
    underside: measure(points, seams['underside inseam']!),
  };
})();

describe('West End Trousers inseams', () => {
  const d = WEST_END;
  const p = d.points;

  it('runs both lower legs, hem to knee, at exactly the same length', () => {
    // The underside's knee and hem are both the plate's printed 1in sideways of
    // the topside's, so below the knee the two seams are translates of each other.
    expect(d.underside.lowerLeg).toBeCloseTo(d.topside.lowerLeg, 9);
  });

  it('puts the whole discrepancy in the fork stretch, and none of it below the knee', () => {
    expect(d.topside.total - d.underside.total).toBeCloseTo(d.topside.fork - d.underside.fork, 9);
  });

  it('leaves the UNDERSIDE short, unlike every other English draft here', () => {
    // The sign is the finding, and it is the third one this family of tests has
    // collected: the sweeping drafts leave the underside long by an eighth to a
    // quarter, First Course's flat step leaves the topside short by a sixteenth —
    // and this draft's step leaves the underside short by an eighth. 13 stands
    // 2½in further out along a fork line that falls only slightly, while its knee
    // is just 1in out, so the underside's run into the crotch is more slanted and
    // *shorter* — the ¼in drop of 13 takes back some but not all of it.
    expect(d.topside.total).toBeGreaterThan(d.underside.total);
    expect(d.topside.total - d.underside.total).toBeLessThan(0.25);
  });

  it.fails('comes out the same length on topside and underside', () => {
    // Same rule, same open question — see the note on the sweeping drafts' copy.
    expect(d.underside.total).toBeCloseTo(d.topside.total, 2);
  });

  it('drafts the bottom at half the measure on the topside, 1in wider on the underside', () => {
    // The same four-seams arithmetic the leg-widths suite pins on the measured
    // drafts, asserted here at the bottom only — this draft takes no knee.
    const span = (a: string, b: string) =>
      Math.hypot(p[b as keyof typeof p].x - p[a as keyof typeof p].x, p[b as keyof typeof p].y - p[a as keyof typeof p].y);
    expect(span('10', '11')).toBeCloseTo(WEST_END_EXAMPLE_MEASURES.bottom / 2, 9);
    expect(span('B13', '11') - span('10', '11')).toBeCloseTo(1, 9);
  });

  it('steps the underside knee out exactly the plate\'s printed 1in', () => {
    const p2 = p as Record<string, Point>;
    expect(Math.hypot(p2['K13']!.x - p2['K10']!.x, p2['K13']!.y - p2['K10']!.y)).toBeCloseTo(1, 9);
  });
});

/**
 * Vincent and Iley's fly-front trousers, in a suite of their own. The sweep is the English
 * one — *"mark back from F to T, 1½in., having previously swept from F to T by making a
 * pivot of point G at the knee"* — but neither lower leg is the sweeping drafts': the
 * underside's is *"reverse stick … a nice spring towards V"*, a curve, against the
 * topside's ruled G→H; and the bottom is split a quarter differently from the knee
 * (*"A to H is ¼in. less than one-fourth of bottom"*, *"H to V is 1½in."*). So the
 * sweep rows apply and the leg-width rows have to say this book's split.
 */
const VINCENT = (() => {
  const { points, seams } = draftVincentPieces(VINCENT_EXAMPLE_MEASURES);
  return {
    key: 'vincent-fly-front-trousers',
    points: points as Record<string, Point>,
    topside: measure(points, seams['topside inseam']!),
    underside: measure(points, seams['underside inseam']!),
  };
})();

describe('Vincent Fly-Front Trousers inseams', () => {
  const d = VINCENT;
  const at = (id: string): Point => d.points[id]!;
  const span = (a: string, b: string): number => Math.hypot(at(b).x - at(a).x, at(b).y - at(a).y);
  const m = VINCENT_EXAMPLE_MEASURES;

  it.each([
    m,
    // MTOC chart suggestions have wider knees than the worked example.
    { leg: 28.5, sideseam: 39.5, waist: 28, seat: 33, knee: 20, bottom: 16.5 },
    { leg: 32.25, sideseam: 47.25, waist: 48, seat: 50, knee: 30.25, bottom: 25 },
  ])('springs out to V without turning inward above U at seat $seat', (measures) => {
    const { points: { V, U }, seams } = draftVincentPieces(measures);
    const [lower, upper] = seams['underside inseam']!.stretches;
    const ruleX = (y: number) => U.x + (y - U.y) * (U.x - V.x) / (U.y - V.y);
    const calf = runPointAtLength(V, lower!.segments, lengthOf(V, lower!.segments) / 2);
    const thigh = runPointAtLength(U, upper!.segments, 1);
    expect(calf.x).toBeGreaterThan(ruleX(calf.y));
    expect(thigh.x).toBeLessThan(ruleX(thigh.y));
  });

  it('continues the straight lower leg smoothly when neither stick clears the knee', () => {
    const { points: { V, U }, seams } = draftVincentPieces({ ...m, knee: 22 });
    const [lower, upper] = seams['underside inseam']!.stretches;
    expect(lengthOf(V, lower!.segments)).toBeCloseTo(dist(V, U), 9);
    const leaving = normalize(startTangent(U, upper!.segments));
    expect(dist(leaving, normalize(sub(U, V)))).toBeLessThan(1e-9);
  });

  it('keeps saved knee settings off the rounded end of Long Curve 2', () => {
    const leg = (undersideStickFrom: number) =>
      draftVincentPieces(m, { undersideStickFrom }).seams['underside inseam']!.segments;
    expect(leg(53.5)).toEqual(leg(52.5));
    expect(leg(52.5)).not.toEqual(leg(49.75));
  });

  it('has the book’s length-matching sweep set T at the topside inseam’s radius from G', () => {
    expect(span('G', 'T')).toBeCloseTo(span('G', 'F'), 9);
  });

  it('runs both lower legs within a hundredth of each other, though one is ruled and one sprung', () => {
    // G→H ruled, U→V a curve; the curve's bow and the ruled run's lean very nearly cancel.
    expect(Math.abs(d.underside.lowerLeg - d.topside.lowerLeg)).toBeLessThan(0.01);
  });

  it('leaves the underside short by the gap between the sweep’s radius and the seam the underside walks', () => {
    const gap = span('G', 'T') - span('U', 'T');
    expect(d.underside.total).toBeLessThan(d.topside.total);
    expect(Math.abs(d.topside.total - d.underside.total - gap)).toBeLessThan(0.03);
  });

  it.fails('comes out the same length on topside and underside', () => {
    // Same rule, same open question as the sweeping drafts above.
    expect(d.underside.total).toBeCloseTo(d.topside.total, 2);
  });

  it('drafts the knee at half the measure on the topside, 1in wider on the underside', () => {
    expect(span('G', 'O')).toBeCloseTo(m.knee / 2, 9);
    expect(span('U', 'O') - span('G', 'O')).toBeCloseTo(1, 9);
  });

  it('drafts the bottom ¼in under half on the topside and 1½in wider on the underside, together the measure plus four ¼in seams', () => {
    expect(span('H', 'P')).toBeCloseTo(m.bottom / 2 - 0.25, 9);
    expect(span('V', 'P') - span('H', 'P')).toBeCloseTo(1.5, 9);
    expect(span('H', 'P') + span('V', 'P')).toBeCloseTo(m.bottom + 4 * SEAM_ALLOWANCE, 9);
  });
});

describe.each(NO_SWEEP_DRAFTS)('$name inseams', (d) => {
  it('runs both lower legs, hem to knee, at exactly the same length', () => {
    // The underside's knee is a 1in sideways offset of the topside's, and its hem
    // likewise, so below the knee the two seams are translates of each other —
    // which does not depend on how the fork was placed.
    expect(d.underside.lowerLeg).toBeCloseTo(d.topside.lowerLeg, 9);
  });

  it('puts the whole discrepancy in the fork stretch, and none of it below the knee', () => {
    expect(d.topside.total - d.underside.total).toBeCloseTo(d.topside.fork - d.underside.fork, 9);
  });

  it('leaves the TOPSIDE short, where every sweeping draft leaves the underside short', () => {
    // The sign is the finding, and it is small — a sixteenth against the sweeping
    // drafts' eighth to quarter. Stepping the fork out flat along the fork line
    // ("21 from 5 is 1/12 scale plus ½in.") puts the underside's fork level with the
    // topside's instead of a little below it, which lengthens the underside's run
    // into the crotch by rather more than the arc would have.
    expect(d.underside.total).toBeGreaterThan(d.topside.total);
    expect(d.underside.total - d.topside.total).toBeLessThan(0.125);
  });

  it.fails('comes out the same length on topside and underside', () => {
    // Same rule, same open question — see the note on the sweeping drafts' copy of
    // this test. Marked so the suite goes red the moment someone makes it pass.
    expect(d.underside.total).toBeCloseTo(d.topside.total, 2);
  });
});


/**
 * Where the "1in. for seams" at the underside's knee and bottom actually goes.
 *
 * The tailor, settling a question that had been open since the first draft: *"that's
 * where all the 4 seams are added into the draft. As you can see the side seam of the
 * topside and underside are overlaid in the draft, and… the seam in this system is
 * slightly displaced: instead of splitting front and back exactly at half waist it is
 * off by a seam. The combination of these facts means that when drafting, you make the
 * piece a whole 1in wider at that point."*
 *
 * So the inch is **width**, not an inlay and not an allowance sitting outside a shared
 * sewing line. At any height across the leg the tube has four cut edges — the topside's
 * two and the underside's two — each carrying a ¼in turning, and the draft puts the
 * whole 1in of it on the underside because the side seam does not fall at the true half.
 *
 * Pinned on every draft in the suite because it is the arithmetic that decides the reading, and
 * a near-miss on a figure is enough to make a wrong reading look plausible
 * (`docs/mistakes.md` §12b). It agrees to a thousandth of an inch, which no coincidence does.
 */
describe.each([...DRAFTS, ...NO_SWEEP_DRAFTS])('$name leg widths', (d) => {
  const at = (id: string): Point => {
    const p = d.points[id];
    if (p === undefined) throw new Error(`no point ${id}`);
    return p;
  };
  const span = (a: string, b: string): number => Math.hypot(at(b).x - at(a).x, at(b).y - at(a).y);

  const places = [
    { what: 'knee', ids: d.knee, measure: d.measures.knee },
    { what: 'bottom', ids: d.bottom, measure: d.measures.bottom },
  ] as const;

  for (const place of places) {
    describe(place.what, () => {
      it('drafts the topside at exactly half the finished measure', () => {
        expect(span(place.ids.topside, place.ids.side)).toBeCloseTo(place.measure / 2, 9);
      });

      it('drafts the underside exactly 1in wider, which is the four seams', () => {
        const topside = span(place.ids.topside, place.ids.side);
        const underside = span(place.ids.underside, place.ids.side);
        expect(underside - topside).toBeCloseTo(1, 9);
      });

      it('leaves the two together at the measure plus four ¼in turnings', () => {
        const total = span(place.ids.topside, place.ids.side) + span(place.ids.underside, place.ids.side);
        expect(total).toBeCloseTo(place.measure + 4 * SEAM_ALLOWANCE, 9);
      });
    });
  }
});

/**
 * The Müller drafts, in their own suite, because their inseams are a
 * different mechanism from the English drafts' in both directions:
 *
 * - **No sweep.** The back fork is placed by a length *transfer* — "Transfer
 *   the front inseam length minus 0.7 cm to the back inseam" — walked up the
 *   back inseam guideline. There is no pivot, so the sweep-shaped rows above
 *   cannot describe it.
 * - **The inequality is the instruction.** Where the English drafts are
 *   *expected* to come out equal and fail to (`it.fails` above, an open
 *   question for the tailor), Müller drafts the back 0.7 cm short on purpose
 *   and the make stretches it on. So the counterpart assertion here is that
 *   the difference is exactly the book's own figure, not zero.
 * - **Net and metric.** The leg-width amounts add up with no seam terms at
 *   all: front plus back at the hem is the hem width exactly, where the
 *   English drafts close to "measure plus four ¼in turnings".
 */
/** An inseam measured stretch by stretch — three stretches here: cuff stand, cuff to knee, knee to fork. */
function mullerParts<Id extends string>(points: Record<Id, Point>, run: SeamRun<Id>): number[] {
  let from = runStart(points, run.from);
  return run.stretches.map((s) => {
    const length = lengthOf(from, s.segments);
    from = points[s.to];
    return length;
  });
}

const MULLER_DRAFTS = [
  (() => {
    const m = ONE_PLEAT_EXAMPLE_MEASURES;
    const points = draftOnePleatTrousers(m).points;
    const { seams } = draftOnePleatTrouserPieces(m);
    return {
      name: 'One-Pleat Trousers (Müller)',
      measures: m,
      front: mullerParts(points, seams['topside inseam']!),
      back: mullerParts(points, seams['underside inseam']!),
      points: points as Record<string, Point>,
      shorten: BACK_INSEAM_SHORTEN,
      legAdd: BACK_LEG_ADD,
    };
  })(),
  (() => {
    // The two-pleat block: a wider front (Ftw +3.5) over the same heights, and
    // the same transfer mechanism — it should say nothing new here, and does not.
    const m = TWO_PLEAT_EXAMPLE_MEASURES;
    const points = draftTwoPleatTrousers(m).points;
    const { seams } = draftTwoPleatTrouserPieces(m);
    return {
      name: 'Two-Pleat Trousers (Müller)',
      measures: m,
      front: mullerParts(points, seams['topside inseam']!),
      back: mullerParts(points, seams['underside inseam']!),
      points: points as Record<string, Point>,
      shorten: TWO_PLEAT_SHORTEN,
      legAdd: TWO_PLEAT_LEG_ADD,
    };
  })(),
  (() => {
    // The dart block: a slimmer front (Ftw +0, Hw 42) over the same heights,
    // and the same transfer mechanism — it should say nothing new here, and
    // does not. The front dart lives at the waist; the inseams never see it.
    const m = DART_EXAMPLE_MEASURES;
    const points = draftDartTrousers(m).points;
    const { seams } = draftDartTrouserPieces(m);
    return {
      name: 'Dart Trousers (Müller)',
      measures: m,
      front: mullerParts(points, seams['topside inseam']!),
      back: mullerParts(points, seams['underside inseam']!),
      points: points as Record<string, Point>,
      shorten: DART_SHORTEN,
      legAdd: DART_LEG_ADD,
    };
  })(),
  (() => {
    // The no-dart block: the slimmest front yet (Ftw −0.5, Hw 40, Br 20) over
    // shortened heights, and the same transfer mechanism — it should say
    // nothing new here, and does not. The absent front suppression lives at
    // the waist; the inseams never see it.
    const m = NO_DART_EXAMPLE_MEASURES;
    const points = draftNoDartTrousers(m).points;
    const { seams } = draftNoDartTrouserPieces(m);
    return {
      name: 'No-Dart Trousers (Müller)',
      measures: m,
      front: mullerParts(points, seams['topside inseam']!),
      back: mullerParts(points, seams['underside inseam']!),
      points: points as Record<string, Point>,
      shorten: NO_DART_SHORTEN,
      legAdd: NO_DART_LEG_ADD,
    };
  })(),
] as const;

describe.each(MULLER_DRAFTS)('$name inseams', ({ measures: m, front, back, points, shorten, legAdd }) => {
  const at = (id: string): Point => {
    const p = points[id];
    if (p === undefined) throw new Error(`no point ${id}`);
    return p;
  };

  it('runs both legs below the knee at exactly the same length', () => {
    // The back leg below the knee is the front's widened 2 cm in parallel, so
    // the cuff stands and the lower runs are translates of each other.
    expect(back[0]).toBeCloseTo(front[0]!, 9);
    expect(back[1]).toBeCloseTo(front[1]!, 9);
  });

  it('transfers the front fork length minus exactly 0.7 onto the back guideline', () => {
    // The construction itself: the chords the transfer walks differ by the
    // book's own figure, to the ninth place.
    const frontChord = dist(at('kneeInseam'), at('fork'));
    const backChord = dist(at('bKneeInseam'), at('bFork'));
    expect(frontChord - backChord).toBeCloseTo(shorten, 9);
  });

  it('leaves the drafted fork stretches about 0.7 apart — the ease the make stretches on', () => {
    // The drawn curves, not the chords: both fork stretches are "slightly
    // hollow", which lengthens each a little and hides a shade of the gap.
    expect(front[2]! - back[2]!).toBeCloseTo(shorten, 0);
  });

  describe('leg widths, which close net', () => {
    const width = (a: Point, b: Point): number => Math.hypot(b.x - a.x, b.y - a.y);

    it('drafts the front knee symmetric about the creaseline', () => {
      const crease = at('creaseWaist').x;
      expect(crease - at('kneeSide').x).toBeCloseTo(at('kneeInseam').x - crease, 9);
    });

    it('drafts the back exactly 2 cm wider a side, knee and hem', () => {
      expect(width(at('bKneeSide'), at('bKneeInseam')) - width(at('kneeSide'), at('kneeInseam'))).toBeCloseTo(2 * legAdd, 9);
      expect(width(at('bHemSide'), at('bHemInseam')) - width(at('hemSide'), at('hemInseam'))).toBeCloseTo(2 * legAdd, 9);
    });

    it('closes the hem to the hem width exactly, with no seam terms — the draft is net', () => {
      // Front Hw/2 − 2, back Hw/2 + 2: together the hem width to the ninth
      // place. The Müller counterpart of the English "measure plus four ¼in
      // turnings", with the four turnings gone because nothing is drafted in.
      const total = width(at('hemSide'), at('hemInseam')) + width(at('bHemSide'), at('bHemInseam'));
      expect(total).toBeCloseTo(m.hem, 9);
    });
  });
});


/**
 * The plus-fours, in a suite of its own — and what it says is the finding, not a
 * formality.
 *
 * The English sweep is here unchanged: *"with 16 as a pivot, sweep out from 3 to
 * 3x"* is *"with point 18 as a pivot, sweep out from 5 to 23"* under other
 * numbers, and the first test below is the same test the drafts above pass.
 * What is new is **the underside is widened by different amounts at its two
 * ends** — an inch at the small (*"25 from 16 is ¾″ to 1″"*) and half an inch at
 * the hem (*"26 from 11 is ½″"*) — where the drafts above widen it by the
 * same inch at both. So the two lower legs are not translates of each other, they
 * do not measure the same, and the underside comes out the **longer** of the two,
 * which is the opposite way round from the sweep's own shortfall.
 *
 * That is not a misreading to be fixed by moving a point. It is what a bagged leg
 * gathered into a garter asks for: the underside carries the fullness at the small
 * and gives it back as the leg narrows into the band. Pinned here so that if
 * either figure is ever corrected the arithmetic says so.
 */
describe('Plus Fours inseams', () => {
  const m = PLUS_FOURS_EXAMPLE_MEASURES;
  const points = draftPlusFours(m).points as Record<string, Point>;
  const { seams } = draftPlusFoursPieces(m);
  const topside = measure(points, seams['topside inseam']!);
  const underside = measure(points, seams['underside inseam']!);
  const at = (id: string): Point => {
    const p = points[id];
    if (p === undefined) throw new Error(`no point ${id}`);
    return p;
  };
  const span = (a: string, b: string): number => dist(at(a), at(b));

  it('has the book’s length-matching sweep set the underside fork at the topside inseam’s radius', () => {
    // The same device as the drafts above, exact for the same reason.
    expect(span('16', '3x')).toBeCloseTo(span('16', '3'), 9);
  });

  it('widens the underside by an inch at the small and half an inch at the hem', () => {
    // The two figures the rest of this suite follows from, read straight off the
    // book. `UNDERSIDE_WIDENING` is the choice from the stated ¾in–1in range.
    expect(span('16', '25')).toBeCloseTo(UNDERSIDE_WIDENING, 9);
    expect(Math.abs(at('11').x - at('26').x)).toBeCloseTo(0.5, 9);
  });

  it('does NOT run the two lower legs at the same length, and the gap is that difference', () => {
    // Every other draft here passes the matching assertion. This one cannot, and
    // the reason is arithmetic rather than shaping: over the same ten inches of
    // drop the underside travels half an inch further sideways than the topside.
    expect(underside.lowerLeg).toBeGreaterThan(topside.lowerLeg);
    expect(underside.lowerLeg - topside.lowerLeg).toBeCloseTo(0.42, 1);
  });

  it('leaves the underside inseam the LONGER of the two, unlike the drafts above', () => {
    // The sweep still leaves the underside's fork stretch short, exactly as it
    // does on the drafts above — but on this draft the lower leg's surplus is
    // bigger than that shortfall, so the total comes out the other way about.
    expect(underside.fork).toBeLessThan(topside.fork);
    expect(underside.total).toBeGreaterThan(topside.total);
    expect(underside.total - topside.total).toBeCloseTo(0.26, 1);
  });

  describe('leg widths, which are set by the small and not by a knee', () => {
    it('drafts the topside at half the small plus 2in at the bottom', () => {
      // "both these distances are made ¼ small, or garter, plus 1″" — so 11 to 12
      // spans half the small plus two inches, and the two inches are what the
      // three cuts and the gathering take up.
      expect(span('11', '12')).toBeCloseTo(m.small / 2 + 2, 9);
    });

    it('drafts the underside 2in wider at the small and 1in wider at the hem', () => {
      expect(span('25', '27') - span('16', '18')).toBeCloseTo(2 * UNDERSIDE_WIDENING, 9);
      expect(Math.abs(at('26').x - at('28').x) - span('11', '12')).toBeCloseTo(1, 9);
    });

    it('takes the whole reduction out in three cuts a piece, closing on the small', () => {
      // The tailor: "the illustration shows 3 small darts on the line of 11-9-12,
      // split evenly … this is because the plus fours will be tight at (+4in from)
      // the knee." So the bottom is fitted, not gathered, and the book's own
      // "reduced to the size of the small band by taking out two or three cuts"
      // means the cuts do all of it.
      //
      // What they take out is not a figure of ours: the bottom is drafted "¼ small
      // plus 1in" each side, so each side carries exactly 1in over, and the cuts
      // take that inch back. The sum then closes the way every English draft's leg
      // widths do — the measure plus four ¼in turnings.
      const out = 2 * CUT_EXCESS_A_SIDE;
      const topside = span('11', '12') - out;
      const underside = Math.abs(at('26').x - at('28').x) - out;

      expect(out / CUTS).toBeCloseTo(2 / 3, 9);
      expect(topside).toBeCloseTo(m.small / 2, 9);
      expect(underside).toBeCloseTo(m.small / 2 + 1, 9);
      expect(topside + underside).toBeCloseTo(m.small + 4 * SEAM_ALLOWANCE, 9);
    });

    it('leaves the topside 5⅚in wider at the small than at the bottom, which is the bag', () => {
      // The whole of the style, in one figure. 16 to 18 is 14⅙in — the topside's
      // 12⅞in fork-line span, less the ¾in the dress takes off at 15, plus the 2in
      // the side seam stands outside the construction line at 18 — against 8¼in at
      // the bottom. Nearly six inches of fullness to be gathered into the garter.
      expect(span('16', '18')).toBeCloseTo(14 + 1 / 6, 9);
      expect(span('16', '18') - span('11', '12')).toBeCloseTo(5 + 11 / 12, 9);
    });
  });
});


/**
 * The First Course plus-fours, in a suite of its own — and it is the one draft in
 * this repo that does what the file's opening paragraph asks of all of them.
 *
 * The sweep still leaves the underside's fork stretch short, exactly as it does
 * everywhere else, for exactly the same reason: the radius is anchored at 12, a point
 * the underside's leg seam never walks from. What is different is that the **bag makes
 * it back**. The book widens the underside ¾in at the small and only ½in at the hem,
 * so over the same 9½in of drop the underside's bag travels a quarter inch further
 * across than the topside's — and that surplus is very nearly the sweep's shortfall.
 *
 * **It is a coincidence at the book's own measures, not an identity**, and the suite
 * says so: on a 32in leg the same construction leaves a thirty-second. Which is still
 * a different order of thing from the trousers' eighth to quarter, and worth putting
 * to the tailor: is the ¾/½ pair chosen *for* this, or does it fall out of the bag?
 */
describe('First Course Plus Fours leg seams', () => {
  const m = FC_PLUS_FOURS_EXAMPLE_MEASURES;
  const points = draftFcPlusFours(m).points as Record<string, Point>;
  const { seams } = draftFcPlusFoursPieces(m);
  const topside = measure(points, seams['topside inseam']!);
  const underside = measure(points, seams['underside inseam']!);
  const at = (id: string): Point => {
    const p = points[id];
    if (p === undefined) throw new Error(`no point ${id}`);
    return p;
  };
  const span = (a: string, b: string): number => dist(at(a), at(b));

  it('has the book’s length-matching sweep set the underside fork at the topside seam’s radius', () => {
    // "With 12 as pivot, sweep out from 3 to 3X" — the same device as the English
    // drafts above, exact for the same reason.
    expect(span('12', '3X')).toBeCloseTo(span('12', '3'), 9);
  });

  it('widens the underside ¾in at the small and ½in at the hem', () => {
    // The two figures the rest of this suite follows from, read straight off the book:
    // "12X from 12 is ¾in.; 10X from 10 is ½in."
    expect(span('12', '12X')).toBeCloseTo(FC_UNDERSIDE_FULLNESS, 9);
    expect(span('10', '10X')).toBeCloseTo(0.5, 9);
  });

  it('still leaves the underside’s fork stretch short, as the sweep always does', () => {
    expect(underside.fork).toBeLessThan(topside.fork);
  });

  it('and makes it back on the bag, because the two widenings differ', () => {
    expect(underside.lowerLeg).toBeGreaterThan(topside.lowerLeg);
    // The surplus below the small and the shortfall above it, which cancel.
    expect(underside.lowerLeg - topside.lowerLeg).toBeCloseTo(topside.fork - underside.fork, 2);
  });

  it('comes out the same length on topside and underside — the only English draft here that does', () => {
    // A plain `it`, not `it.fails`. If this ever goes red, either the construction
    // changed or the coincidence was not one.
    expect(underside.total).toBeCloseTo(topside.total, 2);
  });

  it('is a coincidence at the book’s figures and not an identity', () => {
    // Off the worked example the same construction does not agree, which is what
    // stops the row above being read as a rule of the system.
    const other = { sideseam: 44, leg: 32, waist: 34, seat: 42, small: 14 };
    const p2 = draftFcPlusFours(other).points as Record<string, Point>;
    const s2 = draftFcPlusFoursPieces(other);
    const gap = Math.abs(measure(p2, s2.seams['underside inseam']!).total - measure(p2, s2.seams['topside inseam']!).total);
    expect(gap).toBeGreaterThan(1 / 64);
    expect(gap).toBeLessThan(1 / 16);
  });

  describe('leg widths, which are set by the garter and not by a knee', () => {
    it('drafts each bottom at ¼ the garter plus 1in either side of the leg centre', () => {
      // "Make 10 from 9 and 11 from 9 one-fourth of the garter measure plus 1in." — a
      // GATHERING width, not a finished one, which is why it comes to far more than
      // the garter itself.
      expect(span('9', '10')).toBeCloseTo(m.small / 4 + 1, 9);
      expect(span('9', '11')).toBeCloseTo(m.small / 4 + 1, 9);
    });

    it('leaves the two bottoms together well over the garter, to be darted and fulled in', () => {
      const total = span('10', '11') + span('10X', '22');
      expect(total).toBeGreaterThan(m.small);
      // "The bottoms are generally reduced to the size of the garter by a series of
      // small darts … Complete reduction is not made by these." So the surplus is the
      // draft's, and the darts are not drafted.
      expect(total - m.small).toBeCloseTo(5.5, 1);
    });

    it('drafts the garter itself to the measured small, plus its two seams', () => {
      expect(span('g0', 'g1')).toBeCloseTo(m.small + 0.5, 9);
    });
  });
});
