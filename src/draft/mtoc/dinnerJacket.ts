/**
 * The S.B. Dinner Jacket — MTOC Vol. I, Diagram 21, pp. 113–115 — as a table of points
 * **derived from the lounge jacket's**.
 *
 * ---------------------------------------------------------------------------
 * THE BOOK SAYS IT IS A VARIATION, SO THE CODE IS ONE
 * ---------------------------------------------------------------------------
 * p. 113 opens: *"The basis of construction for this garment is similar to that adopted
 * for the lounge. Full details of the draft shown here will be given, added to which will
 * be the slight differences made in the design."* And p. 115 closes: *"All the contours
 * indicated by dash lines are those of the standard Lounge Draft (button-three style). It
 * will be seen how the lounge block pattern can be used for production of the Dinner
 * Jacket."*
 *
 * So this table is `JACKET_POINTS` with the differences swapped in, as the reefer's and
 * the hacking's are; `variantDefs` in `engine.ts` is those two sentences as code. **A
 * point the page does not move keeps the lounge's record, wording and all** — the page
 * reprints the whole draft in its own words, and carrying its rewording of an unchanged
 * instruction would make two records of one reading, which is `docs/mistakes.md` §17.
 * The page is transcribed whole in `docs/sources/mtoc/dinner-jacket/README.md`.
 *
 * That has one visible cost and it is worth knowing before reading the table: **two
 * carried records mention 25**, which this draft drops — 16's reading and 27's `book:`
 * line, *"26 from 25 is ½″; 27 from 21 is 1″."* Those are the lounge's own words about the
 * lounge's own construction, and they are what actually places 27 here, because all this
 * page says of it is *"27 is the same."* Replacing them with that sentence would leave a
 * point with no figure behind it, which is worse.
 *
 * **What the model is** (p. 113): *"Dinner jackets are cut full in the chest region,
 * moderately close-fitting in the waist, and fairly 'snug' at the hips. The most usual
 * side-pocket style is the jetted; and the welted outside breast pocket is generally
 * featured. The fronts fasten with a link button; cuffs have three or four buttons."*
 *
 * The differences from the lounge, all of them:
 *
 * | | lounge | dinner |
 * | --- | --- | --- |
 * | full length | 29″ | **29½″** (measures, not code) |
 * | 23 from 21 | ⅙ working + ½ | **⅙ working + 1** — *"an increase on the amount quoted for the Lounge"*, a straighter cut |
 * | 26 | the ¼″-less length measured to **25**, then ½″ off the guide | **measured to 26 itself**; the guide and the ½″ unchanged, and 25 is neither named nor drawn |
 * | the forepart's scye end | ⅜″ below the step | **¼″ below the step** |
 * | 40 from 24 | ⅙ working **less ¾** | **⅙ working plus ½** |
 * | the gorge's far end | H, ½″ **behind** 40, carrying the square that guides the gorge | **L, ⅙ working + 1 in front of 40** — the notch itself, and there is no square |
 * | 41 | 1½″ out, 3″ below the chest line | **1″ out, ¾″ above the waist line** — a link button at the waist |
 * | the lapel | 4″ wide at the top, notched | **4½″ at the position of L**, peaked |
 * | the gorge dart | *"not opened—seamed only"* | *"Take out a ¼″ dart at the gorge"* |
 * | the front dart's top | the top button's height | **2⅛″ below the chest line** — this front's only button is at the waist, so the lounge's rule cannot carry |
 * | — | — | **W**, an optional higher end for the under-arm dart, and **P**, where that dart is cut through to the hem if the extending version is adopted |
 *
 * Everything else — the whole back, the scye, the shoulders' construction, the waist
 * arithmetic at 32, E and 33, 34 and both side seams, the pocket, the balance mark — has
 * one record, in `loungeJacket.ts`, and the page says so point by point: *"located as
 * before"*, *"27 is the same"*, *"as described earlier"*, *"as in the Lounge Draft"*,
 * *"as before"*.
 *
 * ---------------------------------------------------------------------------
 * THE ONE MISPRINT, AT 22
 * ---------------------------------------------------------------------------
 * p. 113 prints *"22 from 1 is **¼** chest measure plus 2¾″"* and the glyph is not in
 * doubt — at 16× it is a 4 with its triangular counter, beside ½s in the same column
 * whose 2s have flat feet. It is a **misprint for a half**, and it is resolved as one:
 *
 * - ¼ chest + 2¾ is 11¾″, and 21 — the front of scye — is already 12¾″ from 1 on this
 *   draft's own arithmetic. The centre line would fall behind the armhole.
 * - the plate draws 1→22 at **20.91″** against 20.75 constructed — measured through a
 *   frame refitted over only the 29 landmarks no reading of this instruction can move, so
 *   it is not `docs/mistakes.md` §21 by the back door.
 * - the lounge prints ½ chest measure plus 2¾ for the identical point.
 *
 * 22's record below carries the quarter verbatim and its `reading` carries the argument.
 * The source README notes the second witness: L lands **on** the centre line at this
 * size, which it could not do if 22 were nine inches nearer the back.
 *
 * ---------------------------------------------------------------------------
 * DIAGRAM 21 AND ITS FRAME
 * ---------------------------------------------------------------------------
 * A landmark fit over 39 dots gives **86.34 px/in across and 86.04 down**, axes square to
 * within half a degree, residuals 0.167in mean and 0.469in worst — looser than the three
 * plates before it because every dot here was read as an ink centroid rather than picked
 * by hand, and a centroid on a construction line is dragged along it. **Inside ~0.2in is
 * agreement on this page; past ~0.5in is a finding.**
 *
 * One finding, and it colours every reading taken low on the plate: the drawn bottom line
 * sits **0.34in high** relative to the waist — the engraving is drawn to about a 29″ full
 * length where the page prints 29½″. The text wins on the figure, so this draft takes
 * 29½; `FR` and `RD` are measured against the **drawn** 31 and 35 rather than through the
 * frame, and say so.
 */

import type { Point, Segment } from '../../geom/types';
import { deriveJacket, type JacketDerived, type JacketMeasures } from '../jacketMeasures';
import { at, down, normalTo, rayMeetsLine, right } from '../bookGeometry';
import { resolvePoints, variantDefs } from '../engine';
import { figureIn, type SeamFigure, type SeamTuning } from '../figures';
import { lapelEdgeBelly } from '../lapel';
import { mouthOnEdge } from '../pieces';
import { DINNER_JACKET_FIGURES } from './dinnerJacketSeams';
import { JACKET_POINTS, STEP, type JacketPointId } from './loungeJacket';
import type { DraftCtx as GenericDraftCtx, DraftPoints as GenericDraftPoints, PointDef as GenericPointDef } from '../engine';

/**
 * The lounge's ids, less four this draft does not have, plus three of its own.
 *
 * - **25** is dropped because this page measures the shoulder to 26 itself and neither
 *   names nor draws 25;
 * - **H** is dropped with the square that guides the lounge's gorge — this page places
 *   the gorge's far end outright, at L;
 * - **LN**, the lounge's notch, becomes **L**, which the book names;
 * - **FW**, the lounge's front edge at the waist, is 41 here: this front's button *is* at
 *   the waist and the book gives its distance out, so FW would be 41 twice over.
 *
 * Added: **L**, the gorge's end and the foot of the lapel; **W**, the higher end the book
 * offers the under-arm dart; **P**, where that dart is cut through to the bottom edge if
 * the extending version is adopted.
 *
 * Every other id keeps its name, which is what lets the shared seam recipes in
 * `loungeJacketSeams.ts` draw this draft unchanged.
 */
export type DinnerPointId = Exclude<JacketPointId, '25' | 'H' | 'LN' | 'NP' | 'FW'> | 'L' | 'W' | 'P';

export type DraftCtx = GenericDraftCtx<DinnerPointId, JacketMeasures, JacketDerived>;
export type PointDef = GenericPointDef<DinnerPointId, JacketMeasures, JacketDerived>;
export type DinnerPoints = GenericDraftPoints<DinnerPointId>;

/** The book's own worked example, p. 113 — the lounge's measures with half an inch more length. */
export const DINNER_EXAMPLE_MEASURES: JacketMeasures = {
  naturalWaist: 16.5,
  fullLength: 29.5,
  xBack: 7.75,
  toElbow: 21,
  toCuff: 32,
  chest: 36,
  waist: 32,
  seat: 38.5,
};

// -- figures the book states -------------------------------------------------

/**
 * *"Shape the scye round to ¼″ below the 'step' at 18, as shown."*
 *
 * The lounge's same instruction reads ⅜″, and the eighth of an inch is the whole of the
 * difference: the back's scye still ends at 17 and the forepart's still ends lower down
 * the shared side-seam line, and the gap between them is still the ease *"eased-in to the
 * forepart"* over the run to the balance mark. This draft eases an eighth less.
 */
export const FORE_SCYE_BELOW_STEP = 0.25;

/** *"Take out a ¼″ dart at the gorge."* Where the lounge's is *"not opened—seamed only"* and the reefer's is opened ¼. */
export const GORGE_DART = 0.25;

/** *"41 is 1″ out from the centre line and is ¾″ above the waist line."* The link button, and the crease line's foot. */
const LINK_BUTTON_OUT = 1;
const LINK_BUTTON_ABOVE_WAIST = 0.75;

/**
 * *"The width of the former at the position of L is 4½″; this may be varied according to
 * taste."*
 *
 * Not made a construction, deliberately: the lapel is the front edge folded back, so its
 * width is a **consequence** of where the peak stands, exactly as on the lounge (whose own
 * 4″ the draft table prints three ways because the sentence can be read three ways). This
 * draft places the peak from the plate and prints the width the construction gives.
 *
 * Kept as a constant so the table can print the book's figure beside the drafted one.
 */
export const STATED_LAPEL_WIDTH = 4.5;

// -- figures the plate settles, because the text does not ---------------------

/**
 * How far below 20 the **optional** higher end of the under-arm dart sits: **1⅜″**.
 *
 * p. 115's closing note: *"The under-arm dart may be terminated at W, if a fuller effect
 * is wanted at the front scye."* The book names W and gives no figure; the plate draws it
 * on 20's own vertical, 1.354″ below 20.
 *
 * It is a point and not a switch. This draft runs the dart from 20, as the lounge does
 * and as *"as described earlier"* asks; W is drafted and labelled so the tailor can see
 * where the alternative lands, and the choice is in the module's `open` list.
 */
export const DART_ALT_BELOW_20 = 1.375;

/**
 * Where the **front dart's upper point** sits: **2⅛″ below the chest line**.
 *
 * The lounge's rule cannot carry and it is worth being exact about why. There, the dart's
 * top is *"at about the height of the top button"* — the tailor's sentence — and its 41 is
 * three inches below the chest line. **This front's only button is at the waist**, half an
 * inch above the dart's own suppression at 39, so the same rule would draw a dart half an
 * inch long above its widest point and three and a quarter below it. Neither the height
 * nor the rule survives; only the plate is left, and it draws the dart closed between
 * y = 1435 and 1450 px, which is 2.11″ below the chest line.
 *
 * Taken as 2⅛, plate-only, flagged. The *foot* is unchanged: both darts still die on the
 * pocket mouth, which is the lounge's construction and this page's *"as described
 * earlier"*.
 */
export const FRONT_DART_TOP_BELOW_CHEST = 2.125;

/**
 * The **jets**, both together: *"The most usual side-pocket style is the jetted."*
 *
 * The one style difference this page states outright against the lounge, whose plate
 * draws a flap. The depth is the tailor's — *"for a welt, they are normally 1/4 thick
 * each"* — and Diagram 21 draws it the same way Diagram 16 does, a narrow rectangle with
 * the mouth down its middle, measuring 0.44in deep at three stations across it. The
 * mouth itself is the lounge's, and this plate draws 6.66in of it against the 6½ taken.
 *
 * The welted breast pocket the same paragraph calls general is not drawn here, exactly as
 * on the reefer: the plate does not draw it and no figure places it.
 */
export const JETS = 0.5;

/**
 * The **lapel peak**, as an offset from 24 — style, measured off the plate at 5.79″ in
 * front of 24 and 0.90″ below it.
 *
 * A dinner jacket's lapel peaks rather than notches, and this is the whole of that
 * difference: the gorge still ends at L, but the lapel's top edge runs from L **upward**
 * to a point standing nearly level with the neck point, where the lounge's runs downward
 * to a notch 2.65″ below it. Style, as the book says: *"this may be varied according to
 * taste."*
 */
export const DINNER_LAPEL_FIGURES: readonly SeamFigure[] = [
  {
    key: 'peakRun',
    label: 'the peak, in front of 24',
    value: 5.79,
    min: 3,
    max: 8,
    step: 0.05,
    unit: 'in',
    basis: 'read',
    why: 'Measured off the plate. The gorge still ends at L, which the book DOES place ("1/6 working scale plus 1in" from 40); what is style is where the lapel\'s top edge goes from there',
  },
  {
    key: 'peakDrop',
    label: 'the peak, below 24',
    value: 0.9,
    min: 0,
    max: 3,
    step: 0.05,
    unit: 'in',
    basis: 'read',
    why: 'Measured off the plate. Nearly level with the neck point and ABOVE L, which is the whole of what makes this lapel peaked — "this may be varied according to taste"',
  },
];

/**
 * Where the cutaway's **round begins**: on the bottom line, **1.4″ behind the centre
 * line**, which is where the drawn front edge crosses it.
 *
 * Measured against the **drawn** 31 rather than through the frame, because the engraving
 * is drawn to a shorter coat than the page prints (see this file's header) and everything
 * read low on the plate carries that third of an inch. Against the drawn 31 the edge
 * crosses 1.40″ behind the centre line and within a twentieth of an inch of the line
 * itself, so the bottom line is taken as the knot's height rather than a second figure.
 *
 * It exists for the reason the lounge's `FR` does: the cutaway turns about 85° between the
 * button and the hem, which a single clothoid can barely carry and would spend all in one
 * place. Put here it splits into a 30° sweep and a 51° round, which is what the drawing
 * does — the edge is still leaning only 22° two inches above the hem and is round by the
 * time it reaches it.
 */
const ROUND_BEGINS_IN = 1.4;

/**
 * Where the front edge **leaves the hem**: 2.55″ back of 35 along the hem line.
 *
 * Measured against the drawn 35, for the reason above: the drawn round meets the drawn hem
 * 2.55″ behind it. The lounge's own RD, arrived at by tracing *that* draft's engraving,
 * lands 2.75″ back of its 35 — two plates in one chapter agreeing about the corner, which
 * is worth more than either alone.
 *
 * Like the lounge's, it settles what 35 is: a construction corner the round cuts away,
 * well in front of the finished edge.
 */
const CUTAWAY_BACK_OF_35 = 2.55;

// -- the table ---------------------------------------------------------------

export const DINNER_POINTS: readonly PointDef[] = variantDefs<
  DinnerPointId,
  JacketPointId,
  JacketMeasures,
  JacketDerived
>(
  JACKET_POINTS,
  {
    // NP is the single-breasted NOTCH, 1⅝in back along the gorge from the lapel point.
    // This lapel is PEAKED — its top edge runs up from L to the peak and there is no notch
    // to place — so the rule does not reach it. See `lapel.ts#NOTCH_FROM_LAPEL_EDGE`.
    drop: ['25', 'H', 'LN', 'NP', 'FW'],

    insertAfter: {
      // W hangs off 20 alone, and the book raises it in its closing note.
      '20': [
        {
          id: 'W',
          part: 'forepart',
          book: 'The under-arm dart may be terminated at W, if a fuller effect is wanted at the front scye.',
          reading:
            'An **alternative upper end** for the under-arm dart, on 20\'s own vertical — 1⅜in below 20, which is the plate\'s figure and not the book\'s (it names W and gives no distance). Drawn 1.354in below 20. This draft still runs the dart from 20, as *"as described earlier"* asks; W is drafted so the alternative can be seen, and which of the two the tailor wants is in the module\'s open list. Ending the dart here rather than at 20 leaves the cloth over the front of the scye fuller, which is what the sentence is for.',
          resolve: (c) => down(c.p('20'), DART_ALT_BELOW_20),
        },
      ],
      // L is measured from 40 and carries the gorge's end.
      '40': [
        {
          id: 'L',
          part: 'forepart',
          book: 'L from 40 is ⅙ working scale plus 1". Shape the gorge, as indicated. … The width of the former at the position of L is 4½"; this may be varied according to taste.',
          reading:
            'The **end of the gorge** and the foot of the lapel — 4in **in front** of 40, level with it, so 4in in front of 23\'s vertical and 3½in below 24. **Working** scale. Direction and level from the plate, which draws L 4.067in in front of 40 at the same height. It replaces the lounge\'s LN: this page places the gorge\'s far end outright instead of guiding it with a square at H, and there is no H here. On the book\'s own 36in chest L lands **on the centre line** — 23 + (⅙ working + 1) = 16¾ + 4 = 20¾ = 22 — which is a coincidence of this size (at a 44in chest the two are 0.8in apart) but is a second witness that 22 is where ½ chest + 2¾ puts it. Drawn within 3px of the centre line.',
          resolve: (c) => right(c.p('40'), c.d.workingScale / 6 + 1),
        },
      ],
      // P needs the hem line, so it follows 35.
      '35': [
        {
          id: 'P',
          part: 'forepart',
          book: 'The under-arm dart is cut through from 20 to P (see also on the main diagram).',
          reading:
            'Where 20\'s vertical meets the **bottom edge** — the sloping hem line F→35, not the level bottom line, for the same reason M is read that way. P is Section A\'s: the foot of the cut that turns the ordinary under-arm dart into the *extending* one. This draft does not make that manipulation (see the module\'s open list); P is drafted because the book names it, the plate draws it, and the manipulation needs it. The plate puts P within 0.03in of this construction.',
          resolve: (c) => rayMeetsLine(at(c.p('20').x, c.p('4').y), { x: 0, y: -1 }, c.p('F'), c.p('35')),
        },
      ],
    },

    replace: [
      {
        id: 'LB',
        part: 'forepart',
        book: 'Shape the lapel and front edge, as shown.',
        reading:
          '**This repo\'s id, not the book\'s: the lapel edge\'s BELLY**, the fullest point of the round — the lounge\'s point with this draft\'s own round in it (`lapelEdgeRound`, the tailor\'s 1.06in off the LP→41 chord). How far down the roll it sits is shared with the other three: `lapel.ts#LAPEL_EDGE_FIGURES`.',
        resolve: (c) =>
          lapelEdgeBelly(c.p('LP'), c.p('41'), c.p('30'), figureIn(DINNER_JACKET_FIGURES, 'lapelEdgeRound', c.t), c.t),
      },
      {
        id: '22',
        part: 'forepart',
        book: '22 from 1 is ¼ chest measure plus 2¾".',
        reading:
          'The **centre line** — the front closure — on the chest line, 20¾in from 1. **The quarter is a misprint and is read as a half.** The glyph is not in doubt (a 4 with its triangular counter, at 16× in both scans), but ¼ chest + 2¾ is 11¾in and 21, the front of scye, is already 12¾in from 1 on this draft\'s own arithmetic — the centre line would fall behind the armhole. The plate draws 1→22 at 20.91in through a frame refitted without this point, and the lounge prints *"½ chest measure plus 2¾″"* for the identical point. Note that the instruction names the body **measure** and neither scale, as the lounge\'s does; at 36in all three read 18in, and the 2¾in is the whole of the coat\'s chest ease on the half.',
        resolve: (c) => right(c.p('1'), c.m.chest / 2 + 2.75),
      },
      {
        id: '23',
        part: 'forepart',
        book: '23 from 21 is ⅙ working scale plus 1". This represents an increase on the amount quoted for the Lounge, as will be seen by comparison with the dot-dash line behind point 23.',
        reading:
          'On the chest line, 4in in front of 21 — the neck width at the front, **half an inch wider than the lounge\'s** ⅙ working + ½, and the book says so in the next sentence and draws the lounge\'s own position as a dot-dash line behind it. **Working** scale. The plate draws 21→23 at 4.09in. 24 is squared up from here, the front dart points at here, and 40 and L hang below here — so the half inch carries the whole front of the coat forward, which is what p. 113 means by *"a slightly more forward neck-point — in short, a \'straighter\' cut."*',
        resolve: (c) => right(c.p('21'), c.d.workingScale / 6 + 1),
      },
      {
        id: '26',
        part: 'forepart',
        book: 'Measure the back shoulder-seam from 8 to 16 and make the distance from 24 to 26 the same, less ¼". The slope of the shoulder is established in exactly the same manner as described in the Lounge Draft. The guide line has not been introduced here so that the Dinner Jacket outline may be seen more clearly.',
        reading:
          'The **forepart shoulder point**. The slope is the lounge\'s construction unchanged — the guide line 24→14, and ½in off it square, on the side the body lies — but the **length is applied to 26 itself**, where the lounge applies it to 25, its foot on the guide. So 26 is where the ½in offset line reaches that length: √((L−¼)² − ½²) along the guide, not (L−¼) along it. Worth 0.04in at this size, and it is the sentence rather than the size that decides it. 25 is dropped, because this page neither names nor draws it. The drawn 26 sits 0.70in from this construction, forward and high — the engraver\'s own 8 is 0.26in above the top line where the book says ¾, and his 16 is 0.23in short across, so his drawn back shoulder chord measures 5.83in against the construction\'s 6.04. Diagram 15 does the same thing in the same place (24→25 drafted 5.79in, drawn 5.28in).',
        resolve: (c) => {
          const dx = c.p('14').x - c.p('24').x;
          const dy = c.p('14').y - c.p('24').y;
          const len = Math.hypot(dx, dy);
          const u = { x: dx / len, y: dy / len };
          const n = normalTo(c.p('24'), c.p('14'), c.p('24'), c.p('20'));
          const want = Math.hypot(c.p('16').x - c.p('8').x, c.p('16').y - c.p('8').y) - 0.25;
          const along = Math.sqrt(Math.max(want * want - 0.25, 0));
          return at(c.p('24').x + u.x * along + n.x * 0.5, c.p('24').y + u.y * along + n.y * 0.5);
        },
      },
      {
        id: 'SE',
        part: 'forepart',
        book: 'Shape the scye round to ¼" below the "step" at 18, as shown.',
        reading:
          'Where the **forepart\'s scye ends**, ¼in below 18 and a step out in front of it — the lounge\'s ⅜in, an eighth shallower. The two steps are still mirror images of one act: both pieces\' side-seam edges are drawn flush, the stitching runs ¼in inside each of them, and each scye has to end on its own piece\'s stitching or a quarter inch of armhole disappears into the seam. What the eighth changes is the **ease**: the back\'s scye ends that much higher up the shared line than the forepart\'s, and *"the extra length on the back … is eased-in to the forepart"* over the run to the balance mark. This draft eases ¼in where the lounge eases ⅜.',
        resolve: (c) => at(c.p('18').x + STEP, c.p('18').y - FORE_SCYE_BELOW_STEP),
      },
      {
        id: '34',
        part: 'forepart',
        book: '34 may be located as in the Lounge (see the dash outline at that part). … If this kind of dart is not used, the location of 34 will be effected exactly as in the Lounge Draft; and the remainder of the forepart will be drafted as shown.',
        reading:
          '**Toward the back** of 19 on the seat line by the difference between the half chest and the half seat — the lounge\'s own instruction, which this page names rather than restates. So the two side seams cross between the waist and the seat here as they do there. The page offers one alternative and it is a *contour*, not a location: *"If the extending under-arm dart is adopted and it is not desired to make the hip section close, the contour of the forepart side-seam should be made as the solid outline from 33 to 34 and F."* This draft is the ordinary one — it takes the ordinary darts, so it takes the Lounge\'s dash contour with them. See the module\'s open list.',
        resolve: (c) => at(c.p('19').x - (c.m.seat / 2 - c.m.chest / 2), c.p('19').y),
      },
      {
        id: '40',
        part: 'forepart',
        book: '40 from 24 is ⅙ working scale plus ½".',
        reading:
          'Down 23\'s vertical from 24 — 3½in on the book\'s figures, where the lounge takes ⅙ working scale **less ¾**, an inch and a quarter higher. **Working** scale. Drawn 3.68in below 24 on the same vertical, which is what settles the addend: at ⅙ working + ¼ the span would be 3¼in against that 3.68, past this plate\'s worst residual and on the wrong side of it. A construction point, as the lounge\'s is — the difference is that it now carries L rather than H, so the gorge is stepped **forward** from it instead of back.',
        resolve: (c) => down(c.p('24'), c.d.workingScale / 6 + 0.5),
      },
      {
        id: '41',
        part: 'forepart',
        book: '41 is 1" out from the centre line and is ¾" above the waist line. Shape the lapel and front edge as shown.',
        reading:
          'The **link button**, and the foot of the crease line. Out from the centre line and **up** from the waist line, both stated — where the lounge\'s 41 is 1½in out and 3in *below the chest line*. That is the whole of what makes this a dinner-jacket front: *"The fronts fasten with a link button"*, one button at the waist, so the lapel rolls the length of the chest to it and the front cuts away below it. The plate draws 41 1.20in out and 0.65in above the waist line — this plate\'s loosest pair of readings against a stated figure, and the text wins as always.',
        resolve: (c) => at(c.p('22').x + LINK_BUTTON_OUT, c.p('2').y + LINK_BUTTON_ABOVE_WAIST),
      },
      {
        id: 'LP',
        part: 'forepart',
        book: 'Shape the lapel and front edge as shown. The width of the former at the position of L is 4½"; this may be varied according to taste.',
        reading:
          '**This repo\'s id, not the book\'s: the lapel PEAK**, where the lapel\'s top edge reaches the front edge and the front edge begins. Style, measured off the plate at 5.79in in front of 24 and 0.90in below it — which is what makes this lapel *peaked* rather than notched: it stands nearly level with the neck point, where the lounge\'s notch is 2.65in below it. The book\'s own check on the style is the width at L, and it is a consequence rather than an input; the draft table prints what this construction gives, measured the three ways that sentence can be read.',
        resolve: (c) => at(c.p('24').x + figureIn(DINNER_LAPEL_FIGURES, 'peakRun', c.t), c.p('24').y - figureIn(DINNER_LAPEL_FIGURES, 'peakDrop', c.t)),
      },
      {
        id: 'FR',
        part: 'forepart',
        book: 'Shape the lapel and front edge as shown.',
        reading:
          '**This repo\'s id, not the book\'s:** where the front edge stops sweeping and starts rounding into the hem — **where it crosses the bottom line**, 1.4in behind the centre line. Style, and a drawing knot rather than a construction point; see `ROUND_BEGINS_IN`. Measured against the **drawn** 31 rather than through the plate\'s frame, because the engraving is drawn to a shorter coat than the page prints.',
        resolve: (c) => at(c.p('22').x - ROUND_BEGINS_IN, c.p('4').y),
      },
      {
        id: 'RD',
        part: 'forepart',
        book: 'Shape the lapel and front edge as shown. 35 from 31 is 1"; connect to F.',
        reading:
          '**This repo\'s id, not the book\'s:** where the front edge leaves the hem — on the book\'s own hem line F→35, `CUTAWAY_BACK_OF_35` behind 35. Measured against the drawn 35, which puts the drawn round\'s foot 2.55in behind it; the lounge\'s own RD, traced off Diagram 15, lands 2.75in behind its 35. It also settles what 35 is here, as it does there: a construction corner the round cuts away, well in front of the finished edge.',
        resolve: (c) =>
          rayMeetsLine(at(c.p('35').x - CUTAWAY_BACK_OF_35, c.p('4').y), { x: 0, y: -1 }, c.p('F'), c.p('35')),
      },
    ],
  },
  'DINNER_POINTS',
);

export interface DraftedDinner {
  readonly points: DinnerPoints;
  readonly d: JacketDerived;
}

export function draftDinner(m: JacketMeasures = DINNER_EXAMPLE_MEASURES, t?: SeamTuning): DraftedDinner {
  const d = deriveJacket(m);
  return { points: resolvePoints(DINNER_POINTS, m, d, 'draftDinner', t), d };
}

// -- constructions the seams, pieces and annotations share --------------------

/**
 * The **crease line**, N → 41 — the roll of a one-button front.
 *
 * The book neither draws it on this page nor names N here; both are the lounge's, carried
 * because *"the basis of construction … is similar"* and because the plate labels N beside
 * 24 and draws the line down to 41. What is this draft's own is its length: it rolls to a
 * button at the waist, thirteen inches of roll against the lounge's five.
 */
export function creaseLine(p: DinnerPoints): { head: Point; foot: Point } {
  return { head: p['N'], foot: p['41'] };
}

/**
 * The **gorge dart** — *"Take out a ¼″ dart at the gorge."*
 *
 * The lounge takes the same dart *"not opened—seamed only"* and draws it as a single line;
 * the reefer opens it ¼in and caps itself there. This page states the quarter outright and
 * does not say whether it is opened, so it is drawn as the reefer's is: a wedge whose
 * mouth is `GORGE_DART` wide.
 *
 * **The mouth sits ON THE GORGE and not on the 24→L chord.** The gorge is hollowed away
 * from that chord, so a mouth laid on the chord stands off the cloth — the tailor: *"the
 * neck dart is floating outside of the jacket forepart"*. `pieces.ts#mouthOnEdge` puts
 * both corners on the drawn seam, which is where Diagram 21 draws them.
 *
 * Where along the gorge and how long are the plate's — the drawn wedge's mouth sits about
 * 0.6 of the way along and runs about 3in down into the forepart, which is also the
 * reefer's figure on the reefer's plate. Flagged in the module's open list.
 */
export function gorgeDart(p: DinnerPoints, gorgeRun: { start: Point; segments: readonly Segment[] }): {
  mouthA: Point;
  mouthB: Point;
  tip: Point;
} {
  const [mouthA, mouthB] = mouthOnEdge(gorgeRun, GORGE_DART_ALONG, GORGE_DART);
  const centre = at((mouthA.x + mouthB.x) / 2, (mouthA.y + mouthB.y) / 2);
  return { mouthA, mouthB, tip: at(centre.x - GORGE_DART_LEAN, centre.y - GORGE_DART_LENGTH) };
}

/** How far along the gorge the dart's mouth is centred, how long it runs and how far it leans. */
const GORGE_DART_ALONG = 0.6;
const GORGE_DART_LENGTH = 3;
const GORGE_DART_LEAN = 0.75;

/**
 * The lapel's width, the three ways the book's sentence can be read — printed rather than
 * asserted, exactly as the lounge's is.
 *
 * *"The width of the former at the position of L is 4½″."* `atL` holds the tape level at
 * L's own height; `squareToCrease` holds it square to the crease line there, which is how
 * a lapel is usually measured; `atThePeak` holds it level at the peak's height, which is
 * the one that comes out at the book's own figure on the engraving (4.45in).
 *
 * The front edge is taken as the LP→41 chord rather than the drawn bow, because the bow is
 * a making-up round that the finished lapel does not carry — see `FRONT_EDGE_ROUND` in
 * `dinnerJacketSeams.ts`.
 */
export function lapelWidths(p: DinnerPoints): { atL: number; squareToCrease: number; atThePeak: number } {
  const { head, foot } = creaseLine(p);
  const creaseAt = (y: number): number => head.x + ((foot.x - head.x) * (y - head.y)) / (foot.y - head.y);
  const edgeAt = (y: number): number => p['LP'].x + ((p['41'].x - p['LP'].x) * (y - p['LP'].y)) / (p['41'].y - p['LP'].y);
  const atL = edgeAt(p['L'].y) - creaseAt(p['L'].y);
  const run = { x: foot.x - head.x, y: foot.y - head.y };
  return {
    atL,
    squareToCrease: (atL * Math.abs(run.y)) / Math.hypot(run.x, run.y),
    atThePeak: p['LP'].x - creaseAt(p['LP'].y),
  };
}
