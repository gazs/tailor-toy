import { apply, applyToPath, fromTranslate } from '../../geom/mat';
import { makePiece } from '../../model/scene';
import { buildAnnotations } from '../annotations';
import { flipOutline } from '../pieces';
import type { DraftedPoint } from '../registry';
import { draftStandCollar } from './standCollar';

// Section A repeats the body's numbers. Prefix them in Inspect and put
// the net half-collar above the back, clear of the shoulder construction.
const instructions = [
  ['Square lines from 0.', 'Square the front construction lines here.'],
  ['1 from 0 = ½ neck (linen collar) measure.', 'Half the linen collar from A0 to the centre back fold.'],
  ['2 from 1 = 1¾″ to 2¼″', 'Raise the stand 1¾″ to 2¼″ along the fold.'],
  ['3 from 0 = ¾″.', 'Raise the front neck ¾″ above A0.'],
  ['5 from 4 = ⅜″ and from 3 is the same as 1–2.', 'Infer A4 from the plate, above A3 and level with A5.'],
  ['5 from 4 = ⅜″ and from 3 is the same as 1–2.', 'Set back ⅜″ from A4, keeping A3–A5 equal to A1–A2.'],
] as const;

export function standCollarPaper(linen: number, height?: number) {
  const stand = draftStandCollar(linen, height);
  const place = fromTranslate(0, 5);
  const table: DraftedPoint[] = instructions.map(([book, reading], i) => ({
    id: 'A' + i, part: 'collar', book, reading, at: apply(place, stand.points[i]!),
  }));
  const points = Object.fromEntries(table.map(p => [p.id, p.at]));
  const annotations = buildAnnotations(points, {
    labelled: Object.keys(points),
    guides: [['A0', 'A1'], ['A0', 'A4'], ['A4', 'A5']],
    folds: [{ kind: 'between', from: points.A1!, to: points.A2! }],
  });
  return { table, annotations, piece: makePiece(flipOutline(applyToPath(place, stand.path)), { label: 'collar' }) };
}
