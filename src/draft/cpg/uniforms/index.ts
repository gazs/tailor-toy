import { defaultStandHeight } from '../../mtoc2/standCollar';
import { positiveMeasureProblems } from '../../measures';
import type { DraftModule, DraftField } from '../../registry';
import { sewingLinesOf } from '../../allowances';
import { uniform, type Measures } from './uniform';

type Specification = readonly [number, string, string, number, number, number, number, number, number, string];

// The short mess jacket's bottom is positioned from the waist. No length or seat is taken.
// Likewise, only the last service systems use a direct across-back measure.
const examples: Specification[] = [
  [
    45,
    'hunt-tail-coat',
    'Hunting Tail Coat',
    36,
    33,
    38,
    16.75,
    38,
    0,
    'A cutaway skirt and a separate lapel. The plate also offers a square skirt.',
  ],
  [
    46,
    'hunt-frock-coat',
    'Hunt Frock Coat',
    36,
    33,
    38,
    16.75,
    38,
    0,
    'A square skirt with 2½ inches of spring and a cut at the gorge.',
  ],
  [
    47,
    'clerical-frock-coat',
    'Clerical Frock Coat',
    38,
    35,
    40,
    17,
    40.5,
    0,
    'Close neck and 1 inch of skirt spring. The wider button stand is shown.',
  ],
  [
    48,
    'mess-jacket',
    'Mess Style Jacket',
    36,
    33,
    0,
    16.75,
    0,
    0,
    'A pointed front and a short curved back, both set from the waist.',
  ],
  [
    49,
    'patrol-jacket',
    'Uniform Patrol Jacket',
    36,
    33,
    38,
    16.75,
    29,
    0,
    'A patrol jacket with a closed neck, sidebody and dart into the pocket.',
  ],
  [
    50,
    'naval-reefer-jacket',
    'Naval Officer’s Reefer Jacket',
    38,
    35,
    40,
    17,
    30,
    0,
    'Double breasted with a peaked lapel and side slits.',
  ],
  [
    51,
    'naval-greatcoat',
    'Naval Officer’s Greatcoat',
    36,
    33,
    38,
    16.75,
    46,
    0,
    'A pleated back and a broad double-breasted front.',
  ],
  [
    52,
    'army-no1-jacket',
    'Army Officer’s No. 1 Jacket',
    38,
    34,
    40.5,
    16.5,
    29.5,
    7.75,
    'Closed neck with direct across-back and linen collar measures.',
  ],
  [
    53,
    'army-greatcoat',
    'Army Officer’s Greatcoat',
    36,
    33,
    38,
    16.5,
    47,
    7.625,
    'A dropped armhole, angled hip pocket and broad front.',
  ],
  [
    54,
    'raf-service-jacket',
    'R.A.F. Officer’s Service Jacket',
    38,
    35,
    40,
    17,
    30,
    0,
    'A service jacket with three darts and the loop and runner from Diagram 55.',
  ],
  [
    56,
    'raf-greatcoat',
    'R.A.F. Officer’s Greatcoat',
    36,
    33,
    38,
    17,
    46,
    7.625,
    'A double pleat at the centre back with the half-belt of Diagram 57.',
  ],
];
const fields: DraftField<Measures>[] = [
  { key: 'chest', label: 'Chest', hint: 'Chest girth. Scale is one third of chest plus six inches.' },
  { key: 'waist', label: 'Waist', hint: 'Waist girth, taken at the natural waist.' },
  { key: 'seat', label: 'Seat', hint: 'Seat girth for spring at the hip.' },
  { key: 'naturalWaist', label: 'Waist length', hint: 'Nape to natural waist.' },
  { key: 'fullLength', label: 'Full length', hint: 'Nape to bottom of coat.' },
  { key: 'xBack', label: 'X-back', hint: 'Half the width across the back.' },
  { key: 'standHeight', label: 'Stand height', hint: 'MTOC Diagram 71A, 1¾″ to 2¼″ at the centre back fold.' },
  { key: 'collar', label: 'Linen collar', hint: 'Circumference of the linen collar.' },
];
function moduleFor([
  n,
  key,
  name,
  chest,
  waist,
  seat,
  naturalWaist,
  fullLength,
  xBack,
  note,
]: Specification): DraftModule<Measures> {
  const page = 2 * n + 10;
  const details = n === 54 || n === 56;
  const upright = n === 47 || n === 49 || n === 52;
  const exampleMeasures = {
    chest,
    waist,
    naturalWaist,
    ...(seat ? { seat, fullLength } : {}),
    ...(xBack ? { xBack } : {}),
    ...(upright ? { collar: 15, standHeight: defaultStandHeight } : {}),
  };
  return {
    key: 'cpg-' + key,
    name,
    note,
    source: {
      book: 'cpg',
      bookTitle: "Cutter's Practical Guide, Pocket Ed., 17th",
      at: details ? `Diagrams ${n}–${n + 1}, pp. ${page}–${page + 3}` : `Diagram ${n}, pp. ${page}–${page + 1}`,
      plate: `docs/sources/cpg/diagram-${n}-${key}/diagram-${n}.jpg`,
    },
    fields: fields.filter((f) => f.key in exampleMeasures),
    exampleMeasures,
    open: [
      ...(upright ? [
        'Stand collar from MTOC Vol. II, Diagram 71 Section A, pp. 231–232. Cut A1–A2 on the fold and add turnings. A4 is reconstructed from the plate. Allow a ¾″ rise and ⅜″ setback.',
        n === 52
          ? 'Whole back on the fold. Check the linen-size stand, estimated neck and Y darts, vent facings, strap loops and pocket shapes. Five buttons are a fitting choice based on the MTOC No. 1.'
          : 'The paper collar uses the linen size. Drape adjusts its length to the sewn neckline. Check the neck and shoulder seams before cutting. Sleeves and linings are separate work.',
      ] : n === 53 ? [
        'The half-belt, epaulette and opened cuff follow Diagram 53. Check the estimated pleat depths, pocket slope, dart intakes and eye spacing. The fitting adds a Diagram 34 sleeve and an estimated turned collar.',
      ] : ['Body pattern only. Freehand curves, pocket placement and undimensioned darts are estimates from the engraving. Verify the shoulder, side and waist seams before cutting. Sleeves, collars and linings are separate work.']),
      'One seam is taken as ¼ inch. The scale uses the exact formula even where the printed example rounds it to 18¾. The overlap shown is for one side of the garment.',
      ...(n === 51
        ? [
            'The reference to squaring up from 2 at 40 is read as squaring above the front neck station 17, following the plate.',
          ]
        : []),
      ...(n === 56
        ? [
            'The half-belt length is estimated from the half back. M is estimated ¾ inch forward of B. The small pleat takes up 1 inch. Lower pleat depth is set to 6½ inches. The vent folding and tacking order is given on pp.124–125. The fitting uses the Diagram 34 overcoat sleeve.',
          ]
        : []),
      ...(n === 54
        ? ['The belt itself is not dimensioned. Runner length chosen at 2½ inches, width guessed at ½ inch.']
        : []),
    ],
    validate(m) {
      const issues = positiveMeasureProblems({ ...m } as Record<string, number>);
      if (m.naturalWaist <= m.chest / 6 + 4) issues.push('Waist must fall below the chest line.');
      if (m.fullLength !== undefined && m.fullLength <= m.naturalWaist + 9)
        issues.push('Full length must extend below the hip line.');
      if (upright && (m.standHeight! < 1.75 || m.standHeight! > 2.25))
        issues.push('Stand height must be between 1¾ and 2¼ inches.');
      if (upright && m.collar! <= 0.75) issues.push('Half the linen collar must exceed the ⅜ inch setback.');
      return issues;
    },
    draft(m) {
      const cut = uniform(n, m);
      return { ...cut, sewingLines: sewingLinesOf(cut.rings) };
    },
    skeleton: (m) => uniform(n, m).annotations,
    points: (m) => uniform(n, m).table,
  };
}
export const CPG_UNIFORMS = examples.map(moduleFor);
