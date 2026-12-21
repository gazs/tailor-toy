import type { DraftModule } from '../registry';
import type { JacketMeasures } from '../jacketMeasures';
import { describePoints } from '../engine';
import { sewingLinesOf } from '../allowances';
import { MORNING_COAT_MODULE } from './morningCoatModule';
import { morningCoatJoinsOf } from './morningCoatJoins';
import {
  draftEveningDressCoat, draftEveningDressCoatPieces, eveningAnnotations,
  EVENING_DRESS_COAT_EXAMPLE_MEASURES, EVENING_FIGURES, EVENING_POINTS,
} from './eveningDressCoat';

export const EVENING_DRESS_COAT_MODULE: DraftModule<JacketMeasures> = {
  key: 'mtoc-evening-dress-coat',
  name: 'Evening Dress Coat',
  source: {
    book: 'mtoc', bookTitle: MORNING_COAT_MODULE.source.bookTitle,
    at: 'Diagram 28, pp. 137–139',
    plate: 'docs/sources/mtoc/evening-dress-coat/diagram-28.png',
  },
  note: 'Open fronts with pointed lapels and a long tapered skirt. The waist seam ends at the front dart.',
  fields: MORNING_COAT_MODULE.fields.map(f => f.key === 'seat'
    ? { ...f, hint: 'Standard half-inch spring. The prominent-seat alternative on p. 139 is not applied.' }
    : { ...f, hint: f.hint?.replace('Diagram 27', 'Diagram 28') }),
  exampleMeasures: EVENING_DRESS_COAT_EXAMPLE_MEASURES,
  validate: MORNING_COAT_MODULE.validate,
  figures: EVENING_FIGURES,
  drawn: [
    { label: '36 to 39 (6 in)', plate: 5.98, drafted: m => {
      const p = draftEveningDressCoat(m).points;
      return p['39'].x - p['36'].x;
    } },
    { label: '37 to 42 (straight front)', plate: 4.75, drafted: m => {
      const p = draftEveningDressCoat(m).points;
      return Math.hypot(p['42'].x - p['37'].x, p['42'].y - p['37'].y);
    } },
  ],
  open: [
    'Check the peak and the lapel edge against the stated 4¼ inches just below D. The two waist curves are estimates.',
    "The gorge's end and the chest dart depth are estimates. The collar continues across the closed dart to D. The back shoulder and the front scye use the morning coat estimates.",
    'The bearing of 40 from 39 is estimated from the plate. The text gives only the length.',
    'R and S are marked at ¼ inch each. The cut to the scye is shown without rotating the pattern. The ½ inch skirt dart runs into the sidebody seam. Its 3 inch depth is estimated.',
    'The point below 29 is on the fashion waist as printed. The inherited sidebody corner is half an inch higher.',
  ],
  draft: (m, t) => {
    const { pieces, annotations, rings } = draftEveningDressCoatPieces(m, t);
    return { pieces, annotations, sewingLines: sewingLinesOf(rings) };
  },
  skeleton: m => eveningAnnotations(draftEveningDressCoat(m).points),
  points: m => describePoints(EVENING_POINTS, draftEveningDressCoat(m).points),
  joins: m => {
    const { points, edges } = draftEveningDressCoatPieces(m);
    return morningCoatJoinsOf(points, edges);
  },
  lapel: m => draftEveningDressCoatPieces(m).lapel,
};
