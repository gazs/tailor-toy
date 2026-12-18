import { FRONT_DART_TOP_BELOW_CHEST } from '../../src/draft/mtoc/dinnerJacket';
import { describe, expect, it } from 'vitest';
import { draftJacketPieces } from '../../src/draft/mtoc/loungeJacketPieces';
import { jacketJoins } from '../../src/draft/mtoc/loungeJacketJoins';
import { JACKET_EXAMPLE_MEASURES } from '../../src/draft/jacketMeasures';
import { DRAFT_MODULES } from '../../src/draft/modules';
import { oneOffModule, registerBaseModule } from '../../src/draft/oneOff/module';
import { lapelMeasures } from '../../src/draft/lapel';

/** Piece ids are minted per call and coordinates are floats: compare the shape only. */
const r = (n: number) => Math.round(n * 1e6) / 1e6;
const pt = (p: { x: number; y: number }) => [r(p.x), r(p.y)];
const path = (p: { start: { x: number; y: number }; segments: readonly any[] }) => ({
  start: pt(p.start),
  segments: p.segments.map((s) => ({ ...s, to: pt(s.to), ...(s.c1 ? { c1: pt(s.c1), c2: pt(s.c2) } : {}) })),
});

describe('the lounge, assembled from its base, is the lounge', () => {
  it('pieces, rings, lapel and joins match the hand-written assembly', () => {
    const { pieces, rings, lapel, annotations } = draftJacketPieces(JACKET_EXAMPLE_MEASURES);
    const joins = jacketJoins(JACKET_EXAMPLE_MEASURES);
    expect({
      pieces: pieces.map((p) => ({ label: p.label, path: path(p.path) })),
      rings: Object.fromEntries(
        Object.entries(rings).map(([k, ring]) => [k, { start: pt(ring.start), by: ring.stretches.map((s) => s.by) }]),
      ),
      lapel: { crease: lapel.crease.map(pt), point: pt(lapel.point), notch: pt(lapel.notch), edges: lapel.edges.length },
      joins: Object.fromEntries(
        Object.entries(joins).map(([k, j]) => [k, { onto: j.onto.pieceLabel, moving: j.moving.pieceLabel, at: pt(j.onto.side.at), breakDeg: r(j.breakDeg ?? 0) }]),
      ),
      annotations: annotations.length,
    }).toMatchSnapshot();
  });
});

describe('a document over the lounge', () => {
  const doc = {
    base: 'mtoc-lounge-jacket',
    name: 'peak, one button',
    styles: ['mtoc-dinner-peak', 'mtoc-button-one'],
  };

  it('resolves, validates and draws with the peak above the notch and one button at 30', () => {
    for (const m of DRAFT_MODULES) registerBaseModule(m);
    const { module, problems } = oneOffModule(doc);
    expect(problems).toEqual([]);
    const mod = module!;
    const out = mod.draft(JACKET_EXAMPLE_MEASURES);
    expect(out.pieces.map((p) => p.label)).toEqual(['back', 'forepart']);
    const lapel = mod.lapel!(JACKET_EXAMPLE_MEASURES);
    expect(lapel.point.y).toBeGreaterThan(lapel.notch.y);
    const buttons = out.annotations.filter((a) => a.kind === 'button');
    expect(buttons).toHaveLength(1);
    const y = -mod.points(JACKET_EXAMPLE_MEASURES).find((p) => p.id === '1')!.at.y + FRONT_DART_TOP_BELOW_CHEST;
    expect(out.annotations.some((a) => a.kind === 'guide' && a.role === 'fold' && a.a.y === y)).toBe(true);
    const pts = mod.points(JACKET_EXAMPLE_MEASURES);
    expect(pts.find((p) => p.id === 'L')?.book).toBe('');
    expect(pts.find((p) => p.id === 'H')).toBeUndefined();
    expect(pts.find((p) => p.id === 'NP')).toBeUndefined();
    expect(pts.find((p) => p.id === '0')?.book).not.toBe('');
    expect(lapelMeasures(lapel).width).toBeGreaterThan(3.5);
    expect(lapelMeasures(lapel).width).toBeLessThan(5);
  });

  it('refuses a construction naming an operation the language does not have, before anything is drawn', () => {
    for (const m of DRAFT_MODULES) registerBaseModule(m);
    const { module, problems } = oneOffModule({
      base: 'mtoc-lounge-jacket',
      name: 'unknown operation',
      points: { replace: [{ id: 'L', part: 'forepart', reading: 'a made-up verb', at: 'nosuchop(1, 2)' }] },
    });
    expect(module).toBeUndefined();
    expect(problems.join(' ')).toContain('nosuchop');
  });

  it('names what is wrong with a bad document instead of throwing', () => {
    const { problems } = oneOffModule({ ...doc, points: { drop: ['ZZ'] }, edges: { set: { hem2: { from: 'ZZ', stretches: [] } } } });
    expect(problems.join('\n')).toMatch(/"ZZ"/);
    expect(problems.join('\n')).toMatch(/hem2/);
    expect(oneOffModule({ base: 'cpg-normal-trousers', name: 'x' }).problems[0]).toMatch(/cannot|not a draft/);
    expect(oneOffModule({ base: 'mtoc-lounge-jacket', name: 'x', styles: ['nope'] }).problems[0]).toMatch(/no style/);
  });
});
