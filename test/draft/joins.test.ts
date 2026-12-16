import { describe, expect, it } from 'vitest';
import { breakAcross, breakDeg, sewnFlat, squareAcross } from '../../src/draft/joins';
import { apply, applyToVector, determinant } from '../../src/geom/mat';
import type { Path, Point } from '../../src/geom/types';

const near = (a: number, b: number, digits = 9): void => expect(a).toBeCloseTo(b, digits);
const dist = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);

/**
 * A join to test against: two pieces whose shared seams both run *down* from
 * their own corner, as every trouser seam here does.
 *
 *   onto:   corner at (2, 10), seam running straight down
 *   moving: corner at (-3, 8), seam running down and to the left
 */
const onto = { at: { x: 2, y: 10 }, along: { x: 0, y: -6 } };
const moving = { at: { x: -3, y: 8 }, along: { x: -1, y: -5 } };

describe('sewnFlat', () => {
  const T = sewnFlat(onto, moving);

  it('is orientation-reversing — opening two pieces out flat reflects one', () => {
    // A rotation alone would leave the moved piece lying on top of the other
    // rather than beside it.
    near(determinant(T), -1);
  });

  it('is an isometry: every length in the moved piece survives', () => {
    const pairs: [Point, Point][] = [
      [moving.at, { x: -3, y: 1 }],
      [{ x: -8, y: 8 }, { x: 0, y: 0 }],
      [{ x: 4, y: -2 }, { x: -1, y: 6 }],
    ];
    for (const [a, b] of pairs) near(dist(apply(T, a), apply(T, b)), dist(a, b));
  });

  it('lands the two corners on each other', () => {
    const moved = apply(T, moving.at);
    near(moved.x, onto.at.x);
    near(moved.y, onto.at.y);
  });

  it('lays the two seams along each other', () => {
    // The moved seam's direction must come out parallel to the one it is sewn
    // to — that is what "sewn together" means.
    const laid = applyToVector(T, moving.along);
    const len = Math.hypot(laid.x, laid.y);
    near(laid.x / len, 0, 6);
    near(laid.y / len, -1, 6);
  });

  it('puts the two bodies on opposite sides of the seam', () => {
    // Both pieces are drafted with their bodies on the same side of the seam
    // being sewn — in these drafts, overlapping one another. Opened out, they
    // must end up on opposite sides of it, or they are still overlapping.
    const sideOf = (seam: typeof onto, p: Point): number =>
      seam.along.x * (p.y - seam.at.y) - seam.along.y * (p.x - seam.at.x);
    const outInOnto = { x: onto.at.x + 7, y: onto.at.y - 2 };
    // The equivalent point in the moving piece's body: the same side of its own
    // seam, found from its own geometry rather than guessed at.
    const outInMoving = { x: moving.at.x + 7, y: moving.at.y - 2 };
    expect(Math.sign(sideOf(onto, outInOnto))).toBe(Math.sign(sideOf(moving, outInMoving)));

    expect(Math.sign(sideOf(onto, outInOnto))).toBe(-Math.sign(sideOf(onto, apply(T, outInMoving))));
  });

  it('refuses a join whose seam has no direction', () => {
    expect(() => sewnFlat(onto, { at: moving.at, along: { x: 0, y: 0 } })).toThrow(/no direction/);
  });
});

/**
 * Whether opening the two pieces reflects one is a fact about the **draft's layout**,
 * not about sewing, and the pieces are what say which.
 *
 * The block above is the stacked case — both bodies on the same side of their own
 * seam, which is how every trouser draft here lays its two pieces out, and which is
 * what `sewnFlat` assumed unconditionally until a waistcoat turned up. These are the
 * other case: two pieces already lying open, either side of the seam they share, as
 * the waistcoat's back and forepart do at 24.
 *
 * The failure this guards is not subtle once seen and was invisible before: reflecting
 * an already-open pair folds the moving piece back over the staying one, and any edge
 * crossing the join comes out doubled back on itself. It measured a 178.13° corner in
 * the waistcoat's scye. See `docs/mistakes.md` §19.
 */
describe('sewnFlat, when the draft has already laid the two pieces open', () => {
  // The same seams as above. `onto`'s body is out to the RIGHT of its seam;
  // `moving`'s is out to the LEFT of its own — so they are on opposite sides.
  const sideOf = (seam: { at: Point; along: Point }, p: Point): number =>
    seam.along.x * (p.y - seam.at.y) - seam.along.y * (p.x - seam.at.x);

  const ontoBody = { x: onto.at.x + 7, y: onto.at.y - 2 };
  const movingBody = { x: moving.at.x - 7, y: moving.at.y - 2 };
  const open = { onto: { ...onto, body: ontoBody }, moving: { ...moving, body: movingBody } };

  it('is set up on two bodies that really are on opposite sides', () => {
    expect(Math.sign(sideOf(onto, ontoBody))).toBe(-Math.sign(sideOf(moving, movingBody)));
  });

  it('turns the piece into place and does NOT reflect it', () => {
    near(determinant(sewnFlat(open.onto, open.moving)), 1);
  });

  it('still lands the corners together and lays the seams along each other', () => {
    const T = sewnFlat(open.onto, open.moving);
    const moved = apply(T, moving.at);
    near(moved.x, onto.at.x);
    near(moved.y, onto.at.y);
    const laid = applyToVector(T, moving.along);
    const len = Math.hypot(laid.x, laid.y);
    near(laid.x / len, 0, 6);
    near(laid.y / len, -1, 6);
  });

  it('still ends with the two bodies on opposite sides — which is the whole requirement', () => {
    const T = sewnFlat(open.onto, open.moving);
    expect(Math.sign(sideOf(onto, ontoBody))).toBe(-Math.sign(sideOf(onto, apply(T, movingBody))));
  });

  it('reflects again as soon as the two bodies are on the same side', () => {
    const stacked = { ...open.moving, body: { x: moving.at.x + 7, y: moving.at.y - 2 } };
    near(determinant(sewnFlat(open.onto, stacked)), -1);
  });

  it('falls back to reflecting when only one side names a body — it takes two to compare', () => {
    near(determinant(sewnFlat(open.onto, moving)), -1);
    near(determinant(sewnFlat(onto, open.moving)), -1);
  });

  it('refuses a body landmark that sits on the seam, rather than picking a side for it', () => {
    // Exactly on the seam line, two inches down it. The two answers are opposite and
    // there is nothing to choose between them, so guessing is the one thing not to do.
    const onSeam = { x: onto.at.x, y: onto.at.y - 2 };
    expect(() => sewnFlat({ ...onto, body: onSeam }, open.moving)).toThrow(/names no side/);
  });
});

describe('breakDeg', () => {
  it('is zero when a seam runs straight on across the join', () => {
    near(breakDeg({ x: 3, y: 1 }, { x: 6, y: 2 }), 0, 9);
  });

  it('measures the corner, in degrees, whatever the tangents are scaled to', () => {
    near(breakDeg({ x: 1, y: 0 }, { x: 0, y: 5 }), 90, 9);
    near(breakDeg({ x: 2, y: 0 }, { x: -3, y: 0 }), 180, 9);
    near(breakDeg({ x: 1, y: 0 }, { x: 1, y: 1 }), 45, 9);
  });

  it('drops the sign: which way a corner turns is a different question', () => {
    near(breakDeg({ x: 1, y: 0 }, { x: 1, y: 1 }), breakDeg({ x: 1, y: 0 }, { x: 1, y: -1 }));
  });

  it('survives a dot product rounded a hair outside [-1, 1]', () => {
    const v = { x: 0.1, y: 0.30000000000000004 };
    expect(breakDeg(v, { x: 0.1, y: 0.3 })).toBeGreaterThanOrEqual(0);
    expect(Number.isNaN(breakDeg(v, v))).toBe(false);
  });

  it('refuses a tangent of zero length', () => {
    expect(() => breakDeg({ x: 0, y: 0 }, { x: 1, y: 0 })).toThrow(/no direction/);
  });
});

describe('breakAcross', () => {
  // Two pieces butted together along a vertical seam at the origin, with an edge
  // crossing it: the arriving piece's edge comes in horizontally from the left.
  const arriving: Path = { start: { x: -4, y: 0 }, segments: [{ kind: 'line', to: { x: 0, y: 0 } }] };
  const seamSides = {
    onto: { at: { x: 0, y: 0 }, along: { x: 0, y: -5 } },
    moving: { at: { x: 0, y: 0 }, along: { x: 0, y: -5 } },
  };

  it('is zero when the crossing edge carries straight on', () => {
    // Drafted on the other piece, the continuation runs back to the left, because
    // sewing reflects it into place.
    const leaving: Path = { start: { x: 0, y: 0 }, segments: [{ kind: 'line', to: { x: -4, y: 0 } }] };
    near(breakAcross(arriving, leaving, sewnFlat(seamSides.onto, seamSides.moving)), 0, 9);
  });

  it('measures the corner when it does not', () => {
    const leaving: Path = { start: { x: 0, y: 0 }, segments: [{ kind: 'line', to: { x: -4, y: 4 } }] };
    near(breakAcross(arriving, leaving, sewnFlat(seamSides.onto, seamSides.moving)), 45, 9);
  });

  it('reads the tangent off a curve, not its chord', () => {
    // A curve that ends travelling straight up while its chord leans: taking the
    // chord would report a corner that is not there.
    const curved: Path = {
      start: { x: -4, y: 0 },
      segments: [{ kind: 'cubic', c1: { x: -2, y: 0 }, c2: { x: 0, y: -2 }, to: { x: 0, y: 0 } }],
    };
    const leaving: Path = { start: { x: 0, y: 0 }, segments: [{ kind: 'line', to: { x: 0, y: -4 } }] };
    const T = sewnFlat(seamSides.onto, seamSides.moving);
    // The curve arrives travelling up-and-right (from c2 to the end); the mirrored
    // straight continuation leaves travelling up. The corner is the difference,
    // and it is not the 0 that comparing chords would give.
    expect(breakAcross(curved, leaving, T)).toBeGreaterThan(20);
  });

  it('translates nothing: a join far from the origin reads the same', () => {
    const shift = (path: Path, dx: number, dy: number): Path => ({
      start: { x: path.start.x + dx, y: path.start.y + dy },
      segments: path.segments.map((s) => ({ ...s, to: { x: s.to.x + dx, y: s.to.y + dy } })) as Path['segments'],
    });
    const leaving: Path = { start: { x: 0, y: 0 }, segments: [{ kind: 'line', to: { x: -4, y: 4 } }] };
    const here = breakAcross(arriving, leaving, sewnFlat(seamSides.onto, seamSides.moving));
    const away = breakAcross(
      shift(arriving, 100, 60),
      shift(leaving, 100, 60),
      sewnFlat({ at: { x: 100, y: 60 }, along: { x: 0, y: -5 } }, { at: { x: 100, y: 60 }, along: { x: 0, y: -5 } }),
    );
    near(away, here, 9);
  });
});

describe('squareAcross', () => {
  it('is square to the seam being crossed, and a unit vector', () => {
    const n = squareAcross({ x: 0, y: -6 }, { x: 1, y: 0 });
    near(n.x * 0 + n.y * -6, 0);
    near(Math.hypot(n.x, n.y), 1);
  });

  it('takes the side the landmark names, not a bare sign', () => {
    const right = squareAcross({ x: 0, y: -6 }, { x: 5, y: 2 });
    const left = squareAcross({ x: 0, y: -6 }, { x: -5, y: 2 });
    expect(Math.sign(right.x)).toBe(1);
    expect(Math.sign(left.x)).toBe(-1);
  });

  it('is unchanged by which way round the crossed seam was measured', () => {
    // Reversing the seam's own direction flips both perpendiculars, and the
    // landmark picks the same one back out again.
    const down = squareAcross({ x: 0, y: -6 }, { x: 1, y: 0 });
    const up = squareAcross({ x: 0, y: 6 }, { x: 1, y: 0 });
    near(down.x, up.x);
    near(down.y, up.y);
  });

  it('refuses a seam with no direction', () => {
    expect(() => squareAcross({ x: 0, y: 0 }, { x: 1, y: 0 })).toThrow(/no direction/);
  });
});

describe('sewnFlat with an overlap', () => {
  // A seam up the y axis, the onto piece's body to the right of it.
  const onto = { at: { x: 0, y: 0 }, along: { x: 0, y: -1 } };
  const moving = { at: { x: 0, y: 0 }, along: { x: 0, y: -1 } };
  const intoOnto = { x: 5, y: 0 };

  it('slides the moved piece square to the seam, by the overlap', () => {
    const butted = sewnFlat(onto, moving);
    const lapped = sewnFlat(onto, moving, { by: 0.25, ontoAllowance: 0, toward: intoOnto });
    const at = { x: 0, y: -3 };
    const a = apply(butted, at);
    const b = apply(lapped, at);
    expect(b.x - a.x).toBeCloseTo(0.25, 9);
    expect(b.y - a.y).toBeCloseTo(0, 9);
  });

  it('slides toward the landmark, not by a fixed sign', () => {
    const other = sewnFlat(onto, moving, { by: 0.25, ontoAllowance: 0, toward: { x: -5, y: 0 } });
    expect(apply(other, { x: 0, y: -3 }).x).toBeCloseTo(-0.25, 9);
  });

  it('leaves every tangent untouched, so no corner is created or hidden by it', () => {
    // A translation cannot rotate anything. This is why the JOINS corners are
    // the same whether or not the allowance is accounted for.
    const butted = sewnFlat(onto, moving);
    const lapped = sewnFlat(onto, moving, { by: 0.25, ontoAllowance: 0, toward: intoOnto });
    const v = { x: 0.3, y: -0.9 };
    expect(applyToVector(lapped, v)).toEqual(applyToVector(butted, v));
  });

  it('still reflects: an overlap does not make the join orientation-preserving', () => {
    expect(determinant(sewnFlat(onto, moving, { by: 0.25, ontoAllowance: 0, toward: intoOnto }))).toBeLessThan(0);
  });

  it('is the identity move when the overlap is zero', () => {
    const butted = sewnFlat(onto, moving);
    const zero = sewnFlat(onto, moving, { by: 0, ontoAllowance: 0, toward: intoOnto });
    expect(apply(zero, { x: 1, y: -2 })).toEqual(apply(butted, { x: 1, y: -2 }));
  });

  it('does not care how the lap is shared between the pieces', () => {
    // Which piece's allowance makes up the lap decides where the stitching runs
    // inside it, not where the pieces end up: the same total is the same slide.
    const all = sewnFlat(onto, moving, { by: 0.5, ontoAllowance: 0.5, toward: intoOnto });
    const none = sewnFlat(onto, moving, { by: 0.5, ontoAllowance: 0, toward: intoOnto });
    expect(apply(all, { x: 1, y: -2 })).toEqual(apply(none, { x: 1, y: -2 }));
  });
});
