import { coatLines } from '../bodySeams';
import { setInLines } from './setIn';
import type { DraftField, DraftModule } from '../../registry';
import { positiveMeasureProblems } from '../../measures';
import type { Drawing } from './drawing';
import { body, example, type Body, type Measures } from './body';
import { sleeve, type Sleeve, type SleeveMeasures } from './sleeves';

function pattern<M extends object>(
  id: number,
  key: string,
  name: string,
  exampleMeasures: M,
  fields: DraftField<M>[],
  draw: (m: M) => Drawing,
  open: string[],
): DraftModule<M> {
  const page = 10 + 2 * id;
  return {
    key: 'cpg-' + key,
    name,
    exampleMeasures,
    fields,
    source: {
      book: 'cpg',
      bookTitle: "Cutter's Practical Guide, Pocket Ed., 17th",
      at: 'Diagram ' + id + ', pp. ' + page + '–' + (page + 1),
      plate: 'docs/sources/cpg/diagram-' + id + '-' + key + '/diagram-' + id + '.jpg',
      ...(id === 34 || id === 32
        ? {
            plateUnframed:
              id === 32
                ? 'The block is an unspecified tested coat without a known length or chest for an absolute frame.'
                : 'The engraving shows separate stages of construction at different positions and orientations.',
          }
        : {}),
    },
    note: open[0]!,
    open,
    validate(m) {
      const errors = positiveMeasureProblems(Object.fromEntries(fields.map(({ key }) => [key, Number(m[key])])));
      if ('forearm' in m && Number(m.forearm) < 4)
        errors.push('The underarm must be long enough for the elbow and cuff.');
      if ('naturalWaist' in m && 'chest' in m && Number(m.naturalWaist) <= Number(m.chest) / 6 + 4.5)
        errors.push('The waistline must fall below the scye.');
      if ('naturalWaist' in m && 'fullLength' in m && Number(m.fullLength) <= Number(m.naturalWaist) + 9)
        errors.push('The hem must fall below the seat.');
      if (!errors.length) {
        try {
          const table = draw(m).points;
          if (table.some(({ at }) => !Number.isFinite(at.x) || !Number.isFinite(at.y)))
            errors.push('These measurements do not locate all construction points.');
        } catch (error) {
          errors.push(String(error));
        }
      }
      return errors;
    },
    draft(m) {
      const d = draw(m);
      return { pieces: d.pieces, annotations: d.annotations(), ...(id === 34 && { sewingLines: setInLines(d) }),
        ...(id === 44 && { sewingLines: coatLines(44, { back: d.outline('back'), forepart: d.outline('forepart') }) }) };
    },
    points: (m) => draw(m).points,
    skeleton: (m) => draw(m).annotations(),
  };
}

const chest = {
  key: 'chest',
  label: 'Chest',
  hint: 'Chest girth. Working scale is one third plus six inches.',
} as const;
function coat(id: Body, key: string, name: string, note: string) {
  const fitted = id === 32 || id === 33 || id === 44;
  const fields: DraftField<Measures>[] = [
    chest,
    ...(fitted
      ? ([
          { key: 'waist', label: 'Waist', hint: 'Girth at natural waist.' },
          { key: 'seat', label: 'Seat', hint: 'Girth nine inches below the waist.' },
        ] as const)
      : []),
    { key: 'naturalWaist', label: 'Waist length', hint: 'Nape to waist.' },
    { key: 'fullLength', label: 'Full length', hint: 'Nape to overcoat hem.' },
  ];
  const result = pattern(id, key, name, example(id), fields, (m) => body(id, m).d, [
    note,
    'Working block. Armhole curves, front revers, skirt shaping, pocket and button markings and vent widths are estimates from the engraving. Check them before cutting.',
    'Body only. Use the separate sleeve construction with the matching chest and measured scye. The outlines have no verified sewing lines.',
    ...(id === 42 ? ['Belt length and width estimated from centre front and the drawn belt.'] : []),
  ]);
  if (id === 44) return { ...result, chartSuggestions: false as const };
  return result;
}
export function sleeveExample(id: Sleeve): SleeveMeasures {
  return {
    chest: id === 41 ? 40 : 36,
    forearm: id === 41 ? 17 : 18,
    scye: id === 41 ? 22.5 : id >= 38 ? 21 : 20.5,
    cuff: id === 41 ? 15 : 14,
  };
}
function arm(id: Sleeve, key: string, name: string, reference: number) {
  const m = sleeveExample(id);
  return pattern<SleeveMeasures>(
    id,
    key,
    name,
    m,
    [
      chest,
      { key: 'forearm', label: 'Forearm', hint: 'Underarm length to cuff.' },
      { key: 'scye', label: 'Scye', hint: 'Circumference taken on the coat.' },
      { key: 'cuff', label: 'Cuff', hint: 'Finished cuff circumference.' },
    ],
    (measures) => sleeve(id, measures),
    [
      id === 34
        ? 'Set-in overcoat sleeve. Diagram 33 supplies the example scye. The wrist is drawn to finished length.'
        : 'Sleeve for Diagram ' + reference + '. Match the coat chest and measure the finished armhole.',
      ...(id === 36 ? ['Point 9 is plumb below 3. Check the possible ½″ setback on p. 83 before cutting.'] : []),
      ...(id === 41
        ? ['Point 5 is measured from 3 as drawn. The text says 4, which narrows the back horn severely.']
        : []),
      ...(id === 36 || id === 38
        ? [
            'The default 14 inch cuff gives the printed 7½ inch draft width at chest 36. Adjust the finished cuff independently for other sizes.',
          ]
        : []),
      id === 34
        ? 'The example uses the printed 20½ inch scye. For a fitting, measure the particular coat between pitches. Add a hem turning when cutting.'
        : 'Working draft. Pitch and shoulder lengths use chords. The seam shaping, split crown and cuff rake are estimates. Check the pitches and walk both seams before use.',
    ],
  );
}

export const CPG_OVERCOATS = [
  coat(
    32,
    'block-overcoat',
    'Overcoat from Jacket Block',
    'Diagram 14 used as the tested jacket with a guessed 44 inch overcoat length.',
  ),
  coat(33, 'db-chesterfield', 'D.B. Chesterfield', 'A fitted double-breasted coat. See Diagram 34 for its sleeve.'),
  arm(34, 'overcoat-sleeve', 'Overcoat Sleeve Basis', 33),
  coat(
    35,
    'split-sac-overcoat',
    'S.B. Split Sleeve Sac Overcoat',
    'The shoulder seam is shifted for the split sleeve of Diagram 36.',
  ),
  arm(36, 'split-sleeve', 'Split Sleeve', 35),
  coat(
    37,
    'raglan-overcoat',
    'S.B. Raglan Three-Piece Sleeve Overcoat',
    'Raglan shoulder and patch pockets. See Diagrams 38 and 39 for sleeve options.',
  ),
  arm(38, 'three-piece-raglan-sleeve', 'Three-Piece Raglan Sleeve', 37),
  arm(39, 'two-piece-raglan-sleeve', 'Two-Piece Raglan Sleeve', 37),
  coat(40, 'deep-scye-raglan', 'Deep Scye Raglan', 'Lowered underarm and pivot sleeve in Diagram 41.'),
  arm(41, 'pivot-raglan-sleeve', 'One-Piece Raglan Pivot Sleeve', 40),
  coat(42, 'db-ulster', 'D.B. Belted Ulster Coat', 'A belted coat with a broad lapel and patch pockets.'),
  coat(43, 'guards-coat', 'D.B. Guards Coat', 'Waist darts, half belt and a flared skirt.'),
  coat(
    44,
    'corpulent-chesterfield',
    'S.B. Corpulent Chesterfield',
    'Extended front and a cut under the pocket for the disproportionate waist.',
  ),
];
