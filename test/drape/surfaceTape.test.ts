import { expect, it } from 'vitest';
import { pickTriangles, type SurfaceHit } from '../../src/drape/glView';
import { surfaceTape, tapeSvg } from '../../src/drape/surfaceTape';

function ridge(reverse = false) {
  // Two slopes meeting at z=1, projected straight down the z axis.
  const positions = Float32Array.of(-1,-1,0, -1,1,0, 0,-1,1, 0,1,1, 1,-1,0, 1,1,0);
  const faces = Uint32Array.of(0,1,2, 2,1,3, 2,3,4, 4,3,5);
  const surface = { positions, faces, colours: new Float32Array(positions.length) };
  const hits = Array<SurfaceHit | null>(25).fill(null);
  const x = reverse ? 1 : -1;
  pickTriangles(hits,[x,0],[-x,0],undefined,surface,faces,positions,'cloth',[0,0,0],false);
  return { hits, surface };
}

it.each([true,false])('measures along both slopes and follows the moving triangles (reverse %s)', reverse => {
  const {hits,surface} = ridge(reverse);
  expect(surfaceTape(hits,[surface])!.length).toBeCloseTo(2*Math.SQRT2);
  const flat = surface.positions.map((v,i) => i%3 === 2 ? 0 : v);
  expect(surfaceTape(hits,[{...surface,positions:flat}])!.length).toBeCloseTo(2);
});

it('does not span a missing surface, empty sample or depth discontinuity', () => {
  const {hits,surface} = ridge();
  expect(surfaceTape(hits,[])).toBeUndefined();
  const far = {...surface,positions:surface.positions.map((v,i) => i%3 === 2 ? v-4 : v),faces:surface.faces.slice()};
  hits[12] = {...hits[12]!,surface:far};
  expect(surfaceTape(hits,[surface,far])).toBeUndefined();
  hits[12] = null;
  expect(surfaceTape(hits,[surface])).toBeUndefined();
});

it.each([true,false])('pulls taut across a hollow in either direction (reverse %s)', reverse => {
  const {hits,surface} = ridge(reverse);
  const hollow = surface.positions.map((v,i) => i%3 === 2 ? -v : v);
  const tape = surfaceTape(hits,[{...surface,positions:hollow}])!;
  expect(tape.points).toHaveLength(2);
  expect(tape.length).toBeCloseTo(2);
});

it('places inch and centimetre marks by distance over the slope', () => {
  // A five-inch run projects to three inches on screen at 100 px/in.
  for (const metric of [true,false]) {
    const svg = tapeSvg([[0,0,0],[3,0,4]], ([x,y]) => [100*x,y], metric);
    const labels = [...svg.matchAll(/<text [^>]*>(\d+)<\/text>/g)];
    expect(labels[0]![1]).toBe('1');
    const ticks = [...svg.matchAll(/<g transform="translate\(([^ ]+)/g)];
    expect(Number(ticks[metric ? 9 : 7]![1])).toBeCloseTo(metric ? 60/2.54 : 60);
  }
});
