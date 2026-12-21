import { expect, it } from 'vitest';
import { dist, dot, sub } from '../../src/geom/vec';
import { capeExample, capePoints } from '../../src/draft/mtoc2/navalCape';
import { capeCut, capeFall, capeRoll, capeStand, NAVAL_CAPE_MODULE as cape } from '../../src/draft/mtoc2/navalCapeModule';

it.each([capeExample, { ...capeExample, chest: 40, acrossBack: 8.25, waistLength: 18, fullLength: 36 }])(
  'squares both sides and transfers the shoulder and neck measures for $chest',
  (m) => {
    expect(cape.validate(m)).toEqual([]);
    const p = capePoints(m);
    expect(p[3].y).toBe(-m.fullLength - 0.5);
    expect(p[11].x).toBe(m.chest / 2 + 4);
    expect(dist(p[5], p[8])).toBeCloseTo(dist(p[14], p[15]));
    expect(dot(sub(p[19], p[18]), sub(p[21], p[19]))).toBeCloseTo(0);
    expect(dot(sub(p[20], p[18]), sub(p[22], p[20]))).toBeCloseTo(0);
    expect(dist(p.A0, p.A1)).toBeCloseTo(dist(p[0], p[5]) + dist(p[14], p[28]));
    expect(dist(p.A3, p.A6)).toBeCloseTo(3.25);
    expect(cape.draft(m).pieces).toHaveLength(3);
  },
);

it('rounds both stands tangent to the top and to the 32–34 line', () => {
  const p = capePoints(capeExample);
  for (const right of [false, true]) {
    const { start, segments } = capeStand(p, right);
    const arc = segments[0]!;
    if (arc.kind !== 'cubic') throw Error('missing stand round');
    expect(arc.c1.y).toBe(start.y);
    expect(arc.c1.x).toBeGreaterThan(start.x);
    const a = sub(arc.to, arc.c2),
      b = sub(segments[1]!.to, arc.to);
    expect(a.x * b.y - a.y * b.x).toBeCloseTo(0);
    expect(dot(a, b)).toBeGreaterThan(0);
  }
});
it('places four buttons parallel to the shorter front edge', () => {
  const { p, buttons } = capeCut(capeExample);
  buttons.forEach(({ x, y }, i) => {
    expect(y).toBeCloseTo(p[28].y - 1.25 - i * 6);
    const edge = p[32].x + ((y - p[32].y) * (p[34].x - p[32].x)) / (p[34].y - p[32].y);
    expect(edge - x).toBeCloseTo(0.625);
  });
});

it('keeps the Section A roll curving and rounds the fall inside the projected corner at 6', () => {
  const p = capePoints(capeExample);
  const roll = capeRoll(p);
  const slopes = roll.slice(1).map((q,i) => (q.y-roll[i]!.y)/(q.x-roll[i]!.x));
  expect(slopes.slice(1).every((v,i)=>v < slopes[i]!)).toBe(true);
  for (const capeTipRound of [.125,.25,.5]) {
    const [fall, tip, front] = capeFall(p,{capeTipRound}).segments;
    if(fall?.kind!=='cubic'||tip?.kind!=='cubic'||front?.kind!=='line') throw Error('missing collar round');
    expect(fall.c1.y).toBe(p.A5.y);
    expect(tip.to.x).toBeLessThan(p.A6.x);
    expect(front.to).toEqual(p.A3);
    const parallel=(a:typeof p.A3,b:typeof p.A3)=>{
      expect(a.x*b.y-a.y*b.x).toBeCloseTo(0,8);
      expect(dot(a,b)).toBeGreaterThan(0);
    };
    parallel(sub(fall.to,fall.c2),sub(tip.c1,fall.to));
    parallel(sub(tip.to,tip.c2),sub(p.A3,tip.to));
    parallel(sub(p.A3,tip.to),sub(p.A3,p.A6));
  }
});
