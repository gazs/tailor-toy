/**
 * The S.B. Hacking (Sports) Jacket — MTOC Diagram 19, pp. 107–109.
 *
 * Three things are worth pinning here and the generic suites pin none of them:
 *
 * - **the derivation.** p. 107 says the draft is the lounge adapted, so every point on
 *   the back the book does not move must resolve exactly where the lounge's does — a
 *   wiring check on `variantDefs`, not a tolerance;
 * - **the flare and the slit**, which are what make this a hacking jacket: an inch
 *   either side of D at the seat, an inch and a half at the hem, the seam split at the
 *   tack, and the lower stretch carrying an inlay instead of a seam;
 * - **the waist at 32**, where p. 109 prints a bare ½ waist and its plate draws 2½in
 *   more. The reconciliation is that the tape measures **cloth** and steps the
 *   suppression; the tests hold the identity that says so, the drawn dots it lands on,
 *   and the book's own side-seam check, which fails if the tape is laid flat instead.
 */

import { describe, expect, it } from 'vitest';

import { draftJacket, type JacketPointId } from '../../src/draft/mtoc/loungeJacket';
import {
  HACKING_EXAMPLE_MEASURES,
  HEM_FLARE,
  INLAY,
  SKIRT_FLARE,
  draftHacking,
  frontDart,
  pocketMouth,
  underArmDart,
  type HackingPointId,
} from '../../src/draft/mtoc/hackingJacket';
import { draftHackingPieces, hackingEase, sideSeamCheck } from '../../src/draft/mtoc/hackingJacketPieces';
import { FRONT_DART_WIDTH, POCKET_MOUTH } from '../../src/draft/mtoc/loungeJacket';

const m = HACKING_EXAMPLE_MEASURES;
const lounge = draftJacket(m).points;
const hacking = draftHacking(m).points;

/** The ids whose records this draft replaces. Everything else on the back is the lounge's. */
const REPLACED: readonly string[] = ['19', 'C', '34', 'F', '23', '32', '37', '38', '39', 'H', '41', 'LN', 'LP'];

describe('"the same lines as those depicted in the Lounge Draft… with certain differences"', () => {
  it('resolves every unmoved point on the back exactly where the lounge does', () => {
    const backIds = (Object.keys(hacking) as HackingPointId[]).filter(
      (id) => id in lounge && !REPLACED.includes(id) && ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13', '14', '15', '16', '17', '18', 'A', 'B', 'D', 'BM'].includes(id),
    );
    expect(backIds.length).toBeGreaterThan(20);
    for (const id of backIds) {
      const l = lounge[id as JacketPointId];
      expect(hacking[id].x, `${id}.x`).toBeCloseTo(l.x, 10);
      expect(hacking[id].y, `${id}.y`).toBeCloseTo(l.y, 10);
    }
  });

  it('widens the front neck by the quarter inch the book names — "a little more than in the lounge"', () => {
    expect(hacking['23'].x - hacking['21'].x).toBeCloseTo(m.chest / 3 / 6 + 6 / 6 + 0.75, 10);
    expect(hacking['23'].x - lounge['23'].x).toBeCloseTo(0.25, 10);
    // 24, 40 and N ride on 23, so they move with it and nothing else does.
    expect(hacking['24'].x - lounge['24'].x).toBeCloseTo(0.25, 10);
  });

  it('does not use the seat measure at all — the flare is style', () => {
    const bigSeat = draftHacking({ ...m, seat: 48 }).points;
    for (const id of ['34', '19', 'C', 'F'] as HackingPointId[]) {
      expect(bigSeat[id].x, `${id} moved with the seat`).toBeCloseTo(hacking[id].x, 10);
    }
    // ...where the lounge's 34 does move with it.
    expect(draftJacket({ ...m, seat: 48 }).points['34'].x).not.toBeCloseTo(lounge['34'].x, 3);
  });
});

describe('the skirt', () => {
  it('puts 19 and 34 an inch either side of D, and C and F an inch and a half', () => {
    expect(hacking['19'].x - hacking['D'].x).toBeCloseTo(SKIRT_FLARE, 10);
    expect(hacking['D'].x - hacking['34'].x).toBeCloseTo(SKIRT_FLARE, 10);
    expect(hacking['C'].x - hacking['D'].x).toBeCloseTo(HEM_FLARE, 10);
    expect(hacking['D'].x - hacking['F'].x).toBeCloseTo(HEM_FLARE, 10);
    // Both a little above the bottom line — "this gives a certain rounded contour".
    expect(hacking['C'].y).toBeGreaterThan(hacking['4'].y);
    expect(hacking['F'].y).toBeCloseTo(hacking['C'].y, 10);
  });

  it('cuts the slit as long as the plate draws it, a shade under the stated 5½in', () => {
    // "The side slits… are made 5 1/2in to 6 1/4in long. They are tacked at 19 and 34."
    // The length is not drafted — it is the seat line down to the hem, so it falls out of
    // the flare and of HEM_RISE. It comes to 5.47in, which is 0.03in under the book's own
    // minimum and is exactly what the engraving draws: 19 at y=3035 px, C at 3583, 548 px
    // at 99.84 px/in = 5.49in. Pinned at the drawn figure, not at the stated range.
    expect(sideSeamCheck(m).slit).toBeCloseTo(5.47, 2);
  });

  it('cuts the inlay OUTSIDE the book\'s slit edge, and folds back onto it', () => {
    const { rings, edges, points } = draftHackingPieces(m);
    for (const piece of ['back', 'forepart'] as const) {
      const allowances = rings[piece]!.stretches.map((s) => s.by);
      expect(allowances, `${piece} has an inlaid stretch`).toContain(INLAY);
      expect(allowances, `${piece} still seams the rest`).toContain(0.25);
    }
    // The drafted edge is the CUT line everywhere in this chapter, so an inlay has to be
    // drawn outside the book's line rather than taken out of it: the back's slit edge is
    // 19 -> C, and the piece is cut an inch in front of that; the forepart's is 34 -> F,
    // cut an inch behind it. Get this backwards and the coat loses two inches of skirt.
    const backCut = edges['back vent']!;
    expect(backCut.start.x - points['19'].x).toBeCloseTo(INLAY, 1);
    const foreCut = edges['forepart vent']!;
    expect(points['34'].x - foreCut.start.x).toBeCloseTo(INLAY, 1);
  });

  it('passes the book\'s own check — "the respective lengths of back and forepart side-seams must agree"', () => {
    // The check is on this very page, so it is evidence about the waist reading as much as
    // about the hem: laid straight, the bare 1/2 waist puts 33 nearly three inches in front
    // of B and the two runs differ by 1.04in. Read as cloth they agree to an eighth.
    expect(Math.abs(sideSeamCheck(m).difference)).toBeLessThan(0.15);
  });
});

describe('the waist — "apply ½ waist measure from 5 to 32", read as cloth', () => {
  it('leaves exactly ½ waist of cloth between 5 and 32', () => {
    // The tape steps the suppression, because the waist line it is laid along is not all
    // cloth: the pieces stand apart between B and 33 and the two darts are intakes. This
    // identity IS the construction — if it does not hold, `waistPoint` is wrong.
    const surplus = hacking['30'].x - hacking['32'].x;
    const cloth = hacking['32'].x - hacking['5'].x - surplus - FRONT_DART_WIDTH;
    expect(cloth).toBeCloseTo(m.waist / 2, 10);
  });

  it('lands 32 and the suppression where the plate draws them', () => {
    // No ease figure anywhere, and the drawn dots come out inside this plate's own
    // scatter (0.14in mean, 0.33in worst over 37 landmarks).
    expect(hacking['32'].x).toBeCloseTo(19.03, 0);
    expect(hacking['30'].x - hacking['32'].x).toBeCloseTo(1.724, 0);
    expect(hacking['30'].x - hacking['E'].x).toBeCloseTo(0.614, 1);
    expect(hacking['33'].x - hacking['B'].x).toBeCloseTo(1.015, 0);
  });

  it('keeps the under-arm dart inside the lounge\'s stated ¾in cap', () => {
    // "This dart should never be suppressed more than 3/4in" (p. 97, shared construction).
    // Read as a bare 1/2 waist laid STRAIGHT the same dart takes 1 7/16in, and the coat
    // finishes two inches under the body — which is what says the tape does not lie flat.
    expect(underArmDart(hacking).width).toBeLessThan(0.75);
    expect(underArmDart(hacking).width).toBeCloseTo(0.625, 3);
    expect(hackingEase(m).waistFinished).toBeCloseTo(34.75, 2);
  });
});

describe('the front', () => {
  it('rolls to a button at the waist — "41 is located on the dropped suppression line"', () => {
    expect(hacking['41'].x - hacking['22'].x).toBeCloseTo(1.5, 10);
    expect(hacking['2'].y - hacking['41'].y).toBeCloseTo(0.375, 10);
    // ...where the lounge's top button is 3in below the chest line, six inches higher.
    expect(lounge['41'].y - hacking['41'].y).toBeGreaterThan(4);
  });

  it('steepens the gorge — "H from 40 is ¾″"', () => {
    expect(hacking['40'].x - hacking['H'].x).toBeCloseTo(0.75, 10);
    expect(hacking['H'].y).toBeCloseTo(hacking['40'].y, 10);
  });

  it('slopes the pocket without lengthening it', () => {
    const mouth = pocketMouth(hacking);
    expect(Math.hypot(mouth.front.x - mouth.back.x, mouth.front.y - mouth.back.y)).toBeCloseTo(POCKET_MOUTH, 10);
    expect(mouth.front.y).toBeGreaterThan(mouth.back.y);
  });

  it('places 39 on the Diagram 19 waist mark and ends both darts on the sloped pocket', () => {
    expect(hacking['39'].x).toBeCloseTo(15.125, 6);
    expect(hacking['39'].y).toBe(hacking['2'].y);
    const front = frontDart(hacking);
    expect(front.belly).toEqual(hacking['39']);
    expect(front.width).toBe(0.5);
    expect(front.tipUp.x).toBe(front.belly.x);
    expect(front.tipDown.x).toBe(front.belly.x);
    expect(hacking['1'].y - front.tipUp.y).toBeCloseTo(4.25, 10);
    expect(hacking['1'].y - underArmDart(hacking).tipUp.y).toBeCloseTo(2, 10);
    const { back, front: end } = pocketMouth(hacking);
    for (const { tipDown } of [front, underArmDart(hacking)]) {
      const t = (tipDown.x - back.x) / (end.x - back.x);
      expect(t).toBeGreaterThan(0);
      expect(t).toBeLessThan(1);
      expect(tipDown.y).toBeCloseTo(back.y + t * (end.y - back.y), 10);
    }
  });

  it('rounds the lapel edge as this plate draws it, not as the lounge does', () => {
    // The making-up round: the cut edge bows out so the finished one does not fall away
    // ("The finished edge of the lapel should be almost dead straight; this could not be
    // accomplished if the round were not added" — p. 98). This roll is 13 1/3in long, two
    // and a half times the lounge's, and the drawn round is 0.89in against its 0.26in.
    const { edges } = draftHackingPieces(m);
    const run = edges['lapel edge']!;
    const a = run.start;
    const b = run.segments[run.segments.length - 1]!.to;
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    let deepest = 0;
    for (const seg of run.segments) {
      const pts = seg.kind === 'cubic' ? [seg.c1, seg.c2, seg.to] : [seg.to];
      for (const q of pts) {
        // distance from the LP->41 chord, positive toward the front
        const off = ((q.x - a.x) * (b.y - a.y) - (q.y - a.y) * (b.x - a.x)) / len;
        deepest = Math.max(deepest, Math.abs(off));
      }
    }
    // Control points overshoot the curve itself, so this is a bound rather than the depth.
    expect(deepest).toBeGreaterThan(0.5);
    expect(deepest).toBeLessThan(1.5);
  });

  it('draws the bottom and the front as one traced run from F round to 41', () => {
    const { edges } = draftHackingPieces(m);
    expect(edges['forepart hem']).toBeUndefined();
    const run = edges['hem and front edge']!;
    expect(run.start.x).toBeCloseTo(hacking['F'].x, 10);
    expect(run.start.y).toBeCloseTo(hacking['F'].y, 10);
    const last = run.segments[run.segments.length - 1]!;
    expect(last.to.x).toBeCloseTo(hacking['41'].x, 6);
    expect(last.to.y).toBeCloseTo(hacking['41'].y, 6);
  });
});
