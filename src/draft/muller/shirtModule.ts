import { makePiece } from '../../model/scene';
import type { Point } from '../../geom/types';
import { sub } from '../../geom/vec';
import { flipPoint } from '../pieces';
import type { DraftModule } from '../registry';
import type { JoinDef, Joins } from '../joins';
import { draftShirt, validateShirt, shirtExample, shirtFigures, type ShirtMeasures } from './shirt';

function joins(m: ShirtMeasures): Joins {
  const { sheet } = draftShirt(m);
  const pts = Object.fromEntries(sheet.points.map((p) => [p.id, flipPoint(p.at)]));
  function side(pieceLabel: string, at: Point, end: Point, body: Point) {
    return { pieceLabel, side: { at, along: sub(end, at), body } };
  }
  function join(onto: JoinDef['onto'], moving: JoinDef['moving']): JoinDef {
    return { onto, moving, crossingEdge: 'armhole', overlap: { by: 0, ontoAllowance: 0, toward: onto.side.body! } };
  }
  return {
    shoulderSeam: join(
      side('yoke', pts.backShoulder!, pts.backNeck!, pts.yokeCB!),
      side('front', pts.frontShoulder!, pts.frontNeck!, pts.Cg!),
    ),
    sideSeam: join(
      side('back', pts.side!, pts.backWaist!, pts.Bwl!),
      side('front', pts.side!, pts.frontWaist!, pts.Wg!),
    ),
  };
}

export const MULLER_SHIRT_MODULE: DraftModule<ShirtMeasures> = {
  key: 'muller-basic-shirt',
  name: 'Basic Shirt with Classic Collar, Sleeve and Cuff (Müller)',
  units: 'cm',
  source: {
    book: 'muller',
    bookTitle: 'M. Müller & Sohn, Fundamentals Menswear',
    at: 'Basic Shirt Block for Normal Sizes, pp. 49–53, Basic Shirt Sleeve Block, pp. 54–56, Classic Shirt Collar, p. 60',
    plate: 'docs/sources/muller/shirt/figures.png',
  },
  note: 'Slim fit, size 50. Half back, yoke, collar and stand to fold. Front ends at centre front. Mirror the sleeve, cuff and slit pieces for the other arm. Only the slit overlap includes side allowances.',
  fields: [
    { key: 'bodyHeight', label: 'Body height (Bh)', hint: 'cm' },
    { key: 'chest', label: 'Chest girth (Cg)', hint: 'cm' },
    { key: 'waist', label: 'Waist girth (Wg)', hint: 'cm. Taper limited to 1–3 cm' },
    { key: 'neckGirth', label: 'Neck girth (Ng)', hint: 'cm. Shirt size' },
    { key: 'sleeveLength', label: 'Sleeve length (Slg)', hint: 'cm before shortening for the cuff' },
    { key: 'cuffLength', label: 'Cuff length', hint: 'cm between fastenings' },
    { key: 'cuffWidth', label: 'Cuff width', hint: 'cm finished depth' },
  ],
  exampleMeasures: shirtExample,
  figures: shirtFigures,
  validate: validateShirt,
  joins,
  drawn: [
    { label: 'Half chest with ease', plate: 55.5, drafted: (m) => draftShirt(m).block.width },
    { label: 'Armhole without yoke intake', plate: 46.8, drafted: (m) => draftShirt(m).block.armhole },
    { label: 'Half neckline', plate: 20, drafted: (m) => draftShirt(m).block.neckline },
    { label: 'Sleeve width on diagonal', plate: 23.1, drafted: (m) => draftShirt(m).arm.diagonal },
    { label: 'Sleeve cap height', plate: 11.6, drafted: (m) => draftShirt(m).arm.height },
  ],
  open: [
    'The 1–3 cm waist taper is split equally, aiming for the 15 cm full waist ease drawn at size 50. Müller gives no grading rule for this taper.',
    'The back width of the neckline starts from fig. 4’s Nw + 1. The length check adjusts that width to match Ng. The freehand curves are cubic readings of the figures.',
    'The sleeve cap follows the narrow sleeve. Compare its length with the armhole before cutting. No slash and spread adjustment is applied.',
  ],
  draft(m, tuning) {
    const { sheet } = draftShirt(m, tuning);
    const pieces = Object.entries(sheet.paths).map(([label, path]) => makePiece(path, { label }));
    return { pieces, annotations: sheet.annotations(), sewingLines: sheet.sewingLines };
  },
  skeleton: (m) => draftShirt(m).sheet.annotations(),
  points: (m) => draftShirt(m).sheet.points,
};
