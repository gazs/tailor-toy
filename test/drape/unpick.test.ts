import { expect, it } from 'vitest';
import { nearestStitch, separatePieces, unpick } from '../../src/drape/unpick';
import { seamBending } from '../../src/drape/seamBending';
import { buildMesh } from '../../src/drape/mesh';
import { drapeGarment } from '../../src/drape/garments';

const g = drapeGarment('mtoc-lounge-jacket');
const mesh = buildMesh(g.plan, g.creases, 0.5, g.folds, g.pleatFolds, g.fine);
const seam = mesh.seams.find(s => s.join === 'armhole' && s.a === 'forepart' && s.b === 'topsleeve')!;

it('removes only intermediate stitches and leaves no bending across the gap in either direction', () => {
  const a = {seam,index: 2}, b = {seam,index: 8};
  const original = seam.pairs.slice();
  for (const next of [unpick(mesh,a,b),unpick(mesh,b,a)]) {
    const parts = next.seams.filter(s => s.join === seam.join && s.a === seam.a && s.b === seam.b);
    expect(parts.map(s => s.pairs)).toEqual([original.slice(0,3),original.slice(8)]);
    expect(seamBending(parts).map(s => s.pairs)).toEqual(parts.map(s => s.pairs));
    expect(next.faces).toBe(mesh.faces);
    expect(next.seams.filter(s => !parts.includes(s))).toEqual(mesh.seams.filter(s => s !== seam));
    expect(seam.pairs).toEqual(original);
  }
});

it('snaps from either panel and keeps the selected seam locked', () => {
  const positions = new Float32Array(mesh.panelOf.length*3);
  positions.fill(10);
  for (const v of seam.pairs[4]!) {
    positions.fill(0,3*v,3*v+3);
    const picked = nearestStitch(mesh,positions,v,[0,0,0],0.5);
    expect(picked?.index).toBe(4);
    expect(picked?.seam).toBe(seam);
    expect(nearestStitch(mesh,positions,v,[2,2,2],0.5,seam)).toBeUndefined();
  }
  expect(() => unpick(mesh,{seam,index: 3},{seam,index: 4})).toThrow(/at least one/);
  const other = mesh.seams.find(s => s !== seam)!;
  expect(() => unpick(mesh,{seam,index: 0},{seam: other,index: 4})).toThrow(/same sewn seam/);
});

it('releases both end stitches and leaves no seam or bending strip', () => {
  const opened = unpick(mesh, {seam,index: seam.pairs.length-1}, {seam,index: 0});
  expect(opened.seams).toEqual(mesh.seams.filter(s => s !== seam));
  expect(seamBending(opened.seams).some(run => run.pairs === seam.pairs)).toBe(false);
  expect(mesh.seams).toContain(seam);
});

it('can open to one edge, then separate all remaining runs between just these panels', () => {
  const opened = unpick(mesh, {seam,index: 0}, {seam,index: 3});
  const rest = opened.seams.find(s => s.a === seam.a && s.b === seam.b)!;
  expect(rest.pairs).toEqual(seam.pairs.slice(3));
  const split = unpick(opened, {seam: rest,index: 2}, {seam: rest,index: 6});
  const other = split.seams.find(s => s.a === seam.a && s.b === seam.b)!;
  const apart = separatePieces(split, other);
  expect(apart.seams).toEqual(mesh.seams.filter(s => !(s.a === seam.a && s.b === seam.b)));
  expect(apart.faces).toBe(mesh.faces);
  expect(split.seams).toContain(other);
});
