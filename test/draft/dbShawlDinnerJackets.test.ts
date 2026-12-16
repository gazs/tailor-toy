/**
 * The D.B. and shawl-collar dinner jackets — MTOC Diagram 22, pp. 116–117.
 *
 * Both are variations of a variation, and the two things worth pinning are the ones the
 * generic suites cannot: that every point p. 117 does not name resolves exactly where the
 * S.B. dinner jacket's does, and that the seven sentences it does print land where they
 * say — including Section B's ⅓ at 40, which is one glyph away from Section A's ⅙.
 */

import { describe, expect, it } from 'vitest';

import { DINNER_EXAMPLE_MEASURES, draftDinner, type DinnerPointId } from '../../src/draft/mtoc/dinnerJacket';
import { OVERLAP, dbButtons, draftDbDinner } from '../../src/draft/mtoc/dbDinnerJacket';
import { draftDbDinnerPieces } from '../../src/draft/mtoc/dbDinnerJacketPieces';
import { draftShawl, shawlWidths } from '../../src/draft/mtoc/shawlDinnerJacket';
import { draftShawlPieces } from '../../src/draft/mtoc/shawlDinnerJacketPieces';
import { lapelMeasures } from '../../src/draft/lapel';
import { flatten } from '../../src/geom/path';

const m = DINNER_EXAMPLE_MEASURES;
const sb = draftDinner(m).points;
const db = draftDbDinner(m).points;
const shawl = draftShawl(m).points;

/** The records p. 117 replaces, in either section. Everything else is Diagram 21's. */
const OWN: readonly string[] = ['40', 'L', '41', 'N', 'LP', 'LB', 'X', 'Y', 'Z'];

describe('"its back section being produced exactly as that of the single-breasted model"', () => {
  it('resolves every point p. 117 does not name exactly where the S.B. dinner jacket does', () => {
    for (const id of Object.keys(sb) as DinnerPointId[]) {
      if (OWN.includes(id) || id === 'FR' || id === 'RD') continue;
      for (const [name, v] of [['D.B.', db], ['shawl', shawl]] as const) {
        expect((v as Record<string, { x: number; y: number }>)[id]!.x, `${name} ${id}.x`).toBeCloseTo(sb[id].x, 10);
        expect((v as Record<string, { x: number; y: number }>)[id]!.y, `${name} ${id}.y`).toBeCloseTo(sb[id].y, 10);
      }
    }
  });
});

describe('Section A, the D.B. front', () => {
  it('40 is ⅙ working + 1 below 24, and L ⅓ working − 1 in front of it, level', () => {
    expect(db['24'].y - db['40'].y).toBeCloseTo(18 / 6 + 1, 10);
    expect(db['L'].x - db['40'].x).toBeCloseTo(18 / 3 - 1, 10);
    expect(db['L'].y).toBeCloseTo(db['40'].y, 10);
  });

  it('X is 3½ in front of 30 on the waist line; 41 is 2½ below it; the front is plumb to Z', () => {
    expect(db['X'].x - db['30'].x).toBeCloseTo(OVERLAP, 10);
    expect(db['X'].y).toBeCloseTo(db['2'].y, 10);
    expect(db['X'].y - db['41'].y).toBeCloseTo(2.5, 10);
    for (const id of ['41', 'Y', 'Z'] as const) expect(db[id].x).toBeCloseTo(db['X'].x, 10);
    expect(db['Y'].y).toBeCloseTo(db['4'].y, 10);
    expect(db['Y'].y - db['Z'].y).toBeCloseTo(1, 10);
    expect(db['Z'].y).toBeCloseTo(db['35'].y, 10);
  });

  it('N is 1in from 24, not the lounge\'s 1⅛', () => {
    expect(db['N'].x - db['24'].x).toBeCloseTo(1, 10);
    expect(sb['N'].x - sb['24'].x).toBeCloseTo(1.125, 10);
  });

  it('buttons one, shows two: the fastening button at 41\'s level 2¾ off the centre, the show button 5½ up and 1 out', () => {
    const [show, fastening] = dbButtons(db);
    expect(db['22'].x - fastening!.x).toBeCloseTo(2.75, 10);
    expect(fastening!.y).toBeCloseTo(db['41'].y, 10);
    expect(show!.y - fastening!.y).toBeCloseTo(5.5, 10);
    expect(fastening!.x - show!.x).toBeCloseTo(1, 10);
  });

  it('cuts a peaked lapel whose point stands above L', () => {
    const f = lapelMeasures(draftDbDinnerPieces(m).lapel);
    expect(f.pointDown).toBeLessThan(f.notchDown);
    expect(db['LP'].y).toBeGreaterThan(db['L'].y);
  });
});

describe('Section B, the shawl front', () => {
  it('40 is ⅓ working − ½ below 24 — a third, one glyph from Section A\'s sixth — and L ⅓ working + 1½ in front', () => {
    expect(shawl['24'].y - shawl['40'].y).toBeCloseTo(18 / 3 - 0.5, 10);
    expect(shawl['L'].x - shawl['40'].x).toBeCloseTo(18 / 3 + 1.5, 10);
    // On the book's own 36in chest L lands on X's vertical: 16¾ + 7½ = 24¼.
    expect(shawl['L'].x).toBeCloseTo(shawl['X'].x, 10);
  });

  it('has no lapel point: point and notch are both L, and the front edge is one run from L to Z', () => {
    const { lapel, edges } = draftShawlPieces(m);
    expect(lapel.point).toEqual(shawl['L']);
    expect(lapel.notch).toEqual(shawl['L']);
    expect('lapel top' in edges).toBe(false);
    const pts = flatten(edges['front edge']!);
    expect(pts[0]).toEqual(shawl['L']);
    const last = pts[pts.length - 1]!;
    expect(Math.hypot(last.x - shawl['Z'].x, last.y - shawl['Z'].y)).toBeLessThan(1e-9);
  });

  it('draws the plate\'s shawl, not the page\'s waist width — the finding on the list', () => {
    const { edges } = draftShawlPieces(m);
    const w = shawlWidths(shawl, flatten(edges['front edge']!));
    // About the stated 4 at the chest line (the plate draws 4.57)...
    expect(w.atChest).toBeGreaterThan(4);
    expect(w.atChest).toBeLessThan(5.2);
    // ...and nowhere near the stated 3¼ at the waist line, where the plate draws 1.97.
    expect(w.atWaist).toBeLessThan(2.5);
  });
});
