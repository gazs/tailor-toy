import { applyToPath } from '../../../geom/mat';
import { reverseRun } from '../../../geom/path';
import { FLIP } from '../../pieces';
import { sewingLinesOf } from '../../allowances';
import { measureSetIn } from '../overcoats/setIn';
import type { DraftModule } from '../../registry';
import { sleeve } from '../overcoats/sleeves';
import { CPG_UNIFORMS } from './index';
import { uniform, type Measures } from './uniform';

const coat = CPG_UNIFORMS.find(m => m.key === 'cpg-raf-greatcoat')!;
const defaults = { forearm: 19, cuff: 14 };
type SleeveMeasures = Measures & typeof defaults;

// A viewer preset of the shared overcoat basis, using Diagram 56.
function draw(m: SleeveMeasures) {
  const { pieces, table } = uniform(56, m);
  const at = (id: string) => table.find(q => q.id === id)!.at;
  const path = (label: string) => applyToPath(FLIP, pieces.find(q => q.label === label)!.path);
  const front = path('forepart'), back = path('back');
  const fit = measureSetIn(
    reverseRun({ start: front.start, segments: front.segments.slice(0, 3) }),
    { start: back.segments[1]!.to, segments: back.segments.slice(2, 3) },
    { frontX: at('front pitch').x, backY: at('S').y },
  );
  return sleeve(34, { ...m, scye: fit.scye }, fit);
}

export const RAF_SLEEVE: DraftModule<SleeveMeasures> = {
  key: 'cpg-raf-greatcoat-sleeve',
  name: 'Overcoat Sleeve Basis (RAF fitting)',
  source: {
    ...coat.source,
    at: 'Diagram 34, pp. 78–79, fitted to Diagram 56',
    plate: 'docs/sources/cpg/diagram-34-overcoat-sleeve/diagram-34.jpg',
    plateUnframed: 'The RAF scye replaces the Chesterfield scye in Diagram 34B.',
  },
  note: 'Diagram 34B with the armhole and pitch marks of the RAF greatcoat.',
  open: ['The hem is drawn to finished length. Add the required turning when cutting.', 'The angled cuts at the ends of the undersleeve are estimated from the engraving. Point 11 in A is 19 in B.'],
  fields: [...coat.fields,
    { key: 'forearm', label: 'Forearm', hint: 'Underarm length to cuff.' },
    { key: 'cuff', label: 'Cuff', hint: 'Cuff circumference.' }],
  exampleMeasures: { ...coat.exampleMeasures, ...defaults },
  validate(m) {
    const errors = [...coat.validate(m)];
    if (!(m.forearm >= 4 && m.cuff > 2)) errors.push('Check the forearm and cuff measures.');
    if (!errors.length) {
      try { draw(m); } catch (error) { errors.push(String(error)); }
    }
    return errors;
  },
  draft(m) {
    const d = draw(m);
    return { pieces: d.pieces, annotations: d.annotations(), sewingLines: sewingLinesOf(d.rings) };
  },
  points: m => draw(m).points,
  skeleton: m => draw(m).annotations(),
};
