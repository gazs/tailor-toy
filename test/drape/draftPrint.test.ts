import { expect, it } from 'vitest';
import { drapeGarment } from '../../src/drape/garments';
import { JACKET_EXAMPLE_MEASURES } from '../../src/draft/jacketMeasures';
import { draftSleevePieces } from '../../src/draft/mtoc/sleevePieces';
import { draftJacketPieces } from '../../src/draft/mtoc/loungeJacketPieces';

it('registers the printed sleeve and body marks in the same frame as their panel outlines', () => {
  const garment = drapeGarment('mtoc-lounge-jacket');
  const print = garment.draftPrint!;
  const at = (piece: string, label: string) => {
    const a = print[piece]!.find(q => q.kind === 'mark' && q.label === label);
    if (!a || a.kind !== 'mark') throw Error('Missing point ' + label);
    return a.at;
  };
  const body = draftJacketPieces(JACKET_EXAMPLE_MEASURES);
  const sleeve = draftSleevePieces(JACKET_EXAMPLE_MEASURES, body);
  for (const id of ['2', '5', '6'] as const) {
    const p = sleeve.points[id];
    expect(at('topsleeve', id)).toEqual({ x: 30 + p.y, y: p.x });
  }
  expect(at('forepart', '27')).toEqual({x: body.points['27'].x, y: -body.points['27'].y});
  expect(at('back', '13')).toEqual({x: body.points['13'].x, y: -body.points['13'].y});
  expect(print.undersleeve!.some(a => a.kind === 'mark' && a.label === '2')).toBe(false);
  expect(print.topsleeve!.some(a => a.kind === 'guide' && a.role === 'sweep')).toBe(true);
});
