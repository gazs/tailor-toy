/**
 * Every coat draft as ONE list, with what every coat shares written beside each.
 *
 * `trouserCatalog.ts` is the model, and the reason is the same: a check that reaches
 * every coat has to be able to find every coat, and nothing in `modules.ts` says which
 * edge is the armhole or which two edges are sewn to each other. Those are the coat's
 * own names, so they are listed here, once, and `test/draft/coatAnatomy.test.ts` and
 * `scripts/anatomy.ts` both read this file. A coat missing from `ENTRIES` compiles,
 * passes `npm test`, and is never held to any of it — `coatAnatomy.test.ts` asserts every
 * coat module has a row so that cannot happen quietly.
 *
 * ---------------------------------------------------------------------------
 * WHAT EVERY COAT HAS, whatever the book numbers it
 * ---------------------------------------------------------------------------
 * A back and a forepart, joined at the shoulder and down the side; or a sidebody between
 * them, so the side is two seams; or, on a body-coat, a skirt seamed on across the waist.
 * An ARMHOLE that runs across two or three of those pieces and has to read as one curve
 * once they are sewn — it goes round an arm, and the arm does not know where the seams
 * are. A front edge folded back on a break line into a LAPEL, with a gorge above it.
 * Seam pairs that are sewn to each other and so must be the same length, except where
 * the book says otherwise and says why — a quarter inch of shoulder ease, three-eighths
 * eased in at the underarm.
 *
 * Every figure below that is not the book's is written as what the draft measures TODAY
 * with `why` saying so. The catalog freezes; it does not fix. A row whose `why` begins
 * "open" is a question for the tailor, and `draft:anatomy` prints those.
 */

import type { Mat, Path } from '../geom/types';
import { edgeLength } from '../geom/arclen';
import type { Lapel } from './lapel';
import { FC_JACKET_EXAMPLE_MEASURES, JACKET_EXAMPLE_MEASURES } from './jacketMeasures';
import { HACKING_EXAMPLE_MEASURES } from './mtoc/hackingJacket';
import { DINNER_EXAMPLE_MEASURES } from './mtoc/dinnerJacket';
import { BLAZER_EXAMPLE_MEASURES } from './mtoc/singleBreastedBlazer';
import { WEST_END_EXAMPLE_MEASURES } from './mtoc/westEndLounge';
import { EVENING_DRESS_COAT_EXAMPLE_MEASURES, draftEveningDressCoatPieces } from './mtoc/eveningDressCoat';
import { MORNING_COAT_EXAMPLE_MEASURES } from './mtoc/morningCoat';
import { OVERCOAT_EXAMPLE_MEASURES, draftOvercoatPieces } from './mtoc/overcoatPieces';
import { overcoatJoinSet, sewnAlong as overcoatSewnAlong } from './mtoc/overcoatJoins';
import { LAB_JACKET_EXAMPLE_MEASURES } from './lab/labMeasures';
import { SRJM_JACKET_EXAMPLE_MEASURES } from './srjm/srjmMeasures';
import { REEFER_EXAMPLE_MEASURES } from './tailorAndCutter/reeferMeasures';
import { MULLER_JACKET_EXAMPLE_MEASURES } from './muller/basicJacket';
import { MULLER_TWO_BUTTON_EXAMPLE_MEASURES } from './muller/twoButtonJacket';
import { MULLER_THREE_BUTTON_EXAMPLE_MEASURES } from './muller/threeButtonJacket';
import { LADIES_JACKET_EXAMPLE_MEASURES } from './mtoc2/ladiesMeasures';
import { NO1_DRESS_EXAMPLE_MEASURES } from './mtoc2/uniformMeasures';

import { draftJacketPieces } from './mtoc/loungeJacketPieces';
import { jacketJoinSet, sewnAlong as loungeSewnAlong } from './mtoc/loungeJacketJoins';
import { draftReeferPieces } from './mtoc/reeferJacketPieces';
import { draftHackingPieces } from './mtoc/hackingJacketPieces';
import { draftDinnerPieces } from './mtoc/dinnerJacketPieces';
import { draftDbDinnerPieces } from './mtoc/dbDinnerJacketPieces';
import { draftShawlPieces } from './mtoc/shawlDinnerJacketPieces';
import { draftBlazerPieces } from './mtoc/blazerPieces';
import { draftWestEndPieces } from './mtoc/westEndLoungePieces';
import { westEndJoinSet, sewnAlong as westEndSewnAlong } from './mtoc/westEndLoungeJoins';
import { draftMorningCoatPieces } from './mtoc/morningCoatPieces';
import { morningCoatJoinSet, sewnAlong as morningSewnAlong } from './mtoc/morningCoatJoins';
import { draftFcJacketPieces } from './firstCourse/loungeJacketPieces';
import { fcJacketJoinSet, sewnAlong as fcSewnAlong } from './firstCourse/loungeJacketJoins';
import { draftVincentJacketPieces } from './vincent/loungeJacketPieces';
import { vincentJacketJoinSet, sewnAlong as vincentSewnAlong } from './vincent/loungeJacketJoins';
import { VINCENT_LOUNGE_EXAMPLE_MEASURES } from './vincent/loungeMeasures';
import { draftLabJacketPieces } from './lab/loungeJacketPieces';
import { labJacketJoinSet, sewnAlong as labSewnAlong } from './lab/loungeJacketJoins';
import { draftSrjmJacketPieces } from './srjm/jacketPieces';
import { srjmJacketJoinSet, sewnAlong as srjmSewnAlong } from './srjm/jacketJoins';
import { draftReeferPieces as draftTcReeferPieces } from './tailorAndCutter/reeferPieces';
import { reeferJoinSet, sewnAlong as tcSewnAlong } from './tailorAndCutter/reeferJoins';
import { draftMullerJacketPieces, mullerJacketEase } from './muller/jacketPieces';
import { mullerJacketJoinSet, sewnAlong as mullerSewnAlong } from './muller/jacketJoins';
import { draftMullerTwoButtonPieces } from './muller/twoButtonJacketPieces';
import { draftMullerRollCollarPieces } from './muller/rollLapelCollarPieces';
import { draftMullerThreeButtonPieces } from './muller/threeButtonJacketPieces';
import { draftPanelJacketPieces } from './mtoc2/panelJacketPieces';
import { panelJacketJoinSet, sewnAlong as panelSewnAlong } from './mtoc2/panelJacketJoins';
import { draftSbJacketPieces as draftCpg18SbJacketPieces } from './cpg18/sbJacketPieces';
import { sbJacketJoinSet, sewnAlong as cpg18SewnAlong } from './cpg18/sbJacketJoins';
import { SB_JACKET_EXAMPLE_MEASURES as CPG18_SB_JACKET_EXAMPLE_MEASURES } from './cpg18/sbJacket';
import { draftNo1DressPieces } from './mtoc2/no1DressJacketPieces';
import { no1DressJoinSet, sewnAlong as no1DressSewnAlong } from './mtoc2/no1DressJacketJoins';
import { draftMagyarosPieces, magyarosJoinSet, magyarosSewnAlong } from './szaboszaklap/magyarosZakoPieces';
import { MAGYAROS_EXAMPLE_MEASURES } from './szaboszaklap/measures';

/** What every coat's `draft…Pieces` hands back, as much of it as the checks read. */
export interface BuiltCoat {
  readonly points: any;
  readonly edges: Readonly<Record<string, Path>>;
  readonly rings: Readonly<Record<string, unknown>>;
  readonly lapel?: Lapel;
}

/** One join in drafting space — the shape every coat's `…JoinSet` returns. */
export interface CoatJoin {
  readonly crossing: { readonly arriving: Path; readonly leaving: Path };
  readonly crossingEdge: string;
  readonly onto: string;
  readonly moving: string;
}

/** Two edges sewn to each other, and how much longer the first may be. */
export interface SeamPair {
  readonly a: string;
  readonly b: string;
  /** `length(a) − length(b)`, in the draft's unit. Zero unless the book says otherwise. */
  readonly allow: number;
  /** The book's sentence that makes it unequal, or "open: …" if nothing does. */
  readonly why: string;
}

/** The corner the armhole turns at one join once sewn, as the draft reports it today. */
export interface ArmholeBreak {
  readonly join: string;
  readonly deg: number;
  readonly why: string;
}

export interface CoatEntry {
  readonly name: string;
  readonly key: string;
  readonly unit: 'in' | 'cm';
  /** Body pieces a side, not counting a skirt or a collar. Four on the morning coat (a skirt) and on the ladies' panel jacket (a panel seam). */
  readonly pieces: 2 | 3 | 4;
  /** The draft's own worked example, the measures every table defaults to. */
  readonly example: any;
  /**
   * Whether the draft takes `jacketMeasures.ts`'s eight — the one measures type two
   * books share — and so can be put through one body beside the others that do.
   */
  readonly sharedMeasures: boolean;
  /** The chest, waist and hip girths out of a measures object, in the draft's unit; NaN where it takes none. */
  body(m: any): { readonly chest: number; readonly waist: number; readonly hip: number };
  build(m?: any): BuiltCoat;
  joinSet(points: any, edges: Readonly<Record<string, Path>>): Record<string, CoatJoin>;
  sewnAlong(join: any): Mat;
  /** The armhole's edges, in the order they are walked back to front. */
  readonly armhole: readonly string[];
  /**
   * An armhole edge that changes the way it bends, and by how much, as measured today.
   * A reverse bend is a fault by this repo's own rule (an inflection nobody asked for),
   * so an entry here is an open question for the tailor and not an allowance.
   */
  readonly inflects?: Readonly<Record<string, string>>;
  readonly pairs: readonly SeamPair[];
  readonly breaks: readonly ArmholeBreak[];
  /** A shawl has no top edge: its point and its notch are one place, where the gorge stops. */
  readonly lapel: 'notched' | 'peaked' | 'level' | 'shawl' | { readonly none: string };
  /** The chest line's height in drafting space (y up), for the girth scan. */
  chestY(p: any): number;
  /** The waist line's height, likewise. */
  waistY(p: any): number;
  /**
   * The hip or seat line the draft itself draws, likewise. Absent where it draws none —
   * the scan does not invent one.
   */
  hipY?(p: any): number;
  /**
   * Where the draft itself takes a dart's width out below the dart's open end, in the
   * book's words. A dart is sewn up, so what it takes out stays out; `coatGirth` carries
   * an open-ended dart's width on down unless the draft has already removed it elsewhere.
   */
  readonly dartTakenOutBelow?: string;
  /**
   * The two ends of the cut across the forepart at the pocket, where the pocket line runs
   * off level (it follows the hem). On the paper the girth between their heights is half
   * one side of the cut and half the other; sewn, both sit at the pocket mouth, so an
   * outline bridges the band.
   */
  pocketLine?(p: any): readonly [{ readonly y: number }, { readonly y: number }];
  /**
   * The centre back and the centre front at the chest line — the two ends of a half
   * girth. A scanline between them counts the coat's cloth once; outside the centre
   * front is the wrap, which a double-breasted coat has a lot of and a girth none.
   */
  centres(p: any): { readonly back: number; readonly front: number };
  /**
   * What the paper adds to or takes from the frame's width at the chest line: Müller
   * lays its three pieces 8 + 2cm apart on purpose, and the West End lounge's two
   * pieces OVERLAP by the inch of drape. Zero where the pieces touch. The chest girth
   * is the frame between the centres plus this — the way every book's own check takes
   * it, with the armhole counted as the sleeve will fill it.
   */
  paperAtChest?(p: any): number;
  /**
   * A draft that already does the chest arithmetic its own book prints answers with
   * that instead — Müller's `mullerJacketEase`, step 12's check, which its page prints the figures for.
   */
  finishedChest?(m: any): number;
}

/**
 * THE SHOULDER PAIR IS NEVER EQUAL. The tailor: *"shoulder seams must have ease. back
 * shoulder seam needs to be longer."* The back's length over the forepart's is the ease
 * worked in over the blade, and every book here gives it — a quarter inch on the lounge
 * and its house, ⅝in on SRJM, 0.5 to 1cm on Müller. The amount is the book's;
 * that there is one is the trade's, and the suite asserts it on every coat.
 *
 * The lounge's, and its variations' — *"25 from 24 is the same as from 8 to 16, less ¼″"*.
 */
const LOUNGE_SHOULDER: SeamPair = {
  a: 'back shoulder',
  b: 'forepart shoulder',
  allow: 0.25,
  why: '"25 from 24 is the same as from 8 to 16, less ¼″" — p. 97: a slight stretching of the forepart shoulder takes it up',
};

/** p. 97: *"The extra length on the back between 18 and the balance mark is eased-in to the forepart."* */
const LOUNGE_SIDE: SeamPair = {
  a: 'back side seam',
  b: 'forepart side seam',
  allow: 0.375,
  why: '"…on to ⅜″ below the step on the back at 18" — the ⅜in is eased in to the forepart above the balance mark',
};

const LOUNGE_BREAKS: readonly ArmholeBreak[] = [
  { join: 'shoulderSeam', deg: 0, why: 'the scye is carried across the shoulder through the sewn transform' },
  {
    join: 'sideSeam',
    deg: 32.4,
    why: 'the ⅜in of ease drawn as two steps facing each other; the engraving draws about 40° here and nothing pays for it (firstCourse/loungeJacketModule.ts)',
  },
];

const inches = (m: any) => ({ chest: m.chest, waist: m.waist, hip: m.seat ?? m.hip ?? Number.NaN });

const mtocLounge = (key: string, name: string, build: (m?: any) => BuiltCoat, example: any, side: SeamPair): CoatEntry => ({
  name,
  key,
  unit: 'in',
  pieces: 2,
  example,
  sharedMeasures: true,
  body: inches,
  build,
  joinSet: jacketJoinSet as CoatEntry['joinSet'],
  sewnAlong: loungeSewnAlong,
  armhole: ['back scye', 'front scye'],
  pairs: [LOUNGE_SHOULDER, side],
  breaks: LOUNGE_BREAKS,
  lapel: 'notched',
  chestY: (p) => p['1'].y,
  waistY: (p) => p['2'].y,
  // "3 from 2 is 8" for seat line."
  hipY: (p) => p['3'].y,
  centres: (p) => ({ back: p['1'].x, front: p['22'].x }),
});

const morningCoat: CoatEntry = {
  name: 'MTOC morning coat',
  key: 'mtoc-morning-coat',
  unit: 'in',
  pieces: 4,
  example: MORNING_COAT_EXAMPLE_MEASURES,
  sharedMeasures: true,
  body: inches,
  build: draftMorningCoatPieces,
  joinSet: morningCoatJoinSet as CoatEntry['joinSet'],
  sewnAlong: morningSewnAlong,
  armhole: ['back scye', 'sidebody scye', 'front scye'],
  pairs: [
    { ...LOUNGE_SHOULDER, allow: 0.11, why: 'p. 133: 24 stepped along 23–13 by the back shoulder\'s length less ¼in; the drawn pair differs by 0.11' },
    { a: 'blade seam', b: 'sidebody rear', allow: -1.53, why: 'open: the sidebody\'s rear edge runs 1.53in longer than the blade seam it is sewn to — the two do not end at the same line' },
    { a: 'sidebody front', b: 'forepart back', allow: 0.06, why: 'both straight; the sidebody\'s and forepart\'s bottom corners land at one height (morningCoat.test.ts)' },
  ],
  breaks: [
    { join: 'shoulderSeam', deg: 5.5, why: 'within about the break the plate draws (morningCoat.test.ts); the shaper\'s own bearing at 15 against the forepart\'s arrival. Was 8.0 while the forepart shoulder was ruled straight — the round put on it swings the arrival by the arc\'s own end angle' },
    { join: 'bladeSeam', deg: 4.2, why: 'the difference between two placed portions of the shaper — its bearing at N and at NX. Was 7.6° with both drafted plumb' },
    { join: 'sidebodySeam', deg: 165.6, why: 'open: two ¼in steps facing each other leave ½in of armhole at this seam, and the crossing is measured across that gap — suspect the measuring before the seam (mistakes.md §19)' },
  ],
  lapel: 'peaked',
  chestY: (p) => p['1'].y,
  waistY: (p) => p['2'].y,
  // No hipY: the seat position is on the skirt, which is cut across the waist and laid
  // off on the paper at its own angle, so a level scan does not measure it sewn up.
  centres: (p) => ({ back: p['1'].x, front: p['21'].x }),
};

// These have measured outlines but no verified seam pairs yet. Inventory
// them separately so anatomy reports can identify exactly what is unmeasured.
// Move each row to ENTRIES when its join set and lapel are available.
export const OUTLINE_COATS = [
  { key: 'cpg-basis-jacket', pieces: ['back', 'forepart'] },
  { key: 'cpg-direct-sb-jacket', pieces: ['back', 'forepart'] },
  { key: 'cpg-corpulent-sb-jacket', pieces: ['back', 'forepart'] },
  { key: 'cpg-db-jacket', pieces: ['back', 'forepart'] },
  { key: 'cpg-sb-dinner-jacket', pieces: ['back', 'forepart'] },
  { key: 'cpg-db-tuxedo', pieces: ['back', 'forepart'] },
  { key: 'cpg-db-roll-collar-tuxedo', pieces: ['back', 'forepart'] },
  { key: 'cpg-sb-blazer', pieces: ['back', 'forepart'] },
  { key: 'cpg-hacking-jacket', pieces: ['back', 'forepart'] },
  { key: 'cpg-semi-fitting-hacking-jacket', pieces: ['back', 'forepart'] },
  { key: 'cpg-casual-sports-jacket', pieces: ['back', 'forepart'] },
  { key: 'cpg-blouse-jacket', pieces: ['back', 'forepart', 'collar', 'topsleeve', 'undersleeve', 'waistband', 'cuff'] },
  { key: 'cpg-full-chested-jacket', pieces: ['back', 'side forepart', 'centre forepart'] },
  { key: 'cpg-dress-coat', pieces: ['back', 'sidebody', 'forepart', 'skirt'] },
  { key: 'cpg-corpulent-dress-coat', pieces: ['back', 'sidebody', 'forepart', 'skirt'] },
  { key: 'cpg-morning-coat', pieces: ['back', 'sidebody', 'forepart', 'skirt'] },
  { key: 'cpg-corpulent-morning-coat', pieces: ['back', 'sidebody', 'forepart', 'skirt'] },
  { key: 'cpg-draped-sb-jacket', pieces: ['back', 'forepart'] },
  { key: 'cpg-block-overcoat', pieces: ['back', 'forepart'] },
  { key: 'cpg-db-chesterfield', pieces: ['back', 'forepart'] },
  { key: 'cpg-split-sac-overcoat', pieces: ['back', 'forepart'] },
  { key: 'cpg-raglan-overcoat', pieces: ['back', 'forepart'] },
  { key: 'cpg-deep-scye-raglan', pieces: ['back', 'forepart'] },
  { key: 'cpg-db-ulster', pieces: ['belt', 'back', 'forepart'] },
  { key: 'cpg-guards-coat', pieces: ['back', 'forepart'] },
  { key: 'cpg-corpulent-chesterfield', pieces: ['back', 'forepart'] },
  { key: 'cpg-hunt-tail-coat', pieces: ['back', 'sidebody', 'lapel', 'forepart', 'skirt'] },
  { key: 'cpg-hunt-frock-coat', pieces: ['back', 'sidebody', 'forepart', 'skirt'] },
  { key: 'cpg-clerical-frock-coat', pieces: ['back', 'sidebody', 'forepart', 'skirt', 'collar'] },
  { key: 'cpg-mess-jacket', pieces: ['back', 'sidebody', 'forepart'] },
  { key: 'cpg-patrol-jacket', pieces: ['back', 'sidebody', 'forepart', 'collar'] },
  { key: 'cpg-naval-reefer-jacket', pieces: ['back', 'forepart'] },
  { key: 'cpg-naval-greatcoat', pieces: ['back', 'forepart', 'half-belt'] },
  { key: 'cpg-army-no1-jacket', pieces: ['back', 'sidebody', 'forepart', 'collar'] },
  { key: 'cpg-army-greatcoat', pieces: ['back', 'forepart', 'epaulette', 'turnback cuff', 'half-belt'] },
  { key: 'cpg-raf-service-jacket', pieces: ['back', 'forepart', 'belt loop', 'belt runner'] },
  { key: 'cpg-raf-greatcoat', pieces: ['back', 'forepart', 'half-belt'] },
] as const;

const pocketJacket: CoatEntry = {
    name: 'CPG 18th S.B. jacket',
    key: 'cpg18-sb-jacket',
    unit: 'in',
    pieces: 2,
    example: CPG18_SB_JACKET_EXAMPLE_MEASURES,
    sharedMeasures: true,
    body: inches,
    // The two side seams stand ½in apart at the chest line, "for two seams".
    paperAtChest: (p) => {
      const t = (p['1'].y - p['30'].y) / (p['34'].y - p['30'].y);
      return -(p['30'].x + (p['34'].x - p['30'].x) * t - p['21'].x);
    },
    build: draftCpg18SbJacketPieces,
    joinSet: sbJacketJoinSet as CoatEntry['joinSet'],
    sewnAlong: cpg18SewnAlong,
    armhole: ['back scye', 'front scye'],
    pairs: [
      { ...LOUNGE_SHOULDER, allow: 0.34, why: '"27 from 20 equals 10 to 26 less ⅜in." — 0.34 as drafted, the front shoulder\'s drop to 28 giving a little back' },
      { a: 'back side seam', b: 'forepart side seam', allow: -0.01, why: 'the page\'s own figures: both seams from 30, and the two come out the same length to a hundredth' },
    ],
    breaks: [
      { join: 'shoulderSeam', deg: 21.9, why: 'open: the standard back scye (the tailor\'s) leaves 26 with its curvature run out, and the front scye leaves 28 at scyeLeaving28, as steep as it goes and still bends one way; closing the corner means turning the back scye back at 22, as the plate draws it' },
      { join: 'sideSeam', deg: 3.0, why: 'both pieces step level into 30; the two side seams leave it on bearings 3° apart' },
    ],
    lapel: 'notched',
    chestY: (p) => p['1'].y,
    waistY: (p) => p['2'].y,
    hipY: (p) => p['3'].y,
    centres: (p) => ({ back: p['A'].x, front: p['14'].x }),
  };

export const ENTRIES: readonly CoatEntry[] = [
  {
    ...mtocLounge('mtoc-lounge-jacket', 'MTOC lounge', draftJacketPieces, JACKET_EXAMPLE_MEASURES, LOUNGE_SIDE),
    inflects: {
      'front scye': 'open: a hair the other way at 29 — 0.013/in over a tenth of an inch — the book\'s ½in at 29 is a shade more than the back scye\'s bearing carried across the shoulder wants; one way everywhere else',
    },
  },
  {
    ...mtocLounge('mtoc-reefer-jacket', 'MTOC reefer', draftReeferPieces, JACKET_EXAMPLE_MEASURES, LOUNGE_SIDE),
    lapel: 'peaked',
    inflects: {
      'front scye': 'open: a hair the other way at 29 — 0.013/in over a tenth of an inch — the book\'s ½in at 29 is a shade more than the back scye\'s bearing carried across the shoulder wants; one way everywhere else',
    },
  },
  {
    ...mtocLounge('mtoc-hacking-jacket', 'MTOC hacking', draftHackingPieces, HACKING_EXAMPLE_MEASURES, {
      ...LOUNGE_SIDE,
      allow: 0.25,
      why: 'open: measured ¼in to the tack, where the lounge eases ⅜ — p. 109 says the two side-seam lengths "must agree" and hackingJacket.test.ts checks that below the balance mark',
    }),
  },

  {
    ...mtocLounge('mtoc-dinner-jacket', 'MTOC dinner', draftDinnerPieces, DINNER_EXAMPLE_MEASURES, {
      ...LOUNGE_SIDE,
      allow: 0.25,
      why: 'p. 113: the forepart scye ends ¼in below the step, not the lounge\'s ⅜ — the quarter is the ease',
    }),
    lapel: 'peaked',
    inflects: {
      'front scye': 'open: a hair the other way at 29 — 0.012/in over a tenth of an inch — the book\'s ½in at 29 is a shade more than the back scye\'s bearing carried across the shoulder wants; one way everywhere else',
    },
  },
  // The S.B. dinner jacket's body twice more, off its table: Section A's double-breasted
  // front, and Section B's shawl. Same side pair, same eighth of ease, same hair at 29.
  ...(
    [
      ['mtoc-db-dinner-jacket', 'MTOC D.B. dinner', draftDbDinnerPieces, 'peaked'],
      ['mtoc-shawl-dinner-jacket', 'MTOC shawl dinner', draftShawlPieces, 'shawl'],
    ] as const
  ).map(
    ([key, name, build, lapel]): CoatEntry => ({
      ...mtocLounge(key, name, build, DINNER_EXAMPLE_MEASURES, {
        ...LOUNGE_SIDE,
        allow: 0.25,
        why: 'p. 113: the forepart scye ends ¼in below the step, not the lounge\'s ⅜ — the quarter is the ease; p. 117: "its back section being produced exactly as that of the single-breasted model"',
      }),
      lapel,
      inflects: {
        'front scye': 'open: a hair the other way at 29 — 0.012/in over a tenth of an inch — the book\'s ½in at 29 is a shade more than the back scye\'s bearing carried across the shoulder wants; one way everywhere else',
      },
    }),
  ),
  {
    ...mtocLounge('mtoc-single-breasted-blazer', 'MTOC blazer', draftBlazerPieces, BLAZER_EXAMPLE_MEASURES, LOUNGE_SIDE),
    inflects: {
      'front scye': 'open: a hair the other way at 29 — 0.025/in over a tenth of an inch — the book\'s ½in at 29 is a shade more than the back scye\'s bearing carried across the shoulder wants; one way everywhere else',
    },
  },
  {
    name: 'MTOC West End lounge',
    key: 'mtoc-west-end-sb-lounge',
    unit: 'in',
    pieces: 2,
    example: WEST_END_EXAMPLE_MEASURES,
    sharedMeasures: true,
    body: inches,
    // ¾in from 13 to A plus the ¼in step: the forepart's side-seam top an inch BEHIND the back's, cloth doubled over the blade.
    paperAtChest: () => 1,
    build: draftWestEndPieces,
    joinSet: westEndJoinSet as CoatEntry['joinSet'],
    sewnAlong: westEndSewnAlong,
    armhole: ['back scye', 'front scye'],
    pairs: [
      { ...LOUNGE_SHOULDER, allow: 0.48, why: 'the back shoulder\'s ease, as the trade has it; p. 267 gives no figure and the draft works it at 0.48in against the lounge\'s ¼ — the amount, not the rule, is the question' },
      { a: 'back side seam', b: 'forepart side seam', allow: 0.145, why: 'open: the inch of drape overlaps on the paper and is not shared out as ease; the pair differs by 0.145in' },
    ],
    breaks: [
      { join: 'shoulderSeam', deg: 5.5, why: 'open: reported by westEndLoungeJoins, not pinned — the front scye leaves 20 at scyeLeaving20, where its curvature runs out; was 2.6 with the run pinned plumb at SF' },
      { join: 'sideSeam', deg: 5.4, why: '13, A and the step all on one level — the armhole crosses the seam level, mistakes.md §54' },
    ],
    lapel: 'notched',
    chestY: (p) => p['1'].y,
    waistY: (p) => p['2'].y,
    centres: (p) => ({ back: p['1'].x, front: p['18'].x }),
  },
  // Same block and engraving in both printings, including the shoulder ease.
  { ...pocketJacket, name: 'CPG 17th S.B. jacket', key: 'cpg-sb-jacket' },
  pocketJacket,
  morningCoat,
  {
    ...morningCoat,
    name: 'MTOC evening dress coat',
    key: 'mtoc-evening-dress-coat',
    example: EVENING_DRESS_COAT_EXAMPLE_MEASURES,
    build: draftEveningDressCoatPieces,
    pairs: [
      ...morningCoat.pairs.slice(0, 2),
      { a: 'sidebody front', b: 'forepart back', allow: -0.44, why: 'p. 137 places the forepart bottom on the fashion waist, half an inch below SG' },
    ],
  },
  {
    name: 'MTOC D.B. overcoat',
    key: 'mtoc-db-overcoat',
    unit: 'in',
    pieces: 2,
    example: OVERCOAT_EXAMPLE_MEASURES,
    sharedMeasures: true,
    body: inches,
    build: draftOvercoatPieces,
    joinSet: overcoatJoinSet as CoatEntry['joinSet'],
    sewnAlong: overcoatSewnAlong,
    armhole: ['back scye', 'front scye'],
    pairs: [
      { a: 'back shoulder', b: 'forepart shoulder', allow: 0.279, why: '"the same as that between 8 and 15 on the back, less ⅜″" — ⅜in where the lounge takes ¼, and the front is stretched up to it' },
      { a: 'back side seam', b: 'forepart side seam', allow: 0.206, why: '"the little extra length on the back is eased in to the forepart side-seam, as indicated by the wavy line at that part" — the forepart\'s step sits ¼in lower, and that is the ease' },
    ],
    breaks: [
      { join: 'shoulderSeam', deg: 0, why: 'the scye is carried across the shoulder through the sewn transform' },
      { join: 'sideSeam', deg: 25.1, why: 'the ¼in of ease drawn as two steps facing each other. Was 46.6° while the back shoulder bowed the wrong way and the forepart side seam was ruled to the balance mark; the drawn armhole breaks about 45° here (5° at BS against 50° leaving the step) and the ¼in is what pays for it, so 24° is well inside what the page draws' },
    ],
    inflects: {
      'front scye': 'open: the run bends one way from 25 round to the bottom of the scye and reverses only in its LAST HALF INCH, turning back to arrive at SE 44° off plumb — the bearing read off the drawn run, which arrives some 8° steeper than its own DP→SE chord. Nothing else on the edge changes sign. There was a second reversal just below SB while the back scye left 15 at 20.9° and the departure carried across the shoulder reached 25 eight degrees too plumb; with the back scye\'s own departure read off the ink instead, the first three inches bow outward the whole way',
    },
    lapel: 'peaked',
    chestY: (p) => p['2'].y,
    waistY: (p) => p['3'].y,
    // "4 from 3 is 8½" for the seat line."
    hipY: (p) => p['4'].y,
    centres: (p) => ({ back: p['2'].x, front: p['22'].x }),
  },
  {
    name: 'First Course lounge',
    key: 'first-course-lounge-jacket',
    unit: 'in',
    pieces: 2,
    example: FC_JACKET_EXAMPLE_MEASURES,
    sharedMeasures: true,
    body: inches,
    build: draftFcJacketPieces,
    joinSet: fcJacketJoinSet as CoatEntry['joinSet'],
    sewnAlong: fcSewnAlong,
    armhole: ['back scye', 'front scye'],
    pairs: [
      { ...LOUNGE_SHOULDER, why: 'p. 71: the forepart shoulder is the back\'s less ¼in' },
      { a: 'back side seam', b: 'forepart side seam', allow: -0.28, why: 'open: both start at SS and the two seams cross; the forepart runs 0.28in longer' },
    ],
    breaks: [
      { join: 'shoulderSeam', deg: 0, why: 'carried straight across (fcLoungeJacket.test.ts)' },
      { join: 'sideSeam', deg: 36, why: 'the two scye ends level, and 36° across the side seam: the forepart leaves SE 36° off plumb over the plate\'s first 80 rows, the back arrives at 13 near plumb' },
    ],
    lapel: 'notched',
    inflects: {
      'front scye': 'open: leaves 25 bending back at 0.07/in for its first half inch — the back scye\'s bearing carried across the shoulder seam is 3.6° behind what the drawn 0.55in bow off the 25→22 chord wants — then the other way through 22 to SE',
    },
    chestY: (p) => p['1'].y,
    waistY: (p) => p['2'].y,
    // "3 from 2 is 8in. for the seat line"
    hipY: (p) => p['3'].y,
    centres: (p) => ({ back: p['1'].x, front: p['20'].x }),
  },
  {
    name: 'Vincent & Iley lounge',
    key: 'vincent-lounge-jacket',
    unit: 'in',
    pieces: 2,
    example: VINCENT_LOUNGE_EXAMPLE_MEASURES,
    // Eleven direct measures, three of them sweeps no other coat takes.
    sharedMeasures: false,
    body: (m) => ({ chest: m.breast, waist: m.waist, hip: Number.NaN }),
    build: draftVincentJacketPieces,
    joinSet: vincentJacketJoinSet as CoatEntry['joinSet'],
    sewnAlong: vincentSewnAlong,
    armhole: ['back scye', 'front scye'],
    pairs: [
      { ...LOUNGE_SHOULDER, allow: 0.32, why: 'p. 27: "The width of the shoulder is made ⅜in. less than that of the back" (the brief: ¼); the forepart\'s ⅜in round gives back 0.06 of the chord\'s ⅜' },
      { a: 'back side seam', b: 'forepart side seam', allow: -0.14, why: 'open: both from SS, squared off their own lines below the waist and crossing; the forepart runs 0.14in longer' },
    ],
    breaks: [
      { join: 'shoulderSeam', deg: 0, why: 'the front scye leaves FS on the back scye\'s bearing at 7⅞, carried across the seam' },
      { join: 'sideSeam', deg: 0, why: 'the front scye arrives at SS on the back scye\'s bearing there, carried across the seam; p. 31 draws a corner of about 22°' },
    ],
    lapel: 'notched',
    chestY: (p) => p['9'].y,
    waistY: (p) => p['17'].y,
    // No seat line: the system takes no seat measure (p. 28).
    centres: (p) => ({ back: p['A'].x, front: p['20.5'].x }),
  },
  {
    name: 'LAB lounge',
    key: 'lab-lounge-jacket',
    unit: 'in',
    pieces: 3,
    example: LAB_JACKET_EXAMPLE_MEASURES,
    sharedMeasures: false,
    body: inches,
    build: draftLabJacketPieces,
    joinSet: labJacketJoinSet as CoatEntry['joinSet'],
    sewnAlong: labSewnAlong,
    armhole: ['back scye', 'sidebody scye', 'front scye'],
    pairs: [
      { ...LOUNGE_SHOULDER, allow: 0.27, why: 'the tailor: "the front shoulder seam is 30-28", a quarter inch short of the back\'s plus the shoulder-point drop' },
      { a: 'back side seam', b: 'sidebody back', allow: 0.02, why: 'the sidebody\'s back edge run on past 9 to 14 makes the pair 22.60/22.62' },
      { a: 'sidebody front', b: 'forepart side seam', allow: -0.41, why: 'open: both legs of the under-arm cut open with cutShoulder\'s bow and the forepart\'s comes out 0.41in longer' },
    ],
    breaks: [
      { join: 'shoulderSeam', deg: 25.6, why: 'the shoulder crossing cannot be pinned here (loungeJacketSeams.ts:546); reported' },
      { join: 'sideSeam', deg: 10.9, why: 'reported (labLoungeJacket.test.ts)' },
      { join: 'sidePanelSeam', deg: 12.2, why: 'reported (labLoungeJacket.test.ts)' },
    ],
    lapel: 'notched',
    chestY: (p) => p['1'].y,
    waistY: (p) => p['2'].y,
    // "2-3 = STANDARD 8" (MORE FOR WOMEN)"
    hipY: (p) => p['3'].y,
    dartTakenOutBelow: '45 from 44, reduce by amount of C on pocket line',
    pocketLine: (p) => [p['44'], p['C']],
    centres: (p) => ({ back: p['1X'].x, front: p['23'].x }),
  },
  {
    name: 'SRJM jacket',
    key: 'srjm-jacket',
    unit: 'in',
    pieces: 3,
    example: SRJM_JACKET_EXAMPLE_MEASURES,
    sharedMeasures: false,
    body: (m) => ({ chest: m.chest, waist: m.halfWaist * 2, hip: m.hip }),
    build: draftSrjmJacketPieces,
    joinSet: srjmJacketJoinSet as CoatEntry['joinSet'],
    sewnAlong: srjmSewnAlong,
    armhole: ['back scye', 'sidebody scye', 'front scye'],
    pairs: [
      { ...LOUNGE_SHOULDER, allow: 0.52, why: 'the shoulder measure "laid off on the front as is, on the back with ⅝ of ease"; the drawn pair differs by 0.52' },
      { a: 'back side seam', b: 'sidebody back', allow: 0.03, why: 'equal' },
      { a: 'sidebody front', b: 'forepart side seam+forepart below pocket', allow: -0.08, why: 'Walk the two forepart runs separately, skipping the pocket step.' },
    ],
    breaks: [
      { join: 'shoulderSeam', deg: 5.4, why: 'reported, not carried (srjmJacket.test.ts)' },
      { join: 'sideSeam', deg: 8.45, why: 'Measured at 18 with the back and sidebody passing through the marked intakes at 23X and 20X' },
      { join: 'sidePanelSeam', deg: 0, why: 'scyeArriving37 carried level across the join' },
    ],
    lapel: 'level',
    inflects: {
      'sidebody scye': 'open: leaves 18S bending back at 0.04/in for its first quarter inch — the back scye\'s bearing carried across the seam — then the other way through UA to 37',
      'front scye': 'open: leaves 34 bending back at 0.04/in for the first 2in of fairThrough\'s run ("straight off 34"), then the other way to 37',
    },
    chestY: (p) => p['1'].y,
    waistY: (p) => p['4'].y,
    // "4-5  8 inch (seat line); square across."
    hipY: (p) => p['5'].y,
    centres: (p) => ({ back: p['1'].x, front: p['25'].x }),
  },
  {
    name: 'T&C D.B. reefer',
    key: 'tc-db-reefer-jacket',
    unit: 'in',
    pieces: 2,
    example: REEFER_EXAMPLE_MEASURES,
    sharedMeasures: false,
    // Three measures, none of them a waist: the page's own accounting is 35in, tcDbReefer.test.ts.
    body: (m) => ({ chest: m.breast, waist: Number.NaN, hip: Number.NaN }),
    build: draftTcReeferPieces,
    joinSet: reeferJoinSet as CoatEntry['joinSet'],
    sewnAlong: tcSewnAlong,
    armhole: ['back scye', 'front scye'],
    pairs: [
      { ...LOUNGE_SHOULDER, why: 'the page: the forepart shoulder ¼ less than the back\'s' },
      { a: 'back side seam', b: 'forepart side seam', allow: 0.33, why: 'open: the back\'s ½in of level underarm against the forepart\'s ¼ with the page\'s "1/4 down" between them; the pair differs by 0.33' },
    ],
    breaks: [
      { join: 'shoulderSeam', deg: 0, why: 'carry the back scye tangent across the shoulder' },
      { join: 'sideSeam', deg: 0, why: 'carry the level forepart underarm across the side seam' },
    ],
    inflects: { 'front scye': 'The level step at FA rounds down into the bottom sweep through SZ.' },
    lapel: 'peaked',
    chestY: (p) => p.BC.y,
    waistY: (p) => p.WC.y,
    centres: (p) => ({ back: p.BC.x, front: p.CF.x }),
  },
  {
    name: "MTOC Vol. II ladies' S.B. panel jacket",
    key: 'mtoc2-sb-panel-jacket',
    unit: 'in',
    pieces: 4,
    example: LADIES_JACKET_EXAMPLE_MEASURES,
    sharedMeasures: false,
    // Four measures and no waist among them: every width below the bust is a stated inch.
    body: (m) => ({ chest: m.bust, waist: Number.NaN, hip: Number.NaN }),
    build: draftPanelJacketPieces,
    joinSet: panelJacketJoinSet as CoatEntry['joinSet'],
    sewnAlong: panelSewnAlong,
    armhole: ['back scye', 'sidebody scye', 'front scye'],
    pairs: [
      {
        a: 'back shoulder',
        b: 'front panel shoulder+side panel shoulder',
        allow: 0.25,
        why: '"with the usual allowance for a little of the back to be eased in" — the back shoulder is sewn to BOTH fronts once the panel seam\'s dart is closed; the amount is `shoulderEase`, a guess at Vol. I\'s ¼',
      },
      { a: 'back side seam', b: 'sidebody back', allow: 0.28, why: 'open: the back\'s edge starts ⅝in in front of the side-body\'s — the back scye ends ⅜in past the step, Vol. I\'s eased ⅜ — and runs 0.28in longer; the ease, or a reading' },
      { a: 'sidebody front', b: 'side panel back', allow: -0.36, why: 'open: both leave 24 straight; the side panel\'s edge swings an inch back between 30 and 31 where the side-body\'s swings a quarter forward, and comes out 0.36in longer' },
      { a: 'side panel front', b: 'front panel back', allow: 0.07, why: 'the two sides of the panel seam share 19 → A; the dart\'s two legs are equal by construction and A → X → FH against A → 20 → FH differs by 0.07in' },
    ],
    breaks: [
      { join: 'shoulderSeam', deg: 19.1, why: 'open: reported by panelJacketJoins — the back scye leaves SP straight and the front scye leaves 21 for 23 on its own bearing; nothing on the page pays for it' },
      { join: 'sideSeam', deg: 12.8, why: 'open: on paper the underarm leaves 8x on the bearing the back scye arrives at BS with; sewn, the wedge between the two edges\' departures below the step rotates the side-body by this much' },
      { join: 'sidePanelSeam', deg: 13.1, why: 'open: on paper the underarm arrives at 24 on the side panel\'s bearing; sewn, the 13° wedge between the two edges leaving 24 — the seam\'s suppression — turns the armhole by it, as LAB\'s under-arm cut does' },
    ],
    lapel: 'notched',
    chestY: (p) => p['2'].y,
    waistY: (p) => p['3'].y,
    // "4 from 3 is 7″ for the hip line"
    hipY: (p) => p['4'].y,
    centres: (p) => ({ back: p['2X'].x, front: p['CF'].x }),
  },
  {
    name: 'MTOC II No. 1 Dress Jacket',
    key: 'mtoc2-no1-dress-jacket',
    unit: 'in',
    pieces: 3,
    example: NO1_DRESS_EXAMPLE_MEASURES,
    // Vol. I's eight and the neck, so not one body with the lounges.
    sharedMeasures: false,
    body: (m) => ({ chest: m.chest, waist: m.waist, hip: m.seat }),
    build: draftNo1DressPieces,
    joinSet: no1DressJoinSet as CoatEntry['joinSet'],
    sewnAlong: no1DressSewnAlong,
    armhole: ['back scye', 'sidebody scye', 'front scye'],
    pairs: [
      {
        a: 'back shoulder',
        b: 'forepart shoulder',
        allow: 0.17,
        why: '"mark 24 from 23 the same as from 7 to 11 on the back, less ¼″" (the tailor\'s reading), 25 an inch on toward 26; the forepart is also rounded 0.26 where the back is hollowed 0.11, and the plate draws the pair 0.18 apart',
      },
      {
        a: 'back patrol seam',
        b: 'sidebody patrol seam',
        allow: -0.3,
        why: 'open: the side body\'s edge starts at X, ½in in front of and ⅜in below the back\'s 12, and runs 0.3in longer to 15',
      },
      { a: 'sidebody side seam', b: 'forepart side seam', allow: -0.12, why: 'open: both from 17 through 16 to the vent\'s top; the forepart\'s runs out further at 27, half of E → B in front of M, and comes back 0.12in longer' },
    ],
    breaks: [
      { join: 'shoulderSeam', deg: 0, why: 'the front scye leaves 25 on the back scye\'s bearing at 11, carried across the seam' },
      { join: 'sideSeam', deg: 0, why: 'the side body\'s scye leaves X on the back scye\'s bearing at 12, carried across the patrol seam' },
      { join: 'sidePanelSeam', deg: 0, why: 'smooth under the arm, the tailor\'s ruling: the forepart\'s scye leaves its step on the side body scye\'s own direction there; the plate draws a 30° corner' },
    ],
    inflects: {
      'front scye': 'open: the tailor wants the armhole smooth under the arm ("yes, smooth"), so the forepart\'s scye arrives at its step on the side body\'s own direction there, and bends back by about 0.02/in over its last tenth of an inch to do it. The plate leaves the step at 40°, a corner of about 30°',
    },
    lapel: { none: 'a STAND COLLAR: "Stand collar of self material, maximum height 2¼″" (p. 229), cut from Section A and sewn to the neck from the centre back to 33' },
    chestY: (p) => p['2'].y,
    waistY: (p) => p['3'].y,
    // "4 from 3 = 8″ for seat line"
    hipY: (p) => p['4'].y,
    centres: (p) => ({ back: p['2'].x, front: p['21'].x }),
  },
  {
    name: 'Szabószaklap magyaros zakó',
    key: 'szaboszaklap-magyaros-zako',
    unit: 'cm',
    pieces: 3,
    example: MAGYAROS_EXAMPLE_MEASURES,
    sharedMeasures: false,
    // The page takes no hip.
    body: (m) => ({ chest: m.chest, waist: m.belly, hip: Number.NaN }),
    build: draftMagyarosPieces,
    joinSet: magyarosJoinSet as CoatEntry['joinSet'],
    sewnAlong: magyarosSewnAlong,
    armhole: ['back scye', 'sidebody scye', 'front scye'],
    pairs: [
      { a: 'back shoulder', b: 'forepart shoulder', allow: 0.32, why: '"a fél cm-rel megkisebbített hátavállszélességet": the forepart is the back less ½ on the straight, and is rounder' },
      { a: 'back blade seam', b: 'sidebody blade seam', allow: -0.34, why: 'open: the side piece starts ½ lower and runs 0.34 longer' },
      { a: 'sidebody side seam', b: 'forepart side seam', allow: 0.07, why: 'both run from the same point ½ over r3, to t3 and to t4' },
    ],
    breaks: [
      { join: 'sideSeam', deg: 1.3, why: 'the scye runs from a on to the side piece almost straight' },
      { join: 'sidePanelSeam', deg: 2.4, why: 'the front scye arrives on the side piece\'s own direction, carried across the seam' },
    ],
    lapel: { none: 'a STAND COLLAR closing to the neck, "állógalléros"; it opens 2 cm behind m and nothing turns back' },
    chestY: (p) => p.R.y,
    // The waist line slopes and the skirt's top laps over it at the back, so the level is taken just above both.
    waistY: (p) => p.T2.y + 0.1,
    centres: (p) => ({ back: p.r.x, front: p.M.x }),
  },
  ...(
    [
      ['muller-basic-jacket', 'Müller basic jacket', draftMullerJacketPieces, MULLER_JACKET_EXAMPLE_MEASURES, { none: 'a BLOCK: pp. 80-90 stop at the body, and the break and the lapel arrive with the two front variations' }],
      ['muller-two-button-jacket', 'Müller two-button', draftMullerTwoButtonPieces, MULLER_TWO_BUTTON_EXAMPLE_MEASURES, 'notched'],
      ['muller-roll-collar-jacket', 'Müller two-button, roll lapel collar', draftMullerRollCollarPieces, MULLER_TWO_BUTTON_EXAMPLE_MEASURES, 'notched'],
      ['muller-three-button-jacket', 'Müller three-button', draftMullerThreeButtonPieces, MULLER_THREE_BUTTON_EXAMPLE_MEASURES, 'notched'],
    ] as const
  ).map(
    ([key, name, build, example, lapel]): CoatEntry => ({
      name,
      key,
      unit: 'cm',
      pieces: 3,
      finishedChest: (m) => mullerJacketEase(m).chestFinished,
      example,
      sharedMeasures: false,
      body: inches,
      build: build as (m?: any) => BuiltCoat,
      joinSet: mullerJacketJoinSet as CoatEntry['joinSet'],
      sewnAlong: mullerSewnAlong,
      armhole: ['back scye', 'side panel scye', 'front scye'],
      pairs: [
        { a: 'back shoulder', b: 'front shoulder', allow: 0.56, why: '"transfer the back shoulder width minus 0.5 cm to 1 cm" — the front shoulder is the back\'s less the ease; drawn at 0.56' },
        { a: 'back side seam', b: 'side panel back seam', allow: 0, why: 'equal — the 8cm gap is paper (mullerJacket.test.ts)' },
        { a: 'side panel front seam', b: 'front side seam, chest to pocket+front side seam, pocket to hem', allow: 0.18, why: 'open: the front\'s side seam in two stretches about the pocket, 0.18cm shorter than the side panel\'s' },
      ],
      breaks: [
        { join: 'shoulderSeam', deg: 6.4, why: 'reported (mullerJacket.test.ts)' },
        { join: 'sideSeam', deg: 25.0, why: 'the back side seam\'s corner stands; p. 90 asks it to be blended' },
        { join: 'sidePanelSeam', deg: 0.2, why: 'carried across the front side seam almost without a corner — mistakes.md §40' },
      ],
      lapel,
      chestY: (p) => p.cbChest.y,
      waistY: (p) => p.cbWaist.y,
      // "Measure the hip depth downward from the waistline."
      hipY: (p) => p.hipCB.y,
      centres: (p) => ({ back: p.cbChest.x, front: p.chestCF.x }),
    }),
  ),
];

/** `edges['a+b']` — a pair whose one side is drafted in two stretches names both with a `+`. */
export function pairLength(edges: Readonly<Record<string, Path>>, names: string): number {
  return names.split('+').reduce((sum, n) => {
    const e = edges[n];
    if (e === undefined) throw new Error(`coatCatalog: no edge called ${n}`);
    return sum + edgeLength(e);
  }, 0);
}

/** Whether a registry key is a coat — the garments that fold a front edge back. */
export function isCoat(key: string): boolean {
  return !/trousers|waistcoat|shirt|skirt|cape|sleeve/.test(key);
}
