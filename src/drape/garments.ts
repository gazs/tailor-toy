import { pieceRunWithin } from './pieceRuns';
import { MARSH_NOTCH, sbCollar } from '../draft/cpg/jackets/sbCollar';
import { capeExample } from '../draft/mtoc2/navalCape';
import { capeCut, capeRoll, NAVAL_CAPE_MODULE } from '../draft/mtoc2/navalCapeModule';
import { draftSbJacket, breastWelt, frontButtons as cpgButtons, FRONT_CUT_WIDTH, pocketMouth as cpgMouth, SB_JACKET_EXAMPLE_MEASURES, underArmCutWidth } from '../draft/cpg18/sbJacket';
import { piecesFromPoints as cpgPieces } from '../draft/cpg18/sbJacketPieces';
import { jacketSleeve } from '../draft/cpg18/jacketSleeve';
import { skirtExample, skirtPoints, unit } from '../draft/mtoc2/basicSkirt';
import { BASIC_SKIRT_MODULE, skirtPanels } from '../draft/mtoc2/basicSkirtModule';
import { dot } from '../geom/vec';
import { provisionalEntries } from './provisionalPlans';
import { magyarosPlans } from './magyaros';
import { cpgWaistcoatPlans } from './cpgWaistcoats';
import { cpgJacketPlans } from './cpgJackets';
import { closeBackStep, fitCpgSleeve } from './cpgJacketSleeve';
import { cpgSportsPlans } from './cpgSports';
import { cpgUniformPlans } from './cpgUniforms';
import { cpgOvercoatPlans } from './cpgOvercoats';
import { draftLabFrontSleevePieces } from '../draft/lab/frontSleeve';
/**
 * The garments the Drape page can sew: for each, its pieces as a sewing plan and the
 * figures the drape decided that no draft states.
 *
 * What a book leaves to the trade and the drape still needs — a band where Müller draws
 * none, where the buttons go — is a declared `SeamFigure`, `guessed`, so the page lists it
 * beside the readout.
 */

import type { Ironwork } from './ironwork';
import type { CoatPockets } from './pockets';
import { sewnCrease, stitchCrease } from './sewnCrease';
import { draftLabJacketPieces } from '../draft/lab/loungeJacketPieces';
import { LAB_POCKET_FLAP, frontButtons as labButtons, pocketMouth as labPocket } from '../draft/lab/loungeJacket';
import { draftLabSleevePieces } from '../draft/lab/sleevePieces';
import { labPitches } from '../draft/lab/sleeveMeasures';
import { flapRun, jettedRun } from '../draft/pockets';
import { pocket as loungePocket } from '../draft/mtoc/loungeJacketAnnotations';
import { pocket as reeferPocket } from '../draft/mtoc/reeferJacketAnnotations';
import { pocket as blazerPocket } from '../draft/mtoc/blazerAnnotations';
import { pocket as hackingPocket } from '../draft/mtoc/hackingJacketAnnotations';
import { pocket as overcoatPocket } from '../draft/mtoc/overcoatAnnotations';
import { pocket as westEndPocket } from '../draft/mtoc/westEndLoungeAnnotations';
import { flap as twoButtonPocket } from '../draft/muller/twoButtonJacketAnnotations';
import { flap as threeButtonPocket } from '../draft/muller/threeButtonJacketAnnotations';
import { shirtOnForm } from './shirt';
import { shirtFigures } from '../draft/muller/shirt';
import { openVent, type Vent } from './vents';
import { VENT_LENGTH as OVERCOAT_VENT, VENT_WIDTH } from '../draft/mtoc/overcoatAnnotations';
import { reverseRun } from '../geom/path';
import { edgeLength, lengthTo, runLength, runPointAtLength, trimRun } from '../geom/arclen';
import type { Path, Point } from '../geom/types';
import { dist, lerp } from '../geom/vec';
import { CM_PER_IN, formatInches } from '../units';
import { figureIn, tuned, type SeamFigure, type SeamTuning } from '../draft/figures';
import { trueScye } from './trueScye';
import { bandedTrouserSewingPlan, garmentSewingPlan, mirroredLabel, trouserSewingPlan, type GarmentJoins, type PleatLay, type SewingPlan } from '../draft/sewingPlan';
import * as cpgNormal from '../draft/cpg/normalTrouserPieces';
import * as cpg19Normal from '../draft/cpg19/normalTrouserPieces';
import { CPG19_NORMAL_EXAMPLE_MEASURES } from '../draft/cpg19/normalTrousers';
import { hisPlusFourMeasures } from './body';
import { plusFourBands } from './plusFours';
import * as fcPlus from '../draft/firstCourse/plusFoursTrouserPieces';
import * as mtocPlus from '../draft/mtoc/plusFoursTrouserPieces';
import { BAND_WIDTH, PLEAT_DEPTH } from '../draft/firstCourse/plusFoursTrousers';
import { PLEAT_FOLD_DEPTH } from '../draft/mtoc/plusFoursTrousers';
import * as vincentLegs from '../draft/vincent/flyFrontTrouserPieces';
import { VINCENT_EXAMPLE_MEASURES } from '../draft/vincent/flyFrontTrousers';
import * as fcPlainTop from '../draft/firstCourse/plainTopTrouserPieces';
import { FC_PLAIN_TOP_EXAMPLE_MEASURES } from '../draft/firstCourse/plainTopTrousers';
import * as mtocPlainTop from '../draft/mtoc/plainTopTrouserPieces';
import { PLAIN_TOP_EXAMPLE_MEASURES } from '../draft/mtoc/plainTopTrousers';
import * as cpgPleated from '../draft/cpg/pleatedTrouserPieces';
import { CPG18_NORMAL_TROUSER_POINTS } from '../draft/cpg18/normalTrousers';
import { CPG18_PLEATED_TROUSER_POINTS } from '../draft/cpg18/pleatedTrousers';
import * as cpg19Pleated from '../draft/cpg19/pleatedTrouserPieces';
import { CPG19_PLEATED_EXAMPLE_MEASURES } from '../draft/cpg19/pleatedTrousers';
import * as fcPleated from '../draft/firstCourse/pleatedTrouserPieces';
import * as fcPleatedRules from '../draft/firstCourse/pleatedTrousers';
import { FC_PLEATED_EXAMPLE_MEASURES } from '../draft/firstCourse/pleatedTrousers';
import * as westEnd from '../draft/mtoc/westEndTrouserPieces';
import { WAISTBAND_WIDTH as WEST_END_BAND, WEST_END_EXAMPLE_MEASURES as WEST_END_TROUSER_EXAMPLE } from '../draft/mtoc/westEndTrousers';
import * as mtocPleated from '../draft/mtoc/pleatedTopTrouserPieces';
import { BAND_FINISHED_WIDTH as MTOC_BAND_WIDTH, PLEATED_TOP_EXAMPLE_MEASURES } from '../draft/mtoc/pleatedTopTrousers';
import { PLEATED_EXAMPLE_MEASURES } from '../draft/cpg/pleatedTrousers';
import { TURN_UP_FOLDS } from '../draft/trouserPieces';
import { cutLine, sewingStretches, type AllowedRing } from '../draft/allowances';
import { EXAMPLE_MEASURES } from '../draft/measures';
import { add, normalize, scale, sub } from '../geom/vec';
import { insidePolygon } from '../geom/triangulate';
import type { Creases, PleatFolds } from './mesh';
import { CLOTHES_AT_CHEST, CLOTHES_AT_WAIST, CLOTHES_UNDER_TROUSER_TAPES, FORM_FIGURES, hisEnglishTrouserMeasures, hisEnglishTrouserTapes, hisJacketTapes, hisJacketMeasures, HEM_HEIGHT, HIS_FIGURE, type FormSettings, hisMullerMeasures, hisMullerTapes, hisMullerJacketMeasures, hisMullerWaistcoatMeasures, hisMullerWaistcoatTapes, hisWaistcoatMeasures, hisWaistcoatTapes, SHOULDER_PAD, type Form, type Mark, type Tape } from './body';
import * as noDart from '../draft/muller/noDartTrouserPieces';
import { NO_DART_EXAMPLE_MEASURES } from '../draft/muller/noDartTrousers';
import * as onePleat from '../draft/muller/onePleatTrouserPieces';
import * as dartTr from '../draft/muller/dartTrouserPieces';
import { DART_EXAMPLE_MEASURES } from '../draft/muller/dartTrousers';
import * as twoPleat from '../draft/muller/twoPleatTrouserPieces';
import { TWO_PLEAT_EXAMPLE_MEASURES, draftTwoPleatTrousers } from '../draft/muller/twoPleatTrousers';
import { ONE_PLEAT_EXAMPLE_MEASURES, draftOnePleatTrousers } from '../draft/muller/onePleatTrousers';
import type { MullerMeasures } from '../draft/mullerMeasures';
import { SIDE_SEAM_SLIT, draftWaistcoatPieces } from '../draft/mtoc/waistcoatPieces';
import { WAISTCOAT_EXAMPLE_MEASURES, type WaistcoatMeasures } from '../draft/waistcoatMeasures';
import { draftMullerWaistcoatPieces } from '../draft/muller/waistcoatPieces';
import { draftMullerTwoButtonPieces } from '../draft/muller/twoButtonJacketPieces';
import { COLLAR_BACK, COLLAR_STAND } from '../draft/muller/twoButtonJacket';
import type { MullerRollCollarPoints } from '../draft/muller/rollLapelCollar';
import { draftMullerThreeButtonPieces } from '../draft/muller/threeButtonJacketPieces';
import { draftMullerRollCollarPieces } from '../draft/muller/rollLapelCollarPieces';
import { buttonRow } from '../draft/muller/waistcoatAnnotations';
import type { WaistcoatBlock } from '../draft/muller/waistcoatAlteration';
import { FLIP, flipPoint, flipRing } from '../draft/pieces';
import { draftMullerSleevePieces } from '../draft/muller/twoPieceSleevePieces';
import { mullerFrontGrainlinesByPiece } from '../draft/muller/jacketAnnotations';
import { MULLER_JACKET_EXAMPLE_MEASURES } from '../draft/muller/basicJacket';
import { draftOvercoatPieces, OVERCOAT_EXAMPLE_MEASURES } from '../draft/mtoc/overcoatPieces';
import { gorgeDart as overcoatGorge, OVERCOAT_INCREASE, underArmDart as overcoatUnderArm, frontDart as overcoatFront } from '../draft/mtoc/overcoat';
import { draftWestEndPieces } from '../draft/mtoc/westEndLoungePieces';
import { WEST_END_EXAMPLE_MEASURES } from '../draft/mtoc/westEndLounge';
import { underArmDart as weUnderArm, frontDart as weFront, frontButtons as weButtons } from '../draft/mtoc/westEndLounge';
import { ENTRIES as COAT_ENTRIES } from '../draft/coatCatalog';
import { draftReeferPieces as draftTcReeferPieces } from '../draft/tailorAndCutter/reeferPieces';
import { REEFER_SLEEVE_EXAMPLE_MEASURES as TC_EXAMPLE } from '../draft/tailorAndCutter/sleeveMeasures';
import { draftReeferSleevePieces } from '../draft/tailorAndCutter/sleevePieces';
import { OVERCOAT_BUTTON_DIAMETER } from '../draft/cpg/overcoats/drawing';
import menu from './menu.generated.json';
import { draftReeferPieces } from '../draft/mtoc/reeferJacketPieces';
import { reeferGorgeDart, reeferButtons, SHOW_BUTTON_BELOW_CHEST, BUTTONS_APART, SHOW_BUTTON_OUT } from '../draft/mtoc/reeferJacket';
import { draftDbDinnerPieces } from '../draft/mtoc/dbDinnerJacketPieces';
import { dbButtons } from '../draft/mtoc/dbDinnerJacket';
import { SHAWL_DART_ALONG } from '../draft/mtoc/shawlDinnerJacket';
import { draftShawlPieces } from '../draft/mtoc/shawlDinnerJacketPieces';
import { draftHackingPieces } from '../draft/mtoc/hackingJacketPieces';
import { underArmDart as hackingUnder, frontDart as hackingFront, HACKING_EXAMPLE_MEASURES, INLAY, BUTTON_PITCH as HACKING_PITCH } from '../draft/mtoc/hackingJacket';
import { draftBlazerPieces } from '../draft/mtoc/blazerPieces';
import { underArmDart as blazerUnder, BLAZER_EXAMPLE_MEASURES } from '../draft/mtoc/singleBreastedBlazer';
import { loungeNeckline, loungeSewing, neckRunLength } from './loungeSewing';
import { draftJacketPieces } from '../draft/mtoc/loungeJacketPieces';
import { pocketMouth, frontButtons, frontDart, underArmDart, type JacketPoints } from '../draft/mtoc/loungeJacket';
import { gorgeDart, JETS, DINNER_EXAMPLE_MEASURES, FRONT_DART_TOP_BELOW_CHEST } from '../draft/mtoc/dinnerJacket';
import { draftDinnerPieces } from '../draft/mtoc/dinnerJacketPieces';
import { formFromSettings, mtocStandard } from './customFigure';
import { JACKET_EXAMPLE_MEASURES, type JacketMeasures } from '../draft/jacketMeasures';
import { dartMouth } from '../draft/pieces';
import { lineRun } from '../geom/path';
import { rayMeetsPolyline } from '../geom/intersect';
import type { Annotation } from '../model/types';
import { draftJacketAnnotations } from '../draft/mtoc/loungeJacketAnnotations';
import { draftSleeveAnnotations } from '../draft/mtoc/sleeveAnnotations';
import { draftSleevePieces } from '../draft/mtoc/sleevePieces';
import { COLLAR_FIGURES, draftCollar, gorgeTo, type CollarSection } from '../draft/mtoc/collar';
import type { Lapel } from '../draft/lapel';
import { sleeveScye, type SleeveCoat } from '../draft/mtoc/sleeveScye';
import { apply, applyToPath } from '../geom/mat';
import type { Mat } from '../geom/types';

export type DrapeFamily = 'trousers' | 'torso' | 'skirt';

/** The front edge ends at the lapel point. Match the folded edge to the
 * body stripe at the chest line. Both are in drafting space, inches. */
export interface FacingCut {
  readonly piece: string;
  readonly point: Point;
  readonly chest: number;
}

function facingCut(piece: string, lapel: Lapel, chest: number, scale = 1): FacingCut {
  return { piece, point: { x: lapel.point.x * scale, y: lapel.point.y * scale }, chest: chest * scale };
}

type ButtonMark = Point & { readonly mirrored?: boolean; readonly buttonhole?: boolean; readonly holeOnly?: boolean };

/** Single-breasted rows run top down. A worked button comes through
 * the outer front. An undone one stays on the underlap. */
function singleBreasted(marks: readonly Point[], fastened: number): ButtonMark[] {
  return marks.map((p, i) => ({ ...p, buttonhole: true, mirrored: i >= fastened }));
}

type DraftPrint = Readonly<Record<string, readonly Annotation[]>>;

export interface DrapeGarment {
  /** Permanent turn-up depths in cutting order, in inches. */
  readonly turnUp?: typeof TURN_UP_FOLDS;
  /** Back stays also apply to coat blocks without drafted front canvas. */
  readonly backStays?: boolean;
  readonly draftPrint?: DraftPrint;
  readonly waistcoatBlock?: WaistcoatBlock;
  /** Visible front buttons in draft coordinates, including unfastened and show buttons. */
  readonly pockets?: CoatPockets;
  readonly ironwork?: readonly Ironwork[];
  readonly frontButtonDiameter?: number;
  readonly buttonMarks?: readonly ButtonMark[];
  readonly key: string;
  readonly name: string;
  readonly family: DrapeFamily;
  /** Whether it has pleats, so the page offers forward and reverse. */
  readonly pleated: boolean;
  readonly vent?: Vent;
  readonly plan: SewingPlan;
  /** Pressed creases, per panel, in the plan's coordinates. */
  readonly creases: Creases;
  /** Where the cloth is turned back on itself — a lapel, a collar's fall — as `creases`. */
  readonly folds: Creases;
  /** Ridge and intake for each pleat laid into the waistband before sewing. */
  readonly pleatFolds: PleatFolds;
  /**
   * Each piece's grainline, as `creases`: what a stripe runs along. Where the draft marks one,
   * that; else the piece's pressed crease, first point to last (the tailor's rule).
   */
  readonly grain: Creases;
  /** The waist line, drafting space y, inches: where a torso garment is hung from, and where a trouser top that rises above the waist puts it. */
  readonly waist?: number;
  /**
   * Where a set-in sleeve's check is matched to the body's, on the sleeve, drafting space
   * (y up), inches (`onTheCloth`'s `sleeve`).
   */
  readonly sleeveMatch?: { readonly piece: string; readonly at: Point };
  /** The form it is hung on: the man the draft was cut for, or stretched to the draft's example measures. */
  readonly form: Form;
  /** The drape's own figures and the form's, each `guessed` unless a source settles it. */
  readonly figures: readonly SeamFigure[];
  /** The measures the draft was cut to, when they are not the book's example. */
  readonly drafted?: string;
  /** Cut off this far below the top button, inches: a diagnostic, not a garment (`cropMesh`). */
  readonly cropBelowTopButton?: number;
  /** Where the measures it was drafted to were taken on the form. */
  readonly landmarks?: Landmarks;
  /** A coat's canvas, as `Canvas`, on its fronts. */
  readonly canvas?: Canvas;
  readonly facing?: FacingCut;
  /** Pieces too narrow for the mesh spacing, meshed finer (`buildMesh`'s `fine`). */
  readonly fine?: readonly string[];
}

/**
 * Where a coat's fronts are canvassed, each a polygon in the draft's coordinates, y up: the main
 * forepart canvas, and the chest piece laid over it (MTOC Vol. I, Diagram 23, Sections A and D).
 */
export interface Canvas extends CanvasCut {
  readonly sidePanel?: CanvasCut;
}

export interface CanvasCut {
  /** The piece it lies on; its mirror has it mirrored. */
  readonly piece: string;
  readonly main: readonly Point[];
  readonly chest: readonly Point[];
}

export interface Landmarks {
  readonly tapes: readonly Tape[];
  readonly marks: readonly Mark[];
}

export interface DrapeEntry {
  readonly frontButtonDiameter?: number;
  /** The draft it is, by its key in `modules.ts`, where that is not the entry's own key. Named as the Drafts page names it. */
  readonly draft?: string;
  /** What the entry does to that draft, in words after its name, where it hangs something other than the draft. */
  readonly variant?: string;
  readonly family: DrapeFamily;
  readonly form: (t: SeamTuning | undefined) => FormSettings;
  readonly figures: readonly SeamFigure[];
  readonly pleated?: true;
  readonly defaultVent?: Vent;
  readonly build: (t: SeamTuning | undefined, lay: PleatLay, vent?: Vent) => { plan: SewingPlan; turnUp?: typeof TURN_UP_FOLDS; draftPrint?: DraftPrint; waistcoatBlock?: WaistcoatBlock; pockets?: CoatPockets; ironwork?: readonly Ironwork[]; buttonMarks?: readonly ButtonMark[]; creases?: Creases; waist?: number; folds?: Creases; grain?: Creases; canvas?: Canvas; facing?: FacingCut; pleatFolds?: PleatFolds; sleeveMatch?: { piece: string; at: Point }; fine?: readonly string[] };
  readonly drafted?: (t: SeamTuning | undefined) => string;
  readonly cropBelowTopButton?: number;
  /** Only for a draft cut to the form's own measures: the tapes are his, unstretched. */
  readonly landmarks?: (t: SeamTuning | undefined) => Landmarks;
}

const pressedOpen = { kind: 'pressedOpen' } as const;

/** A run's length. */
const len = edgeLength;
/** The first `length` of a run. */
const head = (run: Path, length: number): Path => trimRun(run.start, run.segments, 0, len(run) - length);
/** A run from `length` along it to its end. */
const tail = (run: Path, length: number): Path => trimRun(run.start, run.segments, length, 0);
/** A run from `from` to `to` along it. */
const cut = (run: Path, from: number, to: number): Path => trimRun(run.start, run.segments, from, len(run) - to);
/** An edge by name, or an error saying who wanted it. */
function named(edges: Readonly<Record<string, Path>>, name: string, who: string): Path {
  const found = edges[name];
  if (found === undefined) throw new Error(`${who}: no edge called ${name}`);
  return found;
}

/** A crease on one panel and the same on its mirror, from drafting space (y up). */
function pressed(label: string, line: readonly Point[]): Creases {
  return pressedAll(label, [line]);
}

/** Several lines on one panel and the same on its mirror, from drafting space (y up). */
function pressedAll(label: string, lines: readonly (readonly Point[])[]): Creases {
  const world = lines.map((line) => line.map((q) => ({ x: q.x, y: -q.y })));
  return { [label]: world, [mirroredLabel(label)]: world.map((line) => line.map((q) => ({ x: -q.x, y: q.y }))) };
}

/**
 * A pleat on the topside's waist edge: the mouth nearer the fly, the one nearer the side seam,
 * and how far down its fold is pressed, drafting space. The depth is the draft's own pleat
 * marking's length, which no text states. `hem`, for the front pleat: the front crease at the
 * bottom. `under`: depth of the hidden return fold.
 */
interface Pleat {
  readonly fly: Point;
  readonly side: Point;
  readonly depth: number;
  readonly hem?: Point;
  readonly under: number;
}

/**
 * The shown mouth runs to the crease at the hem for the first pleat,
 * down the grain for the others. The other mouth stays flat under it.
 * Keep both mouth positions so the mesh can put the return halfway
 * between them, just where the sewing plan reverses along the band.
 */
function pleatFolds(pleats: readonly Pleat[], lay: PleatLay): PleatFolds {
  const panel = (sign: number) => {
    const world = (p: Point) => ({ x: sign * p.x, y: -p.y });
    return pleats.map((q) => {
      const [ridge, under] = lay === 'forward' ? [q.side, q.fly] : [q.fly, q.side];
      return {
        ridge: world(ridge),
        under: world(under),
        end: world(q.hem ?? { x: ridge.x, y: ridge.y - q.depth }),
        depth: q.under,
        // Mirroring reverses both the pattern and its wrap.
        side: Math.sign(q.side.x - q.fly.x),
      };
    });
  };
  return { topside: panel(1), [mirroredLabel('topside')]: panel(-1) };
}

/** How far the hidden return is pressed, inches. */
const PLEAT_UNDER_PRESSED = 5;


// ---------------------------------------------------------------------------
// MÜLLER, TROUSERS WITHOUT DART
// ---------------------------------------------------------------------------

const MULLER_BAND_FIGURES: readonly SeamFigure[] = [
  {
    key: 'backCreaseTop',
    label: 'Back crease, above the crotch line',
    value: 0,
    min: -20,
    max: 25,
    step: 1,
    unit: 'cm',
    basis: 'guessed',
    why: 'Müller draws the back creaseline as a construction line and says nothing of pressing. Pressed from the hem up to the crotch line here; the front crease runs the whole front, waist to hem',
  },
  {
    key: 'bandWidth',
    label: 'Band width',
    value: 4,
    min: 3,
    max: 5,
    step: 0.5,
    unit: 'cm',
    basis: 'guessed',
    why: 'Müller measures the side length from the bottom of the waistband and the band girth Wbg, and draws no band. 4 cm is a common finished width',
  },
];

/**
 * Müller's five measures taken off the form's man, so the draft is cut for the figure it
 * hangs on. The hem width is style: the book's example's.
 */
export function mullerMeasures(t?: SeamTuning, hem = NO_DART_EXAMPLE_MEASURES.hem): MullerMeasures {
  return hisMullerMeasures(figureIn(MULLER_BAND_FIGURES, 'bandWidth', t), tuned(HEM_HEIGHT, t) * CM_PER_IN, hem);
}

/** Müller trousers on his measures, with a band. The one-pleat's pleat is folded into the band. */
function mullerBanded(pleats: 0 | 1 | 2 | 'dart', hem: number) {
  return (t: SeamTuning | undefined, lay: PleatLay): { plan: SewingPlan; creases: Creases; grain: Creases; pleatFolds?: PleatFolds } => {
    const m = mullerMeasures(t, hem);
    const under = PLEAT_UNDER_PRESSED * CM_PER_IN;
    if (pleats === 'dart') return mullerTrousers(dartTr, dartTr.draftDartTrouserPieces(m), m, [], t, lay);
    if (pleats === 0) return mullerTrousers(noDart, noDart.draftNoDartTrouserPieces(m), m, [], t, lay);
    if (pleats === 1) {
      const q = draftOnePleatTrousers(m).points;
      return mullerTrousers(onePleat, onePleat.draftOnePleatTrouserPieces(m), m, [{ fly: q['creaseWaist'], side: q['pleat'], depth: onePleat.PLEAT_MARK_DEPTH, hem: q['creaseHem'], under }], t, lay);
    }
    // The first pleat sits astride the front crease: its fold is the front crease. The second keeps its marked length.
    const q = draftTwoPleatTrousers(m).points;
    return mullerTrousers(twoPleat, twoPleat.draftTwoPleatTrouserPieces(m), m, [
      { fly: q['pleat1Cf'], side: q['pleat1Side'], depth: twoPleat.PLEAT_MARK_DEPTH, hem: q['creaseHem'], under },
      { fly: q['pleat2Cf'], side: q['pleat2Side'], depth: twoPleat.PLEAT_MARK_DEPTH, under },
    ], t, lay);
  };
}

function mullerTrousers(
  draft: typeof noDart | typeof onePleat | typeof twoPleat | typeof dartTr,
  { rings, points: p, seams }: ReturnType<typeof noDart.draftNoDartTrouserPieces>,
  m: MullerMeasures,
  pleats: readonly Pleat[],
  t: SeamTuning | undefined,
  lay: PleatLay,
): { plan: SewingPlan; creases: Creases; grain: Creases; pleatFolds?: PleatFolds } {
  const plan = bandedTrouserSewingPlan(
    rings,
    {
      inseam: draft.inseamEdges(p, seams),
      sideSeam: draft.sideSeamEdges(p, seams),
      flySeam: draft.flySeamEdge(p, seams),
      seatSeam: draft.seatSeamEdge(p, seams),
      // Müller prints no balance marks: the knee line and the hipline, as on the English trousers.
      marks: [p['knee'].y, p['hip'].y],
      waist: draft.waistCrossingEdges(p, seams),
    },
    // Wbg is the band's own girth: *"or the finished waistband"* (p. 8), so half of it from
    // the centre front to the centre back. The pleat's 3.5 is on top of it (fig. 4).
    {
      width: figureIn(MULLER_BAND_FIGURES, 'bandWidth', t),
      length: m.waistband / 2,
      ...(pleats.length === 0 ? {} : { pleats: pleats.map((q) => ({ from: q.fly, to: q.side })), lay }),
    },
    'cm',
  );
  // *"This perpendicular line is the front creaseline and the grainline"*: square through
  // creaseWaist and creaseHem. The back's is squared through bCreaseHip.
  const backTop = p['crotch'].y + figureIn(MULLER_BAND_FIGURES, 'backCreaseTop', t);
  // With a pleat, the front crease is the pleat's fold (`pleatFolds`).
  const creases = {
    ...(pleats.length === 0 ? pressed('topside', [p['creaseWaist'], p['creaseHem']]) : {}),
    ...pressed('underside', [{ x: p['bCreaseHip'].x, y: backTop }, { x: p['bCreaseHip'].x, y: p['bHemSide'].y }]),
  };
  return {
    plan,
    creases,
    grain: pressed('topside', [p['creaseWaist'], p['creaseHem']]),
    ...(pleats.length === 0 ? {} : { pleatFolds: pleatFolds(pleats, lay) }),
  };
}

// ---------------------------------------------------------------------------
// CPG DIAGRAM 1, NORMAL TROUSERS, ON BRACES
// ---------------------------------------------------------------------------

const BRACES_FIGURES: readonly SeamFigure[] = [
  {
    key: 'braceFromSide',
    label: 'Front brace button from the side seam',
    value: 1,
    min: 0.5,
    max: 2,
    step: 0.125,
    unit: 'in',
    basis: 'guessed',
    why: 'CPG places no buttons. Vincent, by CPG\'s author: brace buttons "1in from the side seam and 3½in apart" (p. 12). Taken along the top line 8 → 1',
  },
  {
    key: 'braceApart',
    label: 'Front brace buttons apart',
    value: 3.5,
    min: 2.5,
    max: 4.5,
    step: 0.125,
    unit: 'in',
    basis: 'guessed',
    why: 'Vincent p. 12, as the button from the side seam',
  },
  {
    key: 'braceBelowTop',
    label: 'Brace buttons below the top edge',
    value: 0.625,
    min: 0.375,
    max: 1,
    step: 0.125,
    unit: 'in',
    basis: 'guessed',
    why: 'No source gives it. Below the top line 1–8 at the front; at the back below the fishtail\'s peak 27, down its square 27 → 26, one button a side',
  },
  CLOTHES_UNDER_TROUSER_TAPES,
];

/**
 * Balance marks on the inseam and side seam, sewn mark to mark. CPG prints none; these are
 * the knee line and the seat line, which both pieces are drafted on, so the underside's
 * extra inseam stays between the knee and the fork. The waist is the side seam's own end.
 */
const CPG_MARKS = (knee: Point, seat: Point): readonly number[] => [knee.y, seat.y];

const CPG_BACK_CREASE: SeamFigure = {
  key: 'cpgBackCreaseTop',
  label: 'Back crease, above the fork line',
  value: 0,
  min: -10,
  max: 8,
  step: 0.25,
  unit: 'in',
  basis: 'guessed',
  why: 'CPG draws a leg centre line on the topside only and says nothing of pressing. On plain tops we press the front from the hem to fork level, easing off over the last 2½in. The back crease is squared up from the middle of the underside\'s own bottom, ½in toward the inseam of the topside\'s line (the underside is 1in wider there), from the bottom up to this far above the fork line',
};

/**
 * MTOC I, Diagram 2 draws 3–14 from the fork to the hem. Use that
 * extent for the plain front press. The plate gives no pressing depth.
 * The back is squared up from the middle of the underside's bottom to `CPG_BACK_CREASE` above
 * the fork line. Run past the outline: the mesh keeps only what lies inside.
 */
function cpgCreases(centre: Point, underBottom: readonly [Point, Point], fork: number, t: SeamTuning | undefined): Creases {
  const back = (underBottom[0].x + underBottom[1].x) / 2;
  const bottom = Math.min(centre.y, underBottom[0].y, underBottom[1].y) - 1;
  return {
    ...pressed('topside', [{ x: centre.x, y: fork }, { x: centre.x, y: bottom }]),
    ...pressed('underside', [{ x: back, y: fork + tuned(CPG_BACK_CREASE, t) }, { x: back, y: bottom }]),
  };
}

/**
 * CPG Diagram 1 to his measures, the book's knee and bottom. The top line 1–8 stands 2in above
 * the waist line 2–7 (*"2 from 1 equals 2ins."*), so the side seam is taken from 2in above his
 * waist. Sewn as the draft joins it, the seat seam to 22 and the fishtail open above. Six
 * buttons, held from above: the braces.
 */
function cpgBracesOf<P extends Readonly<Record<'1' | '2' | '3' | '8' | '10' | '11' | '13' | '18' | '26' | '27' | 'O', Point>>, S>(
  example: { knee: number; bottom: number },
  draft: (m: ReturnType<typeof hisEnglishTrouserMeasures>) => { rings: Readonly<Record<string, AllowedRing>>; points: P; seams: S },
  e: EnglishPleated<P, S>['edges'],
) {
  return (t: SeamTuning | undefined) => cpgNormalOnBraces(t, example, draft, e);
}

function cpgNormalOnBraces<P extends Readonly<Record<'1' | '2' | '3' | '8' | '10' | '11' | '13' | '18' | '26' | '27' | 'O', Point>>, S>(
  t: SeamTuning | undefined,
  example: { knee: number; bottom: number },
  draft: (m: ReturnType<typeof hisEnglishTrouserMeasures>) => { rings: Readonly<Record<string, AllowedRing>>; points: P; seams: S },
  cpgNormal: EnglishPleated<P, S>['edges'],
): { plan: SewingPlan; creases: Creases; waist: number } {
  const m = hisEnglishTrouserMeasures(2, tuned(HEM_HEIGHT, t) * CM_PER_IN, example.knee, example.bottom, t);
  const { rings, points: p, seams } = draft(m);
  const legs = trouserSewingPlan(rings, {
    inseam: cpgNormal.inseamEdges(p, seams),
    sideSeam: cpgNormal.sideSeamEdges(p, seams),
    flySeam: cpgNormal.flySeamEdge(p, seams),
    seatSeam: cpgNormal.seatSeamEdge(p, seams),
    marks: CPG_MARKS(p['11'], p['3']),
  });
  const below = figureIn(BRACES_FIGURES, 'braceBelowTop', t);
  const along = normalize(sub(p['1'], p['8']));
  const front = [figureIn(BRACES_FIGURES, 'braceFromSide', t), figureIn(BRACES_FIGURES, 'braceFromSide', t) + figureIn(BRACES_FIGURES, 'braceApart', t)]
    .map((s) => add(add(p['8'], scale(along, s)), { x: 0, y: -below }));
  const back = add(p['27'], scale(normalize(sub(p['26'], p['27'])), below));
  const tie = (piece: string, at: readonly Point[]) => ({
    join: 'braces' as const,
    a: piece,
    b: mirroredLabel(piece),
    at: at.map((q) => [{ x: q.x, y: -q.y }, { x: -q.x, y: -q.y }] as const),
  });
  // The leg centre line is 4 to 10; the underside's bottom is 18 to 13.
  const creases = cpgCreases(p['10'], [p['18'], p['13']], p['O'].y, t);
  return { plan: { ...legs, ties: [...legs.ties, tie('topside', front), tie('underside', [back])] }, creases, waist: p['2'].y };
}

/** A grown-on waistband's top line above his natural waist: the plain-top drafts leave it open. */
const GROWN_ON_TOP: SeamFigure = {
  key: 'grownOnTopAboveWaist',
  label: 'Top line above the natural waist',
  value: 1,
  min: 0,
  max: 2,
  step: 0.125,
  unit: 'in',
  basis: 'guessed',
  why: 'The plain top draws a grown-on band and no source says where it sits on him. Half a finished band of about 2in: the top line 1in above his natural waist. The side seam is taken from there, less the book\'s own ½in (`2 from 0 is the side seam plus ½in`)',
};

/** The roles a plain-top draft's braces and creases are placed against. */
interface Braced<P extends Readonly<Record<string, Point>>, S> {
  readonly draft: (m: ReturnType<typeof hisEnglishTrouserMeasures>) => { rings: Readonly<Record<string, AllowedRing>>; points: P; seams: S };
  readonly edges: EnglishPleated<P, S>['edges'];
  readonly example: { knee: number; bottom: number };
  /** The top line's side-seam corner and fly corner; the fishtail's peak and the foot of its square. */
  readonly front: (p: P) => readonly [Point, Point];
  readonly back: (p: P) => readonly [Point, Point];
  readonly marks: (p: P) => readonly [Point, Point];
  readonly centre: (p: P) => Point;
  readonly underBottom: (p: P) => readonly [Point, Point];
  readonly fork: (p: P) => number;
  /** For a measured top line, the full distance above the waist goes into the side length. */
  readonly measuredTopAboveWaist?: number;
  readonly top: (p: P) => number;
}

/** A plain-top trouser on braces as CPG Diagram 1 is (`cpgNormalOnBraces`), its buttons placed against the same roles. */
function bracedOf<P extends Readonly<Record<string, Point>>, S>(c: Braced<P, S>) {
  return (t: SeamTuning | undefined): { plan: SewingPlan; creases: Creases; waist: number } => {
    const above = c.measuredTopAboveWaist ?? tuned(GROWN_ON_TOP, t);
    // Whife adds ½in to the side measure in the draft. Vincent takes it bare.
    const m = hisEnglishTrouserMeasures(c.measuredTopAboveWaist ?? (above - 0.5), tuned(HEM_HEIGHT, t) * CM_PER_IN, c.example.knee, c.example.bottom, t);
    const { rings, points: p, seams } = c.draft(m);
    const legs = trouserSewingPlan(rings, {
      inseam: c.edges.inseamEdges(p, seams),
      sideSeam: c.edges.sideSeamEdges(p, seams),
      flySeam: c.edges.flySeamEdge(p, seams),
      seatSeam: c.edges.seatSeamEdge(p, seams),
      marks: CPG_MARKS(...c.marks(p)),
    });
    const below = figureIn(BRACES_FIGURES, 'braceBelowTop', t);
    const [side, fly] = c.front(p);
    const along = normalize(sub(fly, side));
    const from = figureIn(BRACES_FIGURES, 'braceFromSide', t);
    const front = [from, from + figureIn(BRACES_FIGURES, 'braceApart', t)].map((d) => add(add(side, scale(along, d)), { x: 0, y: -below }));
    const [peak, foot] = c.back(p);
    const back = add(peak, scale(normalize(sub(foot, peak)), below));
    const tie = (piece: string, at: readonly Point[]) => ({
      join: 'braces' as const,
      a: piece,
      b: mirroredLabel(piece),
      at: at.map((q) => [{ x: q.x, y: -q.y }, { x: -q.x, y: -q.y }] as const),
    });
    return {
      plan: { ...legs, ties: [...legs.ties, tie('topside', front), tie('underside', [back])] },
      creases: cpgCreases(c.centre(p), c.underBottom(p), c.fork(p), t),
      waist: c.top(p) - above,
    };
  };
}

// Vincent, Lesson 2: J is two inches below K. Support each tail along Z–Y.
const VINCENT_TOP = 2;
const vincentBraced = bracedOf({
  example: VINCENT_EXAMPLE_MEASURES,
  measuredTopAboveWaist: VINCENT_TOP,
  draft: (m) => vincentLegs.draftVincentPieces(m),
  edges: vincentLegs,
  front: (p) => [p.M, p.K],
  back: (p) => [p.Z, p.Y],
  marks: (p) => [p.D, p.B],
  centre: (p) => p.A,
  underBottom: (p) => [p.V, p.P],
  fork: (p) => p.F.y,
  top: (p) => p.K.y,
});

const fcPlainBraced = bracedOf({
  example: FC_PLAIN_TOP_EXAMPLE_MEASURES,
  draft: (m) => fcPlainTop.draftFcPlainTopPieces(m),
  edges: fcPlainTop,
  // 11 is the topside's side-seam corner, 6 the fly corner; F the fishtail's peak, E the foot of its square.
  front: (p) => [p['11'], p['6']],
  back: (p) => [p['F'], p['E']],
  marks: (p) => [p['13'], p['8']],
  centre: (p) => p['14'],
  underBottom: (p) => [p['21'], p['18']],
  fork: (p) => p['5'].y,
  top: (p) => p['2'].y,
});

const mtocPlainBraced = bracedOf({
  example: PLAIN_TOP_EXAMPLE_MEASURES,
  draft: (m) => mtocPlainTop.draftPlainTopTrouserPieces(m),
  edges: mtocPlainTop,
  front: (p) => [p['11'], p['6']],
  back: (p) => [p['F'], p['E']],
  marks: (p) => [p['17'], p['7']],
  centre: (p) => p['14'],
  underBottom: (p) => [p['25'], p['16']],
  fork: (p) => p['5'].y,
  top: (p) => p['2'].y,
});

// ---------------------------------------------------------------------------
// CPG DIAGRAM 3, PLEATED TROUSERS, WITH A BAND
// ---------------------------------------------------------------------------

/** Diagram 3's band: *"1 from O equals the bodyrise, 12ins. less 1½ins. the width of waistband."* */
const CPG_BAND_WIDTH = 1.5;

const CPG_BAND_FIGURES: readonly SeamFigure[] = [
  {
    key: 'cpgBandAboveWaist',
    label: 'Band top above the natural waist',
    value: 0.75,
    min: 0,
    max: 1.5,
    step: 0.125,
    unit: 'in',
    basis: 'guessed',
    why: 'CPG takes the side seam to the top of the band (the bodyrise less the band\'s 1½in is the trouser\'s top) and cuts the band ½ waist long, the waist taken at his natural waist, but does not say where the band sits on him. Centred on the natural waist, so the band is the girth it is cut to',
  },
  CPG_BACK_CREASE,
  CLOTHES_UNDER_TROUSER_TAPES,
];

/** His measures with the side seam taken to the band's top; knee and bottom Diagram 3's example. */
function cpgPleatedMeasures(t: SeamTuning | undefined, example: { knee: number; bottom: number } = PLEATED_EXAMPLE_MEASURES) {
  return hisEnglishTrouserMeasures(figureIn(CPG_BAND_FIGURES, 'cpgBandAboveWaist', t), tuned(HEM_HEIGHT, t) * CM_PER_IN, example.knee, example.bottom, t);
}

/**
 * The load-bearing leg ends at the first fold. The folded plies share its nodes and
 * are reconstructed by turnUp.ts from the reflected bands before the inseam.
 */
function legToFold(ring: AllowedRing): AllowedRing {
  const n = 2 * TURN_UP_FOLDS.length + 1;
  const at = ring.stretches.length - 2 - n;
  const last = ring.stretches[at + n - 1]!.segments;
  const bottom = { segments: [{ kind: 'line' as const, to: { ...last[last.length - 1]!.to } }], by: 0 };
  return { start: ring.start, stretches: [...ring.stretches.slice(0, at), bottom, ...ring.stretches.slice(at + n)] };
}

function pressedTurnUp(rings: Readonly<Record<string, AllowedRing>>) {
  return {
    rings: { topside: legToFold(rings.topside!), underside: legToFold(rings.underside!) },
    turnUp: TURN_UP_FOLDS,
  };
}

// MTOC p. 71 allows 8–11in, so double the fall for the return.
// First Course p. 34 shows an 8½in overlap in Diagram 2, while the
// flat draft retains the 9½in worked example on p. 32.
const PLUS_FOUR_FALL = 4;
function plusFours(firstCourse: boolean): DrapeEntry {
  const width = firstCourse ? BAND_WIDTH : MTOC_BAND_WIDTH;
  const measures = (t?: SeamTuning) => hisPlusFourMeasures(width / 2 - (firstCourse ? 0.5 : 0), t);
  return {
    family: 'trousers', form: () => 'plain', pleated: true,
    figures: [CLOTHES_UNDER_TROUSER_TAPES],
    drafted: t => {
      const m = measures(t);
      return `Waist ${formatInches(m.waist)}, seat ${formatInches(m.seat)}, small ${formatInches(m.small)}, fall four inches below the knee`;
    },
    build(t, lay) {
      const m = { ...measures(t), overlap: firstCourse ? 8.5 : 2 * PLUS_FOUR_FALL };
      function sew<P extends Record<string, Point>, S>(
        { rings, points: p, seams }: ReturnType<EnglishPleated<P, S>['draft']>,
        edges: EnglishPleated<P, S>['edges'] & { waistband(p: P): Path; garter(p: P): Path },
        mouths: (p: P) => [Point, Point][], depth: number,
      ) {
        const pleats = mouths(p).map(([fly, side]) => ({ fly, side, depth, under: PLEAT_UNDER_PRESSED }));
        const plan = bandedTrouserSewingPlan(rings, {
          inseam: edges.inseamEdges(p, seams), sideSeam: edges.sideSeamEdges(p, seams),
          flySeam: edges.flySeamEdge(p, seams), seatSeam: edges.seatSeamEdge(p, seams),
          waist: edges.waistCrossingEdges(p, seams), marks: [p['8']!.y],
        }, { width, length: m.waist / 2, pleats: pleats.map(q => ({ from: q.fly, to: q.side })), lay });
        // Continue the visible pleat to an inch above the turn so the
        // return can gather freely into its darts under the overhang.
        const main = pleats[0]!;
        const ridge = lay === 'forward' ? main.side : main.fly;
        const turn = { x: p['8']!.x, y: p['8']!.y - PLUS_FOUR_FALL + 1 };
        const start = { x: ridge.x, y: ridge.y - depth };
        const creases = {
          ...pressed('topside', [start, turn]),
          ...pressed('underside', [p['1']!, turn]),
        };
        return {
          plan: { ...plusFourBands(plan, edges.waistband(p), edges.garter(p), rings, firstCourse, m.small), fallBelowKnee: PLUS_FOUR_FALL },
          waist: p['4']!.y + width / 2, pleatFolds: pleatFolds(pleats, lay), creases,
          grain: pressed('topside', [p['1']!, p['9']!]),
        };
      }
      return firstCourse
        ? sew(fcPlus.draftFcPlusFoursPieces(m), fcPlus, p => [[p.A, p.B], [p.C, p.D]], PLEAT_DEPTH)
        : sew(mtocPlus.draftPlusFoursPieces(m), mtocPlus, p => [[p.F1, p.F2], [p.S1, p.S2]], PLEAT_FOLD_DEPTH);
    },
  };
}

type BandedArg = Parameters<typeof bandedTrouserSewingPlan>[1];

/** What differs between the English pleated drafts sewn on a band: their points, edges and pleats. */
interface EnglishPleated<P extends Readonly<Record<string, Point>>, S> {
  readonly draft: () => { rings: Readonly<Record<string, AllowedRing>>; points: P; seams: S };
  readonly edges: {
    inseamEdges: (p: P, s: S) => BandedArg['inseam'];
    sideSeamEdges: (p: P, s: S) => BandedArg['sideSeam'];
    flySeamEdge: (p: P, s: S) => BandedArg['flySeam'];
    seatSeamEdge: (p: P, s: S) => BandedArg['seatSeam'];
    waistCrossingEdges: (p: P, s: S) => BandedArg['waist'];
  };
  /** Press the permanent turn-ups onto the legs at the bottom line. */
  readonly hasTurnUps: boolean;
  /** The knee line's point and the seat line's. */
  readonly marks: (p: P) => readonly [Point, Point];
  readonly band: { width: number; length: number };
  readonly pleats: (p: P) => Pleat[];
  /** The leg centre line's bottom, the underside's bottom pair, the fork line's height. */
  readonly centre: (p: P) => Point;
  readonly underBottom: (p: P) => readonly [Point, Point];
  readonly fork: (p: P) => number;
  /** The topside's grain: its leg centre line. */
  readonly grain: (p: P) => readonly [Point, Point];
  /** His natural waist, in the draft's own height. */
  readonly waist: (p: P) => number;
}

/**
 * An English pleated draft sewn on its band, every pleat folded into it, the waist dart sewn
 * shut first. The front pleat's fold is the front crease (`pleatFolds`), so the topside's own
 * crease goes; the back crease is the underside's.
 */
function englishPleatedBanded<P extends Readonly<Record<string, Point>>, S>(c: EnglishPleated<P, S>, t: SeamTuning | undefined, lay: PleatLay): { plan: SewingPlan; creases: Creases; waist: number; pleatFolds: PleatFolds; grain: Creases; turnUp?: typeof TURN_UP_FOLDS } {
  const { rings, points: p, seams } = c.draft();
  const pleats = c.pleats(p);
  const pressedLegs = c.hasTurnUps ? pressedTurnUp(rings) : undefined;
  const plan = bandedTrouserSewingPlan(
    pressedLegs?.rings ?? rings,
    {
      inseam: c.edges.inseamEdges(p, seams),
      sideSeam: c.edges.sideSeamEdges(p, seams),
      flySeam: c.edges.flySeamEdge(p, seams),
      seatSeam: c.edges.seatSeamEdge(p, seams),
      marks: CPG_MARKS(...c.marks(p)),
      waist: c.edges.waistCrossingEdges(p, seams),
    },
    { ...c.band, pleats: pleats.map((q) => ({ from: q.fly, to: q.side })), lay },
  );
  const { topside: _, [mirroredLabel('topside')]: __, ...creases } = cpgCreases(c.centre(p), c.underBottom(p), c.fork(p), t);
  return { plan, ...(pressedLegs && { turnUp: pressedLegs.turnUp }), creases, pleatFolds: pleatFolds(pleats, lay), grain: pressed('topside', [...c.grain(p)]), waist: c.waist(p) };
}

type CpgPleatedIds = Readonly<Record<'1' | '2' | '6' | '7' | '8' | '10' | '15' | '16' | '17' | '18' | '28' | 'O', Point>>;

/**
 * CPG Diagram 3 to his measures (the 18th's table is a `variantDefs` of the 17th's; the 19th's ids
 * were checked against its own table: the same roles at the same places, its own figures), its band sewn on 1 to 5 and 21 to 23, both pleats folded into it:
 * 15 onto 16, 17 onto 18. The band is ½ waist long (*"½ WAIST PLUS ¼"*, the ¼ a seam). The
 * pleats' marked lengths: 6in and 5in (`pleatedTrouserAnnotations.ts`). The underside's bottom
 * is 28 to 10; the topside's grain is its leg centre line, 6 to 7. His natural waist is the
 * band's top less the figure, the band's top 1½in above 1.
 */
function cpgPleatedOf<P extends CpgPleatedIds, S>(
  edition: { measures: (t: SeamTuning | undefined) => ReturnType<typeof cpgPleatedMeasures>; draft: (m: ReturnType<typeof cpgPleatedMeasures>) => { rings: Readonly<Record<string, AllowedRing>>; points: P; seams: S }; edges: EnglishPleated<P, S>['edges'] },
) {
  return (t: SeamTuning | undefined, lay: PleatLay) => {
    const m = edition.measures(t);
    return englishPleatedBanded<P, S>({
      draft: () => edition.draft(m),
      edges: edition.edges,
      hasTurnUps: true,
      marks: (p) => [p['8'], p['2']],
      band: { width: CPG_BAND_WIDTH, length: m.waist / 2 },
      pleats: (p) => [
        { fly: p['15'], side: p['16'], depth: 6, hem: p['7'], under: PLEAT_UNDER_PRESSED },
        { fly: p['17'], side: p['18'], depth: 5, under: PLEAT_UNDER_PRESSED },
      ],
      centre: (p) => p['7'],
      underBottom: (p) => [p['28'], p['10']],
      fork: (p) => p['O'].y,
      grain: (p) => [p['6'], p['7']],
      waist: (p) => p['1'].y + CPG_BAND_WIDTH - figureIn(CPG_BAND_FIGURES, 'cpgBandAboveWaist', t),
    }, t, lay);
  };
}

const cpgPleatedBanded = cpgPleatedOf({ measures: cpgPleatedMeasures, draft: (m) => cpgPleated.draftPleatedTrouserPieces(m), edges: cpgPleated });
const cpg18PleatedBanded = cpgPleatedOf({ measures: cpgPleatedMeasures, draft: (m) => cpgPleated.draftPleatedTrouserPieces(m, {}, CPG18_PLEATED_TROUSER_POINTS), edges: cpgPleated });
const cpg19PleatedBanded = cpgPleatedOf({ measures: (t) => cpgPleatedMeasures(t, CPG19_PLEATED_EXAMPLE_MEASURES), draft: (m) => cpg19Pleated.draftCpg19PleatedPieces(m), edges: cpg19Pleated });

/**
 * First Course and MTOC pleated tops on a band. Each takes its top edge `shift` below the side
 * seam's measure (the band's width less the book's allowance), and the band sits centred on his
 * natural waist, as CPG's does, so the side seam is taken from `shift - width / 2` above it.
 * Neither book places the band on him, and the band is cut ½ waist long: both guessed.
 */
function bookPleatedMeasures(t: SeamTuning | undefined, shift: number, width: number, example: { knee: number; bottom: number }) {
  return hisEnglishTrouserMeasures(shift - width / 2, tuned(HEM_HEIGHT, t) * CM_PER_IN, example.knee, example.bottom, t);
}

/** First Course: *"2 from 0 is the side-seam length plus ½in., less the width of the waistband"*. */
const FC_SHIFT = fcPleatedRules.BAND_WIDTH - 0.5;
const fcPleatedMeasures = (t: SeamTuning | undefined) => bookPleatedMeasures(t, FC_SHIFT, fcPleatedRules.BAND_WIDTH, FC_PLEATED_EXAMPLE_MEASURES);

function fcPleatedBanded(t: SeamTuning | undefined, lay: PleatLay) {
  const m = fcPleatedMeasures(t);
  const w = fcPleatedRules.BAND_WIDTH;
  return englishPleatedBanded({
    draft: () => fcPleated.draftFcPleatedPieces(m),
    edges: fcPleated,
    hasTurnUps: false,
    marks: (p) => [p['10'], p['7']],
    band: { width: w, length: m.waist / 2 },
    // B and C mouth the front pleat on the leg centre line, D and E the rear; both marked at the plate's depth.
    pleats: (p) => [
      { fly: p['B'], side: p['C'], depth: fcPleatedRules.PLEAT_DEPTH, hem: p['11'], under: PLEAT_UNDER_PRESSED },
      { fly: p['D'], side: p['E'], depth: fcPleatedRules.PLEAT_DEPTH, under: PLEAT_UNDER_PRESSED },
    ],
    centre: (p) => p['11'],
    underBottom: (p) => [p['23'], p['15']],
    fork: (p) => p['5'].y,
    grain: (p) => [p['B'], p['11']],
    waist: (p) => p['2'].y + w / 2,
  }, t, lay);
}

/** MTOC Diagram 3's top: *"2 from 0 is the side-seam length less 1¼″"*, the band 1¾in finished. */
const MTOC_SHIFT = 1.25;
const mtocPleatedMeasures = (t: SeamTuning | undefined) => bookPleatedMeasures(t, MTOC_SHIFT, MTOC_BAND_WIDTH, PLEATED_TOP_EXAMPLE_MEASURES);

/** The rear pleat's marked length: the draft marks none, so CPG's 5in, a guess for the tailor. */
const MTOC_REAR_PLEAT_DEPTH = 5;

// Diagram 69 takes the full band off the rise at 7. The knee follows
// the leg seams, so only the bottom width comes from the worked example.
function westEndMeasures(t?: SeamTuning) {
  return {
    ...hisEnglishTrouserTapes(WEST_END_BAND / 2, tuned(HEM_HEIGHT, t) * CM_PER_IN, t),
    bottom: WEST_END_TROUSER_EXAMPLE.bottom,
  };
}

function westEndBanded(t: SeamTuning | undefined, lay: PleatLay) {
  const m = westEndMeasures(t);
  const cut = englishPleatedBanded({
    draft: () => westEnd.draftWestEndTrouserPieces(m, t),
    edges: westEnd,
    hasTurnUps: true,
    marks: p => [p['2'], p['1']],
    band: { width: WEST_END_BAND, length: m.waist / 2 },
    pleats: p => [
      { fly: p.P1, side: p.P2, depth: 0, hem: p.A, under: PLEAT_UNDER_PRESSED },
      { fly: p.R1, side: p.R2, depth: MTOC_REAR_PLEAT_DEPTH, under: PLEAT_UNDER_PRESSED },
    ],
    centre: p => p.A,
    underBottom: p => [p.B13, p['11']],
    fork: p => p['1'].y,
    grain: p => [p.P1, p.A],
    waist: p => p['7'].y + WEST_END_BAND / 2,
  }, t, lay);
  return { ...cut, plan: { ...cut.plan, buttonFly: true } };
}

function mtocPleatedBanded(t: SeamTuning | undefined, lay: PleatLay) {
  const m = mtocPleatedMeasures(t);
  const w = MTOC_BAND_WIDTH;
  return englishPleatedBanded({
    draft: () => mtocPleated.draftPleatedTopTrouserPieces(m),
    edges: mtocPleated,
    hasTurnUps: true,
    marks: (p) => [p['10'], p['7']],
    band: { width: w, length: m.waist / 2 },
    // C to D is the front pleat on the leg centre line; the rear's two edges are ⅝in either side of E.
    pleats: (p) => {
      const [fly, side] = mtocPleated.rearPleatEdges(p);
      return [
        { fly: p['C'], side: p['D'], depth: 0, hem: p['11'], under: PLEAT_UNDER_PRESSED },
        { fly, side, depth: MTOC_REAR_PLEAT_DEPTH, under: PLEAT_UNDER_PRESSED },
      ];
    },
    centre: (p) => p['11'],
    underBottom: (p) => [p['26'], p['13']],
    fork: (p) => p['5'].y,
    grain: (p) => [p['C'], p['11']],
    waist: (p) => p['2'].y + w / 2,
  }, t, lay);
}

// ---------------------------------------------------------------------------
// MTOC, SINGLE-BREASTED WAISTCOAT
// ---------------------------------------------------------------------------

const WAISTCOAT_FIGURES: readonly SeamFigure[] = [
  {
    key: 'buttonSpacing',
    label: 'Button spacing',
    value: 2.25,
    min: 1.75,
    max: 3,
    step: 0.125,
    unit: 'in',
    basis: 'guessed',
    why: 'MTOC marks no buttons. Placed off the waist button on the centre-front line (the single-breasted rule); the count is what fits between the neck and the bottom',
  },
  {
    key: 'topButtonBelowOpening',
    label: 'Top button below 30',
    value: 0.5,
    min: 0.25,
    max: 3,
    step: 0.125,
    unit: 'in',
    basis: 'guessed',
    why: '30 is the bottom of the opening, on the centre-front line; above it there is no cloth to button. The highest button stands at least this far below it',
  },
  CLOTHES_AT_CHEST,
  CLOTHES_AT_WAIST,
];

/** His measures; the opening and length, which are style, the book's example. */
function waistcoatMeasures(t: SeamTuning | undefined): WaistcoatMeasures {
  return hisWaistcoatMeasures(WAISTCOAT_EXAMPLE_MEASURES.opening, WAISTCOAT_EXAMPLE_MEASURES.length, t);
}

/**
 * The waistcoat's three joins and its buttons.
 *
 * - **Shoulder**: the back's shoulder to the forepart's 18 → 16 (`waistcoatJoinSet`: what
 *   lies between 16 and C is the opening, not sewn to the back).
 * - **Side seam**: from 24, mark to mark — 24 to the balance mark BM, then BM down to the
 *   slit 1½in above each hem (p. 81). Below the slit the two hang free.
 * - **Centre back**: the back to its own reflection, net.
 * - **Buttons**: on the centre-front line, the waist button at 22 and the rest off it, none
 *   above the opening's bottom at 30. The bottom one is left unfastened, as the cut-away at 31 says it is worn; the rest are tied.
 */
function mtocWaistcoat(t: SeamTuning | undefined): { plan: SewingPlan; waist: number } {
  const { rings, points: p, edges } = draftWaistcoatPieces(waistcoatMeasures(t));
  const edge = (name: string): Path => named(edges, name, 'mtocWaistcoat');

  const backSide = edge('back side seam');
  const foreSide = edge('forepart side seam');
  const toBM = (run: Path): number => lengthTo(run, p['BM']);
  const snap = 0.25;
  const above = (run: Path): Path => trimRun(run.start, run.segments, 0, runLength(run.start, run.segments) - toBM(run));
  const below = (run: Path): Path => trimRun(run.start, run.segments, toBM(run), SIDE_SEAM_SLIT);

  const plan = garmentSewingPlan(
    rings,
    {
      seams: [
        {
          join: 'shoulderSeam',
          onto: { piece: 'back', run: reverseRun(edge('back shoulder')) },
          moving: { piece: 'forepart', run: { start: { ...p['18'] }, segments: [{ kind: 'line', to: { ...p['16'] } }] }, within: snap },
        },
        { join: 'sideSeam', onto: { piece: 'back', run: above(backSide), within: snap }, moving: { piece: 'forepart', run: above(foreSide), within: snap } },
        { join: 'sideSeam', onto: { piece: 'back', run: below(backSide), within: snap }, moving: { piece: 'forepart', run: below(foreSide), within: snap } },
      ],
      mirrors: [{ join: 'centreBackSeam', construction: pressedOpen, edge: { piece: 'back', run: reverseRun(edge('centre back seam')) } }],
      ties: [{ piece: 'forepart', at: buttons(edge('centre front line'), p['22'], p['30'], figureIn(WAISTCOAT_FIGURES, 'buttonSpacing', t), figureIn(WAISTCOAT_FIGURES, 'topButtonBelowOpening', t)) }],
    },
    'in',
  );
  // The waist line, 2 to 22.
  return { plan, waist: p['2'].y };
}

/**
 * The fastened buttons on the centre-front line (drafted 29 → 15 → 31, top down): the waist
 * button nearest `waist`, every `spacing` above it up to `clear` below the opening's bottom,
 * and one `spacing` below it. The bottom button, below that, is left undone and is not
 * returned.
 */
function buttons(line: Path, waist: Point, opening: Point, spacing: number, clear: number): Point[] {
  const s0 = lengthTo(line, waist);
  const top = lengthTo(line, opening) + clear;
  const out: Point[] = [];
  for (let s = s0; s >= top - 1e-9; s -= spacing) out.push(runPointAtLength(line.start, line.segments, s));
  out.push(runPointAtLength(line.start, line.segments, s0 + spacing));
  return out;
}

// ---------------------------------------------------------------------------
// MÜLLER, BASIC WAISTCOAT
// ---------------------------------------------------------------------------

/**
 * The Müller waistcoat's three joins and its buttons, drafted to his measures.
 *
 * - **Shoulder**: the back's shoulder seam to the front's, shoulder point to neck.
 * - **Side seam**: underarm to hem, whole. The 4 cm the book lays the front off by is
 *   paper, and the join takes it out.
 * - **Centre back**: the back to its own reflection, net.
 * - **Darts**: the back's fish and the front's, sewn as the outline walks them.
 * - **Buttons**: all six marks from fig. 8, worn fastened.
 */
function mullerWaistcoat(): { plan: SewingPlan; waist: number; waistcoatBlock: WaistcoatBlock } {
  const { rings, points: p, edges } = draftMullerWaistcoatPieces(hisMullerWaistcoatMeasures());
  // The fit probe uses the first fastening as its datum. Draft coordinates are y-up.
  const buttons = buttonRow(p).sort((a, b) => b.y - a.y);
  const edge = (name: string): Path => named(edges, name, 'mullerWaistcoat');
  const snap = 0.5;
  const plan = garmentSewingPlan(
    rings,
    {
      seams: [
        { join: 'shoulderSeam', onto: { piece: 'back', run: reverseRun(edge('back shoulder')), within: snap }, moving: { piece: 'front', run: reverseRun(edge('front shoulder')), within: snap } },
        { join: 'sideSeam', onto: { piece: 'back', run: edge('back side seam'), within: snap }, moving: { piece: 'front', run: edge('front side seam'), within: snap } },
      ],
      mirrors: [{ join: 'centreBackSeam', construction: pressedOpen, edge: { piece: 'back', run: reverseRun(edge('centre back seam')) } }],
      ties: [{ piece: 'front', at: buttons }],
    },
    'cm',
  );
  // Hang N at his nape. The draft uses his measured back waist length in cm.
  const waistcoatBlock = {
    front: cutLine(rings.front!), back: cutLine(rings.back!),
    top: flipPoint(p.buttonTop), middle: flipPoint(p.buttonMiddle),
    underarm: flipPoint(edge('front side seam').start),
    tip: flipPoint(p.frontDartTip), shoulder: flipPoint(p.frontShoulder),
    buttons: buttons.map(flipPoint), opening: applyToPath(FLIP, edge('front edge')),
  };
  return { plan, waist: p.N.y / CM_PER_IN - HIS_FIGURE.naturalWaist, waistcoatBlock };
}

// ---------------------------------------------------------------------------
// MÜLLER, TWO-BUTTON JACKET
// ---------------------------------------------------------------------------

/**
 * The two-button jacket's body and collar, drafted to his measures. No sleeves: the form's
 * arms are cut off at the shoulder.
 *
 * - **Shoulder**: back to front, shoulder point to neck.
 * - **Side seam**: the back to the side panel; the side panel to the front, above the pocket
 *   and below it, the side panel's edge cut where the front's chest-to-pocket stretch ends.
 * - **Pocket**: the mouth's two lips sewn shut, as a jetted pocket holds them: the opening to
 *   the whole entry, the dart's 1.5 at the mouth spread along it (`pocketAndDart`), so both
 *   measure alike. The dart above it as the outline walks it.
 * - **Centre back**: the back and the collar each to its own reflection.
 * - **Collar**: its line to the back neck and what is left of the front neck, cut where the
 *   shoulder seam meets it in proportion to the two. The gorge: the collar's to the front's,
 *   notch to neck.
 * - **Buttons**: the closing button tied; the lower one left undone, as a two-button
 *   jacket is worn.
 */
const mullerTwoButton = (sleeves: boolean, cutCollar = false, three = false, measures?: typeof MULLER_JACKET_EXAMPLE_MEASURES) => (): { plan: SewingPlan; pockets: CoatPockets; buttonMarks: readonly ButtonMark[]; waist: number; folds: Creases; grain: Creases; canvas: Canvas; facing: FacingCut; sleeveMatch?: { piece: string; at: Point }; fine?: readonly string[] } => {
  const m = measures ?? hisMullerJacketMeasures(MULLER_JACKET_EXAMPLE_MEASURES.sleeveLength);
  const { rings: drafted, points: p, edges, lapel } = cutCollar ? draftMullerRollCollarPieces(m) : three ? draftMullerThreeButtonPieces(m) : draftMullerTwoButtonPieces(m);
  const sleeve = draftMullerSleevePieces(m);
  const drawn = (name: string): Path => named(edges, name, 'mullerTwoButton');
  const length = (name: string): number => len(drawn(name));
  const neckline = length('back neck') + length('front neck');
  // The collar as the iron leaves it.
  const rc = p as unknown as MullerRollCollarPoints;
  const steam = cutCollar
    ? lengthenedCollar(rc.standNeckFront, rc.standNeckCB, neckline - length('stand neck'))
    : steamedCollar(p, neckline - length('collar line'), COLLAR_OUTER_STRETCH.value);
  // The cut collar's felt under collar is not hung: it is the stiffness the upper collar is given.
  const { 'under collar': _felt, ...hung } = drafted;
  const ironed = (label: string): boolean => /collar/.test(label);
  const body = Object.fromEntries(Object.entries(cutCollar ? hung : drafted).map(([label, ring]) => [label, ironed(label) ? flipRing(mapRing(flipRing(ring), steam)) : ring]));
  const rings = sleeves ? { ...body, ...sleeve.rings } : body;
  const edge = (name: string): Path => (/^(collar|stand|upper collar)/.test(name) ? mapPath(drawn(name), steam) : drawn(name));
  const snap = 0.5;

  // The side panel's front edge runs hem to chest; the front's two stretches chest to pocket, pocket to hem.
  const sideFront = reverseRun(edge('side panel front seam'));
  const upper = edge('front side seam, chest to pocket');
  const lower = edge('front side seam, pocket to hem');
  const share = len(sideFront) * (len(upper) / (len(upper) + len(lower)));
  // The collar line, centre back to the gorge, cut in proportion to the back and front neck.
  const collar = edge(cutCollar ? 'stand neck' : 'collar line');
  const backNeck = edge('back neck');
  const frontNeck = edge('front neck');
  const atShoulder = len(collar) * (len(backNeck) / (len(backNeck) + len(frontNeck)));

  // Split the two outlines at the roll before sampling the sewing plan.
  const cutSeams = cutCollar ? cutCollarSeams(rings, edge, p, collar, atShoulder, backNeck, frontNeck, snap) : undefined;
  const fastened = three ? [(p as unknown as { upperButton: Point }).upperButton, p.closingButton] : [p.closingButton];
  const plan = garmentSewingPlan(
    rings,
    {
      seams: [
        { join: 'shoulderSeam', onto: { piece: 'back', run: reverseRun(edge('back shoulder')), within: snap }, moving: { piece: 'front', run: reverseRun(edge('front shoulder')), within: snap } },
        { join: 'sideSeam', construction: pressedOpen, onto: { piece: 'back', run: edge('back side seam'), within: snap }, moving: { piece: 'side panel', run: edge('side panel back seam'), within: snap } },
        { join: 'sideSeam', construction: pressedOpen, onto: { piece: 'side panel', run: head(sideFront, share), within: snap }, moving: { piece: 'front', run: upper, within: snap } },
        { join: 'sideSeam', construction: pressedOpen, onto: { piece: 'side panel', run: tail(sideFront, share), within: snap }, moving: { piece: 'front', run: lower, within: snap } },
        { join: 'pocket', onto: { piece: 'front', run: reverseRun(edge('pocket opening')), within: snap }, moving: { piece: 'front', run: edge('pocket entry'), within: snap } },
        ...(cutSeams ?? [
          { join: 'collar', onto: { piece: 'collar', run: head(collar, atShoulder), within: snap }, moving: { piece: 'back', run: backNeck, within: snap } },
          { join: 'collar', onto: { piece: 'collar', run: tail(collar, atShoulder), within: snap }, moving: { piece: 'front', run: reverseRun(frontNeck), within: snap } },
          { join: 'gorge', onto: { piece: 'collar', run: edge('collar gorge'), within: snap }, moving: { piece: 'front', run: { start: { ...p.lapelNotchOut }, segments: [{ kind: 'line', to: { ...p.gorgeNeck } }] }, within: snap } },
        ] as const),
        ...(sleeves ? setInSleeve(edge, sleeve.edges, sleeve.points, p, snap) : []),
      ],
      mirrors: [
        { join: 'centreBackSeam', construction: pressedOpen, edge: { piece: 'back', run: reverseRun(edge('centre back seam')) } },
        ...(cutCollar
          ? [
              { join: 'centreBackSeam', edge: { piece: 'collar stand', run: edge('stand centre back') } } as const,
              { join: 'centreBackSeam', edge: { piece: 'upper collar', run: edge('upper collar centre back') } } as const,
            ]
          : [{ join: 'centreBackSeam', edge: { piece: 'collar', run: edge('collar centre back') } } as const]),
      ],
      // Button three: the top two fastened, the lower one left undone (the trade's rule); button two: the top.
      ties: [{ piece: 'front', at: fastened }],
    },
    'cm',
  );
  // One roll line, as Müller draws it: up the lapel's break to the gorge point, where the
  // gorge seam meets it, then across the collar to the top of its stand at the centre back.
  // The cut collar's fall turns on its roll line, the break on the gorge to the centre back.
  const folds = {
    ...pressed('front', [lapel.crease[0], p.gorgePoint]),
    ...(cutCollar ? pressed('upper collar', [...polylineOf(edge('upper collar roll line'))].reverse()) : pressed('collar', [p.gorgePoint, p.collarFold])),
  };
  const grain = Object.entries(mullerFrontGrainlinesByPiece(p)).reduce<Creases>((all, [piece, line]) => ({ ...all, ...pressed(piece, line) }), {});
  // *"Mark the grainlines perpendicular to the elbow line"* (p. 95): plumb, the elbow line
  // being level. GUESSED: through the middle of each half at the elbow; the book draws them
  // but gives no place, and the place only says where a stripe falls.
  const q = sleeve.points;
  // Up the sleeve, as every grainline runs: `onTheCloth` turns the piece so it points up.
  const plumb = (x: number): Point[] => [{ x, y: q.elbowCentre.y - 10 }, { x, y: q.elbowCentre.y + 10 }];
  const sleeveGrain = sleeves
    ? { ...pressed('topsleeve', plumb((q.upperFrontElbow.x + q.backFoldElbow.x) / 2)), ...pressed('undersleeve', plumb((q.underFrontElbow.x + q.backFoldElbow.x) / 2)) }
    : {};
  // Sample the two shoulders in phase under the continuous collar roll.
  return { plan: { ...plan, mirrorGrid: true }, waist: p.N.y / CM_PER_IN - HIS_FIGURE.naturalWaist, folds,
    pockets: {
      style: 'flap',
      hip: three ? threeButtonPocket(p) : twoButtonPocket(p),
      breast: [p.chestPocketBackTop, p.chestPocketCFTop, p.chestPocketCF, p.chestPocketBack],
    },
    buttonMarks: singleBreasted([...fastened, p.lowerButton], fastened.length),
    grain: { ...grain, ...sleeveGrain },
    canvas: mullerCanvas(p),
    facing: facingCut('front', lapel, p.chestCF.y, 1 / CM_PER_IN),
    // Keep the ⅝in stand and the short stretch between its seam and the roll on the same fine grid.
    ...(cutCollar ? { fine: ['collar stand', 'upper collar'] } : {}),
    // Match the check at the front armhole notch. The topsleeve continues below FAN
    // to the forearm seam, where the cap and scye have different slopes.
    ...(sleeves ? { sleeveMatch: { piece: 'topsleeve', at: { x: q.FAN.x / CM_PER_IN, y: q.FAN.y / CM_PER_IN } } } : {}),
  };
};

// ---------------------------------------------------------------------------
// MTOC, LOUNGE JACKET (Diagram 15) AND ITS SLEEVE (Diagram 24)
// ---------------------------------------------------------------------------

/**
 * The sleeve stood up: MTOC drafts it lying down, the head at the left and the cuff at the
 * right (`mtoc/sleeve.ts`). Turned a quarter, head up, the forearm toward the front as the
 * coat is drafted, and set beside the coat. Drafting space (y up); `SLEEVE_UP_WORLD` is the
 * same turn on the rings, which are y down.
 */
const SLEEVE_UP: Mat = { a: 0, b: -1, c: 1, d: 0, e: 30, f: 0 };
const SLEEVE_UP_WORLD: Mat = { a: 0, b: 1, c: -1, d: 0, e: 30, f: 0 };

/**
 * The lounge jacket's joins, and its sleeve set in, using the worked example on p. 95.
 *
 * - **Shoulder**, **side seam** and **centre back** as `mtoc/loungeJacketJoins.ts` sews them:
 *   the side seam marked at BM, 2½in below the chest line (p. 97), so the back's extra length
 *   is eased in above it; the centre back net.
 * - **Sleeve**: the forearm and hindarm as `mtoc/sleeveJoins.ts` sews them, and the head into
 *   the armhole between the pitches, each seam a seam in from its sleeve points: the forearm,
 *   2 and 16, at the front pitch A; the hindarm, 7 and 19, at the standard back pitch B, the
 *   coat's 13 (the tailor). So the top-half's head 2 → 7 goes in over the shoulder, A to B,
 *   with all the fullness; the under-half's 16 → 19 under the arm, B to A.
 * - **Forearm**: sewn mark to mark at the plate's two balance marks, BM1 above the elbow and
 *   BM2 below it, the under-half eased in between them (p. 125).
 * - **Hem**: its ¼in tapered to nothing along the bottom of the front, RD to where the front
 *   rounds up, where the net front edge takes over (`taperedHem`).
 * - **Darts**: the front dart and the under-arm dart, each sewn shut (`forepartWithDartList`).
 * - **Buttons**: the plate's three on the centre line (`frontButtons`), the top two fastened
 *   and the bottom one left undone, as a three-button lounge is worn.
 */
function mtocLounge(t: SeamTuning | undefined): ReturnType<typeof mtocCoat> {
  return loungeWithPitch(t, false);
}

/** Diagram 24 fitting trial. Keep the standard B setting for existing cuts. */
export function loungeDroppedPitchPlan(): SewingPlan {
  return loungeSleevePlan(true, 0);
}

export function loungeSleevePlan(dropped: boolean, frontCrown: number | 'local-quarter' | 'lower-quarter'): SewingPlan {
  return buttonsOnTheCloth(loungeWithPitch(undefined, dropped, frontCrown).plan);
}

function loungeWithPitch(t: SeamTuning | undefined, dropped: boolean, frontCrown: number | 'local-quarter' | 'lower-quarter' = 0): ReturnType<typeof mtocCoat> {
  const m = JACKET_EXAMPLE_MEASURES;
  const pieces = draftJacketPieces(m);
  const marks = frontButtons(pieces.points);
  // The shoulder is trued on the net sewing lines. Walk that result
  // before locating the collar's shoulder match and cutting its roll.
  const cut = (neck?: ReturnType<typeof loungeNeckline>) =>
    mtocCoat(m, pieces, { style: 'flap', hip: loungePocket(pieces.points) }, marks.slice(0, 2), { under: underArmDart(pieces.points), front: frontDart(pieces.points) }, 4, undefined, 'A', t, marks, dropped, frontCrown, neck);
  // Diagram 24 locates A on the cut scye. Transfer the mark along the
  // normal to the sewing line, before rounding the panel to stitches.
  const a = flipPoint(sleeveScye(m, pieces).frontPitch);
  const net = sewingStretches(pieces.rings.forepart!)[1]!;
  const pitch = runPointAtLength(net.start, net.segments, lengthTo(net, a));
  const neck = loungeNeckline(loungeSewing(cut().plan, pieces.points, pitch));
  const coat = cut(neck);
  // The drawing annotations are y-down like the sewing plan. Turn the
  // sleeve drawing exactly as we turn its rings before cutting the mesh.
  const body = draftJacketAnnotations(pieces.points);
  const turn = (q: Point) => apply(SLEEVE_UP_WORLD, q);
  const sleeve = draftSleeveAnnotations(coat.sleevePoints).map(a => a.kind === 'guide'
    ? { ...a, a: turn(a.a), b: turn(a.b) } : { ...a, at: turn(a.at) });
  const collar: Annotation[] = Object.entries(coat.collarPoints).map(([label, q]) =>
    ({ kind: 'mark', label, at: flipPoint(q) }));
  // The diagrams superimpose the halves. Keep each half's own edge marks.
  const part = (all: Annotation[], ids: string) => all.filter(a => a.kind !== 'mark' || ids.split(' ').includes(a.label));
  const draftPrint = {
    back: part(body, '0 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 A B C D E BM'),
    forepart: part(body, '20 21 22 23 24 25 26 27 28 29 30 31 32 33 34 35 36 37 38 39 40 41 F H M N FW FR LN LP NP RD SB SE SS BM'),
    topsleeve: part(sleeve, '2 5 6 3 7 0 1 4 8 9 10 12 13 14 15'),
    undersleeve: part(sleeve, '16 19 20 21 17 18 S16 S19'),
    collar,
  };
  const plan = loungeSewing(coat.plan, pieces.points, pitch);
  // The sewing plan otherwise reports the pre-allowance path lengths.
  const seams = plan.seams.map(s => s.join === 'collar'
    ? { ...s, lengthB: s.b.startsWith('back') ? neck.back : neck.front } : s);
  return { ...coat, draftPrint, plan: { ...plan, seams, sleevePitch: dropped ? 'E' : 'B', easeTowardB: !dropped } };
}

/**
 * The S.B. dinner jacket (Diagram 21) sewn and sleeved as the lounge is (`mtocLounge`): the book
 * drafts it off the lounge block, and every join here is the lounge's. Its own:
 *
 * - **Length**: 29½in, the book's, half an inch longer than the lounge (p. 113).
 * - **Sleeve**: D24 drafted off this coat's own armhole, whose front runs ¼in below the step
 *   where the lounge's runs ⅜in.
 * - **Front dart**: its top 2⅛in below the chest line (`FRONT_DART_TOP_BELOW_CHEST`).
 * - **Button**: the link button at 30, on the centre line at the waist, fastened.
 * - **Lapel**: rolled from 41 to N, the crease the whole chest.
 */
function mtocDinner(t: SeamTuning | undefined): ReturnType<typeof mtocCoat> {
  const m = hisDinnerMeasures(t);
  const pieces = draftDinnerPieces(m, t);
  const p = pieces.points as unknown as JacketPoints;
  const gorge = gorgeDart(pieces.points, pieces.edges.gorge!);
  return mtocCoat(m, { ...pieces, followPeak: 'sewn' },
    { style: 'jets', hip: jettedRun(pocketMouth(p), JETS) }, [p['30']],
    { gorge, under: underArmDart(p), front: frontDart(p, p['1'].y - FRONT_DART_TOP_BELOW_CHEST) },
    4, undefined, 'A', t);
}

/**
 * The S.B. blazer (Diagram 20) sewn and sleeved as the lounge is: *"made to button three"*, the top
 * two fastened (the trade's rule), at the book's length. Its front has no dart (a patch pocket,
 * one under-arm dart), so only the under-arm dart is sewn.
 */
function mtocBlazer(t: SeamTuning | undefined): ReturnType<typeof mtocCoat> {
  const m = hisBlazerMeasures(t);
  const pieces = draftBlazerPieces(m, t);
  const marks = frontButtons(pieces.points as unknown as JacketPoints);
  return mtocCoat(m, pieces, { style: 'patch', hip: blazerPocket(pieces.points, t) }, marks.slice(0, 2), { under: blazerUnder(pieces.points) }, 4, undefined, 'A', t, marks);
}

function hisBlazerMeasures(t: SeamTuning | undefined): JacketMeasures {
  return { ...hisJacketMeasures(t), fullLength: BLAZER_EXAMPLE_MEASURES.fullLength };
}

/**
 * The hacking jacket (Diagram 19) sewn and sleeved as the lounge is: *"Button-two fronts"*, the top
 * fastened, the two 4½in apart (the draft's). Its forepart carries the vent's inlay, so its hem
 * is the sixth stretch, not the fifth, and the hem's ¼in is tapered off along the traced front
 * edge as the lounge's is (GUESSED the same way).
 */
function mtocHacking(t: SeamTuning | undefined, _lay: PleatLay, vent?: Vent): ReturnType<typeof mtocCoat> {
  const m = hisHackingMeasures(t);
  const pieces = draftHackingPieces(m, t);
  const marks = frontButtons(pieces.points as unknown as JacketPoints, 2, HACKING_PITCH);
  // Diagram 19 stops at 19 and 34. To close the slits, continue down
  // the finished folds to C and F, leaving both inlays turned inside.
  const edges = { ...pieces.edges };
  if (vent !== 'side') {
    for (const [name, foot] of [['back side seam', 'C'], ['forepart side seam', 'F']] as const) {
      const seam = edges[name]!;
      edges[name] = { ...seam, segments: [...seam.segments, { kind: 'line', to: pieces.points[foot] }] };
    }
  }
  // Split the finished lapel top at NP so the fitted stand ends exactly at the notch.
  const fore = pieces.rings.forepart!;
  const top = edges['lapel top']!;
  const notch = lengthTo(top, pieces.lapel.notch);
  const forepart = { ...fore, stretches: [
    ...fore.stretches.slice(0, -2),
    ...[tail(top, notch), head(top, notch)].map(run => ({ by: 0, segments: applyToPath(FLIP, reverseRun(run)).segments })),
    fore.stretches.at(-1)!,
  ] };
  const coat = mtocCoat(m, { ...pieces, edges, rings: { ...pieces.rings, forepart }, fitStand: true },
    { style: 'flap', hip: hackingPocket(pieces.points) }, marks.slice(0, 1),
    { under: hackingUnder(pieces.points), front: hackingFront(pieces.points) }, 6, undefined, 'A', t, marks);
  if (vent === 'side') coat.plan = openVent(coat.plan, 'side', 0, INLAY, { back: pieces.points.C, front: pieces.points.F });
  return coat;
}

function hisHackingMeasures(t: SeamTuning | undefined): JacketMeasures {
  return { ...hisJacketMeasures(t), fullLength: HACKING_EXAMPLE_MEASURES.fullLength };
}

/**
 * The drafted front laps over its mirror. Each working eye on that outer
 * front meets a button on the underlap. One inside button (jigger) holds
 * the free corner of the underlap at the opposite end of the waist row.
 * The working rows start at the waist and continue down the front.
 */
function buttonDoubleBreasted(plan: SewingPlan, buttons: readonly Point[], eyes: readonly Point[]): SewingPlan {
  const pair = (outside: Point, inside: Point) => [{ x: outside.x, y: -outside.y }, { x: -inside.x, y: -inside.y }] as const;
  const at = buttons.map((button, i) => pair(eyes[i]!, button));
  at.push(pair(buttons[0]!, eyes[0]!));
  return { ...plan, ties: [{ join: 'fastening', a: 'forepart', b: mirroredLabel('forepart'), at }] };
}

/**
 * The double-breasted dinner jackets (Diagram 22) sewn and sleeved as the dinner is. Button-one-show-two:
 * the fastening button, the lower of `dbButtons`, goes through its buttonhole across the centre line
 * (the show button is not worked); the front dart is the dinner's.
 */
function mtocDbDinner(draft: typeof draftDbDinnerPieces | typeof draftShawlPieces) {
  return (t: SeamTuning | undefined): ReturnType<typeof mtocCoat> => {
    const m = hisDinnerMeasures(t);
    const pieces = draft(m, t);
    const p = pieces.points as unknown as JacketPoints;
    const fastening = dbButtons(p)[1]!;
    const shawl = draft === draftShawlPieces;
    const gorge = gorgeDart(pieces.points, pieces.edges.gorge!, shawl ? SHAWL_DART_ALONG : undefined);
    return mtocCoat(m, shawl ? pieces : { ...pieces, followPeak: 'sewn' },
      { style: 'jets', hip: jettedRun(pocketMouth(p), JETS) }, [fastening],
      { gorge, under: underArmDart(p), front: frontDart(p, p['1'].y - FRONT_DART_TOP_BELOW_CHEST) },
      4, [{ x: 2 * p['22'].x - fastening.x, y: fastening.y }], shawl ? 'B' : 'A', t, dbButtons(p));
  };
}

/**
 * The reefer (Diagram 16) sewn and sleeved as the lounge is. Button-two-show-three: the working
 * rows are the centre and the lower; the bottom row is left undone (the trade's rule), so the centre
 * button goes through its buttonhole across the centre line. The front dart's top is the show
 * button's height, as the draft marks it.
 */
function mtocReefer(t: SeamTuning | undefined): ReturnType<typeof mtocCoat> {
  const m = hisJacketMeasures(t);
  const pieces = draftReeferPieces(m, t);
  const p = pieces.points as unknown as JacketPoints;
  const centre = reeferButtons(pieces.points)[1]!;
  return mtocCoat(m, { ...pieces, followPeak: 'sewn' }, { style: 'jets', hip: reeferPocket(pieces.points) }, [centre], { gorge: reeferGorgeDart(pieces.points, pieces.edges.gorge!), under: underArmDart(p), front: frontDart(p, p['1'].y - SHOW_BUTTON_BELOW_CHEST) }, 4, [{ x: 2 * p['22'].x - centre.x, y: centre.y }], 'A', t, reeferButtons(pieces.points));
}

function labMeasures(t?: SeamTuning) {
  const { chest, waist, toCuff } = hisJacketMeasures(t);
  return { chest, waist, height: HIS_FIGURE.height, sleeveLength: toCuff };
}

function labLounge(t?: SeamTuning, alternate = false): ReturnType<DrapeEntry['build']> {
  const m = labMeasures(t);
  const { rings, points: p, edges, lapel } = draftLabJacketPieces(m);
  const standard = draftLabSleevePieces(m);
  const alt = alternate ? draftLabFrontSleevePieces(m) : undefined;
  const sleeve = alt ? {
    ...standard,
    rings: { ...standard.rings, topsleeve: alt.rings['front sleeve']! },
    edges: { ...standard.edges, ...alt.edges },
  } : standard;
  const edge = (name: string) => named(edges, name, 'labLounge');
  // LAB lays the head to the right, hindarm above the forearm.
  const up = (q: Point) => ({ x: 35 - q.y, y: q.x });
  const se = (name: string) => mapPath(named(sleeve.edges, name, 'labLounge'), up);
  const turn = (ring: AllowedRing) => flipRing(mapRing(flipRing(ring), up));
  const on = pieceRunWithin(0.5);
  const pitch = labPitches(m);
  const front = edge('front scye'), back = edge('back scye');
  const f = lengthTo(front, pitch.front), b = lengthTo(back, pitch.back);
  // Walk the two halves separately so each long seam meets its pitch.
  const armhole = [
    ...sewRound([on('forepart', reverseRun(head(front, f))), on('back', head(back, b))],
      [on('topsleeve', se('cap'))]),
    ...sewRound([on('back', tail(back, b)), on('sidebody', edge('sidebody scye')), on('forepart', reverseRun(tail(front, f)))],
      [on('undersleeve', reverseRun(se('under head')))]),
  ].map(({ onto, moving }) => ({ join: 'armhole' as const, onto: on(onto.piece, onto.run), moving: on(moving.piece, moving.run) }));

  const marks = labButtons(p);
  // Split the net edge at the notch so the last collar stitch lands there.
  const fore = rings.forepart!;
  const gorge = edge('gorge');
  const notch = lengthTo(gorge, lapel.notch);
  // As on Müller, close the dart into a slit from the side seam. LAB's
  // 44–45 step takes up CX–CZ when sewn, so neither is a vertical seam.
  const line = (...points: Point[]): Path => ({ start: points[0]!, segments: lineRun(points) });
  const stretch = (run: Path, by = 0) => ({ by, segments: applyToPath(FLIP, run).segments });
  const side = edge('forepart side seam');
  const upper = { start: side.start, segments: side.segments.slice(0, -2) };
  const lower = line(p['45'], p.FB);
  const opening = line(p['44'], p.CX);
  const entry = line(p.CZ, p.CX, p['45']);
  const allowance = fore.stretches[2]!.by;
  const forepart = { ...fore, stretches: [
    ...fore.stretches.slice(0, 2),
    stretch(upper, allowance), stretch(opening),
    stretch(line(p.CX, p.BX, p.A)), stretch(line(p.A, p.BZ, p.CZ)),
    stretch(entry), stretch(lower, allowance),
    ...fore.stretches.slice(3, -1),
    stretch(head(gorge, notch)), stretch(tail(gorge, notch)),
  ] };
  const panel = edge('sidebody front');
  const pocket = lengthTo(panel, p['44']);
  const body = {
    ...rings, forepart,
    topsleeve: turn(sleeve.rings.topsleeve!), undersleeve: turn(sleeve.rings.undersleeve!),
  };
  const sew = (collar: ReturnType<typeof mtocCollar>) => garmentSewingPlan({ ...body, ...collar.rings }, {
    seams: [
      { join: 'shoulderSeam', onto: on('back', reverseRun(edge('back shoulder'))), moving: on('forepart', reverseRun(edge('forepart shoulder'))) },
      { join: 'sideSeam', construction: pressedOpen, onto: on('back', edge('back side seam')), moving: on('sidebody', reverseRun(edge('sidebody back'))) },
      { join: 'sideSeam', construction: pressedOpen, onto: on('sidebody', head(panel, pocket)), moving: on('forepart', upper) },
      { join: 'sideSeam', construction: pressedOpen, onto: on('sidebody', tail(panel, pocket)), moving: on('forepart', lower) },
      { join: 'pocket', onto: on('forepart', reverseRun(opening)), moving: on('forepart', entry) },
      { join: 'forearmSeam', construction: pressedOpen, onto: on('topsleeve', se('forearm')), moving: on('undersleeve', se('forearm')) },
      { join: 'hindarmSeam', construction: pressedOpen, onto: on('topsleeve', se('hindarm')), moving: on('undersleeve', se('under hindarm')) },
      ...armhole, ...collar.seams,
    ],
    mirrors: [{ join: 'centreBackSeam', construction: pressedOpen, edge: { piece: 'back', run: reverseRun(edge('centre back seam')) } }, collar.mirror],
    ties: [{ piece: 'forepart', at: marks.slice(0, 2) }],
  }, 'in');
  const { collar, plan } = stepCollarPlan(edges, lapel, t, sew, true);
  const plumb = (piece: string, x: number) => pressed(piece, [{ x, y: -20 }, { x, y: 0 }]);
  const sleeveX = up(sleeve.points['13']).x;
  return {
    plan, waist: p['2'].y, buttonMarks: singleBreasted(marks, 2),
    pockets: { style: 'flap', hip: flapRun(labPocket(p), LAB_POCKET_FLAP) },
    sleeveMatch: { piece: 'topsleeve', at: up(sleeve.points['1']) },
    facing: facingCut('forepart', lapel, p['1'].y),
    canvas: mtocCanvas(plan, p['2'].y, p['1'].y, lapel.crease, { tipUp: p['39'], belly: p['41'] }),
    grain: { ...plumb('back', p['9'].x / 2), ...plumb('sidebody', (p['18'].x + p['44'].x) / 2),
      ...plumb('forepart', p['22'].x), ...plumb('topsleeve', sleeveX), ...plumb('undersleeve', sleeveX), ...collar.grain },
    folds: { ...pressed('forepart', [lapel.crease[0], crossing(edge('gorge'), ...lapel.crease)]), ...collar.folds },
  };
}

function stepCollarPlan(
  edges: Readonly<Record<string, Path>>, lapel: Lapel, t: SeamTuning | undefined,
  sew: (collar: ReturnType<typeof mtocCollar>) => SewingPlan, fit: boolean, dart?: GorgeDart, followPeak?: MtocCoatPieces['followPeak'], section: CollarSection = 'A',
) {
  const initial = mtocCollar(edges, lapel, section, t, undefined, dart, followPeak);
  const first = sew(initial);
  if (!fit) return { collar: initial, plan: first };
  // Fit the stand after taking out the shoulder allowances.
  const neck = loungeNeckline(first);
  // At D the gorge allowance runs into the finished lapel edge. Walk
  // the revers from the last actual neckline stitch, not the cut corner.
  const front = followPeak && first.seams.filter(s => s.join === 'collar' && s.b === 'forepart').at(-1);
  const base = front ? flipPoint(first.panels.find(p => p.label === front.b)!.points[front.pairs.at(-1)![1]]!) : undefined;
  const collar = mtocCollar(edges, lapel, section, t, neck, dart, followPeak, base);
  return sewFittedCollar(collar, sew, section, followPeak);
}

type FittingCollar = Omit<ReturnType<typeof mtocCollar>, 'points'>;

function sewFittedCollar<C extends FittingCollar>(collar: C, sew: (c: C) => SewingPlan,
  section: CollarSection = 'A', followPeak?: MtocCoatPieces['followPeak']) {
  // Sample the shoulder match explicitly so rounding to the nearest mesh
  // stitch cannot transfer length from the back neck to the gorge.
  const ring = collar.rings.collar;
  const stand = collar.seams.filter(s => s.join === 'collar').map(s => ({ by: 0, segments: applyToPath(FLIP, s.onto.run).segments }));
  const sewn = sew({ ...collar, rings: { collar: { ...ring, stretches: [...stand, ...ring.stretches.slice(1)] } } });
  // The straight lapel top is sampled at roughly ¼″ intervals. Keep its
  // outline and put the last stitch exactly on the template mark.
  const mouth = collar.seams.find(s => s.join === 'gorge')?.moving.run.start;
  const panels = !mouth ? sewn.panels : sewn.panels.map(panel => {
    const seam = sewn.seams.find(s => s.join === 'gorge' && s.b === panel.label);
    if (!seam) return panel;
    const index = seam.pairs[0]![1];
    const points = [...panel.points];
    points[index] = { x: panel.label.endsWith(' mirrored') ? -mouth.x : mouth.x, y: -mouth.y };
    return { ...panel, points };
  });
  const plan = {
    ...sewn, panels, mirrorGrid: true,
    ...(section === 'B' && { shawlFacing: true }),
    ...(followPeak && { peakedLapel: true }),
    seams: sewn.seams.map(s => s.join === 'collar'
      ? { ...s, evenStitches: true, lengthB: neckRunLength(sewn, s) }
      : s),
  };
  return { collar, plan };
}

// Diagram 14 ends the curve exactly at 45. Re-projecting that corner
// can leave a sliver of the straight section beside the dart.
function sbGorgeRuns(edges: Readonly<Record<string, Path>>) {
  const gorge = edges.gorge!, top = edges['lapel top']!;
  // Lee Marsh's notch template, measured back from the lapel corner.
  const advance = len(top) - MARSH_NOTCH;
  const free = tail(top, advance);
  const inner = { start: gorge.start, segments: gorge.segments.slice(0, -1) };
  return {
    inner,
    outer: { start: inner.segments.at(-1)!.to, segments: [...gorge.segments.slice(-1), ...head(top, advance).segments] },
    free,
  };
}

function cpgCollarPlan(edges: Readonly<Record<string, Path>>, lapel: Lapel,
  sew: (collar: FittingCollar) => SewingPlan) {
  const back = edges['back neck']!, gorge = edges.gorge!;
  const { inner, outer, free } = sbGorgeRuns(edges);
  const one = crossing(inner, ...lapel.crease);
  const on = pieceRunWithin(0.35);
  function make(b: number, front: number, end: number): FittingCollar {
    const { stand, fall, ridge, five, six } = sbCollar(gorge.start, lapel.crease[0], one,
      free.start, outer.start, b, front, end);
    const centre: Path = { start: five, segments: lineRun([five, ridge, six]) };
    const spans = [head(stand, b), cut(stand, b, b + front), tail(stand, b + front)];
    // Preserve both the collar point and the back roll as mesh vertices.
    const ring = flipRing({ start: five, stretches: [
      { by: 0, segments: stand.segments },
      ...[...fall.segments, ...reverseRun(centre).segments].map(seg => ({ by: 0, segments: [seg] })),
    ] });
    return {
      rings: { collar: ring },
      seams: [back, inner, outer].map((run, i) => ({
        join: 'collar', moving: on(i ? 'forepart' : 'back', run),
        onto: on('collar', spans[i]!),
      })),
      mirror: { join: 'centreBackSeam', construction: pressedOpen, edge: { piece: 'collar', run: centre } },
      folds: pressed('collar', [ridge, one]), grain: pressed('collar', [five, six]),
    };
  }
  const neck = loungeNeckline(sew(make(len(back), len(inner), len(outer))));
  return sewFittedCollar(make(neck.back, neck.toDart, neck.front - neck.toDart), sew);
}

/** A coat's body pieces as a catalog draft builds them: the rings, edges and points in its own lettering. */
interface CoatDraft<P extends Readonly<Record<string, Point>>> {
  readonly rings: Readonly<Record<string, AllowedRing>>;
  readonly points: P;
  readonly edges: Readonly<Record<string, Path>>;
  readonly lapel: Lapel;
}

/** The role map of one coat's body: every point and index in the draft's own lettering, named for what it is. */
interface CoatBody<P extends Readonly<Record<string, Point>>> {
  readonly sideBalance?: (p: P) => readonly [number, number];
  readonly underarmToScye?: boolean;
  readonly diagram58A?: boolean;
  readonly gorge?: (p: P) => GorgeDart;
  readonly fitStand?: boolean;
  readonly draft: (t: SeamTuning | undefined) => CoatDraft<P>;
  /** The edges sewn to each other, named as the draft names them (`coatCatalog.ts`'s `pairs`). */
  readonly edgeNames?: { backShoulder?: string; foreShoulder?: string; backSide?: string; foreSide?: string; centreBack?: string };
  /** The forepart ring's hem stretch, 0-based; the front edge follows it. */
  readonly hem: number;
  readonly pockets: (p: P) => CoatPockets;
  readonly darts: (p: P) => readonly [underarm: Dart, ...others: Dart[]];
  /** The fastened buttons, and each one's buttonhole where it is not the button's own mirror. */
  readonly buttons: (p: P, t: SeamTuning | undefined) => { at: readonly Point[]; eyes?: undefined; marks?: readonly Point[] } | { at: readonly Point[]; eyes: readonly Point[]; marks: readonly ButtonMark[] };
  /** The coat's key in `coatCatalog.ts`, which names its chest line, waist line and centre lines by role. */
  readonly key: string;
  /** The sleeve set in this coat's armhole (its `back scye` and `front scye`), as `d24Sleeve` gives it. */
  readonly sleeve?: (p: P, edges: Readonly<Record<string, Path>>, t: SeamTuning | undefined) => Omit<SetSleeve, 'points'>;
}

/**
 * A coat sewn from a role map: the back and forepart joined at the
 * shoulder and the side seam, the centre back to its mirror, the forepart's darts cut in and its
 * hem tapered, the fastened buttons held to their buttonholes. The armholes are left open when no sleeve is supplied.
 */
function coatBodyOf<P extends Readonly<Record<string, Point>>>(c: CoatBody<P>) {
  return (t: SeamTuning | undefined): { plan: SewingPlan; pockets: CoatPockets; buttonMarks: readonly ButtonMark[]; waist: number; grain: Creases; folds: Creases; canvas: Canvas; facing: FacingCut; sleeveMatch?: { piece: string; at: Point } } => {
    const { rings: coat, edges, points: p, lapel } = c.draft(t);
    const sleeve = c.sleeve?.(p, edges, t);
    const n = { backShoulder: 'back shoulder', foreShoulder: 'forepart shoulder', backSide: 'back side seam', foreSide: 'forepart side seam', centreBack: 'centre back seam', ...c.edgeNames };
    const edge = (name: string): Path => named(edges, name, 'coatBodyOf');
    // The side seam's hem end orients each dart's mouth. A hem that carries an allowance tapers off along the front edge.
    const sideSeam = edge(n.foreSide);
    const ref = sideSeam.segments[sideSeam.segments.length - 1]!.to;
    const forepart = coat['forepart']!;
    const [under, ...others] = c.darts(p);
    const darts = [c.underarmToScye ? dartAtScye(forepart, under) : under, ...others];
    const row = COAT_ENTRIES.find((e) => e.key === c.key)!;
    const peak = row.lapel === 'peaked';
    const gorge = c.gorge?.(p);
    const rings = { ...coat, forepart: forepartWithDartList(forepart.stretches[c.hem]!.by > 0 ? taperedHem(forepart, c.hem) : forepart, darts, ref, c.hem), ...sleeve?.rings };
    const on = pieceRunWithin(0.5);
    if (c.diagram58A) {
      const { inner, outer, free } = sbGorgeRuns(edges);
      const fore = flipRing(rings.forepart);
      rings.forepart = flipRing({ ...fore, stretches: [
        ...fore.stretches.slice(0, -2),
        ...[free, outer, inner].map(run => ({ by: 0, segments: reverseRun(run).segments })),
      ] });
    } else if (gorge) rings.forepart = cutGorgeDart(rings.forepart, edges.gorge!, gorge);
    const { at, eyes, marks } = c.buttons(p, t);
    const sew = (collar: FittingCollar) => garmentSewingPlan(
      { ...rings, ...collar.rings },
      {
        seams: [
          { join: 'shoulderSeam', onto: on('back', reverseRun(edge(n.backShoulder))), moving: on('forepart', reverseRun(edge(n.foreShoulder))) },
          { join: 'sideSeam', construction: pressedOpen, onto: on('back', edge(n.backSide)), moving: on('forepart', edge(n.foreSide)),
            ...(c.sideBalance && { marks: [c.sideBalance(p)] }) },
          ...(sleeve?.seams ?? []),
          ...collar.seams,
        ],
        mirrors: [{ join: 'centreBackSeam', construction: pressedOpen, edge: { piece: 'back', run: reverseRun(edge(n.centreBack)) } }, collar.mirror],
        ties: [{ piece: 'forepart', at: [...at] }],
      },
      'in',
    );
    const { collar, plan: sewn } = c.diagram58A
      ? cpgCollarPlan(edges, lapel, sew)
      : stepCollarPlan(edges, lapel, t, sew, peak || !!c.fitStand, gorge, peak ? 'sewn' : undefined);
    let plan = c.underarmToScye ? joinDartToScye(sewn, darts[0]!.tipUp) : sewn;
    if (eyes !== undefined) plan = buttonDoubleBreasted(plan, at, eyes);
    // GUESSED, every grainline, as the lounge's: plumb at a fifth of the way from the centre back to the centre line (the back) and four fifths (the forepart).
    const centres = row.centres(p);
    const chestY = row.chestY(p);
    const plumb = (x: number): Point[] => [{ x, y: chestY - 10 }, { x, y: chestY + 10 }];
    const along = (f: number): number => centres.back + (centres.front - centres.back) * f;
    return {
      plan,
      pockets: c.pockets(p),
      buttonMarks: eyes ? marks : singleBreasted(marks ?? at, at.length),
      waist: row.waistY(p),
      canvas: mtocCanvas(plan, row.waistY(p), chestY, lapel.crease, darts[0]),
      facing: facingCut('forepart', lapel, chestY),
      grain: { ...pressed('back', plumb(along(0.2))), ...pressed('forepart', plumb(along(0.8))), ...sleeve?.grain, ...collar.grain },
      // The lapel's roll line, the break to where the crease crosses the gorge; the collar carries it on.
      folds: { ...pressed('forepart', [lapel.crease[0], crossing(edge('gorge'), lapel.crease[0], lapel.crease[1])]), ...collar.folds },
      ...(sleeve === undefined ? {} : { sleeveMatch: { piece: 'topsleeve', at: sleeve.match } }),
    };
  };
}

const OVERCOAT_BUTTON_FIGURES: readonly SeamFigure[] = [
  {
    key: 'overcoatRowSpacing',
    label: 'Overcoat button rows apart (up the front)',
    value: 5,
    min: 3,
    max: 8,
    step: 0.25,
    unit: 'in',
    basis: 'guessed',
    why: 'MTOC p. 144 allows button-two-show-three but draws no buttons. The middle row fastens at the break (39), the bottom row this far below. The show row sits the same distance above.',
  },
  {
    key: 'overcoatButtonLineOffset',
    label: 'Overcoat button line, each side of the centre line',
    value: BUTTONS_APART / 2,
    min: 1,
    max: 3.5,
    step: 0.125,
    unit: 'in',
    basis: 'guessed',
    why: 'The working rows borrow the reefer’s spacing about the centre line (22–28). The show buttons flare out by the same amount as on the reefer.',
  },
];

/**
 * The D.B. overcoat (Diagram 29) sewn up: the book drafts no sleeve for it, so D24's is drafted off its armhole. Its darts are its own
 * (`overcoat.ts`). Points, by role: 22 the centre line, 28 the lowered waist on it, 3 the waist
 * line, 1 the back's half scale, E the hem at the side seam, 13 and 20 the back's and forepart's
 * chest-line grain stations.
 */
const overcoatBody = coatBodyOf({
  draft: (t) => draftOvercoatPieces(hisOvercoatMeasures(t), t),
  pockets: p => ({ style: 'flap', hip: overcoatPocket(p) }),
  hem: 4,
  darts: (p) => [overcoatUnderArm(p), overcoatFront(p)],
  buttons: (p, t) => {
    const half = figureIn(OVERCOAT_BUTTON_FIGURES, 'overcoatButtonLineOffset', t);
    const apart = figureIn(OVERCOAT_BUTTON_FIGURES, 'overcoatRowSpacing', t);
    const waist = p['28'].y;
    const column = p['22'].x - half;
    const at = [waist, waist - apart].map(y => ({ x: column, y }));
    const eyes = at.map(({ y }) => ({ x: p['22'].x + half, y, buttonhole: true }));
    // Each show button belongs to its own chest, clear of the roll.
    const show = { x: column - (SHOW_BUTTON_OUT - BUTTONS_APART / 2), y: waist + apart };
    return { at, eyes, marks: [show, { ...show, mirrored: true }, ...at, ...eyes] };
  },
  key: 'mtoc-db-overcoat',
  underarmToScye: true,
  gorge: p => {
    const { back, front, tip } = overcoatGorge(p);
    return { mouthA: back, mouthB: front, tip };
  },
  // The overcoat's lettering: 2 the chest line, 12 the across back on it, 11 the across-back line at the midpoint of the depth of scye (10's level), 13 on it a quarter down (9's level).
  sleeve: (p, edges, t) => d24Sleeve(overcoatSleeveMeasures(t), { points: { '1': p['2'], '12': p['12'], '13': p['11'], '14': p['13'] }, edges }, edges),
});

/**
 * The West End lounge (Diagram 71) with a Diagram 24 sleeve, by role in its own lettering: 1 the back's
 * half scale (chest line), 2 the waist line, 18 the centre line, SB the base of the scye; the two
 * darts and the two buttons are the draft's (`weUnderArm`, `weFront`, `weButtons`), the top button
 * of two fastened. The grainlines are guessed, as the lounge's.
 */
const westEndBody = coatBodyOf({
  draft: (t) => draftWestEndPieces(hisWestEndMeasures(t), t),
  pockets: p => ({ style: 'flap', hip: westEndPocket(p) }),
  hem: 4,
  darts: (p) => [weUnderArm(p), weFront(p)],
  buttons: (p) => ({ at: [weButtons(p)[0]!], marks: weButtons(p) }),
  key: 'mtoc-west-end-sb-lounge',
  underarmToScye: true,
  // The West End's lettering: 1 the chest line, 10 the across back on it, 8 the across-back line at the midpoint of the depth of scye (4's level), 9 on it a quarter down (5's level).
  sleeve: (p, edges, t) => d24Sleeve(hisWestEndMeasures(t), { points: { '1': p['1'], '12': p['10'], '13': p['8'], '14': p['9'] }, edges }, edges),
});

function cpgMeasures(t?: SeamTuning): JacketMeasures {
  return { ...hisJacketMeasures(t), fullLength: SB_JACKET_EXAMPLE_MEASURES.fullLength };
}

const CPG_SHOULDER: SeamFigure = {
  key: 'cpgShoulderForward', label: 'Shoulder seam forward at neck', unit: 'in',
  value: 1, min: 0, max: 1, step: 0.125, basis: 'guessed',
  why: 'Fitting alteration for the mannequin. Transfer the neck end of the shoulder from front to back, keeping both armhole ends fixed. Zero restores Diagram 14.',
};

// The dart and the sleeve seam sample the same intersection independently.
// Make it a shared stitch so a coarse mesh cannot bridge past the dart tip.
function joinDartToScye(plan: SewingPlan, at: Point): SewingPlan {
  const seams = [...plan.seams];
  const panels = plan.panels.map(panel => {
    if (!panel.label.startsWith('forepart')) return panel;
    const si = seams.findIndex(s => s.join === 'armhole' && s.a === panel.label && s.b.startsWith('undersleeve'));
    const seam = seams[si]!;
    const target = { x: panel.label === 'forepart' ? at.x : -at.x, y: -at.y };
    const dart = panel.darts.find(d => d.apex !== undefined && dist(panel.points[d.apex]!, target) < 1e-6);
    if (dart?.apex === undefined) throw Error('Missing underarm dart at the scye intersection');
    const points = [...panel.points], tip = points[dart.apex]!;
    const distance = (k: number) => dist(points[seam.pairs[k]![0]]!, tip);
    const mark = seam.pairs.reduce((best, _, k) => distance(k) < distance(best) ? k : best, 0);
    const junction = seam.pairs[mark]![0];
    points[junction] = tip;
    seams[si] = { ...seam, marks: [...(seam.marks ?? []), mark].sort((a, b) => a - b) };
    return { ...panel, points, darts: panel.darts.map(d => d === dart ? { ...d, junction } : d) };
  });
  return { ...plan, panels, seams };
}

const cpgBody = (edition: 17 | 18): DrapeEntry['build'] => coatBodyOf({
  underarmToScye: true,
  key: 'cpg18-sb-jacket',
  diagram58A: edition === 17,
  draft: t => {
    const p = draftSbJacket(cpgMeasures(t), t).points;
    // Follow the neck curve on the forepart, carrying the seam up the
    // back neck and deepening its hollow as the point rises.
    const shift = tuned(CPG_SHOULDER, t);
    const coat = cpgPieces({ ...p,
      '10': { x: p['10'].x + shift / 8, y: p['10'].y + 7 * shift / 8 },
      '20': { x: p['20'].x + shift / 2, y: p['20'].y - shift },
      ...(edition === 17 && { '44': { x: p['44'].x + shift / 2, y: p['44'].y - shift } }),
    }, { ...t, backNeckSag: 0.25 + shift / 4 });
    // Walk the seam between the shoulder and step, excluding the
    // adjoining mitres. Turn the rings back into y-up draft coordinates.
    const front = sewingStretches(flipRing(coat.rings.forepart!))[1]!;
    const back = sewingStretches(flipRing(coat.rings.back!))[2]!;
    return {
      ...coat, rings: { ...coat.rings, back: closeBackStep(coat.rings.back!, 3) },
      edges: { ...coat.edges, 'sewn front scye': front, 'sewn back scye': back },
    };
  },
  fitStand: true,
  hem: 4,
  darts: p => [
    { tipUp: p['37'], tipDown: p.UC,
      belly: { x: (p['37'].x + p['38'].x) / 2, y: p['2'].y }, width: underArmCutWidth(p) },
    { tipUp: p.FT, tipDown: p.FC, belly: p['39'], width: FRONT_CUT_WIDTH },
  ],
  pockets: p => ({
    style: 'flap', hip: flapRun(cpgMouth(p), { depth: 2, frontRound: 0.7, backKick: 0.25 }),
    breast: breastWelt(p).slice(0, 4),
  }),
  buttons: p => ({ at: cpgButtons(p).slice(0, 2), marks: cpgButtons(p) }),
  sleeve: (p, edges, t) => {
    const front = edges['front scye']!, back = edges['back scye']!;
    const b = lengthTo(back, p['22']), f = lengthTo(front, p['29']);
    // Diagram 15 puts P on the lower curve, ⅝ inch behind the front
    // scye line (the remaining ¼ inch is the seam at point 4).
    const x = p.P.x;
    const lower = tail(front, f);
    const P = crossing(lower, { x, y: 0 }, { x, y: 1 });
    // Both editions sew the actual quarter-inch lines. The 17th uses
    // the same Diagram 15 draft as its standalone sleeve and other jackets.
    const sewnFront = edges['sewn front scye']!, sewnBack = edges['sewn back scye']!;
    const on = pieceRunWithin(0.5);
    if (edition === 17) {
      const fitted = fitCpgSleeve({ head, tail, mapPath, sewRound }, {
        front: on('forepart', sewnFront), back: on('back', sewnBack),
        pitch: P, rear: p['22'], frontTo29: f, backTo22: b,
        depth: dist(p['21'], p['22']), rise: dist(p['13'], p['29']),
      });
      const grain = (q: Point) => [q, { x: q.x, y: q.y + 10 }];
      return { ...fitted, grain: {
        ...pressed('topsleeve', grain(fitted.top.hind.run.segments[0]!.to)),
        ...pressed('undersleeve', grain(fitted.bottom.hind.run.segments[0]!.to)),
      } };
    }
    const pitch = lengthTo(sewnFront, P);
    const scye = len(sewnFront) + len(sewnBack);
    const frontTo29 = lengthTo(sewnFront, p['29']), backTo22 = lengthTo(sewnBack, p['22']);
    const underScye = scye - pitch - backTo22;
    const { top, bottom } = jacketSleeve(cpgMeasures(t), p, scye, frontTo29, backTo22, underScye);
    const cap = sewingStretches(flipRing(top.ring))[0]!;
    const under = sewingStretches(flipRing(bottom.ring))[0]!;
    const arms = [
      ...sewRound([on('forepart', reverseRun(head(sewnFront, pitch))), on('back', head(sewnBack, backTo22))], [on('topsleeve', cap)]),
      ...sewRound([on('back', tail(sewnBack, backTo22)), on('forepart', reverseRun(tail(sewnFront, pitch)))], [on('undersleeve', reverseRun(under))]),
    ].map(({ onto, moving }) => ({ join: 'armhole' as const, onto: on(onto.piece, onto.run), moving: on(moving.piece, moving.run) }));
    return {
      rings: { topsleeve: top.ring, undersleeve: bottom.ring },
      seams: [
        { join: 'forearmSeam', construction: pressedOpen, onto: on('topsleeve', top.fore), moving: on('undersleeve', bottom.fore) },
        { join: 'hindarmSeam', construction: pressedOpen, onto: on('topsleeve', top.hind), moving: on('undersleeve', bottom.hind) },
        ...arms,
      ],
      match: cap.start, grain: { ...pressed('topsleeve', top.grain), ...pressed('undersleeve', bottom.grain) },
    };
  },
});

const cpgJacket = mtocJacket(cpgBody(18), cpgMeasures);

function tcMeasures(t?: SeamTuning) {
  const { chest, naturalWaist } = hisJacketMeasures(t);
  // The plate measures from the sleeve head. His toCuff starts at centre back.
  return { ...TC_EXAMPLE, breast: chest, waistLength: naturalWaist };
}

// The plate walks the forepart from the neck down the front. Walk it
// down the side instead, like the other coats, including the dart cuts.
const tcReefer = coatBodyOf({
  key: 'tc-db-reefer-jacket', fitStand: true,
  draft: t => {
    const coat = draftTcReeferPieces(tcMeasures(t), t);
    const { edges, rings, lapel } = coat;
    const fore = rings.forepart!;
    let start = fore.start;
    const stretches = fore.stretches.map(({ segments, by }) => {
      const reversed = reverseRun({ start, segments: [...segments] });
      start = reversed.start;
      return { by, segments: reversed.segments };
    }).reverse();
    // GE–GN is sewn to the peaked collar. Carry the gorge allowance
    // through GE so the sewing line doesn't step out to the cut edge.
    const top = stretches.at(-2)!, gorge = stretches.at(-1)!;
    stretches.splice(-2, 2,
      { ...top, segments: top.segments.slice(0, -1) },
      { ...gorge, segments: [top.segments.at(-1)!, ...gorge.segments] });
    return {
      ...coat, rings: { ...rings, forepart: { start: fore.start, stretches } },
      edges: { ...edges, 'forepart side seam': reverseRun(edges['forepart side seam']!),
        'forepart shoulder': reverseRun(edges['forepart shoulder']!) },
      // Continue the collar seam past GE to the drawn notch GN.
      lapel: {
        ...lapel, edges: [edges['lapel edge']!, edges['lapel top']!, edges.gorge!],
        // MTOC's N lies one stand width forward of the neck point.
        crease: [lapel.crease[0], { ...coat.points.NF, x: coat.points.NF.x + 1.125 }],
      },
    };
  },
  hem: 3,
  sideBalance: p => [p.BM.y, p.FB.y],
  darts: p => {
    const dart = (tipUp: Point, a: Point, b: Point, tipDown: Point) =>
      ({ tipUp, tipDown, legs: [a, b] as const, belly: { x: (a.x + b.x) / 2, y: a.y }, width: dist(a, b) });
    return [dart(p.D1T, p.D1A, p.D1B, p.D1P), dart(p.D2T, p.D2A, p.D2B, p.D2P)];
  },
  pockets: p => ({ style: 'jets', hip: [[p.PK1, p.PK2]], breast: [p.CP1, p.CP2, p.CP3, p.CP4] }),
  buttons: p => {
    const eye = { x: 2 * p.CF.x - p.B1.x, y: p.B1.y, buttonhole: true };
    return { at: [p.B1], eyes: [eye], marks: [p.B2, { ...p.B2, mirrored: true }, p.B1, eye] };
  },
  sleeve: (p, edges, t) => {
    const sleeve = draftReeferSleevePieces(tcMeasures(t), t);
    // As on LAB the cuff lies to the left, the hindarm above.
    const up = (q: Point) => ({ x: 35 - q.y, y: q.x });
    const turn = (ring: AllowedRing) => flipRing(mapRing(flipRing(ring), up));
    const se = (name: string) => mapPath(named(sleeve.edges, name, 'tcReefer'), up);
    const on = pieceRunWithin(0.5);
    const front = edges['front scye']!, back = edges['back scye']!;
    const f = lengthTo(front, p.FP), b = lengthTo(back, p.SN);
    const cap = reverseRun(se('top sleeve cap'));
    const armhole = [
      ...sewRound([on('forepart', tail(front, f)), on('back', head(back, b))], [on('topsleeve', cap)]),
      ...sewRound([on('back', tail(back, b)), on('forepart', head(front, f))], [on('undersleeve', se('under sleeve cap'))]),
    ].map(({ onto, moving }) => ({ join: 'armhole' as const, onto: on(onto.piece, onto.run), moving: on(moving.piece, moving.run) }));
    // The plate marks no grainline. As on D24, lay each half parallel to
    // the baseline, through its elbow midpoint. T–C1 shapes the hindarm.
    const q = sleeve.points;
    const grain = (fore: Point) => {
      const y = (fore.y + q.EH.y) / 2;
      return [up({ x: q.F.x, y }), up({ x: q.O.x, y })];
    };
    return {
      rings: { topsleeve: turn(sleeve.rings.topsleeve!), undersleeve: turn(sleeve.rings.undersleeve!) },
      seams: [
        { join: 'forearmSeam', construction: pressedOpen, onto: on('topsleeve', se('top sleeve forearm')), moving: on('undersleeve', se('under sleeve forearm')) },
        { join: 'hindarmSeam', construction: pressedOpen, onto: on('topsleeve', se('top sleeve hindarm')), moving: on('undersleeve', se('under sleeve hindarm')) },
        ...armhole,
      ],
      match: cap.start, grain: { ...pressed('topsleeve', grain(q.EF)), ...pressed('undersleeve', grain(q.EU)) },
    };
  },
});

function hisWestEndMeasures(t: SeamTuning | undefined): JacketMeasures {
  return { ...hisJacketMeasures(t), fullLength: WEST_END_EXAMPLE_MEASURES.fullLength };
}

/** His jacket measures at the overcoat's length; the draft adds its own two sizes to the girths (`deriveOvercoat`). */
function hisOvercoatMeasures(t: SeamTuning | undefined): JacketMeasures {
  return { ...hisJacketMeasures(t), fullLength: OVERCOAT_EXAMPLE_MEASURES.fullLength };
}

/** The overcoat's sleeve is drafted to the girths its body takes, two sizes up (`deriveOvercoat`); the lengths are his, not increased. */
function overcoatSleeveMeasures(t: SeamTuning | undefined): JacketMeasures {
  const m = hisOvercoatMeasures(t);
  return { ...m, chest: m.chest + OVERCOAT_INCREASE, waist: m.waist + OVERCOAT_INCREASE, seat: m.seat + OVERCOAT_INCREASE };
}

/** His jacket measures (`hisJacketMeasures`) at the dinner jacket's length, the book's 29½in. */
function hisDinnerMeasures(t: SeamTuning | undefined): JacketMeasures {
  return { ...hisJacketMeasures(t), fullLength: DINNER_EXAMPLE_MEASURES.fullLength };
}

/** A Ch X coat as it comes off its pieces file: the lounge's pieces, or a variation's named alike. */
interface MtocCoatPieces {
  readonly followPeak?: 'sewn';
  readonly fitStand?: boolean;
  readonly rings: Readonly<Record<string, AllowedRing>>;
  readonly points: Readonly<Record<string, Point>>;
  readonly edges: Readonly<Record<string, Path>>;
  readonly lapel: Lapel;
}

/**
 * D24's two-piece sleeve drafted off a coat's own armhole (`coat`: the four points the scye is
 * measured from, in the sleeve's lettering, and the coat's `back scye` and `front scye`), lying up
 * beside it: the two sleeve rings, the forearm, hindarm and four armhole seams that sew it in, its
 * grainlines and the point the check matches at (2, sewn to the front pitch A).
 */
/** A two-piece sleeve ready to set in: its rings, the seams that close it and sew it in, its grainlines, and where its check matches the body's. */
interface SetSleeve {
  readonly points: ReturnType<typeof draftSleevePieces>['points'];
  readonly rings: Readonly<Record<string, AllowedRing>>;
  readonly seams: GarmentJoins['seams'];
  readonly grain: Creases;
  readonly match: Point;
}

function d24Sleeve(m: JacketMeasures, coat: SleeveCoat, edges: Readonly<Record<string, Path>>, dropped = false, frontCrown: number | 'local-quarter' | 'lower-quarter' = 0): SetSleeve {
  const sleeve = draftSleevePieces(m, coat, frontCrown);
  const scye = sleeveScye(m, coat);
  const edge = (name: string): Path => named(edges, name, 'd24Sleeve');
  const up = (run: Path): Path => applyToPath(SLEEVE_UP, run);
  const turned = (ring: AllowedRing): AllowedRing => ({
    start: apply(SLEEVE_UP_WORLD, ring.start),
    stretches: ring.stretches.map((q) => ({ by: q.by, segments: applyToPath(SLEEVE_UP_WORLD, { start: ring.start, segments: [...q.segments] }).segments })),
  });
  const rings = { 'topsleeve': turned(sleeve.rings['topsleeve']!), 'undersleeve': turned(sleeve.rings['undersleeve']!) };
  const sp = (id: keyof typeof sleeve.points): Point => apply(SLEEVE_UP, sleeve.points[id]);
  const se = (name: string): Path => up(sleeve.edges[name as keyof typeof sleeve.edges]!);
  const on = pieceRunWithin(0.5);

  // The scye: the back's runs 16 → B → 17, the forepart's 26 → A → SE.
  const back = edge('back scye');
  const front = edge('front scye');
  const [toB, toA] = [lengthTo(back, scye.backPitch), lengthTo(front, scye.frontPitch)];
  // The sleeve: the top-half's head 2 → 7, the under-half's from the notch at 19 round to the notch at 16.
  const cap = se('top sleevehead');
  const under = reverseRun(se('under sleevehead'));
  // Where a stretch of the scye changes piece, the sleeve's run is cut in proportion.
  const overTop = (dropped ? lengthTo(cap, sp('3')) : len(cap)) * (toA / (toA + toB));
  // At E, sew 7 to the dropped pitch and 3 to B. Reserve 3–7 for
  // the plain B–E section before dividing the rest over the shoulder.
  const rear = dropped ? lengthTo(back, scye.droppedPitch) : toB;
  const below = len(back) - rear;
  const underShare = len(under) * (below / (below + len(front) - toA));
  const armhole = [
    { onto: on('front', reverseRun(cut(front, 0, toA))), moving: on('topsleeve', cut(cap, 0, overTop)) },
    { onto: on('back', cut(back, 0, rear)), moving: on('topsleeve', cut(cap, overTop, len(cap))),
      ...(dropped && { marks: [[scye.backPitch.y, sp('3').y] as [number, number]] }) },
    { onto: on('back', cut(back, rear, len(back))), moving: on('undersleeve', cut(under, 0, underShare)) },
    { onto: on('front', reverseRun(cut(front, toA, len(front)))), moving: on('undersleeve', cut(under, underShare, len(under))) },
  ].map((q) => ({ join: 'armhole' as const, ...q, onto: { ...q.onto, piece: q.onto.piece === 'front' ? 'forepart' : q.onto.piece } }));
  const seams = [
    { join: 'forearmSeam' as const, construction: pressedOpen, onto: on('topsleeve', reverseRun(se('top forearm'))), moving: on('undersleeve', reverseRun(se('under forearm'))), marks: [[sp('BM1').y, sp('BM1u').y], [sp('BM2').y, sp('BM2u').y]] as [number, number][] },
    { join: 'hindarmSeam' as const, construction: pressedOpen, onto: on('topsleeve', se('top hindarm')), moving: on('undersleeve', se('under hindarm')) },
    ...armhole,
  ];
  // GUESSED, every grainline: the sleeve's along its length, square to the line through 0 it is drafted from, through the middle of the piece at the elbow.
  const q = sleeve.points;
  const sleeveGrain = (a: Point, b: Point): Point[] => {
    const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    // Lying down, the sleeve runs up toward the head at x 0.
    return [apply(SLEEVE_UP, { x: mid.x + 10, y: mid.y }), apply(SLEEVE_UP, { x: mid.x - 10, y: mid.y })];
  };
  const grain = { ...pressed('topsleeve', sleeveGrain(q['14'], q['15'])), ...pressed('undersleeve', sleeveGrain(q['17'], q['15'])) };
  return { points: sleeve.points, rings, seams, grain, match: sp('2') };
}

type GorgeDart = ReturnType<typeof gorgeDart>;

// The forepart returns from the lapel to the shoulder. Leave the V net:
// the two adjacent gorge allowances meet the legs at the sewing line.
function cutGorgeDart(ring: AllowedRing, gorge: Path, dart: GorgeDart): AllowedRing {
  const fore = flipRing(ring), by = fore.stretches.at(-1)!.by;
  const inner = head(gorge, lengthTo(gorge, dart.mouthA));
  const outer = tail(gorge, lengthTo(gorge, dart.mouthB));
  return flipRing({ ...fore, stretches: [
    ...fore.stretches.slice(0, -1),
    { by, segments: reverseRun(outer).segments },
    { by: 0, dart: 'wedge', segments: lineRun([outer.start, dart.tip, inner.segments.at(-1)!.to]) },
    { by, segments: reverseRun(inner).segments },
  ] });
}

/**
 * Diagram 25's collar on an MTOC coat (`mtoc/collar.ts`): Section A the step collar, B the
 * shawl. Its stand is sewn to the back neck and on along the gorge to the notch (B: to the
 * gorge's end), cut in proportion to the two as Müller's is; its centre back to its own
 * reflection. Its fall turns on the roll line, 6 through N to 7 and on down the crease to
 * the stand, and the forepart's lapel on the crease up to the gorge.
 */
function mtocCollar(edges: Readonly<Record<string, Path>>, lapel: Lapel, section: CollarSection, t: SeamTuning | undefined, neck?: ReturnType<typeof loungeNeckline>, dart?: GorgeDart, followPeak?: MtocCoatPieces['followPeak'], sewnPeakBase?: Point) {
  const backNeck = named(edges, 'back neck', 'mtocCollar');
  // The lapel's edges end with its top edge (where it has one) and the gorge; the gorge from 24.
  const last = lapel.edges[lapel.edges.length - 1]!;
  const from24 = (run: Path): Path => (dist(run.start, lapel.point) < dist(run.segments[run.segments.length - 1]!.to, lapel.point) ? reverseRun(run) : run);
  const gorge = from24(last);
  const top = lapel.edges.length === 3 ? lapel.edges[1]! : undefined;
  const end = gorge.segments[gorge.segments.length - 1]!.to;
  // Diagrams 27 and 28 have a cut V between the gorge and the lapel top.
  // Bridge the mouth for drafting, then omit it from the sewn length below.
  const bridge = dart && dist(end, dart.mouthA) < 1e-6 ? lineRun([end, dart.mouthB]) : [];
  const run: Path = top === undefined ? gorge : {
    start: gorge.start,
    segments: [...gorge.segments, ...bridge,
      ...(dist(top.start, end) < dist(top.segments.at(-1)!.to, end) ? top : reverseRun(top)).segments],
  };
  const collar = draftCollar({
    neck: gorge.start, lapel, gorge: run, backNeck: len(backNeck),
    ...(followPeak ? { followPeak } : bridge.length && { followPeak: 'flat' as const }),
    ...(neck && { sewnNeckline: neck.back + neck.front }),
    ...(sewnPeakBase && { sewnPeakBase }),
  }, section, t);
  const forepart = section === 'A' ? gorgeTo(run, lapel.notch) : gorge;
  const stand = collar.edges['collar stand'];
  const revers = collar.edges.revers;
  const base = sewnPeakBase ?? lapel.notch;
  // Close the wedge before walking the collar. Both mouths meet one
  // stand stitch and no stitch on a dart leg belongs to the collar.
  const runs = dart ? [head(forepart, lengthTo(forepart, dart.mouthA)),
    tail(forepart, lengthTo(forepart, dart.mouthB))] : [forepart];
  const frontLength = runs.reduce((sum, r) => sum + len(r), 0);
  const atShoulder = neck?.back ?? len(stand) * (len(backNeck) / (len(backNeck) + frontLength));
  const frontStand = tail(stand, atShoulder);
  const split = neck && dart ? neck.toDart : len(frontStand) * len(runs[0]!) / frontLength;
  const spans = dart ? [head(frontStand, split), tail(frontStand, split)] : [frontStand];
  const on = pieceRunWithin(0.5);
  return {
    points: collar.points,
    rings: { collar: flipRing(collar.ring) },
    seams: [
      { join: 'collar' as const, onto: on('collar', head(stand, atShoulder)), moving: on('back', backNeck) },
      ...runs.map((r, i) => ({ join: 'collar' as const, onto: on('collar', spans[i]!), moving: on('forepart', r) })),
      ...(revers ? [{
        join: 'gorge' as const, onto: on('collar', reverseRun(revers)),
        moving: on('forepart', reverseRun(head({ start: base, segments: lineRun([base, lapel.point]) }, len(revers)))),
      }] : []),
    ],
    mirror: { join: 'centreBackSeam' as const, ...(neck && { construction: pressedOpen }), edge: { piece: 'collar', run: collar.edges['collar centre back'] } },
    folds: pressed('collar', collar.edges['collar roll line']),
    // GUESSED: the collar's straight grain down its centre back, 8 to 9.
    grain: pressed('collar', [collar.points['8'], collar.points['9']]),
  };
}

/**
 * An MTOC Ch X coat sewn up with D24's sleeve drafted off its own armhole: `buttons` fastened,
 * with the darts marked by that draft. The canvas follows the same under-arm dart.
 */
function mtocCoat(
  m: JacketMeasures,
  pieces: MtocCoatPieces,
  pockets: CoatPockets,
  buttons: readonly Point[],
  darts: { under: Dart; front?: Dart; gorge?: GorgeDart },
  hem = 4,
  eyes?: readonly Point[],
  section: CollarSection = 'A',
  t?: SeamTuning,
  marks: readonly Point[] = buttons,
  dropped = false,
  frontCrown: number | 'local-quarter' | 'lower-quarter' = 0,
  neck?: ReturnType<typeof loungeNeckline>,
): { sleevePoints: SetSleeve['points']; collarPoints: ReturnType<typeof draftCollar>['points']; draftPrint?: DraftPrint; plan: SewingPlan; pockets: CoatPockets; buttonMarks: readonly ButtonMark[]; waist: number; folds: Creases; grain: Creases; canvas: Canvas; facing: FacingCut; sleeveMatch: { piece: string; at: Point } } {
  const { rings: coat, edges, lapel } = pieces;
  const p = pieces.points as unknown as JacketPoints;
  const sleeve = d24Sleeve(m, { points: p, edges }, edges, dropped, frontCrown);

  const edge = (name: string): Path => named(edges, name, 'mtocCoat');
  const reachesScye = dist(darts.under.tipUp, p['20']) < 1e-6;
  const under = reachesScye ? dartAtScye(coat.forepart!, darts.under) : darts.under;
  const fore = forepartWithDartList(taperedHem(coat.forepart!, hem), darts.front ? [under, darts.front] : [under], p.F, hem);
  const rings = { ...coat, forepart: darts.gorge ? cutGorgeDart(fore, edges.gorge!, darts.gorge) : fore, ...sleeve.rings };
  const on = pieceRunWithin(0.5);

  const sew = (collar: ReturnType<typeof mtocCollar>) => garmentSewingPlan(
    { ...rings, ...collar.rings },
    {
      seams: [
        { join: 'shoulderSeam', onto: on('back', reverseRun(edge('back shoulder'))), moving: on('forepart', reverseRun(edge('forepart shoulder'))) },
        { join: 'sideSeam', construction: pressedOpen, onto: on('back', edge('back side seam')), moving: on('forepart', edge('forepart side seam')), marks: [p['BM'].y] },
        ...sleeve.seams,
        ...collar.seams,
      ],
      mirrors: [{ join: 'centreBackSeam', construction: pressedOpen, edge: { piece: 'back', run: reverseRun(edge('centre back seam')) } }, collar.mirror],
      ties: [{ piece: 'forepart', at: [...buttons] }],
    },
    'in',
  );
  const fitted = (section === 'B' || pieces.fitStand || pieces.followPeak) && stepCollarPlan(edges, lapel, t, sew, true, darts.gorge, pieces.followPeak, section);
  const collar = fitted ? fitted.collar : mtocCollar(edges, lapel, section, t, neck, darts.gorge, pieces.followPeak);
  let plan = fitted ? fitted.plan : sew(collar);
  if (reachesScye) plan = joinDartToScye(plan, under.tipUp);
  if (eyes !== undefined) plan = buttonDoubleBreasted(plan, buttons, eyes);
  // GUESSED, every grainline: neither plate draws one. The coat's plumb, down the draft's own
  // construction lines, which are square to the chest line.
  const plumb = (x: number, y: number): Point[] => [{ x, y: y - 10 }, { x, y: y + 10 }];
  const grain = {
    ...pressed('back', plumb(p['13'].x / 2, p['1'].y)),
    ...pressed('forepart', plumb((p['20'].x + p['22'].x) / 2, p['1'].y)),
    ...sleeve.grain,
    ...collar.grain,
  };
  // The roll line, from the break to where it crosses the gorge; the collar carries it on.
  return {
    plan,
    waist: p['2'].y,
    // The high show buttons sit on the two chest panels. Mirroring
    // across the flat centre line there would put one on the rolled lapel.
    pockets,
    buttonMarks: eyes ? marks.flatMap((b, i) => [b, i === 0
      ? { ...b, mirrored: true }
      : { x: 2 * p['22'].x - b.x, y: b.y }]) : singleBreasted(marks, buttons.length),
    canvas: mtocCanvas(plan, p['2'].y, p['1'].y, lapel.crease, darts.under),
    facing: facingCut('forepart', lapel, p['1'].y),
    folds: { ...pressed('forepart', [lapel.crease[0], crossing(edge('gorge'), lapel.crease[0], lapel.crease[1])]), ...collar.folds },
    grain,
    sleevePoints: sleeve.points,
    collarPoints: collar.points,
    // The check matched at the front pitch, where 2 is sewn to A.
    sleeveMatch: { piece: 'topsleeve', at: sleeve.match },
  };
}

/**
 * The lounge's forepart with its hem allowance tapered to nothing past RD, the tailor: the hem
 * (side seam to RD) carries ¼in, the front edge from RD is net, and the edge runs on along the
 * hem line from RD before it rounds up, so sewing each on its own line steps the bottom edge
 * by ¼in at RD. Tapered instead, from the hem's ¼in at RD to nothing at the round's lowest
 * point, GUESSED as the place the front "starts rounding up". The tapered stretch is given
 * already on its sewing line, `by` 0, so the hem's sewing line meets it where they cross.
 *
 * `ring` is the drafted forepart in world space (y down), its fifth stretch the hem and its
 * sixth the front edge, from RD.
 */
function taperedHem(ring: AllowedRing, HEM = 4): AllowedRing {
  const by = ring.stretches[HEM]!.by;
  let rd = ring.start;
  for (const q of ring.stretches.slice(0, HEM + 1)) if (q.segments.length > 0) rd = q.segments[q.segments.length - 1]!.to;
  const front = ring.stretches[HEM + 1]!;
  const total = runLength(rd, front.segments);
  const N = 400;
  const along = Array.from({ length: N + 1 }, (_, i) => runPointAtLength(rd, front.segments, (total * i) / N));
  const lowest = along.reduce((b, q, i) => (q.y > along[b]!.y ? i : b), 0);
  const L = (total * lowest) / N;
  // A front edge that leaves the hem rising has no round to taper along: the hem's ¼in steps to the net edge there.
  if (L < 0.25) return ring;
  const STEPS = Math.max(2, Math.round(L / 0.125));
  const sewn = Array.from({ length: STEPS + 1 }, (_, i) => {
    const s = (L * i) / STEPS;
    const [a, b] = [runPointAtLength(rd, front.segments, Math.max(0, s - 0.01)), runPointAtLength(rd, front.segments, Math.min(L, s + 0.01))];
    const t = Math.hypot(b.x - a.x, b.y - a.y);
    // Inward is up the forepart: the normal with y negative.
    const n = { x: (b.y - a.y) / t, y: -(b.x - a.x) / t };
    const inward = n.y < 0 ? n : { x: -n.x, y: -n.y };
    const q = runPointAtLength(rd, front.segments, s);
    const d = by * (1 - s / L);
    return { x: q.x + inward.x * d, y: q.y + inward.y * d };
  });
  return {
    start: ring.start,
    stretches: [
      ...ring.stretches.slice(0, HEM + 1),
      { segments: lineRun([rd, ...sewn]), by: 0 },
      { segments: trimRun(rd, front.segments, L, 0).segments, by: front.by },
      ...ring.stretches.slice(HEM + 2),
    ],
  };
}

/** A dart: its tip up, its foot on the hem or front edge, the belly it is widest at, and its width. */
interface Dart {
  readonly legs?: readonly [Point, Point];
  readonly tipUp: Point;
  readonly tipDown: Point;
  readonly belly: Point;
  readonly width: number;
}

/**
 * The lounge's forepart with its two darts in the ring, to be sewn: the front dart (½in at 39,
 * aimed at 23) and the under-arm dart (E → 30, from 20, capped at ¾in), each a lens from
 * its point down to the pocket mouth, its sides spread square to its axis as
 * `loungeJacketAnnotations.ts` marks them. Neither touches an edge, so each is reached as the
 * waistcoat's fish is, on a zero-width bridge along its own axis from the edge below it (the
 * hem, or the bottom of the front past RD) and back. The pieces file marks them instead,
 * as the bridge draws a line to the edge that is not on the pattern; here it is only walked,
 * the cloth whole across it.
 *
 * `ring` is `taperedHem`'s forepart, its fifth stretch the hem, side to front, and its sixth
 * the bottom of the front from RD.
 */
function forepartWithDartList(ring: AllowedRing, list: readonly Dart[], ref: Point, hem = 4): AllowedRing {
  const world = (q: Point): Point => ({ x: q.x, y: -q.y });
  const starts: Point[] = [];
  let from = ring.start;
  for (const q of ring.stretches) {
    starts.push(from);
    if (q.segments.length > 0) from = q.segments[q.segments.length - 1]!.to;
  }
  const runOf = (k: number): Path => ({ start: starts[k]!, segments: ring.stretches[k]!.segments });
  const samples = (run: Path): Point[] => Array.from({ length: 401 }, (_, i) => runPointAtLength(run.start, run.segments, (runLength(run.start, run.segments) * i) / 400));
  const darts = list.map((d) => {
    const [tipUp, tipDown] = [world(d.tipUp), world(d.tipDown)];
    const down = { x: tipDown.x - tipUp.x, y: tipDown.y - tipUp.y };
    const [near, far] = d.legs ? [world(d.legs[0]), world(d.legs[1])]
      : dartMouth({ from: tipDown, to: tipUp }, world(d.belly), d.width, world(ref));
    for (const k of [hem, hem + 1]) {
      const foot = rayMeetsPolyline(tipDown, down, samples(runOf(k)));
      if (foot !== null) return { k, along: lengthTo(runOf(k), foot), lens: [tipDown, near, tipUp, far, tipDown] };
    }
    throw new Error("forepartWithDartList: a dart's axis reaches neither the hem nor the front edge");
  });
  const stretches = ring.stretches.flatMap((q, k) => {
    const here = darts.filter((d) => d.k === k).sort((a, b) => a.along - b.along);
    if (here.length === 0) return [q];
    const run = runOf(k);
    const total = runLength(run.start, run.segments);
    const out: AllowedRing['stretches'][number][] = [];
    let at = 0;
    for (const d of here) {
      const edge = trimRun(run.start, run.segments, at, total - d.along);
      // Return to the exact cut point. The sampled intersection can miss
      // the trimmed hem enough to turn one closed dart into two V notches.
      const foot = edge.segments.at(-1)!.to;
      out.push({ segments: edge.segments, by: q.by }, { segments: lineRun([foot, ...d.lens, foot]), by: 0, dart: 'fish' });
      at = d.along;
    }
    out.push({ segments: trimRun(run.start, run.segments, at, 0).segments, by: q.by });
    return out;
  });
  return { ...ring, stretches };
}

function dartAtScye(ring: AllowedRing, dart: Dart): Dart {
  // Walk from the step to find the lower intersection of the dart axis.
  const scye = sewingStretches(flipRing(ring))[1]!;
  return { ...dart, tipUp: crossing(reverseRun(scye), dart.tipUp, dart.tipDown) };
}

/** Where a run crosses the line through `a` and `b`, by halving between the samples either side. */
function crossing(run: Path, a: Point, b: Point): Point {
  const side = (q: Point): number => (b.x - a.x) * (q.y - a.y) - (b.y - a.y) * (q.x - a.x);
  const total = runLength(run.start, run.segments);
  const at = (s: number): Point => runPointAtLength(run.start, run.segments, s);
  for (let i = 0; i < 200; i += 1) {
    let [lo, hi] = [(i * total) / 200, ((i + 1) * total) / 200];
    if (side(at(lo)) * side(at(hi)) > 0) continue;
    for (let k = 0; k < 40; k += 1) {
      const mid = (lo + hi) / 2;
      if (side(at(lo)) * side(at(mid)) <= 0) hi = mid;
      else lo = mid;
    }
    return at(lo);
  }
  throw new Error('crossing: the run does not cross the line');
}

/** A ruled run's points. */
function polylineOf(run: Path): Point[] {
  return [run.start, ...run.segments.map((s) => s.to)];
}

/**
 * The roll lapel collar's seams (Müller pp. 129–130): the stand's neck edge to the neckline,
 * cut at the shoulder as the one-piece collar's is; its seam edge to the upper collar's; and the
 * gorge, the upper collar's from the notch down to its seamline and the stand's front end below.
 */
function cutCollarSeams(
  rings: Record<string, AllowedRing>,
  edge: (name: string) => Path,
  p: Pick<MullerRollCollarPoints, 'lapelPointOut' | 'lapelNotchOut' | 'gorgePoint' | 'gorgeNeck'>,
  neck: Path,
  atShoulder: number,
  backNeck: Path,
  frontNeck: Path,
  snap: number,
): GarmentJoins['seams'] {
  const gorge: Path = { start: { ...p.lapelNotchOut }, segments: [{ kind: 'line', to: { ...p.gorgeNeck } }] };
  const upperGorge = edge('upper collar gorge');
  const standFront = edge('stand front');
  const roll = edge('upper collar roll line').segments.at(-1)!.to;
  const toRoll = dist(p.lapelNotchOut, p.gorgePoint);
  const toStand = dist(upperGorge.start, roll);
  const share = toRoll + toStand;
  // Give each end of the roll an exact stitch. The wedge swings the
  // upper collar, so take its roll from the shaped edge, not the block.
  const front = rings.front!, upper = rings['upper collar']!;
  const split = lerp(p.gorgePoint, p.gorgeNeck, toStand / dist(p.gorgePoint, p.gorgeNeck));
  const stretch = (a: Point, b: Point) => ({ by: 0, segments: lineRun([flipPoint(a), flipPoint(b)]) });
  rings.front = { ...front, stretches: [...front.stretches.slice(0, -2),
    stretch(p.lapelPointOut, p.lapelNotchOut), stretch(p.lapelNotchOut, p.gorgePoint),
    stretch(p.gorgePoint, split), stretch(split, p.gorgeNeck), front.stretches.at(-1)!] };
  rings['upper collar'] = { ...upper, stretches: [stretch(upperGorge.start, roll),
    stretch(roll, upperGorge.segments.at(-1)!.to), ...upper.stretches.slice(1)] };
  return [
    { join: 'collar', onto: { piece: 'collar stand', run: head(neck, atShoulder), within: snap }, moving: { piece: 'back', run: backNeck, within: snap } },
    { join: 'collar', onto: { piece: 'collar stand', run: tail(neck, atShoulder), within: snap }, moving: { piece: 'front', run: reverseRun(frontNeck), within: snap } },
    { join: 'collarStand', onto: { piece: 'collar stand', run: edge('stand to collar'), within: snap }, moving: { piece: 'upper collar', run: edge('upper collar seam'), within: snap } },
    { join: 'gorge', onto: { piece: 'upper collar', run: reverseRun(tail(upperGorge, toStand)), within: snap }, moving: { piece: 'front', run: head(gorge, toRoll), within: snap } },
    { join: 'gorge', onto: { piece: 'upper collar', run: reverseRun(head(upperGorge, toStand)), within: snap }, moving: { piece: 'front', run: tail(head(gorge, share), toRoll), within: snap } },
    { join: 'gorge', onto: { piece: 'collar stand', run: standFront, within: snap }, moving: { piece: 'front', run: tail(gorge, share), within: snap } },
  ];
}

/**
 * Müller's collar is cut short and shaped by the iron before it goes on: *"The collar line
 * should be about 1 cm shorter than the neckline since the collar will be stretched during the
 * seam shaping process"* (p. 102). Its roll lapel collar (p. 129) cuts the shaping in instead,
 * and says how much the outer edge takes: *"Measure the collar length plus 0.8 cm and draw the
 * new collar edge. The addition of 0.8 cm is the amount that the under collar has to be
 * stretched when sewing the collar pieces together."*
 */
export const COLLAR_OUTER_STRETCH: SeamFigure = {
  key: 'collarOuterStretch', label: 'collar outer edge stretched', value: 0.8, min: 0, max: 1.5, step: 0.1, unit: 'cm', basis: 'read',
  why: 'Müller p. 129: "the collar length plus 0.8 cm", the amount the under collar is stretched to meet the upper collar cut into shape.',
};

/**
 * The one-piece collar as the iron leaves it, drafting space (cm, y up): pulled out along the
 * roll line, the neck seam by `neck` (to the neckline it is sewn to), the outer edge by `outer`,
 * the roll line itself not at all. GUESSED, the spread: each side of the roll line stretched in
 * proportion to its distance from it, out to the stand's and the fall's drafted widths, and along
 * the collar in proportion to the distance from the gorge, so the gorge end stays where it is
 * cut and the centre back moves out the whole amount.
 */
function steamedCollar(p: { readonly gorgePoint: Point; readonly collarFold: Point; readonly collarStand: Point }, neck: number, outer: number): (q: Point) => Point {
  const [o, e] = [p.gorgePoint, p.collarFold];
  const L = Math.hypot(e.x - o.x, e.y - o.y);
  const u = { x: (e.x - o.x) / L, y: (e.y - o.y) / L };
  const across = (q: Point): number => u.x * (q.y - o.y) - u.y * (q.x - o.x);
  const stand = Math.sign(across(p.collarStand));
  return (q) => {
    const d = across(q) * stand;
    const t = Math.min(1, Math.max(0, ((q.x - o.x) * u.x + (q.y - o.y) * u.y) / L));
    const by = t * (d > 0 ? neck * Math.min(1, d / COLLAR_STAND) : outer * Math.min(1, -d / COLLAR_BACK));
    return { x: q.x + by * u.x, y: q.y + by * u.y };
  };
}

/**
 * The roll lapel collar, stand and upper collar, as the iron leaves them, drafting space (cm,
 * y up): drawn out along the stand's neck edge by `by`, in proportion to the distance from its
 * front end, so the gorge stays where it is cut and the centre back moves out the whole amount.
 * GUESSED, the spread: both pieces evenly across, the stand keeping its own shape. Drawn out at
 * the neck edge alone, the 1.2 cm the stand is cut short each half turns a 1.5 cm stand nearly flat.
 */
function lengthenedCollar(front: Point, back: Point, by: number): (q: Point) => Point {
  const L = Math.hypot(back.x - front.x, back.y - front.y);
  const u = { x: (back.x - front.x) / L, y: (back.y - front.y) / L };
  return (q) => {
    const t = Math.min(1, Math.max(0, ((q.x - front.x) * u.x + (q.y - front.y) * u.y) / L));
    return { x: q.x + t * by * u.x, y: q.y + t * by * u.y };
  };
}

function mapPath(path: Path, f: (q: Point) => Point): Path {
  return { start: f(path.start), segments: path.segments.map((s) => (s.kind === 'line' ? { kind: 'line', to: f(s.to) } : { kind: 'cubic', c1: f(s.c1), c2: f(s.c2), to: f(s.to) })) };
}

function mapRing(ring: AllowedRing, f: (q: Point) => Point): AllowedRing {
  return { start: f(ring.start), stretches: ring.stretches.map((s) => ({ ...s, segments: mapPath({ start: ring.start, segments: [...s.segments] }, f).segments })) };
}

/**
 * Müller's two-piece sleeve sewn up and set in the jacket's armhole. The forearm and hindarm
 * seams, upper half to under; then the cap round the armhole. The book marks two points on
 * the cap, FAN, matched to the coat's front armhole notch (p. 84), and S, the *"shoulder point"*
 * (p. 93), at the shoulder seam. It marks no back pitch, on the sleeve or on the coat.
 *
 * GUESSED: the rest of the cap's ease spread evenly round the armhole from S to FAN, so each
 * body piece takes its share of the cap in proportion to its length.
 */
function setInSleeve(
  edge: (name: string) => Path,
  sleeveEdges: Readonly<Record<string, Path>>,
  s: Readonly<Record<string, Point>>,
  p: Readonly<Record<string, Point>>,
  snap: number,
): GarmentJoins['seams'] {
  const se = (name: string): Path => named(sleeveEdges, name, 'setInSleeve');
  const at = (name: string): Point => {
    const found = s[name] ?? p[name];
    if (found === undefined) throw new Error(`setInSleeve: no point ${name}`);
    return found;
  };
  // The cap: upperFrontTop, FAN, S, capBack on the upper; underFrontTop to underCapBack on the under.
  const cap = se('upper sleeve cap');
  const [toFan, toS] = [lengthTo(cap, at('FAN')), lengthTo(cap, at('S'))];
  // The armhole: the front scye runs shoulder, notch, down to the side panel.
  const frontScye = edge('front scye');
  const toNotch = lengthTo(frontScye, at('frontNotch'));
  // Shoulder back round the underarm to the notch, on both.
  type Stretch = { piece: string; run: Path };
  const armhole: Stretch[] = [
    { piece: 'back', run: edge('back scye') },
    { piece: 'side panel', run: reverseRun(edge('side panel scye')) },
    { piece: 'front', run: reverseRun(cut(frontScye, toNotch, len(frontScye))) },
  ];
  const sleeveRound: Stretch[] = [
    { piece: 'topsleeve', run: cut(cap, toS, len(cap)) },
    { piece: 'undersleeve', run: reverseRun(se('lower sleeve line')) },
    { piece: 'topsleeve', run: cut(cap, 0, toFan) },
  ];
  const round = sewRound(armhole, sleeveRound).map(({ onto, moving }) => ({ join: 'armhole' as const, onto: { ...onto, within: snap }, moving: { ...moving, within: snap } }));
  return [
    { join: 'forearmSeam', construction: pressedOpen, onto: { piece: 'topsleeve', run: se('upper sleeve forearm'), within: snap }, moving: { piece: 'undersleeve', run: se('under sleeve forearm'), within: snap } },
    { join: 'hindarmSeam', construction: pressedOpen, onto: { piece: 'topsleeve', run: se('upper sleeve hindarm'), within: snap }, moving: { piece: 'undersleeve', run: se('under sleeve hindarm'), within: snap } },
    { join: 'armhole', onto: { piece: 'front', run: reverseRun(cut(frontScye, 0, toNotch)), within: snap }, moving: { piece: 'topsleeve', run: cut(cap, toFan, toS), within: snap } },
    ...round,
  ];
}

/**
 * Two chains of runs sewn end to end, each walked as a fraction of its own length: cut wherever
 * either changes piece, so each stitch pairs one piece's run with the other's.
 */
function sewRound(onto: readonly { piece: string; run: Path }[], moving: readonly { piece: string; run: Path }[]): { onto: { piece: string; run: Path }; moving: { piece: string; run: Path } }[] {
  type Stretch = { piece: string; run: Path };
  const breaks = (chain: readonly Stretch[]): number[] => {
    const total = chain.reduce((sum, c) => sum + len(c.run), 0);
    let run = 0;
    return chain.map((c) => (run += len(c.run)) / total);
  };
  const [ba, bs] = [breaks(onto), breaks(moving)];
  const cuts = [...new Set([0, ...ba, ...bs])].sort((a, b) => a - b);
  const piece = (chain: readonly Stretch[], b: number[], from: number, to: number): Stretch => {
    const i = b.findIndex((e) => e >= to - 1e-9);
    const start = i === 0 ? 0 : b[i - 1]!;
    const share = (b[i]! - start) || 1;
    const run = chain[i]!.run;
    return { piece: chain[i]!.piece, run: cut(run, ((from - start) / share) * len(run), ((to - start) / share) * len(run)) };
  };
  return cuts.slice(1).flatMap((to, k) => {
    const from = cuts[k]!;
    // A sliver where the two chains change piece nearly together is left to its neighbours.
    if (to - from < 0.01) return [];
    return [{ onto: piece(onto, ba, from, to), moving: piece(moving, bs, from, to) }];
  });
}

/** End the canvas at the underarm dart when marked, otherwise clip it
 * to the front panel. Stand collars have no lapel roll to stop the shield. */
function mtocCanvas(plan: SewingPlan, waist: number, chest: number, crease?: readonly [Point, Point],
  underarm?: Pick<Dart, 'tipUp' | 'belly'>, piece = 'forepart'): Canvas {
  const panel = plan.panels.find((p) => p.label === piece)!;
  const unit = plan.units === 'cm' ? CM_PER_IN : 1;
  const xs = panel.points.map((p) => p.x);
  const ys = panel.points.map((p) => -p.y);
  const back = Math.min(...xs) - 1, front = Math.max(...xs) + 1;
  const top = Math.max(...ys) + 1, bottom = Math.min(...ys) - 1;
  const shield = chest - 2 * unit;
  const [foot, neck] = crease ?? [{ x: front, y: waist }, { x: front, y: top }];
  const drawn = sewnCrease([foot, neck].map(flipPoint), panel).map(flipPoint);
  const onLine = (a: Point, b: Point, y: number) => ({ x: a.x + (b.x - a.x) * (y - a.y) / (b.y - a.y), y });
  // The dart axis lies in the opening between its two legs. Continue
  // it straight into the armhole above the tip, clear of the shoulder.
  const { tipUp, belly } = underarm ?? { tipUp: { x: back, y: top }, belly: { x: back, y: waist } };
  const edge = (y: number) => ({
    x: tipUp.x + (belly.x - tipUp.x) * Math.max(0, (tipUp.y - y) / (tipUp.y - belly.y)),
    y,
  });
  const rear = (y: number) => [edge(top), ...(tipUp.y > y && tipUp.x !== belly.x ? [tipUp] : []), edge(y)];
  const strip = Math.max(edge(waist).x, (back + front) / 2);
  return {
    piece,
    main: [...rear(waist), { x: strip, y: waist }, { x: strip, y: bottom }, { x: front, y: bottom }, { x: front, y: top }],
    chest: [...rear(shield), onLine(drawn[0]!, drawn[1]!, shield), ...drawn.slice(1, -1), onLine(drawn.at(-2)!, drawn.at(-1)!, top)],
  };
}

/**
 * The fronts' canvas, laid as MTOC Vol. I lays a forepart canvas (Diagram 23, pp. 118–120) on
 * Müller's front, and as the tailor cuts it. The main canvas follows the front, the lapel, the
 * shoulder and the chest dart included: ahead of the dart it runs to the hem, behind it to the
 * side seam, ending at the waist, where the dart turns (the tailor). The chest piece, hair canvas *"through the shoulders and
 * over the upper part of the chest"* (Section D, E), is carried under the bridle to the roll line.
 *
 * GUESSED: how far down the chest piece goes, to the dart's tip.
 */
function mullerCanvas(p: Readonly<Record<string, Point>>): Canvas {
  const at = (name: string): Point => {
    const found = p[name];
    if (found === undefined) throw new Error(`mullerCanvas: no point ${name}`);
    return found;
  };
  const [tip, waist, foot] = [at('dartTip'), at('dartWaist'), at('dartPocket')];
  const [top, bottom, front] = [at('collarOuter').y + 20, at('cfHem').y - 20, at('cfHem').x + 40];
  const back = at('frontSidePocket').x - 30;
  // The roll line, lapelBreakFoot to lapelBreakTop, carried on past both.
  const [foot0, top0] = [at('lapelBreakFoot'), at('lapelBreakTop')];
  const rollX = (y: number) => foot0.x + ((top0.x - foot0.x) * (y - foot0.y)) / (top0.y - foot0.y);
  return {
    piece: 'front',
    main: [{ x: back, y: top }, { x: back, y: waist.y }, waist, foot, { x: foot.x, y: bottom }, { x: front, y: bottom }, { x: front, y: top }],
    chest: [{ x: back, y: top }, { x: back, y: tip.y }, { x: rollX(tip.y), y: tip.y }, { x: rollX(top), y: top }],
  };
}

// ---------------------------------------------------------------------------

/** A Müller trouser on its band, drafted to his own measures at the hem width `hem`. */
function mullerTrouserEntry(hem: number, pleats: 0 | 1 | 2 | 'dart'): DrapeEntry {
  return {
    family: 'trousers',
    // Drafted to his own measures, so the form is the man unstretched. Müller's side length
    // stops at the bottom of the band, so nothing comes off it; the band seam is at his
    // natural waist, and Wbg is taken halfway up the band.
    form: (t) => ({ measures: mullerMeasures(t, hem), bandOver: figureIn(MULLER_BAND_FIGURES, 'bandWidth', t) / CM_PER_IN }),
    figures: MULLER_BAND_FIGURES,
    ...(typeof pleats === 'number' && pleats > 0 ? { pleated: true as const } : {}),
    build: mullerBanded(pleats, hem),
    landmarks: (t) => hisMullerTapes(figureIn(MULLER_BAND_FIGURES, 'bandWidth', t), tuned(HEM_HEIGHT, t) * CM_PER_IN),
    drafted: (t) => {
      const m = mullerMeasures(t, hem);
      return `cut to the figure's measures: Wbg ${m.waistband} cm, Hg ${m.hip} cm, Sl ${m.sideLength} cm, Is ${m.inseam} cm, Hw ${m.hem} cm`;
    },
  };
}

/** A CPG trouser cut to his own measures, over the clothes: what it was drafted to. */
function englishTrousersDrafted(m: { waist: number; seat: number; sideseam: number; leg: number; knee?: number; bottom: number }): string {
  const style = m.knee === undefined ? `bottom ${formatInches(m.bottom)} as drafted, knee follows the leg seams`
    : `knee ${formatInches(m.knee)} and bottom ${formatInches(m.bottom)} as the book gives them`;
  return `cut to the figure's measures, taken over clothes: waist ${formatInches(m.waist)}, seat ${formatInches(m.seat)}, side seam ${formatInches(m.sideseam)}, leg ${formatInches(m.leg)}; ${style}`;
}

/** A Müller jacket: drafted to his own measures, so the form is the man unstretched, padded at the shoulder as Müller's block is cut for. */
function mullerJacket(draft: string | undefined, figures: readonly SeamFigure[], build: DrapeEntry['build']): DrapeEntry {
  return {
    ...(draft === undefined ? {} : { draft }),
    family: 'torso',
    defaultVent: 'none',
    form: (t) => ({ pads: tuned(SHOULDER_PAD, t) }),
    figures,
    build,
    drafted: () => {
      const m = hisMullerJacketMeasures(MULLER_JACKET_EXAMPLE_MEASURES.sleeveLength);
      return `cut to the figure's measures: Bh ${m.bodyHeight} cm, Cg ${m.chest} cm, Wg ${m.waist} cm, Hg ${m.hip} cm`;
    },
  };
}

/** An MTOC Ch X coat: drafted to his own measures, over the waistcoat, padded at the shoulder. */
function mtocJacket(build: DrapeEntry['build'], measures: (t: SeamTuning | undefined) => JacketMeasures): DrapeEntry {
  return {
    family: 'torso',
    defaultVent: 'none',
    form: (t) => ({ pads: tuned(SHOULDER_PAD, t) }),
    figures: [SHOULDER_PAD, CLOTHES_AT_CHEST, CLOTHES_AT_WAIST, CLOTHES_UNDER_TROUSER_TAPES, ...COLLAR_FIGURES],
    build,
    landmarks: hisJacketTapes,
    drafted: (t) => {
      const m = measures(t);
      return `cut to the figure's measures, taken over the waistcoat: chest ${formatInches(m.chest)}, waist ${formatInches(m.waist)}, seat ${formatInches(m.seat)}, natural waist ${formatInches(m.naturalWaist)}; across back ${formatInches(m.xBack)} to the rear armhole, cuff ${formatInches(m.toCuff)} estimated from the size table, length ${formatInches(m.fullLength)} as the book gives it`;
    },
  };
}


const STANDARD: Readonly<Record<string, DrapeEntry>> = {
  'mtoc-plus-fours-trousers': plusFours(false),
  'first-course-plus-fours-trousers': plusFours(true),
  'muller-no-dart-trousers': mullerTrouserEntry(NO_DART_EXAMPLE_MEASURES.hem, 0),
  'muller-one-pleat-trousers': mullerTrouserEntry(ONE_PLEAT_EXAMPLE_MEASURES.hem, 1),
  'muller-dart-trousers': mullerTrouserEntry(DART_EXAMPLE_MEASURES.hem, 'dart'),
  'muller-two-pleat-trousers': mullerTrouserEntry(TWO_PLEAT_EXAMPLE_MEASURES.hem, 2),
  'cpg-normal-trousers': {
    family: 'trousers',
    // Cut to his own measures, so the form is the man unstretched.
    form: () => 'plain',
    figures: [...BRACES_FIGURES, CPG_BACK_CREASE],
    build: cpgBracesOf(EXAMPLE_MEASURES, (m) => cpgNormal.draftNormalTrouserPieces(m), cpgNormal),
    drafted: (t) => englishTrousersDrafted(hisEnglishTrouserMeasures(2, tuned(HEM_HEIGHT, t) * CM_PER_IN, EXAMPLE_MEASURES.knee, EXAMPLE_MEASURES.bottom, t)),
  },
  'cpg-pleated-trousers': {
    family: 'trousers',
    // Cut to his own measures, so the form is the man unstretched.
    form: () => 'plain',
    figures: CPG_BAND_FIGURES,
    pleated: true,
    build: cpgPleatedBanded,
    drafted: (t) => englishTrousersDrafted(cpgPleatedMeasures(t)),
  },
  'cpg18-pleated-trousers': {
    family: 'trousers',
    // Cut to his own measures, so the form is the man unstretched.
    form: () => 'plain',
    figures: CPG_BAND_FIGURES,
    pleated: true,
    build: cpg18PleatedBanded,
    drafted: (t) => englishTrousersDrafted(cpgPleatedMeasures(t)),
  },
  'cpg19-pleated-trousers': {
    family: 'trousers',
    // Cut to his own measures, so the form is the man unstretched.
    form: () => 'plain',
    figures: CPG_BAND_FIGURES,
    pleated: true,
    build: cpg19PleatedBanded,
    drafted: (t) => englishTrousersDrafted(cpgPleatedMeasures(t, CPG19_PLEATED_EXAMPLE_MEASURES)),
  },
  'first-course-pleated-trousers': {
    family: 'trousers',
    // Cut to his own measures, so the form is the man unstretched.
    form: () => 'plain',
    figures: [CPG_BACK_CREASE, CLOTHES_UNDER_TROUSER_TAPES],
    pleated: true,
    build: fcPleatedBanded,
    drafted: (t) => englishTrousersDrafted(fcPleatedMeasures(t)),
  },
  'mtoc-west-end-trousers': {
    family: 'trousers',
    form: () => 'plain',
    figures: [CPG_BACK_CREASE, CLOTHES_UNDER_TROUSER_TAPES],
    pleated: true,
    build: westEndBanded,
    drafted: t => englishTrousersDrafted(westEndMeasures(t)),
  },
  'mtoc-pleated-top-trousers': {
    family: 'trousers',
    // Cut to his own measures, so the form is the man unstretched.
    form: () => 'plain',
    figures: [CPG_BACK_CREASE, CLOTHES_UNDER_TROUSER_TAPES],
    pleated: true,
    build: mtocPleatedBanded,
    drafted: (t) => englishTrousersDrafted(mtocPleatedMeasures(t)),
  },
  'cpg18-normal-trousers': {
    family: 'trousers',
    form: () => 'plain',
    figures: [...BRACES_FIGURES, CPG_BACK_CREASE],
    build: cpgBracesOf(EXAMPLE_MEASURES, (m) => cpgNormal.draftNormalTrouserPieces(m, {}, CPG18_NORMAL_TROUSER_POINTS), cpgNormal),
    drafted: (t) => englishTrousersDrafted(hisEnglishTrouserMeasures(2, tuned(HEM_HEIGHT, t) * CM_PER_IN, EXAMPLE_MEASURES.knee, EXAMPLE_MEASURES.bottom, t)),
  },
  'cpg19-normal-trousers': {
    family: 'trousers',
    form: () => 'plain',
    figures: [...BRACES_FIGURES, CPG_BACK_CREASE],
    build: cpgBracesOf(CPG19_NORMAL_EXAMPLE_MEASURES, (m) => cpg19Normal.draftCpg19NormalTrouserPieces(m), cpg19Normal),
    drafted: (t) => englishTrousersDrafted(hisEnglishTrouserMeasures(2, tuned(HEM_HEIGHT, t) * CM_PER_IN, CPG19_NORMAL_EXAMPLE_MEASURES.knee, CPG19_NORMAL_EXAMPLE_MEASURES.bottom, t)),
  },
  'vincent-fly-front-trousers': {
    family: 'trousers',
    form: () => 'plain',
    figures: [...BRACES_FIGURES, CPG_BACK_CREASE],
    build: vincentBraced,
    drafted: (t) => englishTrousersDrafted(hisEnglishTrouserMeasures(VINCENT_TOP, tuned(HEM_HEIGHT, t) * CM_PER_IN, VINCENT_EXAMPLE_MEASURES.knee, VINCENT_EXAMPLE_MEASURES.bottom, t)),
  },
  'first-course-plain-top-trousers': {
    family: 'trousers',
    form: () => 'plain',
    figures: [...BRACES_FIGURES, GROWN_ON_TOP, CPG_BACK_CREASE],
    build: fcPlainBraced,
    drafted: (t) => englishTrousersDrafted(hisEnglishTrouserMeasures(figureIn([GROWN_ON_TOP], 'grownOnTopAboveWaist', t) - 0.5, tuned(HEM_HEIGHT, t) * CM_PER_IN, FC_PLAIN_TOP_EXAMPLE_MEASURES.knee, FC_PLAIN_TOP_EXAMPLE_MEASURES.bottom, t)),
  },
  'mtoc-plain-top-trousers': {
    family: 'trousers',
    form: () => 'plain',
    figures: [...BRACES_FIGURES, GROWN_ON_TOP, CPG_BACK_CREASE],
    build: mtocPlainBraced,
    drafted: (t) => englishTrousersDrafted(hisEnglishTrouserMeasures(figureIn([GROWN_ON_TOP], 'grownOnTopAboveWaist', t) - 0.5, tuned(HEM_HEIGHT, t) * CM_PER_IN, PLAIN_TOP_EXAMPLE_MEASURES.knee, PLAIN_TOP_EXAMPLE_MEASURES.bottom, t)),
  },
  'muller-basic-shirt': {
    family: 'torso',
    form: () => 'plain',
    figures: shirtFigures,
    build: shirtOnForm,
    drafted: () => 'Size 50, chest 100 cm, neck 40 cm. Two 2 cm pleats at each closed cuff. The sleeves hang free on the armless form.',
  },
  'muller-basic-waistcoat': {
    family: 'torso',
    // Drafted to his own measures, so the form is the man unstretched.
    form: () => 'plain',
    figures: [],
    build: mullerWaistcoat,
    landmarks: () => hisMullerWaistcoatTapes(),
    drafted: () => {
      const m = hisMullerWaistcoatMeasures();
      return `cut to the figure's measures: Bh ${m.bodyHeight} cm, Cg ${m.chest} cm, Wg ${m.waist} cm; Bwl ${m.backWaistLength} cm measured on him, not ¼ Bh + 1.75`;
    },
  },
  // To tell the fit from the length: the same waistcoat cut off 2in below its top button. At
  // his measures that keeps 3.5 cm of side seam below the underarm and leaves out all of the
  // front dart (its tip is 5.4 cm below the button), so nothing below the chest holds it.
  'muller-basic-waistcoat-cropped': {
    draft: 'muller-basic-waistcoat',
    variant: 'cut off below the top button',
    family: 'torso',
    form: () => 'plain',
    figures: [],
    build: mullerWaistcoat,
    landmarks: () => hisMullerWaistcoatTapes(),
    cropBelowTopButton: 2,
  },

  'muller-two-button-jacket-sleeved': mullerJacket('muller-two-button-jacket', [SHOULDER_PAD, COLLAR_OUTER_STRETCH], mullerTwoButton(true)),

  'muller-three-button-jacket': mullerJacket(undefined, [SHOULDER_PAD, COLLAR_OUTER_STRETCH], mullerTwoButton(true, false, true)),
  'muller-roll-collar-jacket-sleeved': mullerJacket('muller-roll-collar-jacket', [SHOULDER_PAD], mullerTwoButton(true, true)),

  'mtoc-lounge-jacket': {
    family: 'torso',
    defaultVent: 'none',
    form: (t) => ({ pads: tuned(SHOULDER_PAD, t), chart: 'mtoc' }),
    figures: [SHOULDER_PAD, ...COLLAR_FIGURES],
    build: mtocLounge,
    landmarks: () => {
      const { tapes, marks } = mtocStandard();
      return { tapes, marks };
    },
    drafted: () => 'MTOC Vol. I, p. 95 · original lounge jacket example · 36″ chest, 32″ waist, 38½″ seat, 7¾″ half back, 16½″ natural waist, 29″ length, 21″ elbow, 32″ cuff',
  },

  'mtoc-hacking-jacket': { ...mtocJacket(mtocHacking, hisHackingMeasures), defaultVent: 'side' },
  'mtoc-single-breasted-blazer': mtocJacket(mtocBlazer, hisBlazerMeasures),
  'mtoc-db-dinner-jacket': mtocJacket(mtocDbDinner(draftDbDinnerPieces), hisDinnerMeasures),
  'mtoc-shawl-dinner-jacket': mtocJacket(mtocDbDinner(draftShawlPieces), hisDinnerMeasures),
  'mtoc-reefer-jacket': mtocJacket(mtocReefer, hisJacketMeasures),
  'mtoc-db-overcoat': {
    frontButtonDiameter: OVERCOAT_BUTTON_DIAMETER,
    family: 'torso',
    defaultVent: 'centre',
    form: (t) => ({ pads: tuned(SHOULDER_PAD, t) }),
    figures: [SHOULDER_PAD, CLOTHES_AT_CHEST, CLOTHES_AT_WAIST, CLOTHES_UNDER_TROUSER_TAPES, ...OVERCOAT_BUTTON_FIGURES, ...COLLAR_FIGURES],
    build: overcoatBody,
    drafted: () => 'cut to the figure\'s measures, the girths two sizes bigger as the page directs',
  },
  'tc-db-reefer-jacket': {
    family: 'torso', defaultVent: 'none',
    build: t => {
      const coat = tcReefer(t);
      return { ...coat, plan: { ...coat.plan, walkUndersleeve: true } };
    },
    form: t => ({ pads: tuned(SHOULDER_PAD, t) }),
    figures: [SHOULDER_PAD, CLOTHES_AT_CHEST, ...COLLAR_FIGURES],
    landmarks: hisJacketTapes,
    drafted: t => {
      const m = tcMeasures(t);
      return `1938 reefer, breast ${formatInches(m.breast)}, natural waist length ${formatInches(m.waistLength)}, coat length ${formatInches(m.fullLength)}, sleeve ${formatInches(m.sleeveLength)} from the head as printed on the plate, MTOC peaked-lapel collar`;
    },
  },
  'lab-lounge-jacket': {
    family: 'torso', defaultVent: 'none', build: t => labLounge(t),
    form: t => ({ pads: tuned(SHOULDER_PAD, t) }),
    figures: [SHOULDER_PAD, CLOTHES_AT_CHEST, CLOTHES_AT_WAIST, ...COLLAR_FIGURES],
    landmarks: hisWaistcoatTapes,
    drafted: t => {
      const m = labMeasures(t);
      return `LAB jacket and two-piece sleeve, chest ${formatInches(m.chest)}, waist ${formatInches(m.waist)}, height ${formatInches(m.height)}, cuff ${formatInches(m.sleeveLength)} estimated from the size table, MTOC step collar`;
    },
  },
  'cpg18-sb-jacket': {
    ...cpgJacket,
    figures: [...cpgJacket.figures, CPG_SHOULDER],
    drafted: t => `${cpgJacket.drafted!(t)}. CPG Diagram 15 sleeves, estimated elbow and cuff widths, MTOC step collar, shoulder moved forward ${formatInches(tuned(CPG_SHOULDER, t))}`,
  },
  'mtoc-west-end-sb-lounge': mtocJacket(westEndBody, hisWestEndMeasures),
  'mtoc-dinner-jacket': mtocJacket(mtocDinner, hisDinnerMeasures),
  'mtoc-single-breasted-waistcoat': {
    family: 'torso',
    // Drafted to his own measures, over the clothes, so the form is the man unstretched.
    form: () => 'plain',
    figures: WAISTCOAT_FIGURES,
    build: mtocWaistcoat,
    landmarks: () => hisWaistcoatTapes(),
    drafted: (t) => {
      const m = waistcoatMeasures(t);
      return `cut to the figure's measures, taken over clothes: chest ${formatInches(m.chest)}, waist ${formatInches(m.waist)}, natural waist ${formatInches(m.naturalWaist)}; opening ${formatInches(m.opening)} and length ${formatInches(m.length)} as the book gives them`;
    },
  },
};

const helpers = { buttonDoubleBreasted, cpgJacket: {
  ...STANDARD['cpg18-sb-jacket']!, build: cpgBody(17),
  figures: STANDARD['cpg18-sb-jacket']!.figures.filter(f => !COLLAR_FIGURES.includes(f)),
  drafted: (t: SeamTuning | undefined) => `${cpgJacket.drafted!(t)}. CPG Diagram 15 sleeves, estimated elbow and cuff widths, Diagram 58A collar, estimated gorge dart, shoulder moved forward ${formatInches(tuned(CPG_SHOULDER, t))}`,
}, pleatFolds, cutGorgeDart, forepartWithDartList, dartAtScye, joinDartToScye, d24Sleeve, mtocCanvas, pressedTurnUp, lengthTo, facingCut, singleBreasted, stepCollarPlan, pressed, crossing, sewRound, mapRing, mapPath, head, tail };
export type SewingHelpers = typeof helpers;
const ENTRIES: Readonly<Record<string, DrapeEntry>> = {
  ...STANDARD,
  // pp. 101–102 add the finished front to the unaltered pp. 80–90
  // block. Keep the book's example measures for the block comparison.
  'muller-basic-jacket': {
    ...mullerJacket(undefined, [SHOULDER_PAD, COLLAR_OUTER_STRETCH], mullerTwoButton(true, false, false, MULLER_JACKET_EXAMPLE_MEASURES)),
    drafted: () => 'Basic block · example measures · two-button front (pp. 101–102)',
  },
  ...provisionalEntries(helpers),
  ...magyarosPlans(helpers),
  ...cpgWaistcoatPlans(helpers),
  ...cpgJacketPlans(helpers),
  ...cpgSportsPlans(helpers),
  ...cpgUniformPlans(helpers),
  ...cpgOvercoatPlans(helpers),
  'mtoc2-naval-cape': {
    family: 'torso', form: () => 'plain',
    figures: NAVAL_CAPE_MODULE.figures ?? [],
    drafted: () => 'Diagram 66 · chest 36″ over waistcoat · worked length 40″ · Prussian collar',
    build(t) {
      // Each front has its own edge sampling. Keep the corresponding stitches with it.
      function half(right: boolean) {
        const c = capeCut(capeExample, t, right);
        const { p, rings } = c;
        const fold = (piece: string, start: Point, to: Point) => ({
          join: 'centreFold' as const, edge: { piece, run: { start, segments: [{ kind: 'line' as const, to }] } },
        });
        return garmentSewingPlan(rings, {
          seams: [
            // This uninterrupted seam crosses the unsupported shoulder. Press
            // both lips open so the cloth rounds over it instead of hinging.
            { join: 'sideSeam', construction: pressedOpen,
              onto: { piece: 'back', run: c.backSide }, moving: { piece: 'front', run: c.frontSide },
              marks: [p[1].y] },
            { join: 'collar', onto: {piece:'collar',run:c.standBack}, moving: {piece:'back',run:c.backNeck} },
            { join: 'collar', onto: {piece:'collar',run:c.standFront}, moving: {piece:'front',run:c.frontNeck} },
          ],
          mirrors: [fold('back',p[0],p[3]),fold('collar',p.A0,p.A5)],
          ties: [{piece:'front',at:c.buttons}],
        });
      }
      const right = half(true), left = half(false);
      // The shorter left front carries the holes. The extended right lies underneath.
      const plan = { ...right,
        panels: left.panels.map((q,i) => q.label.endsWith(' mirrored') ? right.panels[i]! : q),
        seams: left.seams.map((q, i) => q.a.endsWith(' mirrored') ? right.seams[i]! : q),
      };
      const {p,buttons} = capeCut(capeExample,t);
      return { plan, buttonMarks: singleBreasted(buttons, buttons.length), waist:p[2].y, folds:pressed('collar', capeRoll(p)), grain:pressed('collar',[p.A0,p.A5]) };
    },
  },
  'mtoc2-basic-skirt': {
    family: 'skirt', form: () => 'women',
    figures: BASIC_SKIRT_MODULE.figures ?? [],
    drafted: () => 'Diagram 24 · 28″ waist, 40″ hips, 26″ length · both centres on the fold',
    build(t) {
      const p = skirtPoints(skirtExample);
      const cut = skirtPanels(p, skirtExample, t);
      // Stand each half upright on its own fold. The back fold slopes on the plate.
      function half(piece: 'front' | 'back', top: Point, foot: Point, waist: Point) {
        const down = unit(top, foot);
        const sign = piece === 'front' ? 1 : -1;
        const across = { x: sign * down.y, y: -sign * down.x };
        const local = (q: Point) => ({ x: dot(sub(q, top), across), y: -dot(sub(q, top), down) });
        const ring = flipRing(mapRing(cut[piece], local));
        const run = (a: Point, b: Point) => ({ piece, run: { start: local(a), segments: [{ kind: 'line' as const, to: local(b) }] } });
        return { ring, side: run(waist, p[8]), fold: run(top, foot), hip: local(p.H).y };
      }
      const front = half('front', p[1], p[5], p[9]);
      const back = half('back', p[2], p[6], p[10]);
      const plan = garmentSewingPlan({ front: front.ring, back: back.ring }, {
        seams: [{ join: 'sideSeam', onto: back.side, moving: front.side, marks: [[back.hip, front.hip]] }],
        mirrors: [front, back].map(h => ({ join: 'centreFold', edge: h.fold, construction: { kind: 'plain', multiplier: 1 } })),
      });
      return { plan, waist: -0.25 };
    },
  },
  'lab-front-sleeve': {
    ...STANDARD['lab-lounge-jacket']!,
    variant: 'on the LAB lounge',
    build: t => labLounge(t, true),
    drafted: () => 'LAB front sleeve study paired with the standard under sleeve on the LAB lounge',
  },
};

export const DRAPE_KEYS: readonly string[] = Object.keys(ENTRIES);

/** A band is cut lengthwise on the grain: its grainline runs along it, down its middle. */
function bandGrain(plan: SewingPlan): Creases {
  const band = plan.panels.find((q) => q.label === 'waistband');
  if (band === undefined) return {};
  const ys = band.points.map((q) => q.y);
  const mid = (Math.min(...ys) + Math.max(...ys)) / 2;
  const line = [{ x: 0, y: mid }, { x: 1, y: mid }];
  const mirror = line.map(q => ({ x: -q.x, y: q.y }));
  return { waistband: [line], [mirroredLabel('waistband')]: [mirror],
    ...(plan.fallBelowKnee && { garter: [line], [mirroredLabel('garter')]: [mirror] }) };
}

/**
 * The ties whose points lie on the cloth. A button drafted on the centre-front line can fall
 * outside the edge sewn a seam in (the MTOC waistcoat's lowest, where its front curves away).
 */
function buttonsOnTheCloth(plan: SewingPlan): SewingPlan {
  const outline = (label: string) => plan.panels.find((q) => q.label === label)!.points;
  const ties = plan.ties.map((tie) => ({ ...tie, at: tie.at.filter(([a, b]) => insidePolygon(outline(tie.a), a) && insidePolygon(outline(tie.b), b)) }));
  return { ...plan, ties: ties.filter((tie) => tie.at.length > 0) };
}

function entryOf(key: string): DrapeEntry {
  const entry = ENTRIES[key];
  if (entry === undefined) throw new Error(`drapeGarment: no drape for "${key}" — one of ${DRAPE_KEYS.join(', ')}`);
  return entry;
}

// Generated by scripts/drape-menu.ts. Multiple garment variants can share a draft.
export const drapeOrder = Object.keys(menu);
function menuEntry(key: string) {
  const draft = drapeDraft(key);
  const entry = menu[draft as keyof typeof menu];
  if (!entry) throw new Error(`Missing draft ${draft}. Regenerate with vite-node scripts/drape-menu.ts`);
  return entry;
}

/** The draft an entry hangs, by its key in `modules.ts`. */
export const drapeDraft = (key: string): string => entryOf(key).draft ?? key;

/** As the Drafts page names it: the module's name, and what the Drape page does to it. */
export function drapeName(key: string): string {
  const entry = entryOf(key);
  const name = menuEntry(key).name;
  return entry.variant === undefined ? name : `${name}, ${entry.variant}`;
}

/** The book it is from, as the Drafts page groups it. */
export const drapeBook = (key: string): string => menuEntry(key).book;

/** The form a garment hangs on, without drafting it. */
export const formSettings = (key: string, t?: SeamTuning) => entryOf(key).form(t);
export const drapeForm = (key: string, t?: SeamTuning): Form => formFromSettings(formSettings(key, t), t);

export const defaultVent = (key: string) => entryOf(key).defaultVent;

// A making-up choice for jackets without a stated length.
const JACKET_VENT: SeamFigure = {
  key: 'jacketVentLength', label: 'Vent length from hem', unit: 'in',
  value: 11, min: 4, max: 12, step: 0.25, basis: 'guessed',
  why: 'Measure optional vents up the seam from the hem. The hacking side slits use the drafted tacks instead.',
};
export const ventLength = (key: string, t?: SeamTuning) =>
  key === 'mtoc-db-overcoat' ? OVERCOAT_VENT : tuned(JACKET_VENT, t);

export function drapeGarment(key: string, t?: SeamTuning, lay: PleatLay = 'forward', choice?: Vent): DrapeGarment {
  const entry = entryOf(key);
  const vent = entry.defaultVent === undefined ? undefined : choice ?? entry.defaultVent;
  const built = entry.build(t, lay, vent);
  const { creases = {}, waist, grain = {}, canvas, pleatFolds = {}, sleeveMatch, fine } = built;
  const draftedSlits = key === 'mtoc-hacking-jacket' && vent === 'side';
  const opening = vent && vent !== 'none' && !draftedSlits ? vent : undefined;
  const plan = trueScye(buttonsOnTheCloth(opening ? openVent(built.plan, opening, ventLength(key, t), VENT_WIDTH) : built.plan));
  const folds = Object.fromEntries(Object.entries(built.folds ?? {}).map(([label, lines]) => {
    const panel = plan.panels.find(p => p.label === label);
    return [label, panel ? lines.map(line => sewnCrease(line, panel)) : lines];
  }));
  return {
    key,
    name: drapeName(key),
    family: entry.family,
    backStays: !!canvas || COAT_ENTRIES.some(c => c.key === drapeDraft(key)),
    pleated: entry.pleated === true,
    ...(vent && { vent }),
    figures: [...entry.figures.map(f => f === CPG_SHOULDER ? { ...f, value: tuned(f, t) } : f), ...(entry.family === 'skirt' || key === 'mtoc2-naval-cape' ? [] : FORM_FIGURES.filter(f => !entry.figures.some(q => q.key === f.key))), ...(opening && key !== 'mtoc-db-overcoat' ? [JACKET_VENT] : [])],
    plan: stitchCrease(plan, folds),
    creases,
    folds,
    pleatFolds,
    grain: {
      ...Object.fromEntries(Object.entries(creases).flatMap(([label, [line]]) => (line === undefined || line.length < 2 ? [] : [[label, [[line[0]!, line[line.length - 1]!]]]]))),
      ...bandGrain(plan),
      ...grain,
    },
    ...(waist === undefined ? {} : { waist }),
    ...(sleeveMatch === undefined ? {} : { sleeveMatch }),
    form: drapeForm(key, t),
    ...(entry.drafted === undefined ? {} : { drafted: entry.drafted(t) }),
    ...(entry.cropBelowTopButton === undefined ? {} : { cropBelowTopButton: entry.cropBelowTopButton }),
    ...(entry.landmarks === undefined ? {} : { landmarks: entry.landmarks(t) }),
    ...(canvas === undefined ? {} : { canvas }),
    ...(built.draftPrint && { draftPrint: built.draftPrint }),
    ...(built.waistcoatBlock && { waistcoatBlock: built.waistcoatBlock }),
    ...(built.turnUp && { turnUp: built.turnUp }),
    ...(built.pockets && { pockets: built.pockets }),
    ...(built.ironwork && { ironwork: built.ironwork }),
    ...(entry.frontButtonDiameter && { frontButtonDiameter: entry.frontButtonDiameter }),
    ...(built.buttonMarks && { buttonMarks: built.buttonMarks }),
    ...(built.facing && { facing: built.facing }),
    ...(fine === undefined ? {} : { fine }),
  };
}
