import { describe, expect, it } from 'vitest';

import { getDraftModule } from '../../src/draft/modules';
import { IDENTITY } from '../../src/geom/mat';
import { fromPoints } from '../../src/geom/path';
import { printSheets, type PrintInput } from '../../src/view/printSheets';

const latin1 = (b: Uint8Array) => Array.from(b, (c) => String.fromCharCode(c)).join('');

/** Each page's content stream, in page order. */
const streams = (pdf: string) => [...pdf.matchAll(/stream\n([\s\S]*?)\nendstream/g)].map((m) => m[1]!);

/** The world-to-page matrix a tile page draws the pattern under. */
const patternMatrix = (content: string) => {
  const m = /re W n (\S+) 0 0 (\S+) (\S+) (\S+) cm/.exec(content)!;
  return { sx: Number(m[1]), sy: Number(m[2]), e: Number(m[3]), f: Number(m[4]) };
};

const rect = (w: number, h: number, units: 'in' | 'cm' = 'in'): PrintInput => ({
  title: 'test',
  lines: [],
  units,
  pieces: [
    {
      id: 'p1',
      transform: IDENTITY,
      path: fromPoints([
        { x: 0, y: 0 },
        { x: w, y: 0 },
        { x: w, y: h },
        { x: 0, y: h },
      ]),
    },
  ],
  annotations: [],
  points: [],
});

describe('printSheets', () => {
  it('writes a PDF whose xref points at every object', () => {
    const pdf = latin1(printSheets(rect(20, 30), 'a4').pdf);
    const xref = Number(/startxref\n(\d+)/.exec(pdf)![1]);
    expect(pdf.slice(xref, xref + 4)).toBe('xref');
    const offsets = [...pdf.slice(xref).matchAll(/^(\d{10}) 00000 n $/gm)].map((m) => Number(m[1]));
    offsets.forEach((o, i) => expect(pdf.slice(o).startsWith(`${i + 1} 0 obj`)).toBe(true));
  });

  it('prints the test squares at 2in and 5cm', () => {
    const cover = streams(latin1(printSheets(rect(20, 30), 'a4').pdf))[0]!;
    expect(cover).toContain(' 144 144 re S');
    expect(cover).toContain(' 141.7323 141.7323 re S');
  });

  it('draws the pattern at full size, inches and centimetres', () => {
    for (const [units, k] of [
      ['in', 72],
      ['cm', 72 / 2.54],
    ] as const) {
      const r = printSheets(rect(20, 30, units), 'a4');
      const pdf = latin1(r.pdf);
      const pages = streams(pdf).slice(1);
      const heights = [...pdf.matchAll(/MediaBox \[0 0 \S+ (\S+)\]/g)].map((m) => Number(m[1])).slice(1);
      const printed = r.tiles.filter((t) => t.printed);
      expect(pages).toHaveLength(printed.length);
      pages.forEach((page, i) => {
        const m = patternMatrix(page);
        expect(m.sx).toBeCloseTo(k, 3);
        expect(m.sy).toBeCloseTo(-k, 3);
        // The tile's top-left corner lands at the sheet's top-left margin, half an inch in.
        const { box } = printed[i]!;
        expect(m.e + box.x * m.sx).toBeCloseTo(36, 2);
        expect(m.f + box.y * m.sy).toBeCloseTo(heights[i]! - 36, 2);
      });
    }
  });

  it('overlaps neighbouring tiles by the same ¾in everywhere', () => {
    const r = printSheets(rect(20, 30), 'letter');
    const byName = new Map(r.tiles.map((t) => [t.name, t.box]));
    const a1 = byName.get('A1')!;
    const a2 = byName.get('A2')!;
    const b1 = byName.get('B1')!;
    expect(a1.x + a1.w - a2.x).toBeCloseTo(0.75, 9);
    expect(a1.y + a1.h - b1.y).toBeCloseTo(0.75, 9);
  });

  it('leaves out tiles with nothing on them', () => {
    // Two small pieces at opposite corners of a big empty field.
    const input = rect(2, 2);
    const far = { ...input.pieces[0]!, id: 'p2', path: fromPoints([{ x: 40, y: 40 }, { x: 42, y: 40 }, { x: 42, y: 42 }]) };
    const r = printSheets({ ...input, pieces: [...input.pieces, far] }, 'a4');
    expect(r.skipped.length).toBeGreaterThan(0);
    expect(r.sheets).toBe(1 + r.tiles.filter((t) => t.printed).length);
  });

  it('puts every point of a real draft on a printed tile', () => {
    const mod = getDraftModule('mtoc-lounge-jacket');
    const m = mod.exampleMeasures;
    const { pieces, annotations } = mod.draft(m);
    const points = mod.points(m).map((p) => ({ id: p.id, at: { x: p.at.x, y: -p.at.y } }));
    const r = printSheets({ title: mod.name, lines: [], units: 'in', pieces, annotations, points }, 'a4');
    for (const p of points) {
      const on = r.tiles.some(
        (t) => t.printed && p.at.x >= t.box.x && p.at.x <= t.box.x + t.box.w && p.at.y >= t.box.y && p.at.y <= t.box.y + t.box.h,
      );
      expect(on, p.id).toBe(true);
    }
  });
});
