import { describe, expect, it } from 'vitest';
import { SEAM_ALLOWANCE } from '../../src/draft/measures';
import { DRAFT_MODULES } from '../../src/draft/modules';
import { cutLine, sewingLine, type AllowedRing } from '../../src/draft/allowances';
import { draftNormalTrouserPieces } from '../../src/draft/cpg/normalTrouserPieces';
import { draftPleatedTrouserPieces } from '../../src/draft/cpg/pleatedTrouserPieces';
import { EXAMPLE_MEASURES } from '../../src/draft/measures';
import { PLEATED_EXAMPLE_MEASURES } from '../../src/draft/cpg/pleatedTrousers';
import { runLength, runPointAtLength } from '../../src/geom/arclen';
import { bbox, flatten, pointInPath, vertices } from '../../src/geom/path';
import { closestOnPath } from '../../src/geom/intersect';
import type { JoinDef, JoinName } from '../../src/draft/joins';
import { ghostFor } from '../../src/model/joinPreview';
import { sceneOf, worldPath } from '../../src/model/scene';
import { apply, applyToVector } from '../../src/geom/mat';

import { dist, dot, sub } from '../../src/geom/vec';
import type { Point } from '../../src/geom/types';

/**
 * **The one pair of joins here that is not laid corner on corner, and what it costs the two
 * sweeps below.**
 *
 * Every other join here is laid with the two pieces' *stitching* lines together, so
 * both sweeps can hold it to the tailor's rule for the waistcoat's shoulder: the two sewing
 * corners land on each other, and the lap square to the seam is the two allowances.
 *
 * The sleeve's two halves are not drafted to the same line. The top-half's head runs out to
 * the corners 2 and 7; the under-half's runs between the **notches** S16 and S19, a quarter
 * inch inside 16 and 19. So the tailor gave the landing directly, and it is a cut edge onto a
 * notch rather than a corner onto a corner:
 *
 * > point 7 and point 19 are on top of each other. they are sewn at the usual 1/4" distance
 * > […] when you flip the underarm shape over, 7 and S19 are going to be overlapping.
 * > similarly, when you are checking the curve at the forearm seam, point 2 and S16 (with the
 * > shape mirrored) would be overlapping.
 *
 * Held to that lay, the sleeve's sewing corners come within **0.11in** at both seams — 0.10in
 * at the forearm and 0.04 at the hindarm — against 0.29in and 0.26in for the corner-on-corner
 * lay. What is left is the lay's own asymmetry: the
 * top-half's corner is the mitre of two cut lines and the under-half's is a mitre against the
 * notch, so the two are a fraction of the notch apart however truly the armhole crosses — and
 * it now crosses both seams with **no corner at all**, which `test/draft/sleeve.test.ts`
 * asserts directly. The lap at the hindarm stays 0.010in short of the quarter inch because the
 * notch at 19 is cut flat across the sleeve rather than square to a seam that leans 7.5°. The
 * figures are bounded here rather than skipped, so neither can quietly grow.
 */
const LAID_ON_THE_NOTCH: Readonly<Record<string, { lap: number; corner: number }>> = {
  'Sleeve:forearmSeam': { lap: 4e-4, corner: 0.105 },
  'Sleeve:hindarmSeam': { lap: 1.1e-2, corner: 0.05 },
  // The Tailor & Cutter's sleeve is stepped the same way and pays the same asymmetry: its
  // under half's cap is drawn between `SU` and `SUF`, a quarter inch from its corners, and
  // the top half's runs out to `T` and `FA`. Its steps are also SLANTED — 39° off the
  // vertical, which is the bearing the page's own two V's are drawn at — so the under half's
  // mitre leans with them, where the top half's is two cut lines square to nothing in
  // particular. Cut square to the seam instead, the two gaps are 0.07in and 0.16in; on the
  // drawn bearing they are 0.12in and 0.10in, which is the pair bounded here.
  'D.B. Reefer sleeve (Tailor & Cutter, 1938):forearmSeam': { lap: 1e-3, corner: 0.13 },
  'D.B. Reefer sleeve (Tailor & Cutter, 1938):hindarmSeam': { lap: 2e-3, corner: 0.11 },
  // The ladies' sleeve draws the same V at UT — ¼in legs at 39° — and lands 10 and 5 on the
  // notch apexes UTS and 5US as Vol. I lands 7 and 2 on S19 and S16. Its V lies the other
  // way to the Tailor & Cutter's, base along the seam rather than across it, so the step
  // reaches only 0.155in across against a ¼in seam: the under half's forearm and scye
  // insets meet BEYOND the step, its sewing ring has no vertex at the true corner, and the
  // mitre this test reads sits 0.38in from the top's. Bounded so it cannot grow.
  "Ladies' sleeve (MTOC Vol. II):forearmSeam": { lap: 2e-3, corner: 0.4 },
  "Ladies' sleeve (MTOC Vol. II):hindarmSeam": { lap: 2e-3, corner: 0.4 },
  // The LAB sleeve draws the ladies' V at its 16X, base along the hindarm, and pays the same
  // 0.39in for it at that one corner: its forearm is one drafted line for both pieces, so
  // the forearm seam's two mitres coincide outright.
  'Sleeve (LAB):hindarmSeam': { lap: 1e-9, corner: 0.4 },
  // The overcoat's two shoulder seams are each an even bow of the SAME depth over chords of
  // DIFFERENT length — the forepart's is drafted ⅜in shorter, "the same as that between 8
  // and 15 on the back, less ⅜″" — so the two arrive at their corners with a little more and
  // a little less turn in them, and the mitres cut against the armhole end 0.019in apart once
  // the seam is laid flat. The armhole itself carries across at 0.0°; this is the seam's own
  // last fiftieth of an inch, and it is the ⅜in of stretching the page asks the maker for.
  'D.B. Semi-Fitting Overcoat:shoulderSeam': { lap: 5e-10, corner: 0.02 },
  // Normal Trousers' underside inseam is a placed shaper stretch (Long Curve 1,
  // `cpg/normalTrouserPieces.ts#NORMAL_LEG_FIGURES`) arriving at the fork ~13°
  // steeper than the topside's plain run, out of its drawn hollow. The crotch seam
  // crosses square to the TOPSIDE's arrival, so the underside's mitre leans and the
  // two sewing corners sit 0.028in apart — the trade eases that on the stretch it
  // works into this seam. Bounded rather than skipped; whether the shaper's last inch
  // should instead be eased onto the shared fork bearing is on the tailor's list.
  'Normal Trousers:inseam': { lap: 5e-10, corner: 0.035 },
  // Pleated Trousers' underside inseam is the same lay (Long Curve 1 turned over,
  // `cpg/pleatedTrouserPieces.ts#PLEATED_LEG_FIGURES`) against the same plain
  // topside run, and pays the same way at the fork: the two sewing corners sit
  // 0.021in apart. Same open question as Normal's — trade ease, or ease the
  // shaper's last inch onto the shared fork bearing.
  'Pleated Trousers:inseam': { lap: 5e-10, corner: 0.03 },
  // Corpulent Trousers' underside inseam is also a placed shaper stretch — the same
  // stick's other working edge (`cpg/corpulentTrouserPieces.ts#CORPULENT_LEG_FIGURES`)
  // — and pays at the fork like its two siblings: sewing corners 0.028in apart.
  'Corpulent Trousers:inseam': { lap: 5e-10, corner: 0.035 },
  // The 19th edition's pleated draft shapers BOTH legs (its fly stands plumb to a
  // stated tangent point, so a shaper-drawn topside breaks nothing there —
  // `cpg19/pleatedTrouserPieces.ts#CPG19_PLEATED_LEG_FIGURES`), and the two
  // shapers' different hollows leave the sewing corners 0.041in apart at the fork.
  'Pleated Trousers, Waistband, P.T.U.:inseam': { lap: 5e-10, corner: 0.05 },
  // The 19th's normal draft crosses the fork 4° off square — the tailor's own
  // loosening of the square-crossing rule (`cpg19/normalSeatSeam.ts#
  // CPG19_FORK_SKEW`: square, the seam sagged below its chord out of 16) — and
  // the skewed mitres put the sewing corners 0.035in apart, the same scale the
  // shaper-drawn legs pay at every other fork.
  'Normal Trousers, Plain Tops & Bottoms:inseam': { lap: 5e-10, corner: 0.045 },
  // MTOC's plain top shapers both legs (`mtoc/plainTopTrouserPieces.ts#
  // PLAIN_TOP_LEG_FIGURES`) — the two hollows differ, and the sewing corners sit
  // 0.018in apart at the fork.
  'Plain-Top Trousers:inseam': { lap: 5e-10, corner: 0.025 },
  // Its pleated-top variation shapers both legs the same way
  // (`mtoc/pleatedTopTrouserPieces.ts#PLEATED_TOP_LEG_FIGURES`): corners 0.030in
  // apart at the fork.
  'Pleated-Top Trousers:inseam': { lap: 5e-10, corner: 0.035 },
  // Its topside SIDE seam carries the plate's slight hip bow on a shaper
  // (`PLEATED_TOP_SIDE_FIGURES`) and the underside the constructed run; the
  // sewn pair's waist corners land 0.004in apart. (They sat 0.16 apart while a
  // shaper chosen against the raw ink drew a bulge the registered plate does not
  // have — mistakes.md §58.)
  'Pleated-Top Trousers:sideSeam': { lap: 5e-10, corner: 0.01 },
  // SRJM's three body joins land their `inset` corners on each other to 1e-12 (the
  // transform is built from them), and the ring mitres this test reads disagree with
  // those corners for three different reasons, each a mitre and not a miss. Shoulder:
  // the back scye leaves 16 into a tight bend — 16 stands ¾in in front of the vertical
  // and 1in above 14 — so the offset ring's mitre sits 0.08in from the straight-tangent
  // inset. Side seam: the sidebody's step is net and its seam carries ⅜, so its sewing
  // ring has TWO mitres at the top and the nearest to the cut corner is the wrong one,
  // 0.43in from the sewing corner. Side panel: the forepart's stub 37 → 43 and its
  // scye inset to one level line, and the nearest vertex is a flattening vertex on
  // the scye's inset 0.05in short of the corner.
  'Jacket (SRJM, Lee Marsh):shoulderSeam': { lap: 5e-10, corner: 0.09 },
  'Jacket (SRJM, Lee Marsh):sideSeam': { lap: 5e-10, corner: 0.45 },
  'Jacket (SRJM, Lee Marsh):sidePanelSeam': { lap: 5e-10, corner: 0.06 },
  // MTOC II's No. 1 Dress Jacket: both scyes stop a net ¼in step short of 17 and both
  // side seams start at 17, so the forepart's sewing ring runs along its step past its
  // sewing corner (9.25, 7.25) to 17 itself before turning down, and the vertex nearest
  // the cut corner is that second mitre, 0.28in from the sewing corner. The inset corners
  // land on each other exactly.
  // The Pocket CPG's S.B. jacket (18th ed.). Shoulder: the forepart's shoulder is a
  // curve dropping ½in to 28, so its offset ring's mitre at 28 sits 0.02in from the
  // straight-tangent inset the join lays down. Side seam: both pieces step ¼in level into
  // 30, each step no longer than the ¼in the side seam carries, so the sewing ring's
  // corner there falls at the step's end rather than at the inset the join lands — the
  // miss follows the step's length (0.30in at ¼, 0.06 at ½, none at ¾ on the forepart), a
  // mitre and not two corners that do not meet.
  'S.B. Jacket, Button Three:shoulderSeam': { lap: 5e-10, corner: 0.03 },
  // Vincent's lounge: the back shoulder is hollowed 0.1in and the forepart's rounded ⅜in
  // (both the book's), over chords ⅜in apart, so the two arrive at the scye end on
  // different turns and the mitres there sit 0.022in apart once the seam is laid flat. The
  // armhole carries across at 0.0°.
  'S.B. Lounge (Vincent & Iley):shoulderSeam': { lap: 5e-10, corner: 0.03 },
  'S.B. Jacket, Button Three:sideSeam': { lap: 5e-10, corner: 0.32 },
  'No. 1 Dress Jacket, patrol pattern (MTOC Vol. II):sidePanelSeam': { lap: 5e-10, corner: 0.29 },
  // The Vincent vest's forepart side seam leaves O′ plumb and turns forward at once, as
  // Diagram 2 draws it (5px in the first 100 below O′, 12 in the next), while the back's is
  // ruled. The join lays the forepart down along its 2in chord, 2.6° off its tangent at O′,
  // so its offset ring's mitre sits 0.019in from the chord inset. The scye crosses at 0.0°.
  'Single-Breasted Vest (Vincent and Iley):sideSeam': { lap: 5e-10, corner: 0.025 },
  // The zakóujja: the forearm is curved, and the under head meets it at a sharper corner than
  // the top one, so the two mitres fall 0.06cm apart along the head's straight end.
  'Modern Two-Piece Jacket Sleeve (zakóujja):forearmSeam': { lap: 5e-10, corner: 0.065 },
};

const tolerances = (modName: string, join: JoinName): { lap: number; corner: number } =>
  LAID_ON_THE_NOTCH[`${modName}:${join}`] ?? { lap: 5e-10, corner: 0.01 };

/**
 * The check a wrong `toward` landmark fails.
 *
 * A landmark on the wrong side of the seam still produces a lap of exactly the
 * right size, still leaves every angle alone, and still passes every test above
 * — it just slides the piece out into thin air instead of into the piece it is
 * sewn to. Nothing but looking at it, or this, catches that.
 */
describe('every draft laps its pieces together, not apart', () => {
  for (const mod of DRAFT_MODULES) {
    const joins = mod.joins?.(mod.exampleMeasures) ?? {};
    const scene = sceneOf(mod.draft(mod.exampleMeasures).pieces);

    for (const [name, def] of Object.entries(joins) as [JoinName, JoinDef][]) {
      it(`${mod.name}: the ${name} laps into the ${def.onto.pieceLabel}`, () => {
        expect(def.overlap).toBeDefined();
        const { overlap, ...butted } = def;

        const at = def.moving.side.at;
        const lappedAt = apply(ghostFor(scene, name, def)!.transform, at);
        const buttedAt = apply(ghostFor(scene, name, butted)!.transform, at);

        // `by` is the lap measured SQUARE TO THE SEAM, which is what brings the two
        // sewing lines together. The slide itself can be a little longer than that: where
        // the crossing edge is not square to the seam, the moving piece also has to travel
        // along the seam to land its sewing corner on the other's. See
        // `joins.ts#JoinOverlap`.
        const onto = scene.pieces.find((q) => q.label === def.onto.pieceLabel)!;
        const along = applyToVector(onto.transform, def.onto.side.along);
        const n = { x: -along.y / Math.hypot(along.x, along.y), y: along.x / Math.hypot(along.x, along.y) };
        const slide = sub(lappedAt, buttedAt);
        const tol = tolerances(mod.name, name);
        expect(Math.abs(Math.abs(slide.x * n.x + slide.y * n.y) - overlap!.by)).toBeLessThan(tol.lap);
        expect(dist(lappedAt, buttedAt)).toBeGreaterThanOrEqual(overlap!.by - tol.lap);

        // A seam whose two edges are drafted NET laps by nothing — the drafted lines
        // already are the sewing line, so butted and lapped are the same placement and
        // there is no direction to check. The waistcoat's centre back is the only one
        // in either book (`waistcoatPieces.ts#CENTRE_BACK_NET`), and a zero recorded as
        // a zero is the point of it: "worked out, and it is none" is a different claim
        // from "not worked out", which is what leaving `overlap` off would have said.
        if (overlap!.by === 0) return;

        const body = sub(centroid(vertices(worldPath(onto))), apply(onto.transform, def.onto.side.at));
        expect(dot(sub(lappedAt, buttedAt), body)).toBeGreaterThan(0);
      });
    }
  }
});

/**
 * ...and the check a wrong *fold* fails, which is a different thing again and lives
 * here because it needs the same sweep and the same scene.
 *
 * A join that reflects a pair of pieces the draft had already laid open puts the two
 * bodies on the **same** side of the seam — one lying on top of the other — while
 * still lapping by exactly the right figure, still landing the corners together, and
 * still passing every assertion above. Nothing but this, or looking at it, says so.
 *
 * It is a sweep over every draft rather than a waistcoat test because the property is
 * not about waistcoats: two pieces sewn together and pressed open lie either side of
 * their seam, whatever the garment. Had this existed, `sewnFlat`'s reflection would
 * have been questioned by the first draft that did not want one instead of by a 178°
 * corner in an armhole. `docs/mistakes.md` §19.
 */
describe('every draft opens its two pieces out, rather than laying one on the other', () => {
  for (const mod of DRAFT_MODULES) {
    const joins = mod.joins?.(mod.exampleMeasures) ?? {};
    const scene = sceneOf(mod.draft(mod.exampleMeasures).pieces);

    for (const [name, def] of Object.entries(joins) as [JoinName, JoinDef][]) {
      it(`${mod.name}: the ${name} lands the ${def.moving.pieceLabel} clear of the ${def.onto.pieceLabel}`, () => {
        const onto = scene.pieces.find((p) => p.label === def.onto.pieceLabel)!;
        const moving = scene.pieces.find((p) => p.label === def.moving.pieceLabel)!;

        // The seam, in world space, off the staying piece.
        const at = apply(onto.transform, def.onto.side.at);
        const along = applyToVector(onto.transform, def.onto.side.along);
        const sideOf = (p: Point): number => along.x * (p.y - at.y) - along.y * (p.x - at.x);

        // The fold alone, without the lap slide. A pure reflection puts any point's
        // mirror on the other side of the fold line exactly, so the sign test below is
        // strict. With the slide left in it is not: the ½in lap can carry a mirrored
        // centroid back across the line wherever the fold line grazes a piece's centroid
        // — Corpulent's seat fold runs down the length of the leg within ¼in of its
        // centroid, and legitimately failed here. The slide's size and direction have
        // their own assertions above; this sweep is only about the fold's orientation.
        const { overlap: _slide, ...folded } = def;
        const ghost = ghostFor(scene, name, folded)!;
        const stays = centroid(vertices(worldPath(onto)));
        const moved = centroid(vertices(moving.path).map((p) => apply(ghost.transform, p)));

        expect(sideOf(stays) * sideOf(moved)).toBeLessThan(0);
      });
    }
  }
});

/**
 * The tailor's own statement of what a lap has to achieve, and the sharpest check on a
 * join there is:
 *
 * > from point 11, if you go in 1 seam along the shoulder seam, and 1 seam along the
 * > armsyce, you should have a point that overlaps with the point that can be found 1
 * > seam in both directions from point 18
 *
 * That corner is where the piece's two sewing lines meet, and on the finished garment the
 * two pieces' corners are one point. So: sew them, lay them open, and the two must land
 * on each other.
 *
 * **A lap that slides square to the seam fails this on five of the fifteen joins.** It
 * brings the two sewing lines together and puts the corner in the wrong place *along*
 * that line by `lap × tan(δ)`, δ being how far the crossing edge is from square. Zero at
 * every mirror join — squareness is what makes those work at all — a thousandth at the
 * trouser inseams, and 0.029in to 0.063in at the four side seams and the waistcoat's
 * shoulder. `docs/mistakes.md` §20.
 *
 * The tolerance is a hundredth rather than nothing because the corners here are read off
 * the offset ring's mitre, which on a curved edge differs from the exact intersection of
 * two straight insets by a few thousandths. The construction is exact; the measurement is
 * not.
 */
describe('every join lands the two pieces\' sewing corners on each other', () => {
  for (const mod of DRAFT_MODULES) {
    const joins = mod.joins?.(mod.exampleMeasures) ?? {};
    const drafted = mod.draft(mod.exampleMeasures);
    const scene = sceneOf(drafted.pieces);
    const sewing = drafted.sewingLines ?? {};

    for (const [name, def] of Object.entries(joins) as [JoinName, JoinDef][]) {
      it(`${mod.name}: the ${name}`, () => {
        const onto = scene.pieces.find((q) => q.label === def.onto.pieceLabel)!;
        const ghost = ghostFor(scene, name, def, sewing[def.moving.pieceLabel])!;

        // Each piece's sewing corner, read as the vertex of its offset ring nearest the
        // join's own corner — the mitre where its two sewing lines meet.
        const cornerNear = (net: readonly Point[], q: Point): Point =>
          net.reduce((best, r) => (dist(r, q) < dist(best, q) ? r : best), net[0]!);

        const ontoNet = flatten(sewing[def.onto.pieceLabel]!).map((q) => apply(onto.transform, q));
        const ontoCorner = cornerNear(ontoNet, apply(onto.transform, def.onto.side.at));
        // Both pieces read in world space, so the two lists of coordinates below are in
        // the one frame the failure has to be judged in.
        const movingNet = flatten(sewing[def.moving.pieceLabel]!).map((q) => apply(ghost.transform, q));
        const movingAt = apply(ghost.transform, def.moving.side.at);
        const movingCorner = cornerNear(movingNet, movingAt);

        // What the failure has to say to be worth reading. A gap here is one of two
        // things and they want opposite fixes: the join's `toward` or `at` is wrong, or
        // the piece's sewing line has TWO mitres near the cut corner and this heuristic
        // took the other one (`firstCourse/loungeJacketJoins.ts` says so at its side
        // seam). Printing the two nearest vertices on each piece tells them apart — a
        // second vertex about a gap away is the second mitre, and the corners are right.
        expect(
          dist(ontoCorner, movingCorner),
          [
            `${def.onto.pieceLabel} ${at(ontoCorner)} vs ${def.moving.pieceLabel} ${at(movingCorner)}`,
            `  cut corners: onto ${at(apply(onto.transform, def.onto.side.at))}, moving ${at(movingAt)}`,
            `  nearest sewing vertices, onto: ${nearestFew(ontoNet, apply(onto.transform, def.onto.side.at))}`,
            `  nearest sewing vertices, moving: ${nearestFew(movingNet, movingAt)}`,
            '  a second vertex about this gap away is the OTHER mitre, and both corners are right',
          ].join('\n'),
        ).toBeLessThan(tolerances(mod.name, name).corner);
      });
    }
  }
});

const at = (p: Point): string => `(${p.x.toFixed(3)}, ${p.y.toFixed(3)})`;

/** The three sewing-line vertices nearest a cut corner, with their distances. */
const nearestFew = (net: readonly Point[], q: Point): string =>
  [...net]
    .sort((r, s) => dist(r, q) - dist(s, q))
    .slice(0, 3)
    .map((r) => `${at(r)} d=${dist(r, q).toFixed(3)}`)
    .join('  ');

function centroid(points: readonly Point[]): Point {
  const sum = points.reduce((acc, p) => ({ x: acc.x + p.x, y: acc.y + p.y }), { x: 0, y: 0 });
  return { x: sum.x / points.length, y: sum.y / points.length };
}

/**
 * What each edge of each drafted piece carries, checked against the tailor's
 * rule of thumb and the two books.
 *
 * The point of a table like this is that it is *declared*, not derived — nothing
 * in the geometry can work out that Diagram 1 puts its inseam allowance on the
 * underside alone. So the test is that the declarations say what the sources say.
 */
describe('what the drafted pieces declare their edges carry', () => {
  const drafts = [
    { name: 'Normal Trousers', ...draftNormalTrouserPieces(EXAMPLE_MEASURES) },
    { name: 'Pleated Trousers', ...draftPleatedTrouserPieces(PLEATED_EXAMPLE_MEASURES) },
  ];

  for (const draft of drafts) {
    describe(draft.name, () => {
      it('carries a quarter inch, or nothing, and never anything else', () => {
        // Diagram 3's bottom is the one figure in either book that is not ¼in.
        // The permanent turn-up's raw edge is net because it is turned under and
        // inlaid rather than stitched to another piece — while the turn-up's
        // *side* edges carry the long seam's ¼in, because they are sewn up with
        // the rest of the leg.
        for (const ring of Object.values(draft.rings)) {
          for (const stretch of ring.stretches) {
            expect([0, SEAM_ALLOWANCE]).toContain(stretch.by);
          }
        }
      });

      it('cuts both pieces with a seam at the inseam', () => {
        // Tailor-confirmed, and a correction: this was read as the underside's
        // alone, off the knee line, where the underside's 17 sits a full inch
        // outside the topside's 14. That inch is the "1in. for seams" at 17/18
        // and is still an open question; it is not this quarter inch.
        expect(inseamStretch(draft.rings['topside']!)).toBe(SEAM_ALLOWANCE);
        expect(inseamStretch(draft.rings['underside']!)).toBe(SEAM_ALLOWANCE);
      });

      it('never puts the sewing line outside the piece it is cut from', () => {
        // The invariant that catches a sign gone the wrong way, which is the one
        // mistake here that looks plausible in a table and absurd on screen.
        //
        // Inside *or on*: a net edge is cut on its sewing line, so the two
        // coincide there and "strictly inside" would be the wrong claim.
        for (const [label, ring] of Object.entries(draft.rings)) {
          const cut = cutLine(ring);
          for (const q of flatten(sewingLine(ring), 0.01)) {
            const ok = pointInPath(cut, q) || closestOnPath(cut, q).dist < 1e-6;
            expect(ok, `${label} at (${q.x.toFixed(2)}, ${q.y.toFixed(2)})`).toBe(true);
          }
        }
      });

      it('keeps the sewing line a quarter inch in all the way down a folded turn-up', () => {
        // The turn-up's sides turn a corner at every crease, and a corner is
        // where an offset can go wrong: butt the two stretches end to end and
        // an ear stands out at the corner, a whole allowance across.
        //
        // Each band is its own stretch precisely so that `insetRing` mitres
        // there, and this is the assertion that says it worked. Sampled clear of
        // the creases themselves, where cut and sewing lines are a mitre apart by
        // design rather than a perpendicular quarter inch.
        if (draft.name !== 'Pleated Trousers') return;
        for (const ring of [draft.rings['topside']!, draft.rings['underside']!]) {
          const cut = cutLine(ring);
          const net = sewingLine(ring);
          const deep = bbox(cut).max.y;
          for (const q of flatten(net, 0.005)) {
            // World space is y-down: the turn-up is the bottom 4½in of the piece.
            if (q.y < deep - 4.4 || q.y > deep - 0.1) continue;
            const d = closestOnPath(cut, q).dist;
            expect(d, `sewing line at (${q.x.toFixed(3)}, ${q.y.toFixed(3)})`).toBeCloseTo(SEAM_ALLOWANCE, 3);
          }
        }
      });

      it('leaves the sewing line shorter than the cutting line', () => {
        // Taking an outline in shortens it. Not a tautology given the corners:
        // a mitre that went the wrong way would lengthen it.
        for (const ring of Object.values(draft.rings)) {
          const cut = cutLine(ring);
          const net = sewingLine(ring);
          expect(runLength(net.start, net.segments)).toBeLessThan(runLength(cut.start, cut.segments));
        }
      });
    });
  }
});

/**
 * The allowance on the stretch that is the piece's inseam: the one running to or
 * from the fork, which is the longest stretch on the leg's inner side.
 *
 * Found by geometry rather than by index so it does not have to know how either
 * draft happens to order its ring.
 */
function inseamStretch(ring: AllowedRing): number {
  const cut = cutLine(ring);
  const box = bbox(cut);
  let best = { by: 0, length: -1 };
  let from = ring.start;
  for (const stretch of ring.stretches) {
    const len = runLength(from, stretch.segments);
    // The inseam is the long stretch on the inner (lower-x) half of the piece,
    // running most of the height of the leg.
    const mid = runPointAtLength(from, stretch.segments, len / 2);
    if (len > best.length && len > (box.max.y - box.min.y) * 0.6 && mid.x < (box.min.x + box.max.x) / 2) {
      best = { by: stretch.by, length: len };
    }
    if (stretch.segments.length > 0) from = stretch.segments[stretch.segments.length - 1]!.to;
  }
  if (best.length < 0) throw new Error('inseamStretch: no stretch long enough to be an inseam');
  return best.by;
}
