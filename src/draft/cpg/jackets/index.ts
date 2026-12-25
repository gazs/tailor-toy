import { coatLines } from '../bodySeams';
import { component } from './components';
import type { DraftModule, DraftField } from '../../registry';
import { CPG18_SB_JACKET_MODULE as shared } from '../../cpg18/sbJacketModule';
import { construct, type Measures } from './construction';

const bookTitle = "Cutter's Practical Guide, Pocket Ed., 17th";

// Same plate and construction, but the earlier printing has a duplicated 26.
const buttonThree: DraftModule<Measures> = {
  ...shared,
  key: 'cpg-sb-jacket',
  source: { ...shared.source, book: 'cpg', bookTitle },
  points: (m) =>
    shared.points(m).map((point) => ({
      ...point,
      book: point.book
        .replace('(the origin)', 'O')
        .replace('28 from 27', '26 from 27')
        .replace('3 ins.,', '3ins.,')
        .replace('2¾ins. over', '2¾in.over')
        .replace('2ins. for the position', '2ins for the position')
        .replace('off at the seam', 'off of the seam'),
      reading:
        point.id === '28'
          ? 'The plate labels the front shoulder 28. The printed 26 is already the back shoulder. Drop half an inch square to the guide.'
          : point.reading,
    })),
};

const fields: DraftField<Measures>[] = [
  { key: 'chest', label: 'Chest', hint: 'Full girth. Working scale is a third plus six.' },
  { key: 'waist', label: 'Waist', hint: 'Full waist girth.' },
  { key: 'naturalWaist', label: 'Waist length', hint: 'Nape to natural waist.' },
];
function jacket(
  n: number,
  slug: string,
  name: string,
  chest: number,
  waist: number,
  naturalWaist: number,
  fullLength: number,
  frontShoulder?: number,
): DraftModule<Measures> {
  const page = n === 60 ? 130 : 10 + 2 * n;
  const direct = frontShoulder !== undefined;
  const corpulent = [17, 29, 31].includes(n);
  const input = [...fields];
  if (n !== 26)
    input.push(
      { key: 'seat', label: 'Seat', hint: 'Full seat girth.' },
      { key: 'fullLength', label: 'Full length', hint: 'Nape to hem.' },
    );
  else
    input.push(
      {
        key: 'cuff',
        label: 'Cuff',
        hint: 'Finished closed wrist girth before adding seams and button stand.',
      },
      { key: 'forearm', label: 'Forearm', hint: 'Inside sleeve length.' },
    );
  if (n === 18)
    input.push({
      key: 'scyeExtension',
      label: '12–13',
      hint: '3″ as in Diagrams 14 and 20. Enter 2″ to follow the printed rule on p. 46.',
    });
  if (direct)
    input.push(
      {
        key: 'frontShoulder',
        label: 'Front shoulder',
        hint: 'From the nape round to the front of the scye.',
      },
      {
        key: 'overShoulder',
        label: 'Overshoulder',
        hint: 'From centre back at chest over the shoulder to the front of the scye.',
      },
    );
  const build = (m: Measures) => construct(n, m);
  return {
    key: 'cpg-' + slug,
    name,
    source: {
      book: 'cpg',
      bookTitle,
      at: 'Diagram ' + n + ', pp. ' + page + '–' + (page + 1),
      plate: 'docs/sources/cpg/diagram-' + n + '-jacket/diagram-' + n + '.jpg',
    },
    note:
      'Working draft. ' +
      (direct ? 'Shoulders by direct measure. ' : 'Proportionate system. ') +
      (n === 22 ? 'Cut one back on the fold through O and 5. ' : '') +
      'Check shaping and markings against the plate before cutting.',
    fields: input,
    exampleMeasures: {
      ...shared.exampleMeasures,
      chest,
      waist,
      seat: chest + 2,
      naturalWaist,
      fullLength,
      ...(n === 18 ? { scyeExtension: 3 } : {}),
      ...(direct ? { frontShoulder, overShoulder: 18.75 } : {}),
      ...(n === 26 ? { forearm: 18, cuff: 9 } : {}),
    },
    ...(corpulent || direct || n === 26 ? { chartSuggestions: false } : {}),
    validate(m) {
      const errors = input
        .filter(({ key }) => !Number.isFinite(m[key]) || !(m[key]! > 0))
        .map(({ label }) => label + ' must be positive.');
      if (n !== 26 && m.fullLength <= m.naturalWaist + 9) errors.push('The hem must fall below seat level.');
      if (direct)
        try {
          build(m);
        } catch {
          errors.push('The two shoulder sweeps do not meet. Check the direct measures.');
        }
      return errors;
    },
    open: [
      ...(n === 18 ? ['12–13 defaults to 3″ as a probable correction. Enter 2″ to follow p. 46 literally.'] : []),
      n === 17
        ? 'The break, peak, buttons, breast welt, cut positions at 41 and 43 and gorge dart dimensions are estimated from p. 45. The fitting closes the hem wedge and gorge dart. The pocket and underarm cuts are marked. Check allowances and balance before cutting.'
        : n === 60
        ? 'Page 130 includes ⅜″ body seams. The gorge dart dimensions, lapel corner, pocket height and quarter shaping are estimates from p. 131. Check the shoulder and side seams before cutting.'
        : 'Working draft. The outline between constructed points, dart ends, pocket positions where unspecified and lapel shaping are guesses from the plate. Darts are marked. The usual seams are included; the joins have not been verified.',
      ...(direct ? ['The overshoulder crossing on the back shoulder is estimated from the illustration.'] : []),
      ...(n === 26
        ? ['The pivot sleeve and collar shaping are provisional. Check the cuff size and neck run.']
        : []),
    ],
    points: (m) => build(m).table,
    skeleton: (m) => build(m).annotations,
    draft(m) {
      const cut = build(m);
      return n === 16 || n === 17 || n === 29 || n === 31 || n === 60
        ? { ...cut, sewingLines: coatLines(n, cut.paths, cut.armEnd, cut.waistCuts?.forepart.mouthA) }
        : cut;
    },
  };
}

export const CPG_JACKETS: DraftModule<Measures>[] = [
  jacket(13, 'basis-jacket', 'Basis System for Jackets', 36, 33, 16.75, 29),
  buttonThree,
  component(buttonThree, 15),
  jacket(16, 'direct-sb-jacket', 'S.B. Jacket, Button Three by Direct Measures', 40, 37, 17.5, 30, 13),
  jacket(17, 'corpulent-sb-jacket', 'S.B. Corpulent Jacket, Button Two', 42, 44, 17.5, 30.5),
  jacket(18, 'db-jacket', 'D.B. Jacket', 36, 33, 16.75, 29.5),
  jacket(19, 'sb-dinner-jacket', 'S.B. Dinner Jacket', 38, 35, 17, 30),
  jacket(20, 'db-tuxedo', 'D.B. Tuxedo', 36, 33, 16.75, 30),
  jacket(21, 'db-roll-collar-tuxedo', 'D.B. Roll Collar Tuxedo', 38, 35, 17, 30.5),
  jacket(22, 'sb-blazer', 'S.B. Blazer, Whole Back', 36, 33, 16.75, 29.5),
  jacket(23, 'hacking-jacket', 'Hacking Jacket by Direct Measures', 40, 37, 17.25, 31.5, 14),
  jacket(24, 'semi-fitting-hacking-jacket', 'S.B. Semi-fitting Hacking Jacket with Side Slits', 38, 35, 17, 30.5),
  jacket(25, 'casual-sports-jacket', 'Casual Jacket for Sports Wear', 38, 35, 17, 30),
  jacket(26, 'blouse-jacket', 'Blouse Jacket and Sleeve', 36, 32, 16.75, 20),
  component(buttonThree, 27),
  jacket(28, 'dress-coat', 'Dress Coat', 36, 33, 16.75, 42),
  jacket(29, 'corpulent-dress-coat', 'Corpulent Dress Coat', 40, 42, 17, 42),
  jacket(30, 'morning-coat', 'Morning Coat', 38, 35, 17, 41),
  jacket(31, 'corpulent-morning-coat', 'Corpulent Morning Coat', 40, 42, 17.25, 41),
  jacket(60, 'draped-sb-jacket', 'Draped S.B. Lounge for the Wholesale Trade', 36, 33, 16.75, 30),
];
