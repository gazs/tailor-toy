/**
 * MTOC Vol. I, Ch. XIV (Thickett, pp. 204–206, Diagram 48): the proportionate block
 * altered for the figure. Not a draft: the book moves points on a block already drafted,
 * *"to accord with the figure"*, and so does this file, after `draftJacket` has resolved
 * Diagram 15's table. What was built off a moved point stays where the block put it, as
 * it does on a cut pattern. `docs/sources/mtoc/variations/README.md` has the text, the
 * plate's numbers read onto Diagram 15's and the questions still open.
 *
 * Each section is one signed amount in inches, nought for the proportionate figure. The
 * book prints none (*"it is advisable to work on a low estimate"*); the tailor sets it at
 * measuring and moves it after the fitting.
 */

import type { Point } from '../../geom/types';
import { figureIn, type SeamFigure, type SeamTuning } from '../figures';
import type { JacketPoints } from './loungeJacket';

/**
 * Section A, long neck or sloping shoulders (plus) and short neck or square shoulders
 * (minus): *"Vertical lines are drawn through back and front neck points, and the extra
 * height added to accord with the figure as shown from 1 to 2 and 3 to 4. Connect 4 and
 * 5; also 2 and 6. Raise the neck back at 7 to agree with the quantity raised at 4."*
 *
 * Drafted, not moved afterwards (the tailor): the back neck point 8 and the front neck
 * point 24 are placed the amount higher or lower than Diagram 15 places them, and every
 * point drafted off them follows, the front curve to the end of the lapel (Diagram 48's
 * 1) among them. Their records in `loungeJacket.ts` add it. The shoulder ends are not
 * re-drafted off the moved neck points: *"Connect 4 and 5; also 2 and 6"*, each shoulder
 * keeping its length (`keepShoulder`).
 */
export function neckAmount(m: { readonly neck?: number }): number {
  return m.neck ?? 0;
}

/**
 * Section C, the erect figure: *"Shorten the back right across as shown at 1, 2, and 3, and
 * narrow the back scye at 4. Raise the front shoulder-seam right across, as shown at 5 and
 * 6. Crooken the shoulder by receding the neck point from 7 to 5. Widen the across chest
 * at 8, and take out a small vee in the neck and through the crease line as shown."*
 *
 * The amount shortens the back (0, 8 and 16 down) and raises the front shoulder (24 and 26
 * up), drafted in like the neck's. Everything else the book leaves at *"as shown"*, so each
 * is a figure below, a multiple of the amount, guessed. The vee is a dart (the tailor) in
 * the existing dart's placement: the chest dart at LN, opened
 * (`loungeJacketAnnotations.ts#erectVee`).
 */
export function erectAmount(m: { readonly erect?: number }): number {
  return m.erect ?? 0;
}

const AS_SHOWN = 'The book gives no amount: "as shown" on Diagram 48, Section C, an English engraving. A multiple of the erect amount, so nought moves nothing; guessed, for the tailor to set.';

export const ERECT_FIGURES: readonly SeamFigure[] = [
  { key: 'erectBackScye', label: 'Erect: back scye in at 13', value: 0.5, min: 0, max: 1.5, step: 0.05, unit: 'x', basis: 'guessed', why: `"Narrow the back scye at 4": 13 moves toward the centre back. ${AS_SHOWN}` },
  { key: 'erectRecede', label: 'Erect: neck point back', value: 0.5, min: 0, max: 1.5, step: 0.05, unit: 'x', basis: 'guessed', why: `"Crooken the shoulder by receding the neck point from 7 to 5": 24 moves back along its line to 14, shortening the front shoulder. ${AS_SHOWN}` },
  { key: 'erectChest', label: 'Erect: across chest out at 27', value: 0.5, min: 0, max: 1.5, step: 0.05, unit: 'x', basis: 'guessed', why: `"Widen the across chest at 8": 27, the front of the scye, moves out toward the arm. ${AS_SHOWN}` },
  { key: 'erectVee', label: 'Erect: neck dart width', value: 0.5, min: 0, max: 1.5, step: 0.05, unit: 'x', basis: 'guessed', why: `"Take out a small vee in the neck and through the crease line": the chest dart at LN opened, this wide at the neck. ${AS_SHOWN}` },
];

/**
 * Section B, the stooping figure: *"Raise the back from 1 to 2 and bring in point 2 ½ the
 * quantity raised to give the necessary round over the blade. Point 3 is raised and
 * advanced to agree with the position of 2. Raise point 4, and if the figure requires a
 * wider back extend down the back scye as shown. Drop the front the same amount the back
 * has been raised, and carry it forward a corresponding amount. Drop shoulder end at 7 and
 * hollow scye at 8."*
 *
 * The amount raises the back (0, 8, 16) and drops the front neck point; 0 and 8 come in
 * half of it (read: *"½ the quantity raised"*) and 24 goes forward by it (*"a corresponding
 * amount"*). The rest is a slider. The fulling and shrinking, and passing up a back already
 * cut to balance marks 9 and 10, are making-up, not drafting.
 */
export function stoopAmount(m: { readonly stoop?: number }): number {
  return m.stoop ?? 0;
}

/**
 * Section D, the short stocky figure: *"Advance the scye, say ½″, from the shoulder-seam
 * (1 to 2). Lower the back at 3 and 4, and run out to the shoulder end at 5 as set down
 * for square shoulders."* The amount is the scye's advance, the book's *"say ½″"* its
 * suggestion: 26 and the front scye down to 27 come forward by it, the shoulder narrowing,
 * the scye rejoining the block at the bottom. The back's lowering is a slider, done as
 * Section A's square shoulders on the back alone.
 */
export function stockyAmount(m: { readonly stocky?: number }): number {
  return m.stocky ?? 0;
}

const AS_SHOWN_B = 'The book gives no amount: "as shown" on Diagram 48, Section B. A multiple of the stooping amount, so nought moves nothing; guessed, for the tailor to set.';

export const STOOP_FIGURES: readonly SeamFigure[] = [
  { key: 'stoopShoulderDrop', label: 'Stoop: front shoulder end down', value: 1, min: 0, max: 1.5, step: 0.05, unit: 'x', basis: 'guessed', why: `"Drop shoulder end at 7": 26 comes down. ${AS_SHOWN_B}` },
  { key: 'stoopScyeHollow', label: 'Stoop: front scye hollowed at 27', value: 0.25, min: 0, max: 1, step: 0.05, unit: 'x', basis: 'guessed', why: `"Hollow scye at 8": 27 moves in toward the front. ${AS_SHOWN_B}` },
  { key: 'stoopBackWider', label: 'Stoop: back scye out at 13', value: 0, min: 0, max: 1, step: 0.05, unit: 'x', basis: 'guessed', why: `"If the figure requires a wider back extend down the back scye as shown": 13 moves out; nought unless the figure requires it. ${AS_SHOWN_B}` },
];

export const STOCKY_FIGURES: readonly SeamFigure[] = [
  { key: 'stockyBackLower', label: 'Stocky: back neck lowered', value: 0.5, min: 0, max: 1.5, step: 0.05, unit: 'x', basis: 'guessed', why: '"Lower the back at 3 and 4": the back neck point and the nape come down, the shoulder end staying as for square shoulders. The book gives no amount; a multiple of the stocky amount, guessed, for the tailor to set.' },
];

/**
 * Every move Ch. XIV makes to Diagram 15's points, from the four measures and the sliders,
 * in inches, drafting space (x toward the front, y up). The point records in
 * `loungeJacket.ts` add these where the point is placed, so what is built off it follows.
 */
export interface FigureMoves {
  /** Back neck point 8 and nape 0: up, and in from the centre back. */
  readonly backNeckRise: number;
  readonly backNeckIn: number;
  /** The amount the back shoulder is re-ruled by, keeping its length (`keepShoulder`). */
  readonly backShoulderAmount: number;
  /** Back shoulder end 16, up, after the shoulder is re-ruled. */
  readonly backEndRise: number;
  /** 13 out (positive) or in. */
  readonly backScyeOut: number;
  /** Front neck point 24: up, back along its line to 14, forward. */
  readonly frontNeckRise: number;
  readonly frontNeckBack: number;
  readonly frontNeckForward: number;
  /** Front shoulder end 26: up and forward, after the shoulder is re-ruled for the neck. */
  readonly frontEndRise: number;
  readonly frontEndForward: number;
  /** 27, the front of the scye: forward (positive) or out toward the arm. */
  readonly scyeFrontForward: number;
}

export function figureMoves(m: { readonly neck?: number; readonly erect?: number; readonly stoop?: number; readonly stocky?: number }, t?: SeamTuning): FigureMoves {
  const f = (key: string): number => figureIn([...ERECT_FIGURES, ...STOOP_FIGURES, ...STOCKY_FIGURES], key, t);
  const n = neckAmount(m), e = erectAmount(m), s = stoopAmount(m), k = stockyAmount(m);
  const stockyBack = f('stockyBackLower') * k;
  return {
    backNeckRise: n - e + s - stockyBack,
    backNeckIn: s / 2,
    backShoulderAmount: n - stockyBack,
    backEndRise: s - e,
    backScyeOut: f('stoopBackWider') * s - f('erectBackScye') * e,
    frontNeckRise: n + e - s,
    frontNeckBack: f('erectRecede') * e,
    frontNeckForward: s,
    frontEndRise: e - f('stoopShoulderDrop') * s,
    frontEndForward: k,
    scyeFrontForward: f('stoopScyeHollow') * s + k - f('erectChest') * e,
  };
}

/** Every slider Ch. XIV adds. */
export const FIGURE_VARIATION_FIGURES: readonly SeamFigure[] = [...ERECT_FIGURES, ...STOOP_FIGURES, ...STOCKY_FIGURES];

/**
 * A shoulder end once its neck point is raised or lowered: on the line from the moved neck
 * point to where the block puts the end, at the block's shoulder length (the tailor). A
 * raised neck point lengthens that line, so the end comes in toward the neck; a lowered
 * one shortens it, so the end goes out. Both shoulders keep their length, so the back keeps
 * what it has over the front.
 */
export function keepShoulder(neck: Point, blockEnd: Point, amount: number): Point {
  if (amount === 0) return blockEnd;
  const blockNeck = { x: neck.x, y: neck.y - amount };
  const length = Math.hypot(blockEnd.x - blockNeck.x, blockEnd.y - blockNeck.y);
  const dx = blockEnd.x - neck.x, dy = blockEnd.y - neck.y;
  const k = length / Math.hypot(dx, dy);
  return { x: neck.x + dx * k, y: neck.y + dy * k };
}

/**
 * Diagram 48's 7, the centre back at the neck, raised *"to agree with the quantity raised
 * at 4"*. Diagram 15's 0 is that point and also the origin every construction line is set
 * out from, so it cannot be drafted higher without moving the whole back: it is moved
 * once the block is drafted, and only the back neck and the top of the centre back seam,
 * which are drawn from it, follow.
 */
/** The nape 0, moved once the block is drafted: up by `rise`, in from the centre back by `inward`. */
export function alterNeck(p: JacketPoints, rise: number, inward = 0): JacketPoints {
  if ((rise === 0 && inward === 0) || p['0'] === undefined) return p;
  return { ...p, '0': { x: p['0'].x + inward, y: p['0'].y + rise } };
}
