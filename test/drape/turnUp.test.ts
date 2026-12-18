import { expect, it } from 'vitest';
import { TURN_UP_FOLDS } from '../../src/draft/trouserPieces';
import { drapeGarment } from '../../src/drape/garments';
import { turnUpPlies, withTurnUps } from '../../src/drape/turnUp';

// 4″ wide at the hem, widening ½″ per inch. Both folds cross triangle interiors.
const leg = {
  panels: ['topside'],
  panelOf: new Uint16Array(4),
  rest: Float64Array.of(0, -30, 4, -30, 5, -28, 0, -28),
  faces: Uint32Array.of(0, 1, 2, 0, 2, 3),
};

it('counts all 4½ inches of tapered cuff cloth, including the shorter inlay', () => {
  const weights = turnUpPlies(leg, TURN_UP_FOLDS);
  const area = (h: number) => 4 * h + (h * h) / 4;
  expect(4 * weights[0]! + 5 * weights[1]!).toBeCloseTo(2 * area(1.75) + area(1), 6);
  expect(turnUpPlies({ ...leg, panels: ['waistband'] }, TURN_UP_FOLDS)).toEqual(new Float32Array(2));
});

it('returns to the hem with the grain intact and hides the raw edge inside the cuff', () => {
  const shell = {
    positions: Float32Array.of(0, 0, 0, 4, 0, 0, 5, 2, 0, 0, 2, 0),
    colours: new Float32Array(12),
    faces: leg.faces,
    flat: Float32Array.from(leg.rest),
    insideOut: new Uint8Array(4).fill(1),
  };
  const cuff = withTurnUps(shell, leg, [0, 1, 2, 3], TURN_UP_FOLDS, (_, p) => [p.x, p.y]);
  const edges = new Set<number>();
  for (let v = 4; v < cuff.attached.length; v++) {
    const x = cuff.positions[3 * v]!,
      y = cuff.positions[3 * v + 1]!,
      z = cuff.positions[3 * v + 2]!;
    const depth = -30 - cuff.flat[2 * v + 1]!;
    edges.add(depth);
    expect(x).toBeCloseTo(cuff.flat[2 * v]!);
    expect(y).toBeCloseTo(depth <= 1.75 ? depth : depth <= 3.5 ? 3.5 - depth : depth - 3.5);
    expect(z).toBeGreaterThan(0);
    if (depth === 4.5) expect(z).toBeCloseTo(1.2 / 25.4, 6);
    expect(cuff.attached[v]).toBeLessThan(4);
  }
  expect(edges).toEqual(new Set([0, 1.75, 3.5, 4.5]));
  expect(cuff.extraFaces.length).toBeGreaterThan(0);
  const moved = cuff.positions.slice();
  for (let i = 0; i < 4; i++) moved[3 * i + 1] = moved[3 * i + 1]! + 2;
  cuff.deform(moved);
  moved.forEach((x, i) => expect(x).toBeCloseTo(cuff.positions[i]! + (i % 3 === 1 ? 2 : 0)));
});

it('presses the drafts with permanent turn-ups and leaves plain bottoms alone', () => {
  for (const key of ['cpg', 'cpg18', 'cpg19']) {
    for (const style of ['corpulent', 'pleated'])
      expect(drapeGarment(key + '-' + style + '-trousers').turnUp).toEqual(TURN_UP_FOLDS);
  }
  for (const key of ['mtoc-west-end-trousers', 'mtoc-pleated-top-trousers'])
    expect(drapeGarment(key).turnUp).toEqual(TURN_UP_FOLDS);
  for (const key of ['mtoc-plain-top-trousers', 'cpg-normal-trousers', 'first-course-pleated-trousers'])
    expect(drapeGarment(key).turnUp).toBeUndefined();
});
