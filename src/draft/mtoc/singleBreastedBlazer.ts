/**
 * The Single-Breasted Blazer — MTOC Vol. I, Diagram 20, pp. 110–112 — as a table of
 * points **derived from the lounge jacket's**.
 *
 * ---------------------------------------------------------------------------
 * WHAT THE MODEL IS
 * ---------------------------------------------------------------------------
 * p. 110: *"The blazer is worn by members of various sports clubs… In general character
 * this type of jacket is easy and ample. In earlier days it was cut almost
 * straight-hanging, but most examples seen at the present time have a certain amount of
 * shape infused into them… The present model has patch pockets, without flaps, and is
 * made to button three."*
 *
 * So it is the lounge with the waist left easier, a patch pocket instead of a flap, no
 * front dart, and — because a blazer is cut from a boldly striped cloth — a **whole
 * back**, or at least a centre back seam marked straight down the construction line
 * rather than hollowed.
 *
 * ---------------------------------------------------------------------------
 * THE PLATE IS DRAWN ON THE LOUNGE'S BODY, AND THAT IS THE FINDING
 * ---------------------------------------------------------------------------
 * p. 110 prints a **38in chest and a 30in full length**; Diagram 20 is drawn to the
 * lounge jacket's **36in and 29in**. Proved from the engraving's own construction grid
 * before anything was read off it — six horizontals fitted to 100.04 px/in with 0 at
 * (456.7, 643.5) land within 0.06in of the lounge's heights (2¼, 4½, 9, 16¾, 24¾, 29½),
 * where this page's own measures put the bottom line an inch lower and the chest line a
 * third of an inch higher. Horizontally the same: 1→22 is drawn 20.62in against the
 * lounge's 20.75 and this page's 21.75, and 11→20 is 4.58 against 4.5 and 4.75.
 *
 * **The front, the pocket and 41 are this draft's own**, and they land: 41 drawn 1.72in
 * out and 2.03in below the chest line against a stated 1½ and 2¼; the front edge drawn
 * 1.91in in front of 30 at the waist against a stated 1¾; the patch's mouth drawn 9.91in
 * up from M against the 10in this page's *"bottom of pocket about 2in above M"* plus an
 * 8in patch. **Three body points are drawn at Diagram 15's figures and not at this
 * page's** — 7, 23 and 40 — which is what the engraver reused.
 *
 * The text wins on figures, so this draft is built at the measures p. 110 prints and the
 * plate is evidence for directions, shapes and the front. `docs/sources/mtoc/
 * single-breasted-blazer/README.md` has the whole table; the module's `open` list says
 * it again where the tailor will see it.
 *
 * ---------------------------------------------------------------------------
 * THE DIFFERENCES FROM THE LOUNGE, ALL OF THEM
 * ---------------------------------------------------------------------------
 * | | lounge | blazer |
 * | --- | --- | --- |
 * | measures | 36in chest, 29in length | **38in, 30in** — 19in chest scale, 18⅔in working (printed 18¾) |
 * | 7 from 0 | ⅙ working + ¼ | **⅙ working**, the quarter dropped |
 * | the back seam | hollowed, 0–1–5–6 | **straight, 0 to 4**, for a striped cloth |
 * | the shoulder guide | 16 to midway 7–8 | **16 to 8** |
 * | 23 from 21 | ⅙ working + ½ | **⅙ working + ¾** |
 * | the under-arm dart | E→30, capped at ¾ | **½in flat**, and no front dart at all |
 * | 40 from 24 | ⅙ working less ¾ | **⅙ working less ¼** |
 * | 41 | 1½ out, 3 below the chest | 1½ out, **2¼ below** |
 * | the front edge at 30 | 1½ out | **1¾ out** |
 * | the pocket | a flap, 9½ up from M | **a patch**, 8in deep, its bottom 2in above M |
 *
 * Everything else — the whole back above the seat, the scye, the shoulders, the gorge's
 * square at H, the waist arithmetic at E and 33, the collar stand at N — has one record,
 * in `loungeJacket.ts`.
 *
 * ---------------------------------------------------------------------------
 * TWO THINGS THE TAILOR RULED ON, BOTH LOW ON THE FOREPART
 * ---------------------------------------------------------------------------
 * *"F - M - 35 are on a straight line. the front curve starts to curve a good 1 1/4in
 * before 35."* — then *"the front curve is drawn as a single continuous smooth curve (the
 * shape of a hip curve) from 41 to the point you labelled RD"*, and *"make the connection
 * at RD into a tight curve."* The hem was already that straight line; what moved is the
 * round, from the 7.9in before 35 the engraving draws to 1¼, and what the other two settled
 * is the shape above it — one hip curve, and a 1¼in round into the hem at the end of it.
 * The front edge is a construction now rather than a trace. See `blazerSeams.ts`:
 * `ROUND_BEFORE_35`, `HEM_ROUND_RADIUS`, `roundStart` and `frontEdgeBelowBreak`.
 *
 * *"the patch pocket top and bottom should be parallel to the bottom hem. the front line
 * of the patch pocket should be horizontal. the back should kick out maybe an 1in."* Top
 * and bottom follow the hem as the mouth always has; the front edge hangs **plumb**, which
 * makes the patch a parallelogram; the back kicks out an inch against a flap's quarter.
 * See `pockets.ts#patchRun` and `blazerSeams.ts#PATCH_BACK_KICK`.
 */

import type { Point } from "../../geom/types";
import {
  deriveJacket,
  type JacketDerived,
  type JacketMeasures,
} from "../jacketMeasures";
import { along, at, down, left, right, up } from "../bookGeometry";
import { resolvePoints, variantDefs } from "../engine";
import { figureIn, type SeamFigure, type SeamTuning } from "../figures";
import { NOTCH_FROM_LAPEL_EDGE, lapelEdgeBelly } from "../lapel";
import { BLAZER_JACKET_FIGURES, roundStart } from "./blazerSeams";
import {
  JACKET_POINTS,
  POCKET_MOUTH,
  hemSlope,
  type JacketPointId,
  type JacketPoints,
} from "./loungeJacket";
import type {
  DraftCtx as GenericDraftCtx,
  DraftPoints as GenericDraftPoints,
  PointDef as GenericPointDef,
} from "../engine";

/**
 * The lounge's ids less one. **39 goes** because this front has no front dart — *"No front
 * dart need be adopted in a garment of this type, unless the customer wishes for a rather
 * close-fitting waist."* Everything else keeps its name, FR included: it means here what it
 * means there — where the front edge stops sweeping and starts rounding — and on this front
 * it is solved rather than stepped off, because the tailor asked for the meeting with the
 * hem to be *"a tight curve"*.
 *
 * Every other id keeps its name, which is what lets the shared seam recipes in
 * `loungeJacketSeams.ts` draw this draft unchanged.
 */
export type BlazerPointId = Exclude<JacketPointId, "39">;

export type DraftCtx = GenericDraftCtx<
  BlazerPointId,
  JacketMeasures,
  JacketDerived
>;
export type PointDef = GenericPointDef<
  BlazerPointId,
  JacketMeasures,
  JacketDerived
>;
export type BlazerPoints = GenericDraftPoints<BlazerPointId>;

/**
 * The book's own worked example, p. 110 — a bigger man than the lounge's, and the one
 * place in Ch X where the measure line and the engraving part company.
 *
 * > MEASURES: 16½″ *natural waist;* 30″ *full length;* 7¾″ *x-back;* 21″ *to elbow;* 32″
 * > *to cuff;* 38″ *chest;* 33½″ *waist;* 39½″ *seat.*
 * >
 * > *Chest Scale is ½ Chest—19″. Working Scale is ⅓ Chest plus 6″—18¾″.*
 * >
 * > *(In a case of this kind, when the garment is to be cut on easy lines, 19″ may be
 * > taken as the working scale.)*
 *
 * The parenthesis is a **licence and not a figure**, so it is not taken: `deriveJacket`
 * gives ⅓ chest + 6, which is 18⅔ here against the 18¾ the page prints, and the third
 * of an inch the book offers to round away moves 1, 7, 17, 23 and 40 by a sixteenth to
 * an eighth apiece. Worth knowing it is
 * there — an easy blazer is a place where a scale is allowed to be fudged — and worth
 * not burying inside the derivation.
 */
export const BLAZER_EXAMPLE_MEASURES: JacketMeasures = {
  naturalWaist: 16.5,
  fullLength: 30,
  xBack: 7.75,
  toElbow: 21,
  toCuff: 32,
  chest: 38,
  waist: 33.5,
  seat: 39.5,
};

/**
 * What the engraving is drawn to, and it is **not** `BLAZER_EXAMPLE_MEASURES`: Diagram 20
 * uses the lounge jacket's own body. Kept here so the check can be re-run rather than
 * believed — draft this table at these measures and the drawing registers, at the page's
 * own it does not. The source README has the table and `test/draft/blazer.test.ts` pins
 * the three spans that prove it.
 */
export { JACKET_EXAMPLE_MEASURES as BLAZER_PLATE_MEASURES } from "../jacketMeasures";

// -- figures this page states -------------------------------------------------

/**
 * *"41 from centre line is 1½″ and is about 2¼″ below the chest line."*
 *
 * The lounge puts its 41 three inches below the chest line; this one sits three quarters
 * of an inch higher, which is what a coat buttoning three has — the roll breaks above a
 * top button that is itself well up the chest. The plate draws 1.72 and 2.03 (this
 * engraving's own hand is about 0.2in loose everywhere across the mid-chest).
 */
const TOP_BUTTON_OUT = 1.5;
const TOP_BUTTON_BELOW_CHEST = 2.25;

/**
 * *"The front edge is 1¾″ beyond the centre line at 30."* — and again on p. 112,
 * *"making the latter 1¾″ in front of 30 on the waist line."*
 *
 * A quarter inch more overlap than the lounge's 1½, and **the plate's best single
 * agreement with this page**: drawn 1.91in in front of a drawn 30, where reading it as
 * the lounge's 1½ would be 0.4in out. It is what shows that the front on this plate is
 * the blazer's own even though the body under it is not.
 */
const FRONT_EDGE_AT_WAIST = 1.75;

/**
 * *"An under-arm dart (½″) is taken out at 38. No front dart need be adopted in a garment
 * of this type, unless the customer wishes for a rather close-fitting waist."*
 *
 * **A stated width, where the lounge derives one.** On the lounge the dart takes exactly
 * what is left between E and 30 once the side seam has had its two thirds, which is why
 * that draft's waist comes to the inch; here the book fixes it at half an inch and lets
 * the rest stand as ease, which is the *"easy and ample"* of p. 110 in one figure. On
 * this page's own measures E→30 would be ⅔in, so the flat ½ leaves ⅙in per side more
 * than the lounge's rule would.
 *
 * The plate draws the two suppression dots 0.53in apart.
 */
export const UNDER_ARM_DART_WIDTH = 0.5;

/**
 * *"The bottom of pocket is about 2″ above M. Depth of pocket patch for a blazer of this
 * size would be about 8″ to 8½″."*
 *
 * Between them these place the mouth, because the page never places it: 37 is the
 * **bottom of the pocket plus its depth**, which is 10in up from M at the low end of the
 * stated range. The engraving draws the mouth 9.91in up and the patch 7.63in deep, so it
 * agrees about where the pocket hangs and runs short on the patch — the same half inch
 * short the rest of this engraving runs.
 *
 * The lounge's own 9½in up from M is never restated here, and it would put the patch's
 * bottom 1½in above M rather than 2.
 */
export const PATCH_BOTTOM_ABOVE_M = 2;

// -- the table ---------------------------------------------------------------

// Keep the shared book text and constructions. The plate reuses the lounge
// body, but the blazer’s worked example is a 38in chest.
const blazerReadings: Partial<Record<JacketPointId, string>> = {
  "1": "Half the working scale down from 0, 9⅓in on the 38in chest.",
  "11": "One third of chest scale along the chest line, 6⅓in from 1.",
  "17": "Square up from 12 by one twelfth working scale, about 1.56in.",
  A: "⅝in in front of 11, about 6.96in from 1. Square down for B and D.",
  "20": "The bottom of the scye, ¼ chest scale in front of 11. That gives 4¾in from 11 and 11.08in from 1.",
  "22": "Half the chest measure plus 2¾in, placing the centre line 21¾in from 1.",
  "30": "Centre front at the waist. FW is 1¾in ahead of it.",
  "32": "Half the waist plus 2½in from 5. The straight back retains the extra ½in from 2 to 5.",
  E: "Two thirds of the surplus forward from 32. The blazer takes a fixed ½in at 38 and leaves the balance as ease.",
  "34": "Behind 19 by half the difference between seat and chest, ¾in on the blazer’s measures.",
};

export const BLAZER_POINTS: readonly PointDef[] = variantDefs<
  BlazerPointId,
  JacketPointId,
  JacketMeasures,
  JacketDerived
>(
  JACKET_POINTS.map(def => {
    const reading = blazerReadings[def.id];
    return reading ? { ...def, reading } : def;
  }),
  {
    // No front dart on this front. FR keeps the lounge's own meaning — where the front
    // edge stops sweeping and starts rounding — but it is dropped from its place in the
    // base table and put back AFTER RD, because on this front it is solved from RD rather
    // than stepped off before it.
    drop: ["39", "FR"],

    replace: [
      {
        id: "33",
        part: "forepart",
        book: "33 from B is the same as from 32 to E.",
        reading: "Step 32→E forward from B. The fixed ½in dart at 38 leaves the remaining ease in this coat.",
        resolve: (c) => right(c.p("B"), Math.abs(c.p("E").x - c.p("32").x)),
      },
      {
        id: "7",
        part: "back",
        book: '7 from 0 is ⅙ working scale; mark up ¾" to 8 and shape the back neck from 8 to 0.',
        reading:
          "The **back neck width**, ⅙ working scale along the top line — and this page drops the quarter inch every other coat in the chapter adds. The lounge, the reefer, the hacking and the dinner jacket all print *\"⅙ working scale plus ¼″\"*; this one prints the fraction and then a semicolon. The calculated 18⅔in scale gives 3.11in. The printed 18¾in would give 3⅛in. **The plate draws 3.28in — the lounge's figure**, which is of a piece with the rest of its body; the text is followed.",
        resolve: (c) => right(c.p("0"), c.d.workingScale / 6),
      },
      {
        id: "8",
        part: "back",
        book: '7 from 0 is ⅙ working scale; mark up ¾" to 8 and shape the back neck from 8 to 0.',
        reading:
          "The **neck point**, ¾in above 7 — the lounge's construction with this page's own 7 under it.",
        resolve: (c) => up(c.p("7"), 0.75),
      },
      {
        id: "4",
        part: "back",
        book: '4 from 0 is the full length plus ½".',
        reading:
          "The **bottom line**. The half inch is the same kind of addition as 2's quarter: the length is taken on the body and the coat hangs a little longer than the tape reads. On this page's 30in that is 30½in — and Diagram 20 draws its bottom line at 29½, the lounge's, which is the plainest of the six lines that show whose body the engraving is on.",
        resolve: (c) => down(c.p("0"), c.m.fullLength + 0.5),
      },
      {
        id: "5",
        part: "back",
        book: 'When the blazer is being cut from a material with a very prominent design (as the one shown here), it is better to mark the centre back-seam straight down in the construction line, as shown from 0 to 4. If the material is plain, or if the figure requires it, the contour of the lounge back-seam may be followed, as indicated by the dash lines 1–5–6. … On the waist line apply ½ waist measure plus 2½" from 5 to 32.',
        reading:
          "The waist point of **the back seam this draft does not cut** — the lounge's ½in in from 2, which p. 110 offers as the dashed alternative for a plain cloth. It is kept because the waist is still applied *from* it: 32 is stepped off 5 whichever back is used, and the half inch left in the coat by cutting the straight back is the page's own *\"the little extra ease will be an advantage in this type of garment.\"*",
        resolve: (c) => right(c.p("2"), 0.5),
      },
      {
        id: "6",
        part: "back",
        book: "If the material is plain, or if the figure requires it, the contour of the lounge back-seam may be followed, as indicated by the dash lines 1–5–6.",
        reading:
          "The bottom of that same dashed alternative, ½in in from 4. Nothing is drafted on it here — the back's hem runs C → 4 and the centre back seam straight up the construction line — and it is in the table because the page names the line it belongs to.",
        resolve: (c) => right(c.p("4"), 0.5),
      },
      {
        id: "H",
        part: "forepart",
        book: '40 from 24 is ⅙ working scale less ¼". H from 40 is ½"; connect H and 24, place angle of square at H, as a guide line for shaping the gorge.',
        reading:
          "Half an inch **toward the back** of 40, level with it — the lounge's figure and the lounge's construction, over this page's own 40. H is the corner the square sits in: one arm on H–24, the other square to it, and that second arm is the guide the gorge is shaped to.",
        resolve: (c) => left(c.p("40"), 0.5),
      },
      {
        id: "23",
        part: "forepart",
        book: '23 from 21 is ⅙ working scale plus ¾".',
        reading:
          "On the chest line, 3.86in in front of 21 on this draft's own working scale — the neck width at the front, a quarter inch wider than the lounge's and the same figure the hacking jacket takes, where its page says outright that it is *\"a little more than in the lounge\"*. **Working** scale. 24 is squared up from here, and 40 and H hang below it. The plate draws 3.54in, which is the lounge's ⅙+½ on the lounge's scale — its body throughout.",
        resolve: (c) => right(c.p("21"), c.d.workingScale / 6 + 0.75),
      },
      {
        id: "38",
        part: "forepart",
        book: 'An under-arm dart (½") is taken out at 38.',
        reading:
          "Where the under-arm dart is at its widest: squared down from 20, ¼in above the waist line. The height is the lounge's, because this page gives none — Diagram 20 draws the pair of dots 0.10in above its waist line and Diagram 15 drew its own 0.29in above. What this page does give is the **width**, half an inch flat, where the lounge computes E→30. See `UNDER_ARM_DART_WIDTH` and `underArmDart`.",
        resolve: (c) => at(c.p("20").x, c.p("2").y + 0.25),
      },
      {
        id: "37",
        part: "forepart",
        book: 'Square down from 36 to locate 37 and M. The former fixes the centre of pocket; the bottom of pocket is about 2" above M. Depth of pocket patch for a blazer of this size would be about 8" to 8½".',
        reading:
          "The **patch's mouth**, on 36's vertical. The page places it from the bottom up rather than from the top down — 2in above M for the bottom of the patch, and the patch itself 8in deep — so 37 is ten inches above M where the lounge's is nine and a half. The plate draws 9.91in. `PATCH_DEPTH` is the figure inside the book's stated range and it has a slider.",
        resolve: (c) =>
          up(
            c.p("M"),
            PATCH_BOTTOM_ABOVE_M +
              figureIn(BLAZER_JACKET_FIGURES, "patchDepth", c.t),
          ),
      },
      {
        id: "40",
        part: "forepart",
        book: '40 from 24 is ⅙ working scale less ¼".',
        reading:
          "Below 24 on 23's vertical, and **half an inch lower than the lounge's**, which takes ⅙ working scale less ¾. It is the top of the gorge's guide line and H is stepped back from it. On this draft's figures that is 2.86in below 24. The plate draws 2.26in — Diagram 15's again.",
        resolve: (c) => down(c.p("24"), c.d.workingScale / 6 - 0.25),
      },
      {
        id: "41",
        part: "forepart",
        book: '41 from centre line is 1½" and is about 2¼" below the chest line.',
        reading:
          "The **top button**, and the foot of the crease line. Out from the centre line and down from the chest line, both stated, and the *\"about\"* is the book's own hedge on the second. Three quarters of an inch higher than the lounge's, which is what a button-three front rolls to. Drawn 1.72in out and 2.03in down — this is the blazer's own front on the plate, and it lands.",
        resolve: (c) =>
          at(c.p("22").x + TOP_BUTTON_OUT, c.p("1").y - TOP_BUTTON_BELOW_CHEST),
      },
      {
        id: "FW",
        part: "forepart",
        book: 'The front edge is 1¾" beyond the centre line at 30. … Shape the lapel and front edge, as indicated, making the latter 1¾" in front of 30 on the waist line.',
        reading:
          "**This repo's id, not the book's.** The front edge where it crosses the waist line, 1¾in out from the centre line at 30 — stated twice on the same page. Unlike the lounge's, it is **not** the same figure as 41's, so the edge is not plumb between them: it swells a quarter inch from the break to the waist and then cuts away. The plate draws 1.91in.",
        resolve: (c) => right(c.p("30"), FRONT_EDGE_AT_WAIST),
      },
      {
        id: "LN",
        part: "forepart",
        book: "Shape the lapel and front edge, as indicated.",
        reading:
          "**This repo's id, not the book's: where the CHEST DART stands** — the corner where the curved gorge meets the lapel's straight top edge, as on the lounge, and not the notch. Style, measured off the plate: 2.27in in front of 24 and 2.61in below it, against the lounge's 3.31 and 2.65. Set back an inch, which is what makes this a narrower lapel on a higher roll. The gorge still arrives along the book's own square at H. The notch itself is NP.",
        resolve: (c) =>
          at(
            c.p("24").x + figureIn(BLAZER_LAPEL_FIGURES, "notchRun", c.t),
            c.p("24").y - figureIn(BLAZER_LAPEL_FIGURES, "notchDrop", c.t),
          ),
      },
      {
        id: "LP",
        part: "forepart",
        book: "Shape the lapel and front edge, as indicated.",
        reading:
          "**This repo's id, not the book's: the lapel point**, where the notch line reaches the front edge. Style, and this page gives the lapel no width at all where the lounge's gives 4in — so both figures are the plate's: the drawn point sits 0.25in **behind** 41 rather than in front of it, and the lapel's top edge falls 0.11in per inch of run. Measured square to the crease line that gives a **3in lapel**, against the lounge's 3½.",
        resolve: (c) => {
          const x =
            c.p("41").x + figureIn(BLAZER_LAPEL_FIGURES, "lapelPointOut", c.t);
          return at(
            x,
            c.p("LN").y -
              (x - c.p("LN").x) *
                figureIn(BLAZER_LAPEL_FIGURES, "lapelTopDrop", c.t),
          );
        },
      },
      {
        id: "NP",
        part: "forepart",
        book: "Shape the lapel and front edge, as indicated.",
        reading:
          "**This repo's id, not the book's: the NOTCH**, 1⅝in back along the gorge from the lapel point — the tailor's rule for a single-breasted coat, the lounge's figure on this draft's own edge. p. 112 gives no figure and Diagram 20 marks no point. See `lapel.ts#NOTCH_FROM_LAPEL_EDGE`.",
        resolve: (c) => along(c.p("LP"), c.p("LN"), NOTCH_FROM_LAPEL_EDGE),
      },
      {
        id: "LB",
        part: "forepart",
        book: "Shape the lapel and front edge, as indicated.",
        reading:
          "**This repo's id, not the book's: the lapel edge's BELLY**, the fullest point of the round — the lounge's point with this draft's own round in it (`lapelEdgeRound`, 0.22in off the LP→41 chord, which is what Diagram 20 draws). How far down the roll it sits is shared with the other three: `lapel.ts#LAPEL_EDGE_FIGURES`.",
        resolve: (c) =>
          lapelEdgeBelly(
            c.p("LP"),
            c.p("41"),
            c.p("30"),
            figureIn(BLAZER_JACKET_FIGURES, "lapelEdgeRound", c.t),
            c.t,
          ),
      },
      {
        id: "RD",
        part: "forepart",
        book: "Shape the lapel and front edge, as indicated. … NOTE: The fronts should not be cut away too much above 31 at the bottom. Some blazers are cut almost straight down from 41, and are just slightly rounded at the extreme bottom—just above 35.",
        reading:
          "**This repo's id, not the book's:** where the front edge leaves the hem, **1¼in back from 35 along the F–35 line** — the tailor's figure: *\"F - M - 35 are on a straight line. the front curve starts to curve a good 1 1/4in before 35.\"* Everything from F to here is the book's straight hem and M sits on it; above here the edge sweeps up to the waist. Diagram 20's own drawn edge leaves that line 7.9in before 35, and the ruling is taken over it; the NOTE is the book on the same side — *\"the fronts should not be cut away too much above 31 at the bottom\"*. See `blazerSeams.ts#ROUND_BEFORE_35`, which is a slider.",
        resolve: (c) =>
          along(
            c.p("35"),
            c.p("F"),
            figureIn(BLAZER_JACKET_FIGURES, "roundBefore35", c.t),
          ),
      },
    ],

    insertAfter: {
      // FR is solved FROM RD here, so it has to resolve after it.
      RD: [
        {
          id: "FR",
          part: "forepart",
          book: "Shape the lapel and front edge, as indicated. … NOTE: The fronts should not be cut away too much above 31 at the bottom.",
          reading:
            "**This repo's id, not the book's:** where the front edge **stops sweeping and starts rounding** — the upper tangent point of the tight curve the tailor asked for at RD: *\"make the connection at RD into a tight curve.\"* It is solved rather than stepped off, because the sweep's own arrival direction depends on where it stops; see `blazerSeams.ts#roundStart`, and `HEM_ROUND_RADIUS` for how tight the round is.",
          resolve: (c) =>
            roundStart(
              c.p("FW"),
              c.p("RD"),
              { x: c.p("F").x - c.p("35").x, y: c.p("F").y - c.p("35").y },
              figureIn(BLAZER_JACKET_FIGURES, "hemRoundRadius", c.t),
              c.t,
            ),
        },
      ],
    },
  },
  "BLAZER_POINTS",
);

/**
 * The lapel's four style figures, all measured off Diagram 20 — the only part of that
 * engraving that is this draft's own rather than the lounge's, which is what makes
 * measuring them worth doing.
 *
 * The page says *"Shape the lapel and front edge, as indicated"* and gives no width,
 * where the lounge's gives 4in at the top. So there is nothing to check these against
 * except the drawing and the tailor.
 */
export const BLAZER_LAPEL_FIGURES: readonly SeamFigure[] = [
  {
    key: "notchRun",
    label: "the gorge corner, in front of 24",
    value: 2.27,
    min: 1.5,
    max: 6,
    step: 0.05,
    unit: "in",
    basis: "read",
    why: "Measured off the plate, an inch BACK of the lounge's 3.31 — a narrower gorge, which is what carries a three-button front",
  },
  {
    key: "notchDrop",
    label: "the gorge corner, below 24",
    value: 2.61,
    min: 1,
    // Past about 3.39 the gorge cannot hold both the square at H and its own declared
    // hollow — the same ceiling the lounge's and the hacking's notches have, and lower
    // here because this gorge corner sits an inch further back, which shortens the run
    // the turn has to be spent over.
    max: 3.35,
    step: 0.05,
    unit: "in",
    basis: "read",
    why: "Measured off the plate, within a sixteenth of the lounge's 2.65",
  },
  {
    key: "lapelPointOut",
    label: "the lapel point, out from 41",
    value: -0.25,
    min: -1,
    max: 1.5,
    step: 0.05,
    unit: "in",
    basis: "read",
    why: "Measured off the plate, and NEGATIVE: this lapel point stands a quarter inch behind the break, where the lounge's stands a quarter in front. The edge bellies out between them",
  },
  {
    key: "lapelTopDrop",
    label: "the lapel top, drop per inch",
    value: 0.11,
    min: 0,
    max: 0.4,
    step: 0.01,
    unit: "x",
    basis: "read",
    why: "Fitted to the drawn top edge over three and a half inches of it, against the lounge's 0.176. Measured square to the crease line the pair give a 3in lapel",
  },
];

export interface DraftedBlazer {
  readonly points: BlazerPoints;
  readonly d: JacketDerived;
}

export function draftBlazer(
  m: JacketMeasures = BLAZER_EXAMPLE_MEASURES,
  t?: SeamTuning,
): DraftedBlazer {
  const d = deriveJacket(m);
  return { points: resolvePoints(BLAZER_POINTS, m, d, "draftBlazer", t), d };
}

// -- constructions the pieces and annotations share ---------------------------

/**
 * The **patch pocket's mouth**, as its two ends: centred on 37, `POCKET_MOUTH` long and
 * parallel to the hem — the tailor's general rule for a hip pocket, and the same
 * construction the lounge's flapped mouth takes.
 *
 * The page gives the patch a depth and a height off M and says nothing about how wide it
 * is; the engraving draws 6.33in of it against the trade's 6½, which is the same
 * agreement the lounge's flap gives (6.46).
 */
export function pocketMouth(p: BlazerPoints): { back: Point; front: Point } {
  const slope = hemSlope(p as unknown as JacketPoints);
  const run = POCKET_MOUTH / 2 / Math.hypot(1, slope);
  return {
    back: at(p["37"].x - run, p["37"].y - run * slope),
    front: at(p["37"].x + run, p["37"].y + run * slope),
  };
}

/**
 * The under-arm dart: the lounge's construction — squared down from 20, dying on the
 * pocket mouth — with **this page's flat half inch** instead of the lounge's E→30.
 *
 * That is the whole of the difference between the two waists. The lounge's dart is
 * whatever is left once the side seam has taken two thirds of the surplus, so its coat
 * comes to ½ waist + 2in exactly; this one takes half an inch whatever is left, and the
 * remainder stays in the garment as the ease the model asks for.
 */
export function underArmDart(p: BlazerPoints): {
  tipUp: Point;
  tipDown: Point;
  belly: Point;
  width: number;
} {
  const x = p["20"].x;
  const mouth = pocketMouth(p);
  const slope = (mouth.front.y - mouth.back.y) / (mouth.front.x - mouth.back.x);
  return {
    tipUp: p["20"],
    tipDown: at(x, mouth.back.y + (x - mouth.back.x) * slope),
    belly: p["38"],
    width: UNDER_ARM_DART_WIDTH,
  };
}
