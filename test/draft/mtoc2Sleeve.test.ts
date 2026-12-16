/**
 * The ladies' sleeve — MTOC Vol. II, Diagram 39, p. 133 — held to its own page.
 *
 * The generic suites cover the rings and the joins. What is checked here is the sleeve's
 * relation to the coat it is struck off, which nothing generic can see: the five figures
 * come off the jacket's own armhole, and the under-scye's tape reads its figure.
 */

import { describe, expect, it } from 'vitest';

import { dist } from '../../src/draft/bookGeometry';
import { draftPanelJacket } from '../../src/draft/mtoc2/panelJacket';
import { draftLadiesSleeve, NOTCH, UNDER_HALF_IN, UNDER_SCYE_PLUS } from '../../src/draft/mtoc2/sleeve';
import {
  LADIES_SLEEVE_EXAMPLE_MEASURES,
  sleeveOnTheCoat,
} from '../../src/draft/mtoc2/sleeveMeasures';
import { draftLadiesSleevePieces, ladiesSleeveSeamPairs } from '../../src/draft/mtoc2/sleevePieces';
import type { Point, Segment } from '../../src/geom/types';
import { edgeLength } from '../../src/geom/arclen';

const m = LADIES_SLEEVE_EXAMPLE_MEASURES;
const { points: p, d } = draftLadiesSleeve(m);

describe('the coat, measured for the sleeve', () => {
  it('takes 8 to D, 8 to 9 and D to 25 straight off the jacket\'s own points', () => {
    const j = draftPanelJacket(m).points;
    const c = sleeveOnTheCoat(m);
    expect(c.eightToD).toBeCloseTo(j['D'].y - j['8'].y, 10);
    expect(c.eightToNine).toBeCloseTo(j['9'].y - j['8'].y, 10);
    expect(c.dToTwentyFive).toBeCloseTo(dist(j['D'], j['25']), 10);
    expect(c.dToShoulderPoint).toBeCloseTo(dist(j['D'], j['SP']), 10);
    expect(c.twentyOneToFrontPitch).toBeCloseTo(dist(j['21'], j['FP']), 10);
  });

  it('partitions the armhole: the under scye is what lies below 25 and the front pitch', () => {
    const c = sleeveOnTheCoat(m);
    expect(c.underScye).toBeGreaterThan(0);
    expect(c.underScye).toBeLessThan(c.scye);
  });
});

describe('the page\'s constructions', () => {
  it('sweeps 5 from 1 onto the line squared from 2 at the two chords\' sum', () => {
    expect(p['5'].x).toBeCloseTo(p['2'].x, 10);
    expect(dist(p['1'], p['5'])).toBeCloseTo(d.coat.dToShoulderPoint + d.coat.twentyOneToFrontPitch, 10);
  });

  it('puts 8 a quarter inch nearer 5 than the middle, and 9 five and three quarters out from it', () => {
    expect(p['2'].y - p['8'].y).toBeCloseTo((p['2'].y - p['5'].y) / 2 + 0.25, 10);
    expect(p['9'].x - p['8'].x).toBeCloseTo(d.coat.eightToNine - 0.25, 10);
    expect(p['9'].y).toBeCloseTo(p['8'].y, 10);
  });

  it('lays 10 the drop D to 25 from 1, above the line and behind it', () => {
    expect(dist(p['1'], p['10'])).toBeCloseTo(d.coat.dToTwentyFive, 10);
    expect(p['10'].y).toBeGreaterThan(0);
    expect(p['10'].x).toBeLessThan(0);
  });

  it('puts the top of the under hindarm on the short line squared in from 10, level with 3x', () => {
    expect(p['UT'].x).toBeCloseTo(p['10'].x, 10);
    expect(p['UT'].y).toBeCloseTo(p['3X'].y, 10);
  });

  it('notches the under scye at both corners: a step of a quarter inch to where the scye starts, and a tick of the same back to the seam produced', () => {
    expect(dist(p['UT'], p['UTS'])).toBeCloseTo(NOTCH, 10);
    expect(dist(p['UTS'], p['UTN'])).toBeCloseTo(NOTCH, 10);
    expect(dist(p['5U'], p['5US'])).toBeCloseTo(NOTCH, 10);
    expect(dist(p['5US'], p['5UN'])).toBeCloseTo(NOTCH, 10);
    // The step leaves UT toward the head and into the sleeve, 39° below the hindarm produced
    // — the plate's V — and the tick's end sits on the hindarm's line produced.
    expect(p['UTS'].x).toBeGreaterThan(p['UT'].x);
    expect(p['UTS'].y).toBeLessThan(p['UT'].y);
    expect(p['UT'].y - p['UTS'].y).toBeCloseTo(NOTCH * Math.sin((39 * Math.PI) / 180), 1);
    expect(p['UTN'].x).toBeGreaterThan(p['UTS'].x);
    // ...and at 5U the same V the other way up: toward the head, into the sleeve — up, toward 8.
    expect(p['5US'].x).toBeGreaterThan(p['5U'].x);
    expect(p['5US'].y).toBeGreaterThan(p['5U'].y);
  });

  it('gives the under hindarm the top\'s shape, since the two are sewn together', () => {
    const [, hindarm] = ladiesSleeveSeamPairs(m);
    expect(Math.abs(hindarm!.a - hindarm!.b)).toBeLessThan(0.4);
  });

  it('stands the under-half half an inch inside at the forearm top, the elbow and both cuff corners', () => {
    expect(p['5U'].y - p['5'].y).toBeCloseTo(UNDER_HALF_IN, 10);
    expect(p['12U'].y - p['12'].y).toBeCloseTo(UNDER_HALF_IN, 10);
    expect(dist(p['7X'], p['7XU'])).toBeCloseTo(UNDER_HALF_IN, 10);
    expect(dist(p['11'], p['11U'])).toBeCloseTo(UNDER_HALF_IN, 10);
  });
});

describe('the traced lines land on their points', () => {
  const { edges } = draftLadiesSleevePieces(m);
  const onRun = (name: string, q: { x: number; y: number }): boolean => {
    const e = edges[name]!;
    let at = e.start;
    if (dist(at, q) < 1e-6) return true;
    for (const seg of e.segments) {
      at = seg.to;
      if (dist(at, q) < 1e-6) return true;
    }
    return false;
  };

  it('the head through 5, 9, 1 and 10; the under scye from step to step through 8 and its bulge; the forearm through 5, 12 and 7x', () => {
    for (const id of ['5', '9', '1', '10'] as const) expect(onRun('top sleeve head', p[id]), id).toBe(true);
    for (const id of ['UTS', '8', 'BG', '5US'] as const) expect(onRun('under sleeve scye', p[id]), id).toBe(true);
    for (const id of ['5', '12', '7X'] as const) expect(onRun('top sleeve forearm', p[id]), id).toBe(true);
  });

  it('measures the under scye against the page\'s figure and reports it rather than solving for it', () => {
    // On this coat the run the page draws is 2in longer than the coat's under scye plus ¾;
    // which part of the coat's scye the tape goes round is on the tailor's list.
    expect(edgeLength(edges['under sleeve scye']!)).toBeGreaterThan(d.coat.underScye + UNDER_SCYE_PLUS);
  });

  it('keeps the two forearms, the same drawn line half an inch apart, within a quarter inch of each other', () => {
    const [forearm] = ladiesSleeveSeamPairs(m);
    expect(Math.abs(forearm!.a - forearm!.b)).toBeLessThan(0.25);
  });
});

/**
 * The comb, as numbers. The tailor's rule on this sleeve's first pass — *"use the comb
 * overlay to check any curves you make. there is strong correlation between the curve
 * needing more polish and lots of jagged spikes showing up"* — and what it caught: a head
 * splined through fifteen traced knots stepped 1.0/in at its worst and changed sign six
 * times. Faired, it steps 0.011. A step a tenth of that ceiling is a spline creeping back.
 */
describe('the comb', () => {
  const { edges } = draftLadiesSleevePieces(m);
  const kappa = (a: Point, c1: Point, c2: Point, b: Point, t: number): number => {
    const u = 1 - t;
    const dx = 3 * u * u * (c1.x - a.x) + 6 * u * t * (c2.x - c1.x) + 3 * t * t * (b.x - c2.x);
    const dy = 3 * u * u * (c1.y - a.y) + 6 * u * t * (c2.y - c1.y) + 3 * t * t * (b.y - c2.y);
    const ddx = 6 * u * (c2.x - 2 * c1.x + a.x) + 6 * t * (b.x - 2 * c2.x + c1.x);
    const ddy = 6 * u * (c2.y - 2 * c1.y + a.y) + 6 * t * (b.y - 2 * c2.y + c1.y);
    return (dx * ddy - dy * ddx) / Math.pow(dx * dx + dy * dy, 1.5);
  };
  const worstStep = (name: string): number => {
    const e = edges[name]!;
    const ks: number[] = [];
    let from = e.start;
    for (const seg of e.segments as readonly Segment[]) {
      for (let i = 0; i < 12; i++) ks.push(seg.kind === 'cubic' ? kappa(from, seg.c1, seg.c2, seg.to, (i + 0.5) / 12) : 0);
      from = seg.to;
    }
    let worst = 0;
    for (let i = 1; i < ks.length; i++) worst = Math.max(worst, Math.abs(ks[i]! - ks[i - 1]!));
    return worst;
  };

  it('has no curvature step worth a quill on the head, the under scye or either forearm', () => {
    for (const name of ['top sleeve head', 'under sleeve scye', 'top sleeve forearm', 'under sleeve forearm']) {
      expect(worstStep(name), name).toBeLessThan(0.05);
    }
  });
});
