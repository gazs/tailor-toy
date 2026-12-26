import { describe, it, expect } from 'vitest';
import { flipPoint } from '../../src/draft/pieces';
import { uniform } from '../../src/draft/cpg/uniforms/uniform';
import { CPG_UNIFORMS } from '../../src/draft/cpg/uniforms';
import { edges, signedArea } from '../../src/geom/path';
import { segmentIntersect } from '../../src/geom/intersect';
import { dist } from '../../src/geom/vec';

for (const mod of CPG_UNIFORMS)
  describe(mod.name, () => {
    const m = mod.exampleMeasures;
    it('places each labelled instruction once, with the printed chest and waist depths', () => {
      expect(mod.validate(m)).toEqual([]);
      const table = mod.points(m);
      expect(new Set(table.map((t) => t.id)).size).toBe(table.length);
      const get = (id: string) => table.find((t) => t.id === id)!.at;
      expect(get('1').y).toBeCloseTo(-(m.chest / 3 + 6) / 2 - (mod.key.includes('greatcoat') ? 0.5 : 0));
      expect(get('2').y).toBeCloseTo(-m.naturalWaist - 0.25);
      for (const t of table) expect(t.reading.length, t.id).toBeGreaterThan(20);
    });
    it('closes and winds each piece without crossing it at the example and changed sizes', () => {
      for (const d of [0, 2, -2, 6, -6]) {
        const { pieces } = mod.draft({
          ...m,
          chest: m.chest + d,
          waist: m.waist + d,
          ...(m.seat ? { seat: m.seat + d } : {}),
        });
        expect(pieces.map((t) => t.label)).toEqual(expect.arrayContaining(['back', 'forepart']));
        for (const { path, label } of pieces) {
          const ring = edges(path);
          expect(dist(path.start, path.segments.at(-1)!.to)).toBeLessThan(1e-8);
          expect(signedArea(path), label).toBeGreaterThan(0);
          for (let i = 0; i < ring.length; i++)
            for (let j = i + 2; j < ring.length - (i === 0 ? 1 : 0); j++) {
              const a = ring[i]!,
                b = ring[j]!;
              const hit = segmentIntersect(a.a, a.b, b.a, b.b);
              if (hit && [a.a, a.b, b.a, b.b].every((pt) => dist(pt, hit) > 1e-7))
                expect.fail(`${label} crosses at ${JSON.stringify(hit)} on chest ${m.chest + d} edges ${i},${j}`);
            }
        }
      }
    });
  });

function example(key: string) {
  const mod = CPG_UNIFORMS.find((candidate) => candidate.key === 'cpg-' + key)!;
  const table = mod.points(mod.exampleMeasures);
  const get = (id: number | string) => table.find((t) => t.id === String(id))!.at;
  return { get, pieces: mod.draft(mod.exampleMeasures).pieces };
}

it.each(['hunt-tail-coat', 'hunt-frock-coat', 'clerical-frock-coat'])(
  'keeps the blade step on the %s sidebody and separates the two scye flats',
  key => {
    const { get, pieces } = example(key);
    const head = key === 'hunt-tail-coat' ? 29 : 30;
    const path = (label: string) => pieces.find(piece => piece.label === label)!.path;
    const side = path('sidebody').segments.map(segment => flipPoint(segment.to));
    expect(side.slice(0, 2)).toEqual([get(head + 1), get(head + 2)]);
    expect(side[3]).toEqual(get(head));
    expect(side[2]!.x).toBeCloseTo(get(head).x - 0.25);
    expect(path('forepart').start.x).toBeCloseTo(get(head).x + 0.25);
    if (key !== 'clerical-frock-coat') {
      const seat = head === 29 ? 49 : 46;
      const skirt = path('skirt').segments;
      expect(flipPoint(skirt.at(-2)!.to)).toEqual(get(seat));
      expect(skirt.slice(-2).map(s => s.kind)).toEqual(['cubic', 'cubic']);
    }
  },
);

it('distinguishes the two frocks by their printed skirt spring', () => {
  for (const [key, spring] of [
    ['hunt-frock-coat', 2.5],
    ['clerical-frock-coat', 1],
  ] as const) {
    const { get } = example(key);
    expect(dist(get(44), get(45))).toBeCloseTo(spring);
    expect(dist(get(45), get(46))).toBeCloseTo(0.5);
  }
});

it('rolls the hunt frock from 56 to the break above 48 and walks back to 57', () => {
  const { pieces, get } = example('hunt-frock-coat');
  const front = pieces.find(p => p.label === 'forepart')!.path.segments.map(s => flipPoint(s.to));
  const gorge = front.findIndex(q => dist(q, get(54)) < 1e-6);
  const roll = front[gorge - 1]!, tip = front[gorge + 1]!, foot = front[gorge + 2]!;
  const onLine = (a: typeof roll, b: typeof roll, q: typeof roll) =>
    expect((b.x - a.x) * (q.y - a.y)).toBeCloseTo((b.y - a.y) * (q.x - a.x), 6);
  onLine(get(53), get(14), get(54));
  onLine(get(56), foot, roll);
  onLine(get(55), get(54), tip);
  expect(dist(get(53), get(54))).toBeCloseTo(3);
  expect(dist(get(54), get(57))).toBeCloseTo(0.75);
  expect(foot.y - get(48).y).toBeCloseTo(0.75);
});

it('measures the hunting coat lapel from 56 and the reefer lapel from 40', () => {
  const tail = example('hunt-tail-coat');
  const naval = example('naval-reefer-jacket');
  expect(dist(tail.get(56), tail.get(57))).toBeCloseTo(3);
  expect(dist(naval.get(40), naval.get(43))).toBeCloseTo(3);
  expect(tail.pieces.map((p) => p.label)).toContain('lapel');
});

it('keeps the hunting revers and forepart together at 14 and steps the scye at 29', () => {
  const { pieces, get } = example('hunt-tail-coat');
  const vertices = (label: string) => {
    const path = pieces.find(p => p.label === label)!.path;
    return [path.start, ...path.segments.map(s => s.to)].map(flipPoint);
  };
  const fore = vertices('forepart');
  const lapel = vertices('lapel');
  expect(lapel).toEqual([56, 57, 58, 60, 59, 14, 56].map(get));
  expect(fore.slice(-7, -4)).toEqual([53, 14, 43].map(get));
  expect(vertices('skirt').slice(0, 3)).toEqual([37, 44, 45].map(get));
  expect(fore.at(-2)).toEqual(get(29));
  expect(fore[0]).toEqual({ ...get(29), x: get(29).x + 0.25 });
  expect(vertices('sidebody').slice(1, 5)).toEqual([get(30), get(31), { ...get(29), x: get(29).x - 0.25 }, get(29)]);
  expect(get(40).x).toBeLessThan(get(38).x);
  expect(get(41).x).toBeGreaterThan(get(39).x);
  const mod = CPG_UNIFORMS.find(m => m.key === 'cpg-hunt-tail-coat')!;
  const dart = uniform(45, mod.exampleMeasures).darts.find(d => d.kind === 'waist')!;
  expect(dart.belly).toEqual(get(42));
  expect(dart.tipUp.x).toBeGreaterThan(get(42).x);
});

it('applies the linen collar deduction and the direct shoulder reduction on the Army No. 1', () => {
  const { get } = example('army-no1-jacket');
  expect(dist(get(32), get(35))).toBeCloseTo(15 / 6 - 0.25);
  expect(dist(get(7), get(12)) - dist(get(32), get(33))).toBeCloseTo(0.25);
});

it('includes the attachment pieces from 55 and half-belt from 57', () => {
  const jacket = example('raf-service-jacket');
  const coat = example('raf-greatcoat');
  function area(pieces: typeof jacket.pieces, label: string) {
    return signedArea(pieces.find((p) => p.label === label)!.path);
  }
  expect(area(jacket.pieces, 'belt loop')).toBeCloseTo(1.5 * 0.375);
  expect(area(jacket.pieces, 'belt runner')).toBeCloseTo(2.5 * 0.5);
  expect(area(coat.pieces, 'half-belt')).toBeCloseTo(coat.get(13).x * 2 * 2.5);
});

for (const mod of CPG_UNIFORMS) {
  it(mod.name + ' rounds the front neck off the shoulder and into the gorge', () => {
    const fore = mod.draft(mod.exampleMeasures).pieces.find((piece) => piece.label === 'forepart')!.path;
    const n = Number(mod.source.at.match(/\d+/)![0]);
    const { armEnd } = uniform(n, mod.exampleMeasures);
    const start = fore.segments[armEnd]!.to;
    const neck = fore.segments[armEnd + 1]!;
    if (neck.kind !== 'cubic') throw Error('Missing front neck curve');
    expect(neck.c1.y).toBeGreaterThan(start.y);
    expect(neck.c1.x).toBeGreaterThan(start.x);
    expect(neck.c2.x).toBeLessThan(neck.to.x);
    if ([45, 46, 48, 50, 51, 54].includes(n)) {
      const end = fore.segments[armEnd + 2]!.to;
      expect((neck.to.x - neck.c2.x) * (end.y - neck.to.y)).toBeCloseTo(
        (neck.to.y - neck.c2.y) * (end.x - neck.to.x),
        7,
      );
    }
  });
}
it('walks the sloping 27–28 on the RAF greatcoat', () => {
  const { get } = example('raf-greatcoat');
  expect(dist(get(27), get(28))).toBeCloseTo(dist(get(20), get(27)) + 0.125, 7);
});

it.each([30, 34, 36, 38, 42, 46, 50])('walks Diagram 48 through the break, darts and seam head at chest %i', (chest) => {
  const { table, darts, pieces, buttons, armEnd } = uniform(48, { chest, waist: chest - 3, naturalWaist: 16.75 });
  const at = (n: string | number) => table.find(t => t.id === String(n))!.at;
  const front = pieces.find(p => p.label === 'forepart')!.path;
  const side = pieces.find(p => p.label === 'sidebody')!.path;
  expect(at(11).x - at(1).x).toBeCloseTo(chest / 2 + 3.25);
  expect(at(44).x - at(12).x).toBeCloseTo(0.5);
  expect(at(44).y).toBeGreaterThan(at(12).y);
  expect(at(13).x - at(45).x).toBeCloseTo(0.75);
  expect(at(45).y).toBe(at(13).y);
  expect(front.segments[armEnd]!.kind).toBe('cubic');
  expect(front.segments[armEnd + 3]!.to.x).toBeGreaterThan(at(44).x);
  expect(front.segments[armEnd + 4]!.to).toEqual(flipPoint(at(44)));
  expect(front.segments[armEnd + 5]!.to).toEqual(flipPoint(at(45)));
  expect(front.start.x).toBeGreaterThan(at(26).x);
  expect(at('BP').y).toBeCloseTo(at(17).y, 8);
  expect(at('BP').y - at(27).y).toBeCloseTo(0.25, 8);
  const blade = pieces.find(p => p.label === 'back')!.path.segments[3]!;
  expect(blade.kind === 'cubic' && blade.c1.y > flipPoint(at(27)).y).toBe(true);
  expect(side.segments[0]!.to).toEqual(flipPoint(at(27)));
  expect(side.start).toEqual(flipPoint(at(30)));
  if (blade.kind !== 'cubic') throw Error('Missing blade curve');
  expect(side.segments[0]).toEqual({ kind: 'cubic', c1: blade.c2, c2: blade.c1, to: flipPoint(at(27)) });
  expect(at(33).x).toBeLessThan(at(32).x);
  expect(dist(at(32), at(33))).toBeCloseTo(dist(at(29), at(31)) + 0.5, 7);
  const step = side.segments[2]!;
  expect(step.kind).toBe('line');
  expect(step.to).toEqual(flipPoint(at(28)));
  expect(step.to.x - side.segments[1]!.to.x).toBeCloseTo(0.25);
  expect(step.to.y).toBeGreaterThan(side.segments[1]!.to.y);
  expect(side.segments[3]!.to.x).toBeLessThan(at(26).x);
  expect(side.segments[4]!.to).toEqual(flipPoint(at(26)));
  expect(at(35).x - at(34).x).toBeCloseTo((at(12).x - at('B').x) * 2 / 3);
  expect(at(37).x).toBeLessThan(at(35).x);
  const lens = darts.find(d => d.kind === 'front')!;
  expect(lens.belly).toEqual(at(38));
  expect(lens.belly.y).toBe(at(12).y);
  expect(lens.width).toBeCloseTo(at(12).x - at('C').x);
  expect(lens.tipUp.x).toBeGreaterThan(lens.belly.x);
  expect(lens.tipDown.x).toBeLessThan(lens.belly.x);
  expect(lens.tipDown.y).toBeLessThan(lens.belly.y);
  expect(darts.some(d => d.kind === 'gorge')).toBe(false);
  expect(buttons).toHaveLength(3);
  expect(buttons[0]!.x).toBeGreaterThan(at(38).x);
  expect(buttons[2]!.x).toBeLessThan(at(45).x);
});

it('locates the lowered RAF scye, balance marks, pleats and pocket dart from Diagram 56', () => {
  const mod = CPG_UNIFORMS.find(m => m.key === 'cpg-raf-greatcoat')!;
  const { get } = example('raf-greatcoat');
  const { darts, rows, annotations, buttons } = uniform(56, mod.exampleMeasures);
  expect(get('M').x - get('B').x).toBeCloseTo(.75);
  expect(get('B').y - get('M').y).toBeCloseTo(.625);
  expect(get('front pitch').y).toBeCloseTo(get(16).y);
  expect(get('front pitch').x).toBeGreaterThan(get('M').x);
  expect(get('10').y - get('front scye').y).toBeCloseTo(.375);
  expect(get('front scye').x).toBeCloseTo(get('10').x);
  expect(get(9).y - get('balance mark (back)').y).toBeCloseTo(3);
  expect(get('balance mark (back)').x - get('balance mark (forepart)').x).toBeCloseTo(.25);
  const under = darts.find(d => d.kind === 'underarm')!;
  expect(under.tipUp).toEqual(get('M'));
  expect(under.tipDown).toEqual(get('H'));
  expect(under.tipDown.x).toBeGreaterThan(under.tipUp.x);
  const a = get('pocket back'), b = get('pocket front');
  expect(dist(a, get('H')) + dist(b, get('H'))).toBeCloseTo(dist(a, b));
  expect(get(19).y - get('break').y).toBeCloseTo(1.625);
  expect(rows).toHaveLength(4);
  expect(buttons).toHaveLength(6);
  expect(annotations.filter(q => q.kind === 'guide' && q.role === 'fold').length).toBeGreaterThanOrEqual(10);
});

it.each(['army', 'naval', 'raf'])('draws 40-ligne front buttons on the %s greatcoat', name => {
  const mod = CPG_UNIFORMS.find(m => m.key === 'cpg-' + name + '-greatcoat')!;
  const buttons = mod.draft(mod.exampleMeasures).annotations!.filter(a => a.kind === 'button');
  expect(buttons.length).toBeGreaterThan(0);
  expect(buttons.every(b => b.diameter === 1)).toBe(true);
});

it.each([48, 49, 50, 52, 54])('joins the Diagram %i jacket round to the seam-head steps', (n) => {
  const mod = CPG_UNIFORMS.find(m => Number(m.source.at.match(/\d+/)![0]) === n)!;
  const { pieces, darts, armEnd, turnIndex } = uniform(n, mod.exampleMeasures);
  const fore = pieces.find(piece => piece.label === 'forepart')!.path;
  const step = n === 48 ? 0.3125 : 0.25;
  expect(fore.start.x - fore.segments.at(-2)!.to.x).toBeCloseTo(step);
  expect(fore.start.y).toBeCloseTo(fore.segments.at(-2)!.to.y);
  expect(turnIndex).toBeGreaterThan(0);
  expect(turnIndex).toBeLessThan(armEnd);
  const dart = darts.find(d => d.kind === 'underarm');
  if (n !== 48 && n !== 49) expect(fore.segments.slice(0, turnIndex).some(s => dist(s.to, flipPoint(dart!.tipUp)) < 1e-6)).toBe(true);
});

it.each([51, 53, 56])('walks Diagram %i through the dart head below the breast line', n => {
  const mod = CPG_UNIFORMS.find(m => Number(m.source.at.match(/\d+/)![0]) === n)!;
  const { pieces, table, darts } = uniform(n, mod.exampleMeasures);
  const at = (id: string) => table.find(t => t.id === id)!.at;
  const path = pieces.find(p => p.label === 'forepart')!.path;
  const low = at(n === 51 ? '38' : n === 53 ? '39' : 'M');
  expect(flipPoint(path.segments[0]!.to)).toEqual(low);
  expect(dist(darts.find(d => d.kind === 'underarm')!.tipUp, low)).toBeLessThan(1e-7);
  expect(at('1').y - low.y).toBeCloseTo(n === 51 ? 1 : 0.625);
  expect(at('front pitch').y).toBeGreaterThan(low.y);
  if (n === 51) {
    expect(at('27').x - low.x).toBeCloseTo(2);
    expect(at('29').y - at('28').y).toBeCloseTo(2.5);
  }
});

it('balances the tapered Diagram 51 box pleat between 48 and the hem', () => {
  const mod = CPG_UNIFORMS.find(m => m.key === 'cpg-naval-greatcoat')!;
  const { pieces, table, annotations, darts } = uniform(51, mod.exampleMeasures);
  const at = (n: number) => table.find(t => t.id === String(n))!.at;
  expect(at(48).y).toBe(-1.5);
  expect(at(49).y).toBe(at(48).y);
  expect(at(48).x - at(49).x).toBe(3.5);
  expect(at(4).x - at(50).x).toBe(6);
  const folds = annotations.flatMap(q => q.kind === 'guide' && q.role === 'fold' ? [[q.a, q.b]] : []);
  expect(folds).toContainEqual([flipPoint(at(48)), flipPoint(at(4))]);
  expect(folds).toContainEqual([{ x: -1.75, y: 1.5 }, { x: -3, y: -at(4).y }]);
  expect(darts.some(d => d.kind === 'back')).toBe(false);
  expect(folds).toContainEqual([{ x: at(37).x, y: 12 }, { x: at(37).x, y: 22 }]);
  expect(signedArea(pieces.find(p => p.label === 'half-belt')!.path)).toBeCloseTo(13.5 * 2.25);
});

it('places the Diagram 51 forepart darts, pocket and six opposed button rows', () => {
  const mod = CPG_UNIFORMS.find(m => m.key === 'cpg-naval-greatcoat')!;
  const { table, darts, buttons, rows } = uniform(51, mod.exampleMeasures);
  const at = (id: string) => table.find(t => t.id === id)!.at;
  const dart = darts.find(d => d.kind === 'underarm')!;
  expect(dart.tipDown.x).toBeGreaterThan(dart.belly.x);
  expect(dart.belly.x).toBeGreaterThan(dart.tipUp.x);
  expect(dart.tipDown.y).toBe(at('pocket back').y);
  expect(dart.tipDown.x).toBeGreaterThan(at('pocket back').x);
  expect(dart.tipDown.x).toBeLessThan(at('pocket front').x);
  const gorge = darts.find(d => d.kind === 'gorge')!;
  expect(gorge.tipDown.x).toBe(at('42').x);
  expect(gorge.tipDown.y).toBeLessThan(at('42').y);
  expect(rows).toHaveLength(6);
  for (const [i, eye] of rows.entries()) {
    const button = buttons.find(b => Math.abs(b.y - eye.y) < 1e-6)!;
    expect(eye.x + button.x).toBeCloseTo(2 * at('12').x);
    expect(eye.y).toBeCloseTo(at('break').y + (2 - i) * 3.5);
  }
});

it('cuts Diagram 49 through the hip overlaps and keeps both darts off the scye', () => {
  const mod = CPG_UNIFORMS.find(m => m.key === 'cpg-patrol-jacket')!;
  const { table, pieces, darts, patches } = uniform(49, mod.exampleMeasures);
  const at = (id: string) => table.find(t => t.id === id)!.at;
  for (const [label, id] of [['sidebody', '43'], ['sidebody', '44'], ['forepart', '42']] as const)
    expect(pieces.find(p => p.label === label)!.path.segments.map(s => flipPoint(s.to))).toContainEqual(at(id));
  expect(at('43').x - at('42').x).toBeCloseTo(1);
  expect(at('35').x - at('44').x).toBeCloseTo(0.25);
  for (const [edge, centre] of [['51','47'], ['50','14'], ['52','18']] as const)
    expect(at(edge).x - at(centre).x).toBeCloseTo(1);
  const neck = darts.find(d => d.kind === 'gorge')!;
  expect(neck.width).toBe(0.5);
  expect(neck.tipDown.y).toBe(patches!.breast[0]!.y);
  const front = darts.find(d => d.kind === 'front')!;
  expect(front.belly).toEqual(at('45'));
  expect(front.tipUp.x).toBeLessThan(front.belly.x);
  expect(front.tipDown.x).toBeGreaterThan(front.belly.x);
  expect(front.width).toBe(0.75);
  expect(front.tipUp.y).toBeLessThan(at('13').y);
  expect(front.tipDown.y).toBeLessThan(patches!.hip[0]!.y);
  const fore = pieces.find(p => p.label === 'forepart')!.path;
  const edge = fore.segments.find(s => dist(s.to, flipPoint(at('50'))) < 1e-6);
  expect(edge?.kind).toBe('cubic');
  if (edge?.kind === 'cubic') expect(edge.c2.x).toBeCloseTo(at('50').x);
  const { hip, hipFlap } = patches!;
  expect(hip[1]!.y).toBeLessThan(hip[0]!.y);
  expect(hipFlap.slice(0, 2)).toEqual(hip.slice(0, 2));
  const slope = (i: number, j: number) => (hip[j]!.y - hip[i]!.y) / (hip[j]!.x - hip[i]!.x);
  expect(slope(0, 1)).toBeCloseTo(slope(4, 3));
});

it.each([30, 38, 50])('cuts the clerical stand and walks both skirt edges at chest %i', chest => {
  const { table, pieces, buttons } = uniform(47, {
    chest, waist: chest - 3, seat: chest + 2, naturalWaist: 17, fullLength: 40.5,
  });
  const at = (id: number) => table.find(t => t.id === String(id))!.at;
  const front = pieces.find(piece => piece.label === 'forepart')!.path;
  const outline = front.segments.map(s => flipPoint(s.to));
  const side = pieces.find(piece => piece.label === 'sidebody')!.path;
  expect(side.segments[2]!.to.x).toBeCloseTo(at(30).x - 0.25);
  expect(flipPoint(side.segments[3]!.to)).toEqual(at(30));
  expect(flipPoint(front.segments.at(-2)!.to)).toEqual(at(30));
  expect(front.start.x).toBeCloseTo(at(30).x + 0.25);
  expect(dist(at(53), at(54))).toBeCloseTo(dist(at(19), at(53)));
  expect(at(54).x).toBeGreaterThan(at(53).x);
  const neck = front.segments.find(s => dist(s.to, flipPoint(at(55))) < 1e-7)!;
  if (neck.kind !== 'cubic') throw Error('Missing 19–55 curve');
  expect(neck.c2.y).toBeLessThan(neck.to.y - 0.3);
  const skirt = pieces.find(piece => piece.label === 'skirt')!.path;
  const back = pieces.find(piece => piece.label === 'back')!.path;
  for (const i of [6, 7]) expect(back.segments[i]!.to.x).toBeCloseTo(at(34).x + 1);
  for (const [i, id] of [[4, 47], [5, 46], [6, 38]] as const) {
    expect(skirt.segments[i]!.to.x).toBeCloseTo(at(id).x - 1.5);
    expect(skirt.segments[i]!.to.y).toBeCloseTo(-at(id).y);
  }
  for (const id of [55, 54, 56, 48, 49]) expect(outline).toContainEqual(at(id));
  for (const [edge, centre] of [[56, 54], [48, 14], [49, 17]] as const)
    expect(at(edge).x - at(centre).x).toBeCloseTo(1.25);
  expect(buttons[0]!.y).toBeCloseTo(at(54).y - 1);
  expect(buttons.at(-1)).toEqual(at(15));
  for (const [start, hip, hem] of [[38, 45, 47], [49, 51, 52]] as const) {
    expect(dist(at(start), at(hem))).toBeCloseTo(dist(at(3), at(4)) + 0.5, 7);
    expect(dist(at(start), at(hip)) + dist(at(hip), at(hem))).toBeCloseTo(dist(at(start), at(hem)), 7);
  }
});

it.each([32, 38, 44])('shapes the RAF service front through 46 and 36 at chest %i', chest => {
  const { table, pieces, darts, patches, buttons } = uniform(54, {
    chest, waist: chest - 3, naturalWaist: 17, fullLength: 30,
  });
  const at = (id: number | string) => table.find(t => t.id === String(id))!.at;
  const front = pieces.find(p => p.label === 'forepart')!.path;
  const rim = front.segments.map(s => flipPoint(s.to));
  for (const id of [43, 46, 47, 19, 37, 36, 35]) expect(rim).toContainEqual(at(id));
  expect(at('peak').x - at(46).x).toBeCloseTo(0.875);
  expect(at(34).x - at(36).x).toBeCloseTo(2);
  expect(at(36).x - at(37).x).toBeCloseTo(0.5);
  const side = front.segments[rim.findIndex(q => dist(q, at(35)) < 1e-6)]!;
  if (side.kind !== 'cubic') throw Error('Missing hip curve');
  expect((side.c1.x - at(36).x) / (-at(36).y - side.c1.y)).toBeCloseTo(1 / 8);
  expect(darts.find(d => d.kind === 'gorge')!.tipDown).toEqual(at(48));
  expect(darts.find(d => d.kind === 'underarm')!.tipDown.y).toBe(patches!.hip[0]!.y);
  for (const d of darts.filter(d => d.kind === 'front')) {
    expect(d.tipUp.y - d.belly.y).toBe(3);
    expect(d.belly.y - d.tipDown.y).toBe(3);
  }
  expect(buttons[0]).toEqual(at(15));
  expect(buttons[2]!.y).toBeGreaterThan(at(16).y);
  expect(buttons[3]!.y).toBeLessThan(at(16).y);
});

it('leans 36 through 37 to the welt and starts four reefer rows at the break', () => {
  const mod = CPG_UNIFORMS.find(m => m.key === 'cpg-naval-reefer-jacket')!;
  const { table, darts, hipWelt, buttons, rows, pieces } = uniform(50, mod.exampleMeasures);
  const at = (id: number) => table.find(t => t.id === String(id))!.at;
  const dart = darts.find(d => d.kind === 'underarm')!;
  expect(dart.tipUp).toEqual(at(36));
  expect(dart.belly).toEqual(at(37));
  expect(at(37).x).toBeGreaterThan(at(36).x);
  expect(at(37).y).toBe(at(15).y);
  expect(dart.width * 3).toBeCloseTo(dist(at(31), at(15)));
  const [a, b] = hipWelt!;
  expect(b!.y).toBeLessThan(a!.y);
  expect(dist(a!, dart.tipDown) + dist(dart.tipDown, b!)).toBeCloseTo(dist(a!, b!), 8);
  const fore = pieces.find(p => p.label === 'forepart')!.path;
  const lapel = fore.segments.find(s => dist(s.to, flipPoint(at(44))) < 1e-7);
  expect(lapel?.kind).toBe('cubic');
  if (lapel?.kind === 'cubic') expect(lapel.c2.x).toBeGreaterThan(at(44).x);
  expect(rows).toHaveLength(4);
  rows.forEach((eye, i) => {
    expect(eye.y).toBeCloseTo(at(44).y - 2.75 * i);
    expect(buttons[i]!.y).toBe(eye.y);
    expect(buttons[i]!.x + eye.x).toBeCloseTo(2 * at(14).x);
  });
});

it('walks the No. 1 cut through the waist, seat and front stations of Diagram 52', () => {
  const { get, pieces } = example('army-no1-jacket');
  const through = (label: string, ids: (number | string)[]) => {
    const path = pieces.find(p => p.label === label)!.path;
    const points = path.segments.map(s => flipPoint(s.to));
    for (const id of ids) expect(points, label + ' at ' + id).toContainEqual(get(id));
  };
  through('sidebody', [20, 21]);
  through('forepart', [37, 30, 38, 22, 'F']);
  expect(get('A')).toEqual(get(2));
  expect(get(20).x).toBeCloseTo(get(19).x - 0.5);
  expect(get(21).x - get(22).x).toBeCloseTo(1.25);
  expect(get(38).x).toBeCloseTo(get(30).x);
  const mod = CPG_UNIFORMS.find(m => m.key === 'cpg-army-no1-jacket')!;
  const { darts } = uniform(52, mod.exampleMeasures);
  expect(darts.find(d => d.kind === 'front')!.belly).toEqual(get('Y'));
  const underarm = darts.find(d => d.kind === 'underarm')!;
  expect(underarm.tipUp).toEqual(get(24));
  expect(underarm.tipDown.x).toBeGreaterThan(underarm.belly.x);
});

it.each([36, 42])('locates the Diagram 53 pocket, darts and eyes at chest %i', chest => {
  const mod = CPG_UNIFORMS.find(m => m.key === 'cpg-army-greatcoat')!;
  const { table, pieces, rows, darts } = uniform(53, { ...mod.exampleMeasures, chest });
  const at = (id: string) => table.find(t => t.id === id)!.at;
  expect(at('8').x).toBeCloseTo((chest / 3 + 6) / 6 + 0.5);
  expect(at('40').x - at('20').x).toBeCloseTo(0.5);
  const a = at('pocket back'), b = at('pocket front');
  expect((a.x + b.x) / 2).toBeCloseTo(at('40').x);
  expect((a.y + b.y) / 2).toBeCloseTo(at('40').y);
  const u = darts.find(d => d.kind === 'underarm')!, f = darts.find(d => d.kind === 'front')!;
  expect(u.tipUp).toEqual(at('39'));
  expect(u.tipDown.x).toBeGreaterThan(u.tipUp.x);
  expect(dist(a, u.tipDown) + dist(b, u.tipDown)).toBeCloseTo(dist(a,b));
  expect(f.belly.x - u.belly.x).toBeCloseTo(4.5);
  expect(f.tipUp.x).toBeGreaterThan(f.tipDown.x);
  expect(rows).toHaveLength(4);
  expect(rows[2]!.y + 0.75).toBeCloseTo(at('break').y);
  expect(rows[3]!.y).toBeCloseTo(at('37').y);
  expect(rows.every((q,i) => !i || q.x < rows[i-1]!.x)).toBe(true);
  const strap = pieces.find(p => p.label === 'epaulette')!.path;
  expect(strap.segments).toHaveLength(5);
  const cuff = pieces.find(p => p.label === 'turnback cuff')!.path;
  expect(Math.abs(cuff.start.y - cuff.segments[1]!.to.y)).toBeCloseTo(6);
});

it('marks the half-inch mess jacket cut at 42 without taking it', () => {
  const m = CPG_UNIFORMS.find(mod => mod.key === 'cpg-mess-jacket')!.exampleMeasures;
  const { table, darts, annotations } = uniform(48, m);
  const centre = table.find(t => t.id === '42')!.at;
  expect(darts.some(d => d.kind === 'gorge')).toBe(false);
  const near = (q: { x: number; y: number }) => Math.abs(dist(flipPoint(q), centre) - 0.25) < 1e-8;
  const leg = annotations.find(a => a.kind === 'guide' && a.role === 'optional' && (near(a.a) || near(a.b)));
  if (leg?.kind !== 'guide') throw Error('Missing cut at 42');
  const tip = near(leg.a) ? leg.b : leg.a;
  const mouth = annotations.flatMap(a => {
    if (a.kind !== 'guide' || a.role !== 'optional') return [];
    return dist(a.a, tip) < 1e-8 ? [flipPoint(a.b)] : dist(a.b, tip) < 1e-8 ? [flipPoint(a.a)] : [];
  });
  expect(mouth).toHaveLength(2);
  for (const q of mouth) expect(dist(q, centre)).toBeCloseTo(0.25, 8);
  expect(dist(mouth[0]!, mouth[1]!)).toBeCloseTo(0.5, 8);
});

it('marks the patrol button stand half an inch beyond 51 in Diagram 49', () => {
  const m = CPG_UNIFORMS.find(mod => mod.key === 'cpg-patrol-jacket')!.exampleMeasures;
  const { table, annotations } = uniform(49, m);
  const edge = flipPoint(table.find(t => t.id === '51')!.at);
  const marks = annotations.flatMap(a => a.kind === 'guide' && a.role === 'marking' ? [a.a] : []);
  expect(marks).toContainEqual({ x: edge.x + 0.5, y: edge.y });
});

it('adds one inch to the printed 7⅝in. RAF x-back on Diagram 56', () => {
  const m = CPG_UNIFORMS.find(mod => mod.key === 'cpg-raf-greatcoat')!.exampleMeasures;
  expect(m.xBack).toBe(7.625);
  expect(uniform(56, m).table.find(t => t.id === 'S')!.at.x).toBeCloseTo(8.625, 8);
});
