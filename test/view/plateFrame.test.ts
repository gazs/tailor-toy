import { describe, expect, it } from 'vitest';
import { frameToWorldMatrix, parsePlateFrame } from '../../src/view/plateFrame';

/** Apply an svg matrix to a point. */
const apply = (m: readonly number[], px: number, py: number) => [
  m[0]! * px + m[2]! * py + m[4]!,
  m[1]! * px + m[3]! * py + m[5]!,
];

describe('frameToWorldMatrix', () => {
  it('sends the plate pixel of a drafted point to that point in world space', () => {
    // The committed FC plain-top frame, to the numbers in the file.
    const f = { plate: 'p', sx: 97.9088, bx: 1619.561, sy: -98.0858, by: 5232.486 };
    const m = frameToWorldMatrix(f);
    // Draft origin: px = (bx, by) -> world (0, 0).
    expect(apply(m, f.bx, f.by)[0]).toBeCloseTo(0, 6);
    expect(apply(m, f.bx, f.by)[1]).toBeCloseTo(0, 6);
    // Draft (10, 20) y-up: px = (sx*10+bx, sy*20+by); world y is the flip.
    const [wx, wy] = apply(m, f.sx * 10 + f.bx, f.sy * 20 + f.by);
    expect(wx).toBeCloseTo(10, 6);
    expect(wy).toBeCloseTo(-20, 6);
  });

  it('carries cross terms and a mirrored sx', () => {
    // A leaning, x-flipped frame (the Müller waistcoat kind, with a lean).
    const f = { plate: 'p', sx: -9.738, bx: 677.56, sy: -9.738, by: 999.55, sxy: 0.4, syx: -0.3 };
    const m = frameToWorldMatrix(f);
    const draft = { x: 38.43, y: -25 };
    const px = f.sx * draft.x + 0.4 * draft.y + f.bx;
    const py = -0.3 * draft.x + f.sy * draft.y + f.by;
    const [wx, wy] = apply(m, px, py);
    expect(wx).toBeCloseTo(draft.x, 6);
    expect(wy).toBeCloseTo(-draft.y, 6);
  });
});

describe('parsePlateFrame', () => {
  it('accepts a frame and rejects a not-frame', () => {
    expect(parsePlateFrame({ plate: 'p', sx: 1, bx: 0, sy: -1, by: 10 })).not.toBeNull();
    expect(parsePlateFrame({ plate: 'p', sx: 1 })).toBeNull();
    expect(parsePlateFrame('nope')).toBeNull();
    expect(parsePlateFrame(null)).toBeNull();
  });
});
