/**
 * The Müller suit jacket's and its sleeve's own checks.
 *
 * The generic suites (`registry`, `allowances`, `outlines`, `figures`,
 * `overlayReady`) already say both drafts register, close, join and can be laid
 * under their plates. What is here is what only these two chapters can say:
 *
 * - **step 12's final check, run as a check.** *"Check the ease included at the
 *   chest line, the waistline and the hip line and compare these measurements
 *   with the calculations in the measurement chart."* The book prints 58.1, 50.5
 *   and 55.8, and all three depend on the auxiliary measures, both paper gaps,
 *   the hip intake, the dart and the front's own side seam at once — so almost
 *   any misreading moves one of them. The waist is the one that *settled* a
 *   reading (see `jacketSeams.ts#frontSideAbovePocket`), which is why it is
 *   pinned here rather than merely observed.
 * - **the two paper gaps**, which are the thing about this draft most likely to
 *   be got wrong later: 8 cm and 2 cm, both paper and not garment, and both out
 *   of every girth.
 * - **the two chart misprints**, pinned so that changing either is a deliberate
 *   act rather than a drift.
 * - **the sleeve's four chart figures**, which are measured on the coat and are
 *   the only place in either chapter where one draft checks another.
 * - **the cap ease**, which p. 95 puts at 5–8 % industrial and 7–10 % bespoke.
 *   This gives about 8 %, and fig. 5's own traced ink integrates to 8.3 %, so the
 *   assertion is a narrow band round that rather than a range check.
 */

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { deviationFromChord, flatten } from '../../src/geom/path';
import type { Point } from '../../src/geom/types';
import {
  AD_ADD,
  BACK_SIDE_GAP,
  FRONT_HEM_DROP,
  FRONT_SIDE_SEPARATION,
  HIP_ALLOWANCE,
  MULLER_JACKET_EXAMPLE_MEASURES,
  SD_ADD,
  SIDE_PANEL_SLANT,
  deriveMullerJacket,
  draftMullerJacket,
} from '../../src/draft/muller/basicJacket';
import {
  draftMullerJacketPieces,
  mullerJacketArmhole,
  mullerJacketEase,
} from '../../src/draft/muller/jacketPieces';
import { mullerJacketBreaks } from '../../src/draft/muller/jacketJoins';
import { dartMiddleLineAtHem, mullerJacketGrainlines } from '../../src/draft/muller/jacketAnnotations';
import { draftMullerSleeve } from '../../src/draft/muller/twoPieceSleeve';
import { draftMullerSleevePieces, mullerSleeveCapEase } from '../../src/draft/muller/twoPieceSleevePieces';
import { validateMullerJacket } from '../../src/draft/mullerMeasures';
import { edgeLength } from '../../src/geom/arclen';

const m = MULLER_JACKET_EXAMPLE_MEASURES;
const { points: p, d } = draftMullerJacket(m);
const { edges, pocket } = draftMullerJacketPieces(m);

/** How far `q` is from a flattened run — point-to-SEGMENT, per `docs/mistakes.md` §13. */
function nearest(run: readonly Point[], q: Point): number {
  let best = Infinity;
  for (let i = 1; i < run.length; i += 1) {
    const a = run[i - 1]!;
    const b = run[i]!;
    const vx = b.x - a.x;
    const vy = b.y - a.y;
    const t = Math.max(0, Math.min(1, ((q.x - a.x) * vx + (q.y - a.y) * vy) / (vx * vx + vy * vy)));
    best = Math.min(best, Math.hypot(q.x - (a.x + vx * t), q.y - (a.y + vy * t)));
  }
  return best;
}

describe('the measurement chart, p. 80', () => {
  it('derives the auxiliary measures the chart prints', () => {
    expect(d.neckWidth).toBeCloseTo(8, 10);
    expect(d.armholeDepth).toBeCloseTo(26.8, 10);
    expect(d.length).toBeCloseTo(77, 10);
    expect(d.backWidth).toBeCloseTo(20.8, 10);
    expect(d.scyeWidth).toBeCloseTo(15.7, 10);
    expect(d.chestWidth).toBeCloseTo(21.3, 10);
    expect(d.abdomenWidth).toBeCloseTo(21.8, 10);
    expect(d.totalWidth).toBeCloseTo(57.8, 10);
    expect(d.chestEase).toBeCloseTo(7.8, 10);
  });

  it('reads Bwl and Sd off the FORMULAS and the figures, not off the chart’s own two misprinted values', () => {
    // ¼ Bh, which is what the chart's own formula says and what all twelve figures
    // label. The chart prints 46.0, which is the waistcoat chapter's value.
    expect(d.backWaistLength).toBeCloseTo(44.25, 10);
    // ⅛ Cg + 12.1, inside the chart's stated 12 to 12.5, and the only value from
    // which its own next row (Ad = Sd + 2 to 2.5 = 26.8) closes. The chart prints
    // 25.0 — again the waistcoat's.
    expect(d.scyeDepth).toBeCloseTo(24.6, 10);
    expect(SD_ADD + AD_ADD).toBeCloseTo(14.3, 10);
  });

  it('takes the hip depth from the WAISTLINE, not from the nape', () => {
    expect(-p.hipCB.y).toBeCloseTo(d.backWaistLength + d.hipDepth, 10);
    expect(d.hipDepth).toBeCloseTo(22.125, 10);
  });

  it('floors the abdomen width at the chest width, as the chart’s own footnote says', () => {
    // "Do not take the abdomen width into account if the abdomen width is smaller
    // than the chest width. In this case, use the same amount as for the chest width."
    const slim = deriveMullerJacket({ ...m, waist: 78 });
    expect(slim.abdomenWidth).toBeCloseTo(slim.chestWidth, 10);
  });

  it('switches the back width formula above a 100 cm chest, continuously', () => {
    const at100 = deriveMullerJacket({ ...m, chest: 100 }).backWidth;
    const just = deriveMullerJacket({ ...m, chest: 100.01 }).backWidth;
    expect(Math.abs(just - at100)).toBeLessThan(0.01);
  });
});

describe('step 12’s final check, p. 89', () => {
  const ease = mullerJacketEase(m);

  it('reaches the book’s own half chest of 58.1', () => {
    expect(ease.chestFinished / 2).toBeCloseTo(58.1, 6);
  });

  // The one that settled two readings, and the one that does not agree exactly.
  // The front's side seam is read on its DRAWN shape, and how much shape there is
  // room for depends on where it ENDS — the pocket opening's outer corner, which the
  // tapered mouth raises 0.2 cm (mistakes.md §39), putting the half waist at 50.43
  // against the book's 50.50. Held at seven hundredths rather
  // than loosened: taking FRONT_WAIST_SUPPRESSION down to 0.835 would restore the
  // 50.5 and walk away from the 0.97 to 1.17 fig. 12 draws, and which of the two
  // gives is the tailor's to say. Listed on the module.
  it('comes within a millimetre of the book’s own half waist of 50.5', () => {
    expect(Math.abs(ease.waistFinished / 2 - 50.5)).toBeLessThan(0.1);
    // ...and is UNDER it, not over: this records which way the taper moved it.
    expect(ease.waistFinished / 2).toBeLessThan(50.5);
  });

  it('reaches the book’s own half hip of 55.8', () => {
    expect(ease.hipFinished / 2).toBeCloseTo(55.8, 6);
  });

  it('reports the eases the book reports beside them', () => {
    expect(Math.abs(ease.waistEase / 2 - 5.5)).toBeLessThan(0.1);
    expect(ease.hipEase / 2).toBeCloseTo(4.8, 6);
  });
});

describe('step 12’s grainlines', () => {
  // Four segments each — the line, then the arrowhead's two sides and its base.
  const lines = mullerJacketGrainlines(p);
  const [back, side] = [lines[0], lines[4]];

  it('runs the back’s along the centre back seam’s straight lower part', () => {
    expect(back).toEqual([p.cbHem, p.cbWaist]);
  });

  // The back's line lies ON the centre back seam, so the head is the only mark the
  // piece carries — 1.2 across, apex at the middle of the run, as fig. 12 draws it.
  it('gives each grainline the arrowhead fig. 12 draws, which is all the back has', () => {
    expect(lines).toHaveLength(8);
    const [apex, left] = lines[1]!;
    const right = lines[2]![1];
    expect(apex).toEqual({ x: (p.cbHem.x + p.cbWaist.x) / 2, y: (p.cbHem.y + p.cbWaist.y) / 2 });
    expect(Math.hypot(right.x - left.x, right.y - left.y)).toBeCloseTo(1.2, 10);
  });

  it('squares the side panel’s to that piece’s hem, at the middle of it', () => {
    const hem = { x: p.sidePanelFrontHem.x - p.sidePanelBackHem.x, y: p.sidePanelFrontHem.y - p.sidePanelBackHem.y };
    const line = { x: side![1].x - side![0].x, y: side![1].y - side![0].y };
    expect((hem.x * line.x + hem.y * line.y) / (Math.hypot(hem.x, hem.y) * Math.hypot(line.x, line.y))).toBeCloseTo(0, 10);
    // Fig. 12 draws it at 36.84 in its own frame, a quarter of a centimetre behind
    // the hem's midpoint, and takes it 2 cm past the waistline it stops on here.
    expect(side![0].x).toBeCloseTo(36.84, 0);
    expect(side![1].y).toBeCloseTo(p.waistCB.y, 10);
  });

  // pp. 101-103's front grainline runs down this line; the block draws no grainline
  // on the front, so what is checked here is only that the foot is on both lines.
  it('puts the dart middle line’s foot on the front hemline, square to it', () => {
    const foot = dartMiddleLineAtHem(p);
    const hem = { x: p.frontSideHem.x - p.cfHem.x, y: p.frontSideHem.y - p.cfHem.y };
    const line = { x: p.dartTip.x - foot.x, y: p.dartTip.y - foot.y };
    expect((hem.x * line.x + hem.y * line.y) / (Math.hypot(hem.x, hem.y) * Math.hypot(line.x, line.y))).toBeCloseTo(0, 10);
    expect((foot.x - p.cfHem.x) / (p.frontSideHem.x - p.cfHem.x)).toBeGreaterThan(0);
    expect((foot.x - p.cfHem.x) / (p.frontSideHem.x - p.cfHem.x)).toBeLessThan(1);
  });
});

describe('the two paper gaps', () => {
  it('lays the side panel 8 cm in front of the back width line on the chest line', () => {
    expect(p.sidePanelBackChest.x - p.bwChest.x).toBeCloseTo(BACK_SIDE_GAP, 10);
  });

  it('lays the side panel 2 cm behind the front on the hip line, where neither edge is slanted', () => {
    expect(p.frontSideHip.x - p.sidePanelFrontHip.x).toBeCloseTo(FRONT_SIDE_SEPARATION, 10);
  });

  it('slants the side panel a further 1 cm at the chest line, which is the book’s own accounting of Sw + 3', () => {
    expect(p.frontSideChest.x - p.sidePanelFrontChest.x).toBeCloseTo(FRONT_SIDE_SEPARATION + SIDE_PANEL_SLANT, 10);
    // Sw + 3 = the armhole, plus the separation, plus the slant. The book spells it out.
    expect(p.frontPitchChest.x - p.sidePanelBackChest.x).toBeCloseTo(d.scyeWidth + 3, 10);
  });

  it('keeps both gaps OUT of the finished girths', () => {
    // The half chest is the whole drawn span less both gaps, and it is the book's
    // own 58.1 rather than the 68.8 the paper measures.
    expect(p.chestCF.x - p.cbChest.x).toBeGreaterThan(mullerJacketEase(m).chestFinished / 2 + 10);
  });
});

describe('step 8’s hip check', () => {
  it('takes the intake off the front side seam, and keeps it inside the book’s 3 cm', () => {
    const intake = p.sidePanelBackHip.x - p.sidePanelBackHipMark.x;
    expect(intake).toBeGreaterThan(0);
    expect(intake).toBeLessThan(3);
  });

  it('starts the tape at the chest width from the front pitch line, NOT at the centre front', () => {
    // Half a centimetre apart, and it is the whole of why fig. 8's own 57.3 label
    // and step 12's 55.8 differ.
    expect(p.hipCw.x).toBeCloseTo(p.frontPitchHip.x + d.chestWidth, 10);
    expect(p.waistCF.x - p.hipCw.x).toBeCloseTo(0.5, 1);
  });

  it('is measured with the book’s own +6.3, which is fig. 8’s printed 57.3', () => {
    expect(m.hip / 2 + HIP_ALLOWANCE).toBeCloseTo(57.3, 10);
  });
});

describe('the seams', () => {
  it('draws the centre back plumb above the ½-scye-depth point and hollow below it', () => {
    expect(p.halfSd.x).toBe(0);
    // Hollow: the drawn seam runs inside the chord from the ½-scye-depth point to
    // the taper point, which is what "slightly hollow" means and what fig. 12 draws.
    const chordAtChest = (p.cbWaist.x * (p.halfSd.y - p.chestCB.y)) / (p.halfSd.y - p.cbWaist.y);
    expect(p.cbChest.x).toBeLessThan(chordAtChest);
  });

  it('runs the back’s side seam below the hip PARALLEL to the tapered centre back, not plumb', () => {
    const seam = { x: p.backHemSide.x - p.backHipSide.x, y: p.backHemSide.y - p.backHipSide.y };
    const cb = { x: p.cbHem.x - p.cbHipGuide.x, y: p.cbHem.y - p.cbHipGuide.y };
    expect(seam.x / seam.y).toBeCloseTo(cb.x / cb.y, 6);
    expect(seam.x).toBeGreaterThan(0.2);
  });

  it('ends the side panel’s back edge halfway between its two guidelines at the ¼-scye-depth line', () => {
    const ruled = p.sidePanelBackUpperWaist.x +
      ((p.sidePanelBackChest.x - p.sidePanelBackUpperWaist.x) *
        (p.quarterSdFront.y - p.sidePanelBackUpperWaist.y)) /
        (p.sidePanelBackChest.y - p.sidePanelBackUpperWaist.y);
    expect(p.sidePanelUnderarm.x).toBeCloseTo((ruled + p.sidePanelBackChest.x) / 2, 8);
  });

  /**
   * The one curve in this chapter that is not argued from the book at all.
   *
   * `npm run trace` writes the tailor's clicks in the draft's own centimetres, and
   * this is that file read back as a check: the drafted armhole has to pass through
   * every one of them. It is the strongest evidence in the chapter — the book says
   * only "Draw the armhole on the front and side panel pattern" — and it caught a
   * reading the draft had made twice, that the armhole is at its lowest where it
   * meets the chest line.
   *
   * Fig. 12's own ink, traced in the figure's native raster, agrees with the clicks
   * to under a millimetre, so this pins both.
   */
  it('passes through every point the tailor traced on the side panel armhole', () => {
    const doc = JSON.parse(
      readFileSync('docs/sources/muller/jacket/clicked-the-seam.json', 'utf8'),
    ) as { points: [number, number][] };
    const run = flatten(edges['side panel scye']!, 0.005);
    const off = doc.points.map(([x, y]) => nearest(run, { x, y }));
    expect(Math.max(...off)).toBeLessThan(0.1);
  });

  it('keeps the back armhole shallow — the book’s "armhole not too round"', () => {
    const hollow = deviationFromChord(edges['back scye']!.start, edges['back scye']!.segments);
    expect(hollow).toBeGreaterThan(0.2);
    expect(hollow).toBeLessThan(0.7);
  });

  it('leaves the two side-seam pairs the same length, which is what says the gaps are paper', () => {
    const back = edgeLength(edges['back side seam']!);
    const side = edgeLength(edges['side panel back seam']!);
    expect(Math.abs(back - side)).toBeLessThan(0.1);
  });

  /**
   * *"Measure the pocket entry and lengthen the upper line to the right."*
   *
   * The mouth's two edges are sewn to one welt, so they have to match, and the
   * book's sentence is that rule written down. The draft dropped it for a stretch
   * — the opening was run out to the side seam instead, which bought room for a
   * bigger waist suppression and left the mouth 0.5 cm short at the bottom. The
   * tailor saw it on the drawn piece before anything here did.
   */
  it('cuts the pocket mouth the same length top and bottom', () => {
    expect(edgeLength(edges['pocket opening']!)).toBeCloseTo(edgeLength(edges['pocket entry']!), 8);
  });

  /**
   * And where the mouth STOPS is fig. 12's, not the pitch line's — the running text
   * ends the entry nowhere (`basicJacket.ts#POCKET_MOUTH_BEYOND_PITCH`). Both
   * corners, read off the figure's native 200 ppi raster and off the committed 150
   * dpi frame; the pair of readings is 0.2 cm wide, so the tolerance is that.
   *
   * Pinned because everything else round the pocket hangs on it: move this and the
   * half waist, the suppression and the seam-pair length all move with it.
   */
  it('ends the mouth where fig. 12 draws it, not at the front pitch line', () => {
    const drawn = { openOuter: { x: 46.1, y: -49.9 }, entryOuter: { x: 47.5, y: -50.8 } };
    for (const [name, want] of Object.entries(drawn)) {
      const got = pocket[name as 'openOuter' | 'entryOuter'];
      expect(Math.hypot(got.x - want.x, got.y - want.y)).toBeLessThan(0.2);
    }
    // ...and that is a good 0.8 cm past the 6.5 point the entry is placed from.
    expect(p.pocketPitch.x - pocket.entryOuter.x).toBeGreaterThan(0.8);
  });

  // The pair the pocket's 0.7 is about: sewn to each other, and brought together by
  // the front's hem hanging that 0.7 below the hemline. Without any drop the front
  // is 0.68 the shorter, which is what said the drop was length and not a drawing
  // slip; with the mouth read as a taper (mistakes.md §39) the 0.7 gives back most
  // but not all of it and the front is left 0.18 short. It would take about 0.88 to
  // close, and the book dimensions 0.7 twice — so the residual is recorded here and
  // listed on the module rather than fitted away.
  it('leaves the front’s back edge within 0.2 cm of the side panel’s front edge, the front the shorter', () => {
    const front =
      edgeLength(edges['front side seam, chest to pocket']!) + edgeLength(edges['front side seam, pocket to hem']!);
    const side = edgeLength(edges['side panel front seam']!);
    expect(front - side).toBeGreaterThan(-0.25);
    expect(front - side).toBeLessThan(0);
  });

  // Step 10 draws ONE line — at that stage the front and the side panel are still
  // one piece — and step 12 cuts both seams square to it. The side panel keeps that
  // line; the front's own hem is it carried down by FRONT_HEM_DROP, parallel, which
  // is what fig. 12 draws as a pair of parallels 0.69 apart.
  it('lays the hemline straight through both pieces, with the front’s hem parallel 0.7 below', () => {
    const hemY = (x: number) =>
      p.cfHemline.y +
      ((x - p.cfHemline.x) * (p.sidePanelBackHem.y - p.cfHemline.y)) / (p.sidePanelBackHem.x - p.cfHemline.x);
    expect(p.sidePanelFrontHem.y).toBeCloseTo(hemY(p.sidePanelFrontHem.x), 8);
    expect(p.cfHem.y).toBeCloseTo(hemY(p.cfHem.x) - FRONT_HEM_DROP, 8);
    expect(p.frontSideHem.y).toBeCloseTo(hemY(p.frontSideHem.x) - FRONT_HEM_DROP, 8);
    // ...and both lower seams meet their own hem square — p. 90's "The front side seam
    // and the side panel were drafted perpendicular to the hem and do not need to be
    // checked."
    const hem = { x: p.sidePanelBackHem.x - p.cfHemline.x, y: p.sidePanelBackHem.y - p.cfHemline.y };
    for (const [hip, corner] of [
      [p.frontSideHip, p.frontSideHem],
      [p.sidePanelFrontHip, p.sidePanelFrontHem],
    ] as const) {
      const seam = { x: corner.x - hip.x, y: corner.y - hip.y };
      expect(seam.x * hem.x + seam.y * hem.y).toBeCloseTo(0, 8);
    }
  });
});

describe('the joins, and p. 90’s own "Check the Seam Transitions"', () => {
  const breaks = mullerJacketBreaks(m);

  it('crosses the centre back square at the nape, because it is a mirror join', () => {
    expect(Math.abs(breaks.centreBackSeam)).toBeLessThan(0.5);
  });

  it('leaves the back side seam’s corner standing, which is what p. 90 asks to be blended', () => {
    // "In the example, the armhole on the front side seam will be lowered and
    // slightly blended at the side panel. Blend the back side seam." Reported, not
    // driven to zero — driving it to zero would be drafting something else.
    expect(Math.abs(breaks.sideSeam)).toBeGreaterThan(1);
  });

  it('carries the armhole across the FRONT side seam almost without a corner', () => {
    // 0.23°, and nothing aimed at it: it fell out of `FRONT_SCYE_BEARING`, which was
    // read off fig. 4's own near-circular lower armhole after the tailor called the
    // run wonky. Drawn `flat` into that corner the break was 12.6°. So the book's
    // "will be lowered and slightly blended at the side panel" describes ITS example,
    // and this draft's two armholes already meet. Held loose either way — this is a
    // corroboration, not a target.
    expect(Math.abs(breaks.sidePanelSeam)).toBeLessThan(2);
  });
});

describe('the sleeve, pp. 91–94', () => {
  const armhole = mullerJacketArmhole(m);
  const { d: sd } = draftMullerSleeve(m);

  it('measures the coat’s armhole to the book’s own printed Ah and Ac', () => {
    expect(armhole.height).toBeCloseTo(43.8, 0);
    // Ac, the book's own printed 55.0 against this draft's 55.33. It went 0.6 over
    // while the side panel's armhole was being settled on a depth; drawn through the
    // low point the tailor traced it came back inside half a centimetre, and fairing
    // the front's own lower armhole (`FRONT_SCYE_BEARING`) added a further 0.11.
    expect(armhole.circumference).toBeCloseTo(55.0, 0);
  });

  it('reaches the chart’s cap height and sleeve width off them', () => {
    expect(sd.capHeight).toBeCloseTo(17.7, 0);
    expect(sd.sleeveWidth).toBeCloseTo(28.0, 0);
  });

  it('puts the elbow line where fig. 1 draws it, which is the only place the text gives no figure', () => {
    expect(-draftMullerSleeve(m).points.elbowCentre.y).toBeCloseTo(38.59, 1);
  });

  it('brings the front sleeve fold back onto the baseline at the hem', () => {
    const { points } = draftMullerSleeve(m);
    expect(points.foldHem.x).toBeCloseTo(0, 10);
    expect(points.foldElbow.x).toBeCloseTo(1.5, 10);
  });

  it('swings ½ the hem width diagonally onto the back sleeve length', () => {
    const { points } = draftMullerSleeve(m);
    const swung = Math.hypot(points.backFoldHem.x - points.foldHem.x, points.backFoldHem.y - points.foldHem.y);
    expect(swung).toBeCloseTo(15, 6);
  });

  it('sets both forearm seams 2 cm off the fold, so the under sleeve is 4 cm the narrower', () => {
    const { points } = draftMullerSleeve(m);
    expect(points.underFrontElbow.x - points.upperFrontElbow.x).toBeCloseTo(4, 10);
  });

  it('swings the 2.2 onto the squared horizontal, so the two back corners are 6.2 cm apart', () => {
    const { points } = draftMullerSleeve(m);
    // The book's own two sentences: 2 cm along the lower-sleeve guideline gives the
    // under sleeve's corner and the horizontal, and the 2.2 is a tape swung from the
    // 1/4-scye-width-plus-1-cm point onto it. Read as a plumb drop, capBack would land
    // on quarterSwPlus1's own x.
    expect(points.underCapBack.y).toBeCloseTo(points.capBack.y, 10);
    expect(Math.hypot(points.capBack.x - points.quarterSwPlus1.x, points.capBack.y - points.quarterSwPlus1.y))
      .toBeCloseTo(2.2, 10);
    // Fig. 6 draws the two corners 6.2 apart and this gives 6.33 — the coat's armhole
    // arriving 0.2 over the book's printed Ac, carried into the sleeve through it.
    expect(points.capBack.x - points.underCapBack.x).toBeCloseTo(6.33, 1);
  });

  // p. 95 wants 5-8 % industrial, 7-10 % bespoke. Fig. 5's own ink, traced at 400 dpi
  // and integrated, comes to 59.3 cm, which against the chart's own Ac of 55.0 is
  // 7.8 %. This draft gives 8.0 %. Asserted round that.
  it('reaches the book’s cap ease, at about 8 %', () => {
    const ease = mullerSleeveCapEase(m);
    expect(ease.easePercent).toBeGreaterThan(7);
    expect(ease.easePercent).toBeLessThan(9);
  });

  it('gives the two halves their own hindarm above the elbow, and the same length', () => {
    const { edges: se } = draftMullerSleevePieces(m);
    // Off different corners — capBack and underCapBack — so they are different edges,
    // and they have to come out equal or the seam cannot be sewn.
    // The two hindarms drift apart as the sleeve widens, and neither hindarm bow can
    // pull them back — a whole centimetre on the under one moves the gap by 0.03. So
    // this is a check on the COAT's armhole as much as on the sleeve, and it went over
    // 0.15 while the side panel's armhole was too long.
    const gap = Math.abs(edgeLength(se['upper sleeve hindarm']!) - edgeLength(se['under sleeve hindarm']!));
    expect(gap).toBeLessThan(0.15);
  });
});

describe('the validator', () => {
  it('accepts a chest below the waist, because the book’s own next chapters draft one', () => {
    expect(validateMullerJacket({ ...m, chest: 95, waist: 100, hip: 104 })).toEqual([]);
  });

  it('refuses a body too short for the jacket length to reach past the waist', () => {
    expect(validateMullerJacket({ ...m, bodyHeight: 50 }).join(' ')).toMatch(/too short/);
  });
});
