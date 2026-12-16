import { describe, expect, it } from 'vitest';

import { SEAT_STICK, SEAT_STICK_KNOTS, SEAT_STICK_LENGTH, placeSeatPortion } from '../../src/draft/seatStick';
import { SEAT_TRACE_CM, SEAT_TRACE_FORK } from '../../src/draft/seatRuler';
import { stickPointAt } from '../../src/draft/curveStick';
import { resample } from '../../src/draft/plateTrace';
import { CM_PER_IN } from '../../src/units';
import type { Point } from '../../src/geom/types';

/**
 * Müller p.19's drawn crotch seam as a stick a portion can be laid off.
 *
 * The claim being tested is that turning evidence into an instrument took the tracer's
 * wobble out and left the drawn shape where it was. So: the smoothing moves no knot
 * further than the trace's own noise, the stick goes through the smoothed knots exactly,
 * it turns markedly less than the raw trace and never harder — an interpolating spline
 * must not overshoot into a bend the drawing has not got — and the fork is a crossing
 * rather than the notch the tracer read there, which `seatRuler.ts` despikes and which
 * turns about 100° if it is left in.
 */

function dist(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** The raw despiked trace in the inches the stick is built in, before the smoothing. */
const RAW: Point[] = SEAT_TRACE_CM.map((p) => ({ x: p.x / CM_PER_IN, y: p.y / CM_PER_IN }));

/** The knots the stick is actually splined through. */
const KNOTS: readonly Point[] = SEAT_STICK_KNOTS;

/** How hard a run of points turns at each of its interior vertices, in degrees. */
function turns(pts: readonly Point[]): number[] {
  const out: number[] = [];
  for (let i = 1; i < pts.length - 1; i++) {
    const a = pts[i - 1]!;
    const b = pts[i]!;
    const c = pts[i + 1]!;
    let d = Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(b.y - a.y, b.x - a.x);
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    out.push(Math.abs((d * 180) / Math.PI));
  }
  return out;
}

/** The stick read at its own knots. The last is nudged inside: an open run wraps at `length`. */
const AT_KNOTS: Point[] = SEAT_STICK.at.map((s) => stickPointAt(SEAT_STICK, Math.min(s, SEAT_STICK.length - 1e-9)));

describe('the seat stick', () => {
  it('smooths the knots by no more than the trace is uncertain about them', () => {
    // `seatRuler.ts` puts the trace's own wobble at about 0.03 cm; the smoothing moves the
    // furthest knot 0.043 and the average one 0.009. Both ends are held: they are the two
    // waists, where the drawn seam stops.
    const off = KNOTS.map((p, i) => dist(p, RAW[i]!) * CM_PER_IN);
    expect(Math.max(...off)).toBeLessThan(0.05);
    expect(off.reduce((s, d) => s + d, 0) / off.length).toBeLessThan(0.015);
    expect(off[0]).toBe(0);
    expect(off[off.length - 1]).toBe(0);
  });

  it('is the drawn seam at its drawn size, in inches', () => {
    // The despiked trace's own polyline, converted — 63.04 cm of drawn seam, the smoothing
    // having taken 0.07 mm out of 63.11. Built in centimetres by mistake this reads about
    // 63; from the raw trace, about 0.11in longer.
    const polyline = KNOTS.slice(1).reduce((sum, p, i) => sum + dist(p, KNOTS[i]!), 0);
    expect(polyline).toBeCloseTo(24.819, 2);
    // The spline through the knots is longer than the chords between them, never shorter,
    // and by very little: 24.851 against 24.847.
    expect(SEAT_STICK_LENGTH).toBeGreaterThan(polyline);
    expect(SEAT_STICK_LENGTH).toBeLessThan(polyline + 0.02);
  });

  it('passes through every traced knot', () => {
    // One cubic per knot pair, so the stick's own arc-length boundaries ARE the knots.
    expect(SEAT_STICK.at).toHaveLength(KNOTS.length);
    for (let i = 0; i < KNOTS.length; i++) {
      expect(dist(AT_KNOTS[i]!, KNOTS[i]!), `knot ${i}`).toBeLessThan(1e-3);
    }
  });

  it('turns far less than the raw trace, and no harder than its own knots', () => {
    // The kinks, counted. The raw trace turns 13.96° at the worst step and 2.97 on average,
    // nearly all of it a 200-ppi tracer; smoothed it is 6.13 and 1.30, which is about what
    // the drawing's own tightest bend comes to at this spacing (a 5.5 cm radius read at
    // 0.5 cm steps is 5.2° a step, so there is little left to take).
    const mean = (xs: number[]): number => xs.reduce((s, x) => s + x, 0) / xs.length;
    const raw = turns(RAW);
    const smooth = turns(KNOTS);
    expect(Math.max(...raw)).toBeCloseTo(13.96, 1);
    expect(mean(raw)).toBeCloseTo(2.97, 1);
    expect(Math.max(...smooth)).toBeLessThan(7);
    expect(mean(smooth)).toBeLessThan(1.5);

    // And the spline adds none of its own back: an interpolating spline may not invent a
    // bend. Both read at the SAME even spacing — the stick walked at uniform arc length and
    // the knots' own polyline resampled to match — because a turn per step is a step longer
    // where the knots are further apart, and despiking leaves one 1.29 cm gap at the fork.
    const even = turns(
      Array.from({ length: KNOTS.length }, (_, i) =>
        stickPointAt(SEAT_STICK, Math.min((i * SEAT_STICK_LENGTH) / (KNOTS.length - 1), SEAT_STICK_LENGTH - 1e-9)),
      ),
    );
    // Not to the last hundredth: a spline through the same points rounds a corner the
    // chords cut, so it reads a shade harder wherever the run genuinely bends. Its worst
    // step is 6.20° against the chords' 6.09, both at the ball of the fly, and the biggest
    // excess anywhere is 0.42° — at the fork gap, where the spline is bridging 1.29 cm.
    const chords = turns(resample(KNOTS, KNOTS.length));
    expect(Math.max(...even)).toBeLessThan(Math.max(...chords) + 0.5);
    expect(Math.max(...even.map((t, i) => t - chords[i]!))).toBeLessThan(0.5);
    expect(mean(even)).toBeLessThanOrEqual(mean(chords) + 0.05);
  });

  it('crosses the fork without a notch in it', () => {
    // The fork's own knot and the five either side. With the tracer's notch left in, the
    // crossing turns about 100°; despiked and smoothed, its neighbourhood stays under 5.
    const at = turns(KNOTS);
    const near = at.slice(SEAT_TRACE_FORK - 6, SEAT_TRACE_FORK + 5);
    expect(near).not.toHaveLength(0);
    expect(Math.max(...near), 'the fork region').toBeLessThan(5);
    // …and the fork is where the trace registered it, a knot's width off the origin: the
    // vertices despiking dropped were the notch's own, right at the crossing.
    expect(dist(KNOTS[SEAT_TRACE_FORK]!, { x: 0, y: 0 })).toBeLessThan(0.2);
    expect(dist(AT_KNOTS[SEAT_TRACE_FORK]!, KNOTS[SEAT_TRACE_FORK]!)).toBeLessThan(1e-3);
    // A portion can be taken either side of it: the fork is 15.45in along a 24.85in run.
    const s = SEAT_STICK.at[SEAT_TRACE_FORK]!;
    expect(s).toBeGreaterThan(1);
    expect(SEAT_STICK_LENGTH - s).toBeGreaterThan(1);
  });
});

describe('placeSeatPortion', () => {
  it('lands its two ends on the two given points', () => {
    const a = { x: 2, y: -3 };
    const b = { x: 5.5, y: 4 };
    for (const [from, to] of [
      [3, 9],
      // The run walked the other way — which end lies at the pen is a real choice.
      [18, 11],
    ] as const) {
      const { segments, scale } = placeSeatPortion(from, to, a, b);
      expect(dist(segments[segments.length - 1]!.to, b), `${from}→${to}`).toBeLessThan(1e-9);
      expect(scale).toBeGreaterThan(0);
    }
  });

  it('stops at the ends rather than wrapping round to the other waist', () => {
    // An arc position past the end is the end. Unclamped, `locate` takes `length` modulo
    // itself and the portion would start back at the back waist.
    const a = { x: 0, y: 0 };
    const b = { x: 4, y: 0 };
    const whole = placeSeatPortion(0, SEAT_STICK_LENGTH, a, b);
    const past = placeSeatPortion(-5, SEAT_STICK_LENGTH + 5, a, b);
    expect(past.segments).toHaveLength(whole.segments.length);
    expect(dist(past.segments[past.segments.length - 1]!.to, b)).toBeLessThan(1e-9);
  });
});
