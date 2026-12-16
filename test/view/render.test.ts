import { describe, expect, it } from 'vitest';
import { fromPoints } from '../../src/geom/path';
import { IDENTITY } from '../../src/geom/mat';
import type { Annotation, Piece, Scene } from '../../src/model/types';
import { shownAnnotations } from '../../src/view/render';

const piece: Piece = {
  id: 'p1',
  path: fromPoints([
    { x: 0, y: 0 },
    { x: 4, y: 0 },
    { x: 4, y: 4 },
  ]),
  transform: IDENTITY,
};

const construction: Annotation = { kind: 'guide', a: { x: 0, y: 0 }, b: { x: 10, y: 0 }, role: 'construction' };
const sweep: Annotation = { kind: 'guide', a: { x: 0, y: 0 }, b: { x: 0, y: 10 }, role: 'sweep' };
const fold: Annotation = { kind: 'guide', a: { x: 3, y: 0 }, b: { x: 3, y: 6 }, role: 'fold' };
const marking: Annotation = { kind: 'guide', a: { x: 1, y: 1 }, b: { x: 3, y: 1 }, role: 'marking' };
const button: Annotation = { kind: 'button', at: { x: 2, y: 2 }, diameter: 1.3 };
const mark: Annotation = { kind: 'mark', at: { x: 0, y: 0 }, label: '1' };

const scene: Scene = { pieces: [piece], annotations: [construction, sweep, fold, marking, button, mark] };

describe('the construction toggle', () => {
  it('shows everything while it is on', () => {
    expect(shownAnnotations(scene, true)).toEqual([construction, sweep, fold, marking, button, mark]);
  });

  it('leaves what the finished piece carries behind when it is off', () => {
    // A pleat's crease is part of the pattern, like the dart cut into a waist —
    // and so are the pocket, the vent, the pitch mark and the buttons. Switching
    // off the construction lines is not a request to lose any of them.
    expect(shownAnnotations(scene, false)).toEqual([fold, marking, button]);
  });

  it('clears the lot when a draft has no fold lines', () => {
    const plain: Scene = { pieces: [piece], annotations: [construction, sweep, mark] };
    expect(shownAnnotations(plain, false)).toEqual([]);
  });

  it('copes with a scene that carries no annotations at all', () => {
    const bare: Scene = { pieces: [piece] };
    expect(shownAnnotations(bare, true)).toEqual([]);
    expect(shownAnnotations(bare, false)).toEqual([]);
  });
});
