import { expect, it } from 'vitest';
import { drapeGarment } from '../../src/drape/garments';
import { buildMesh } from '../../src/drape/mesh';
import { anchorPoint, axisMarks, draftAnchors } from '../../src/drape/tapeSnaps';
import { behindBody, renderTape } from '../../src/drape/surfaceTape';

const jacket = drapeGarment('mtoc-lounge-jacket');

it('places the nape and waist intersections on the centre plane of the figure', () => {
  const marks = axisMarks(jacket.form);
  for (const label of ['nape','waist at centre back','waist at centre front']) {
    const {at} = marks.find(m => m.label === label)!;
    expect(at.x).toBe(0);
    expect(jacket.form.distance(at)).toBeCloseTo(0,3);
  }
});

it('locates draft points and sleeve measurement landmarks on the cut', () => {
  const mesh = buildMesh(jacket.plan,jacket.creases,'comparison',jacket.folds,jacket.pleatFolds,jacket.fine);
  const anchors = draftAnchors(mesh,jacket);
  const flat = new Float32Array(mesh.panelOf.length*3);
  mesh.panelOf.forEach((_,i) => flat.set([mesh.rest[2*i]!,mesh.rest[2*i+1]!,0],3*i));
  const waist = anchors.find(a => a.label === 'draft waist at centre back')!;
  expect(anchorPoint(waist,flat).y).toBeCloseTo(jacket.waist!);
  expect(anchors.filter(a => a.label === 'shoulder point')).toHaveLength(2);
  expect(anchors.filter(a => a.label === 'sleeve hem').length).toBeGreaterThanOrEqual(2);
  expect(anchors.some(a => /^forepart [0-9]/.test(a.label))).toBe(true);
  for (const a of anchors) expect(a.weights.reduce((x,y)=>x+y,0)).toBeCloseTo(1);
});

it('renders the back of the tape dashed only when the body blocks the view', () => {
  const waist = axisMarks(jacket.form).find(m => m.label === 'waist at centre back')!.at;
  const view = {azimuth:0, elevation:0, midY:waist.y, panX:0,panY:0,scale:15};
  const p: [number,number,number] = [0,waist.y,waist.z-1];
  const drawing = (azimuth:number) => renderTape([p,[0,p[1]+1,p[2]]], ([x,y])=>[x,y],false,
    behindBody(jacket.form,{...view,azimuth}));
  expect(drawing(0)).toContain('tape-behind');
  expect(drawing(Math.PI)).toContain('measuring-tape');
});
