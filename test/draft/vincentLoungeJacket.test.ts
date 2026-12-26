import { expect, it } from 'vitest';
import { draftVincentJacketPieces } from '../../src/draft/vincent/loungeJacketPieces';
import { frontButtons } from '../../src/draft/vincent/loungeJacket';
import { endTangent, pointAt, startTangent } from '../../src/geom/path';
import { crossingY } from '../../src/geom/split';
import type { Path } from '../../src/geom/types';

const { edges, points: p } = draftVincentJacketPieces();
const lapel = edges['lapel edge']!;
const front = edges['front edge']!;
const xAt = (run: Path, y: number) => pointAt(run, crossingY(run, y)!).x;

it('matches the lapel bow on Vincent p. 31 and flows into the button stand', () => {
  // Measure off the tip-to-break chord since the engraving exaggerates the stand.
  for (const [depth, bow] of [[7, 0.34], [9, 0.39], [11, 0.39], [13, 0.33]] as const) {
    const t = (-depth - p.LP.y) / (p.BK.y - p.LP.y);
    const chordX = p.LP.x + t * (p.BK.x - p.LP.x);
    expect(xAt(lapel, -depth) - chordX).toBeCloseTo(bow, 1);
  }
  const a = endTangent(lapel.start, lapel.segments);
  const b = startTangent(front.start, front.segments);
  expect(a.x / a.y).toBeCloseTo(b.x / b.y, 6);
});

it('grades the button stand as on p. 27 and turns gradually into the dropped hem', () => {
  frontButtons(p).forEach(({ x, y }, i) => {
    expect(xAt(front, y) - x).toBeCloseTo(i === 0 ? 1.5 : 1.25, 6);
  });
  let previous = p['22w'].x;
  for (let y = p['22w'].y - 0.25; y > p.RH.y; y -= 0.25) {
    const x = xAt(front, y);
    expect(x).toBeLessThan(previous);
    previous = x;
  }
  expect(xAt(front, -28)).toBeCloseTo(21.45, 1);
  expect(xAt(front, p.R.y)).toBeCloseTo(p.R.x, 5);
  expect(endTangent(front.start, front.segments).y).toBeCloseTo(0, 6);
});
