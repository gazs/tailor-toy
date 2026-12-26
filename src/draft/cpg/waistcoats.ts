import { englishSeams } from '../englishSeams';
import type { Piece } from '../../model/types';
import { sewingLinesOf, type AllowedRing } from '../allowances';
import { BREAST_WELT_HEIGHT } from '../pockets';
import { along, onLineAtY, tapeMeetsLine, normalTo, rayMeetsLine } from '../bookGeometry';
import { add, scale, dist, lerp, sub } from '../../geom/vec';
import type { Point, Segment } from '../../geom/types';
import { evalCubic } from '../../geom/bezier';
import { runLength } from '../../geom/arclen';
import { buildAnnotations } from '../annotations';
import type { DraftModule } from '../registry';
import { offset } from './plusFours';
import { book, curve, dart, fields, guides, line, piece, pointTable, positive, seam, xy } from './sports';

/** Shoulder, scye and side carry a seam. The neck, opening, hem and ¾″ button stand are drawn net. */
const WAISTCOAT_EDGES: Record<string, string> = {
  back: 'neck shoulder scye side:2 hem back*',
  forepart: 'front* side:2 scye:2 shoulder',
};
const BACKLESS_EDGES: Record<string, string> = {
  'neck strap': 'neck:2 shoulder finished back',
  forepart: 'front* side:2 scye shoulder',
  'waist strap': 'back finished side finished',
};
export function waistcoatRings(pieces: readonly Piece[]): Record<string, AllowedRing> {
  const edges = pieces.some(p => p.label === 'neck strap') ? BACKLESS_EDGES : WAISTCOAT_EDGES;
  return Object.fromEntries(pieces.map(({ label, path }) => [label!, englishSeams(path, edges[label!]!)]));
}

type Measures = { chest: number; waist: number; naturalWaist: number; length?: number; opening?: number };
type Style = 9 | 10 | 11 | 12;
// Estimated from Diagram 9, in place of the printed 25½″.
export const SB_FRONT_LENGTH = 24.375;

function pocket(right: Point, length: number, rise: number, weltHeight = 0.625): [Point, Point][] {
  const left = offset(right, -Math.sqrt(length ** 2 - rise ** 2), rise);
  const a = offset(left, 0, weltHeight),
    b = offset(right, 0, weltHeight);
  return [
    [left, right],
    [right, b],
    [b, a],
    [a, left],
  ];
}
/** Diagram 9 uses the same cut and welt outlines for the plate and the fitting. */
export function sbWaistcoatDetails(ten: Point, centre: Point, cut: Point) {
  return {
    dartTip: offset(cut, 0.75, 6),
    upper: pocket(offset(ten, -2.375, -2.625), 4.25, 0.75, BREAST_WELT_HEIGHT),
    lowerWelt: pocket(offset(centre, -2.375, 0.125), 4.75, 0.875),
  };
}

// Diagram 10 gives no intakes. Use the fitting's ⅜″ at the hem and a
// small ⅛″ take-up at the crossover. The positions follow the engraving.
export const DB_WAIST_INTAKE = 0.375;
export function dbWaistcoatDetails(ten: Point, cf: Point, cut: Point) {
  const rows = [
    [2.375, 1.125],
    [2.125, -0.5],
    [1.75, -2.125],
  ] as const;
  return {
    dartTip: offset(cut, 0.125, 5.875),
    upper: pocket(offset(ten, -3.5, -2.125), 4, 0.5, BREAST_WELT_HEIGHT),
    lowerWelt: pocket(offset(cf, -3.375, 1), 4.75, 0.375),
    buttons: rows.map(([x, y]) => offset(cf, -x, y)),
    eyes: rows.map(([x, y]) => offset(cf, x, y)),
  };
}

function dbMarkings(
  np: Point,
  tip: Point,
  base: Point,
  ten: Point,
  stand: Point,
  cf: Point,
  cut: Point,
  bottom: Point,
  measured: Point,
) {
  const { dartTip, upper, lowerWelt, buttons, eyes } = dbWaistcoatDetails(ten, cf, cut);
  const gorge = offset(np, -2.125, -4);
  const notch = offset(gorge, 2.25);
  const slit = onLineAtY(np, ten, ten.y + 1.125);
  const lapel: [Point, Point][] = [
    [along(np, tip, 0.875), offset(gorge, 0.875)],
    [gorge, notch],
    [notch, lerp(np, ten, 0.26)],
    // Attachment along the front edge from the neck to the crossover.
    [np, ten],
    [ten, stand],
  ];
  // Markings are line segments. Sample two cubics with a common tangent at 16.
  function roll(p0: Point, c1: Point, c2: Point, p3: Point) {
    let prev = p0;
    for (let i = 1; i <= 16; i++) {
      const next = evalCubic({ p0, c1, c2, p3 }, i / 16);
      lapel.push([prev, next]);
      prev = next;
    }
  }
  roll(gorge, offset(gorge, 0.35, -1.65), offset(base, -0.9, 1.25), base);
  roll(base, offset(base, 1.8, -2.5), offset(stand, -2.5, 1.9), stand);

  const darts: [Point, Point][] = [
    [along(cut, bottom, DB_WAIST_INTAKE / 2), dartTip],
    [along(cut, measured, DB_WAIST_INTAKE / 2), dartTip],
    ...dart(slit, ten, offset(slit, -1, -0.425), 0.125),
  ];
  const closures: [Point, Point][] = [];
  for (const button of buttons) {
    closures.push(
      [offset(button, -0.18), offset(button, 0.18)],
      [offset(button, 0, -0.18), offset(button, 0, 0.18)],
    );
  }
  for (const eye of eyes) {
    const end = offset(eye, 0.75);
    closures.push([offset(eye, -0.125), end], [offset(end, 0, -0.09), offset(end, 0, 0.09)]);
  }
  return Object.entries({ lapel, pockets: [...upper, ...lowerWelt], closures, darts }).flatMap(
    ([detail, markings]) =>
      buildAnnotations<string>(
        {},
        { guides: [], labelled: [], markings, buttons: detail === 'closures' ? buttons : [], buttonDiameter: 0.5 },
      ).map((a) => ({ ...a, detail })),
  );
}

export function dressWaistcoatDetails(centre: Point) {
  return {
    welt: pocket(offset(centre, -3.125, 1), 4.75, 0.625),
    buttons: [1, 1 / 3, -1 / 3, -1].map((dy) => offset(centre, 0, dy)),
  };
}

function dressOpening(np: Point, stand: Point) {
  return curve(offset(np, 2, -6), offset(stand, -2.95, 4.1), stand);
}

function dressLapel(np: Point, shoulderEnd: Point, stand: Point) {
  // Main rounded lapel of Diagram 12. Diagram 12a shows optional alternatives.
  const lapel: [Point, Point][] = [];
  const turn = offset(stand, -3.95, 3.5);
  let prev = along(np, shoulderEnd, 0.95);
  for (const [c1, c2, p3] of [
    [offset(prev, 0.9, -4.25), offset(turn, -0.45, 3.8), turn],
    [offset(turn, 0.45, -3.8), offset(stand, -1.9, 0.25), stand],
  ] as const) {
    const p0 = prev;
    for (let i = 1; i <= 24; i++) {
      const next = evalCubic({ p0, c1, c2, p3 }, i / 24);
      lapel.push([prev, next]);
      prev = next;
    }
  }
  return lapel;
}

function waistcoat(n: Style, m: Measures, backless: boolean) {
  const sb = n === 9,
    db = n === 10,
    corp = n === 11,
    dress = n === 12;
  const { mark, table } = pointTable();
  function back(id: string | number, at: Point, text: string, reading: string) {
    return mark(id, at, text, reading, 'back');
  }
  function front(id: string | number, at: Point, text: string, reading: string) {
    return mark(id, at, text, reading, 'forepart');
  }
  const scaleByChest = m.chest / 3 + 6;
  // Diagram 12 prints 19½ for 40. Round to the same half-inch step.
  const s = dress ? Math.round(scaleByChest * 2) / 2 : db && m.chest <= 36 ? m.chest / 2 : scaleByChest;
  const width = corp ? m.chest / 2 : s;
  const o = back('O', xy(0), '1 from O equals half scale.', 'Nape at the top of the back construction line.');
  const depth = back(1, xy(0, -s / 2), '1 from O equals half scale.', 'Down to the breast line.').y;
  const wy = back(
    2,
    xy(0, -m.naturalWaist - seam),
    dress ? '2 from O equals waist length plus a seam.' : '2 from O equals waistlength plus a seam.',
    'Allow a quarter inch.',
  ).y;
  const cb = back(3, xy(1, wy), '3 from 2 equals 1in.', 'Right for back suppression.');
  const level = back(4, xy(0, depth / 4), '4 from O equals one-fourth of O to 1.', 'Shoulder construction level.');
  const neck = back(
    5,
    xy(s / 6 + 0.5),
    db
      ? '5 from O equals one-sixth of scale plus 1in.'
      : sb
        ? '5 from O equals one sixth scale plus ½in.'
        : dress ? '5 from O equals one-sixth of scale plus ½in.' : '5 from O equals one-sixth scale plus ½in.',
    db ? 'Use Diagram 9’s ½in addition. The printed 1in appears to be a misprint.' : 'Set the neck width.',
  );
  const high = back(6, offset(neck, 0, 1), '6 from 5 equals 1in.', 'Raise the back neck.');
  const neckRun = curve(offset(o, 1.75), offset(high, -0.8, -0.85), high);
  const neckLength = runLength(o, [neckRun]);
  const A = back(
    'A',
    sb || db || dress ? xy(0.375, depth) : onLineAtY(level, cb, depth),
    corp ? '7 from A equals one-third of half chest.' : '7 from A equals one-third of scale.',
    sb || db || dress
      ? 'Centre back shaped through A, estimated ⅜in inside the construction line.'
      : 'Intersection with the shaped centre back, approximated by a chord.',
  );
  const seven = back(
    7,
    offset(A, width / 3),
    corp ? '7 from A equals one-third of half chest.' : '7 from A equals one-third of scale.',
    'Across the back.',
  );
  const eight = back(
    8,
    offset(seven, width / 4),
    corp ? '8 from 7 equals one-fourth of half-chest.' : '8 from 7 equals one-fourth of scale.',
    'Station of the side seam.',
  );
  const nine = front(9, offset(eight, 2.25), '9 from 8 equals 2¼ins.', 'Front armhole station.');
  const ten = front(
    10,
    offset(A, m.chest / 2 + 1.75),
    '10 from A equals half chest plus 1¾ins.',
    'Centre front at breast.',
  );
  const centre = front(
    dress ? 21 : 11,
    xy(ten.x, wy),
    dress ? 'Square from 10 to 21.' : sb ? 'Square down from 10 to 11.' : 'Square from 10 to 11.',
    'Centre front at waist.',
  );
  const x = back(
    dress ? 13 : 12,
    offset(seven, db ? 1.75 : 2),
    db ? '12 from 7 equals 1¾ins.' : dress ? '13 from 7 equals 2ins.' : '12 from 7 equals 2ins.',
    'Square up towards the shoulder.',
  ).x;
  const ref = back(
    dress ? 14 : 13,
    xy(x, level.y),
    dress
      ? 'Square from 13 to 14.'
      : corp
        ? 'Square up to 13.'
        : db
          ? '14 and 15 are each ½in. from 13.'
          : 'Square from 14 and 12 to locate 13.',
    sb ? 'Read 14 as 4. The horizontal from 4 meets the vertical from 12 here.' : 'Use the horizontal through 4.',
  );
  const split = dress
    ? '15 and 16 from 14 are each ½in.'
    : corp
      ? '14 from 13 and 15 from 13 are each ½in.'
      : '14 and 15 are each ½in. from 13.';
  const guide = back(dress ? 15 : 14, offset(ref, 0, 0.5), split, 'Back shoulder guide.');
  const lower = front(dress ? 16 : 15, offset(ref, 0, -0.5), split, 'Front shoulder guide.');
  const shoulder = back(
    dress ? 17 : 18,
    along(guide, high, 0.75),
    dress ? '17 from 15 equals ¾in.' : '18 from 14 equals ¾in.',
    'Measure back along the shoulder.',
  );
  const base = front(
    dress ? 11 : 16,
    offset(nine, s / 6 + 0.5),
    dress ? '11 from 9 equals one-sixth scale plus ½in.' : '16 from 9 equals one-sixth scale plus ½in.',
    'Below the neck point.',
  );
  const np = front(
    dress ? 12 : 17,
    offset(base, 0, (corp ? m.chest / 4 : s / 2) - 0.5),
    dress
      ? '12 from 11 equals O to 1 less ½in.'
      : corp
        ? '17 from 16 equals one-fourth of chest less ½in.'
        : '17 from 16 equals O to 1 less ½in.',
    'Raise the front shoulder.',
  );
  const sp = front(
    dress ? 18 : 19,
    along(np, lower, dist(shoulder, high)),
    dress ? '18 from 12 equals 6 to 17' : n === 9 ? '19 from 17 equals 18 to 6.' : '19 from 17 equals 6 to 18.',
    'Match the back shoulder.',
  );
  const tip = front(
    dress ? 19 : 20,
    offset(sp, 0, corp ? -0.75 : -0.25),
    dress ? '19 from 18 equals ¼in.' : corp ? '20 from 19 equals ¾in.' : '20 from 19 equals ¼in.',
    'Lower at the armhole.',
  );
  const scye = front(
    corp ? 'S' : dress ? 20 : 21,
    offset(nine, 0, 1.5),
    corp ? '1½' : dress ? '20 from 9 equals 1½ins.' : '21 from 9 equals 1½ins.',
    'Up the front armhole. On Diagram 11 the height is engraved without a point number.',
  );
  const axis = back(
    corp ? 27 : dress || db ? 22 : 23,
    xy(eight.x, wy),
    corp ? 'Square from 8 to 27.' : dress || db ? 'Square from 8 to 22.' : 'Square down to 23.',
    'Side waist before suppression.',
  );
  const under = front(
    corp ? 36 : dress ? 23 : db ? 32 : 22,
    offset(eight, 0, -0.5),
    corp
      ? 'Drop the front sideseam ½in.'
      : dress
        ? '23 from 8 equals ½in.'
        : db
          ? 'Lower the top of front sideseam ½in. at 32'
          : '22 is ½in. below 8.',
    'Lower the front armhole.',
  );
  const rear = back(
    corp ? 37 : dress ? 24 : db ? 33 : 35,
    offset(under, 0, -0.375),
    corp
      ? 'the back sideseam ⅜in. at 37'
      : dress
        ? '24 from 23 equals ⅜in.'
        : db
          ? 'a further ⅜in. at 33'
          : 'Lower the back sideseam ⅜in. below 22 to 35',
    'Lower again at the back.',
  );
  const cf = corp
    ? front(
        21,
        offset(centre, (m.waist - m.chest + 3) / 4),
        '21 from 11 equals one-fourth of the disproportion.',
        'Normal waist is three under chest.',
      )
    : centre;
  const target = front(
    corp ? 26 : dress ? 25 : db ? 24 : 28,
    corp ? offset(cf, -m.waist / 2 - 1.25) : offset(cb, m.waist / 2 + 1.75),
    corp
      ? '26 from 21 equals half waist plus 1¼ins.'
      : dress
        ? '25 from 3 equals half waist plus 1¾ins.'
        : db
          ? '24 from 3 equals half waist plus 1¾ins.'
          : '28 from 3 equals half waist plus 1¾ins. for seams and front cut.',
    'Half waist including seam and dart allowance.',
  );
  const difference = corp ? target.x - cb.x : centre.x - target.x;
  const suppress = dress
    ? '26 and 27 from 22 equals 25 to 21.'
    : db
      ? 'Reduce the quantity shown from 21 to 24 from the sideseams at 25 and 26.'
      : 'Reduce the quantity shown from 28 to 11 from the sideseams equally at 29 and 30.';
  const fw = front(
    corp ? 29 : dress ? 26 : db ? 25 : 29,
    offset(axis, corp ? difference : difference / 2),
    corp ? '29 from 27 equals 3 to 26.' : suppress,
    sb
      ? 'Move right by half the excess from 28 to 11.'
      : 'Front share of the waist suppression. Diagram 10 reads 21 as 11.',
  );
  const bw = corp
    ? axis
    : back(
        dress ? 27 : db ? 26 : 30,
        offset(axis, -difference / 2),
        suppress,
        'Back half of the total suppression.',
      );
  // The plate springs the side hems back towards the side axis. Keep the printed
  // tape lengths exact even when the spring takes the edge off vertical.
  const below = (from: Point, length: number, spring: number) =>
    offset(from, spring, -Math.sqrt(length * length - spring * spring));
  const bottom = front(
    corp ? 28 : dress ? 30 : db ? 27 : 31,
    backless
      ? below(fw, 1.75, -0.25)
      : sb || db
        ? below(fw, db ? 2.5 : 2.25, -0.25)
        : offset(fw, -0.25, corp ? -2.5 : -1.75),
    corp
      ? '28 from 27 equals 2½ins.'
      : dress
        ? '30 from 26 equals 1¾ins.'
        : db
          ? '27 from 25 equals 2½ins.'
          : '31 from 29 equals 2¼ins.',
    'Down with a guessed quarter inch spring.',
  );
  const bb = back(
    corp ? 30 : dress ? 31 : db ? 28 : 32,
    backless
      ? below(bottom, 0.75, -0.25)
      : sb || db
        ? below(bw, db ? 3.25 : 3, 0.375)
        : offset(bw, 0.25, corp ? -3.25 : -2.5),
    corp
      ? '30 from 28 equals ¾in.'
      : dress
        ? '31 from 30 equals ¾in.'
        : db
          ? '28 from 26 equals 3¼ins.'
          : '32 from 30 equals 3ins.',
    sb ? 'Down, with an estimated ⅜in spring towards 23.' : 'Back hem at side seam.',
  );
  const low = back(
    corp ? 31 : dress ? 32 : db ? 29 : 33,
    backless
      ? below(cb, 2.25, -0.125)
      : sb
        ? below(cb, 2.5, -0.25)
        : db
          ? below(cb, 3, -0.125)
          : offset(cb, -0.125, corp ? -3 : -2.25),
    corp || db
      ? '31 from 3 equals 3ins.'.replace('31', db ? '29' : '31')
      : dress
        ? '32 from 3 equals 2¼ins.'
        : '33 from 3 equals 2½ins.',
    sb ? 'Down, estimated ¼in back towards the centre line.' : 'Below back waist, with slight spring.',
  );
  const length = (m.length ?? 0) + 1.25 - (dress ? dist(o, neck) : neckLength);
  const applyFromNeck = (radius: number) => tapeMeetsLine(np, radius, ten, centre, offset(centre, 0, -radius));
  const measured = front(
    corp ? 22 : dress ? 28 : db ? 23 : 24,
    dress
      ? xy(cf.x, np.y - Math.sqrt(length ** 2 - (cf.x - 0.75 - np.x) ** 2))
      : sb
        ? applyFromNeck(length)
        : db
          ? offset(cf, 0, -3)
          : xy(cf.x, np.y - Math.sqrt(length ** 2 - (cf.x - np.x) ** 2)),
    corp
      ? 'Square down from 21 to 22 the full length of waistcoat applied from 17 plus 1¼ins. for making-up and seams less the width of back neck from O to 6.'
      : dress
        ? '29 from 12 equals the full length of waistcoat less width of back neck plus 1¼ins. for seams and making up.'
        : db
          ? '23 from 11 equals 3ins. for the front length or to style required.'
          : 'Measure the back neck and apply the full length and opening measurements from 17 to 24 plus 1¼ins. for seams and making-up allowances.',
    dress
      ? 'Swing the net length to 29, ¾in behind centre front. Square across to 28.'
      : sb
        ? 'Deduct the curved O–6 from the full length plus 1¼in. Swing from 17 onto the line through 10 and 11.'
        : 'Length to the centre line. Diagram 12 labels the centre 28.',
  );
  const toe = db
    ? front(31, offset(measured, 2.5), '2½ins. at 31 for the front edge.', 'Lower end of crossover.')
    : front(
        corp ? 23 : dress ? 29 : 25,
        offset(measured, dress ? -0.75 : -1),
        corp
          ? 'Reduce the quantity shown from 22 to 23 from the cut up to the pocket at 33.'
          : dress
            ? '29 from 28 equals ¾in.'
            : '25 from 24 equals 1in. or to style required.',
        'Back along the hem. One inch guessed on the corpulent.',
      );
  // On Diagram 9 the cross is where the sloping edge crosses centre
  // front. Swing the opening onto the extended front edge to locate 26.
  const standWidth = 0.75;
  const standLine = offset(ten, standWidth);
  const stand = db
    ? front(30, offset(cf, 3.5, 1), 'Add 3½ins. at 30', 'Extend above the waist as drawn.')
    : front(
        corp ? 34 : dress ? 33 : 26,
        sb
          ? tapeMeetsLine(
              np,
              m.opening! + 1.25 - neckLength,
              standLine,
              offset(centre, standWidth),
              offset(standLine, 0, -m.opening!),
            )
          : offset(dress ? cf : ten, 0.75, dress ? 1.5 : 0),
        corp
          ? 'Add ¾in. for front edge at 34 and 35'
          : dress
            ? 'Add ¾in. at 33, 1½ins. above 21'
            : 'Add ¾in. for the front edge at 26 and 27.',
        sb
          ? 'Read the opening plus 1¼in less the curved back neck from 17 to the edge ¾in beyond centre front.'
          : 'Add button stand.',
      );
  const lowerStand = db
    ? toe
    : front(
        corp ? 35 : dress ? 34 : 27,
        offset(cf, standWidth, -1.5),
        dress
          ? 'shape front edge down 3ins. to 34'
          : corp
            ? 'Add ¾in. for front edge at 34 and 35'
            : 'Add ¾in. for the front edge at 26 and 27.',
        sb
          ? '¾in beyond centre front. Height estimated 1½in below 11.'
          : 'Turn towards the point below the waist.',
      );
  if (backless) {
    const narrow = front(
      36,
      along(tip, np, 3),
      'narrow the shoulder 3ins. to 36',
      'Remove 3in from the armhole end of 19–12.',
    );
    const mate = back(
      37,
      along(high, shoulder, dist(narrow, np)),
      'make 37 from 6 equal 12 to 36',
      'Match the shoulder between 6 and 37.',
    );
    const root = back(38, offset(o, 0, -1.75), '38 from O equals 1¾ins.', 'Lower neck strap edge at centre back.');
    const rise = '39 and 40 are each ½in. from 6 and O.';
    const up = back(39, along(high, mate, -0.5), rise, 'Extend the shoulder beyond 6 as drawn.');
    const end = back(40, offset(o, 0, 0.5), rise, 'Raise the nape.');
    const neckStrap = piece(
      'neck strap',
      end,
      curve(offset(end, 1.5), offset(up, -0.8, -0.75), up),
      line(high),
      line(mate),
      curve(offset(mate, -1.55, -1.3), offset(root, 2.5, -0.1), root),
      line(end),
    );
    // The dashed strap lies above the waist. Split at its sides for sewing.
    const strapRule = 'making width of strap 1½ins. at back and 2¼ins. at the back sideseam';
    const backTop = back('strapBack', offset(cb, 0, 1.5), strapRule, 'Measure up from 3.');
    const sideTop = back('strapSide', offset(bw, 0, 2.25), strapRule, 'Measure up from 27.');
    const join = front(
      'strapJoin',
      offset(fw, -0.25, Math.sqrt(2.25 ** 2 - 0.25 ** 2)),
      strapRule,
      'Match the side seam above 26.',
    );
    const waistStrap = piece(
      'waist strap',
      cb,
      line(backTop),
      curve(offset(backTop, 4), offset(sideTop, -1.75, -0.65), sideTop),
      line(bw),
      line(cb),
    );
    const dartRule = 'Shape ¼in. out of the dart at front waist through pocket.';
    const cut = front(
      'cut',
      offset(lerp(bottom, toe, 0.46), 0, (bottom.y - toe.y) * 0.24),
      dartRule,
      'Estimated lower dart point on the curved hem.',
    );
    const apex = front('dartTip', offset(cut, 0.625, 5.875), dartRule, 'Estimate the upper end above the pocket.');
    const waistDart = front(
      35,
      onLineAtY(cut, apex, wy + 0.5),
      dartRule,
      'Centre the intake at the engraved 35 just above waist level.',
    );
    const fore = piece(
      'forepart',
      np,
      dressOpening(np, stand),
      line(lowerStand),
      line(toe),
      curve(lerp(toe, cut, 0.35), offset(cut, 1.8, -0.65), cut),
      curve(offset(cut, -1.35, 0.4875), offset(bottom, 1.4, -0.08), bottom),
      curve(offset(bottom, 0.18, 0.65), offset(fw, 0, -0.6), fw),
      line(join),
      curve(offset(join, 2.65, 1.25), offset(narrow, 0, -7.5), narrow),
      line(np),
    );
    const lapel = dressLapel(np, narrow, stand);
    const darts: [Point, Point][] = [];
    for (const dx of [-0.125, 0.125]) {
      const leg = offset(waistDart, dx);
      darts.push([cut, leg], [leg, apex]);
    }
    const { welt: pockets, buttons } = dressWaistcoatDetails(cf);
    const closures: [Point, Point][] = buttons.map((at) => [offset(at, -0.45), offset(at, 0.4)]);
    // The engraving suggests a pointed end and paired buckle bars at centre back.
    const strapMarks: [Point, Point][] = [
      [offset(cb, 1, 0.2), offset(cb, 0.3, 0.75)],
      [offset(cb, 0.3, 0.75), offset(cb, 1, 1.3)],
    ];
    for (const x of [2, 2.125, 2.875, 3]) strapMarks.push([offset(cb, x, 0.25), offset(cb, x, 1.25)]);
    const details = Object.entries({ lapel, darts, pockets, closures, buckle: strapMarks }).flatMap(
      ([detail, markings]) =>
        buildAnnotations<string>(
          {},
          {
            guides: [],
            labelled: [],
            markings,
            buttons: detail === 'closures' ? buttons : [],
            buttonDiameter: 0.375,
          },
        ).map((a) => ({ ...a, detail })),
    );
    const skeleton = guides(
      table,
      'O-2 O-5 5-6 1-10 2-21 4-14 13-15 6-15 16-12 8-22 9-20 11-12 10-28 28-29 19-36 12-33 27-31 3-32',
    );
    return { table, skeleton, pieces: [neckStrap, fore, waistStrap], annotations: [...skeleton, ...details] };
  }
  const marks: [Point, Point][] = [];
  const edge: Segment[] = [];
  if (sb) {
    // Estimate a quarter-inch turn into the vertical just above 26.
    const corner = offset(stand, 0, 0.25);
    const sbOpening = front(
      'opening',
      rayMeetsLine(np, sub(corner, np), ten, centre),
      'Measure the back neck and apply the full length and opening measurements from 17 to 24 plus 1¼ins. for seams and making-up allowances.',
      'Cross the centre line on the way to 26. The turn into the stand is estimated at ¼in.',
    );
    const normal = normalTo(np, sbOpening, sbOpening, stand);
    marks.push([add(sbOpening, scale(normal, -0.45)), add(sbOpening, scale(normal, 0.45))]);
    edge.push(
      line(sbOpening),
      curve(lerp(sbOpening, corner, 0.45), corner, stand),
      line(lowerStand),
      curve(offset(lowerStand, 0, -0.65), offset(toe, 0.8, 1.4), toe),
    );
  } else if (db) {
    edge.push(line(ten), line(stand), line(toe), line(measured));
  } else if (dress) {
    edge.push(dressOpening(np, stand), line(lowerStand), line(toe));
    marks.push(...dressLapel(np, tip, stand));
  } else {
    const opening = front(
      'opening',
      along(np, ten, m.opening! + 1.25 - neckLength),
      'Measure the back neck and apply the full length and opening measurements from 17 to 24 plus 1¼ins. for seams and making-up allowances.',
      'Measure down the opening. Diagram 11 uses the Diagram 9 rule by assumption.',
    );
    // A long opening on a small chest passes the breast line before it
    // reaches the button stand. Keep the front edge descending in that case.
    if (opening.y > stand.y + 0.5) {
      edge.push(
        line(opening),
        curve(along(opening, np, -dist(opening, stand) / 3), offset(stand, 0, 0.5), stand),
        curve(offset(stand, 0, -2), offset(lowerStand, 0.25, 2), lowerStand),
        line(toe),
      );
    } else {
      edge.push(
        line(opening),
        curve(
          along(opening, np, -Math.min(1, dist(opening, lowerStand) / 3)),
          offset(lowerStand, 0.25, 2),
          lowerStand,
        ),
        line(toe),
      );
    }
  }
  const cut = front(
    corp ? 32 : dress ? 35 : db ? 'cut' : 34,
    sb
      ? offset(bottom, Math.sqrt(4 ** 2 - 0.75 ** 2), -0.75)
      : corp
        ? offset(toe, -5, 2)
        : db
          ? offset(lerp(bottom, measured, 0.43), 0, -0.1)
          : offset(bottom, 4, -0.75),
    corp
      ? '32 is 5ins. back from 23.'
      : dress
        ? 'Shape ¼in. out of the dart at front waist through pocket.'
        : db
          ? '29'
          : '34 from 31 equals 4ins. for the position of the waist cut.',
    db ? 'Front cut labelled 29 on the engraving. Estimated position.' : 'Waist cut position, height guessed.',
  );
  if (sb || db) {
    if (sb) {
      const { dartTip, upper, lowerWelt } = sbWaistcoatDetails(ten, cf, cut);
      marks.push([cut, dartTip], ...upper, ...lowerWelt);
    }

    // Diagram 10 has a hollow back shoulder and a nearly straight front.
    const shoulderCurve = (a: Point, b: Point, hollow: number) =>
      curve(offset(lerp(a, b, 1 / 3), 0, -hollow), offset(lerp(a, b, 2 / 3), 0, -hollow), b);
    // Estimated handle proportions from Diagram 10. Its forepart rounds
    // lower than the symmetrical half-inch round marked on Diagram 9.
    const backDepth = shoulder.y - rear.y;
    const frontDepth = tip.y - scye.y;
    const backScye = db
      ? curve(
          offset(shoulder, -backDepth * 0.08, -backDepth * 0.65),
          offset(rear, -backDepth * 0.35, backDepth * 0.15),
          rear,
        )
      : curve(offset(shoulder, -0.85, -4.25), offset(rear, -4.75, 1.9), rear);
    const bulge = scale(normalTo(scye, tip, scye, ten), 0.5 / 0.75);
    const handle = db ? offset(scye, frontDepth * 0.115, frontDepth * 0.31) : add(lerp(scye, tip, 1 / 3), bulge);
    const upperHandle = db
      ? offset(tip, frontDepth * 0.065, -frontDepth * 0.37)
      : add(lerp(scye, tip, 2 / 3), bulge);
    const hemSpan = bb.x - low.x;
    const backPiece = piece(
      'back',
      o,
      neckRun,
      shoulderCurve(high, shoulder, db ? 0.42 : 0.2),
      backScye,
      curve(offset(rear, 0, -2.6), offset(bw, 0, 2.25), bw),
      curve(offset(bw, 0, -1), offset(bb, -0.2, 1), bb),
      db
        ? curve(offset(bb, -hemSpan * 0.35, 0.16), offset(low, hemSpan * 0.6, -0.72), low)
        : curve(offset(bb, -3, 0), offset(low, 3, -0.25), low),
      curve(offset(low, 0.125, 0.8), offset(cb, 0, -0.9), cb),
      curve(offset(cb, 0, 2.5), offset(A, 0.2, -2.5), A),
      curve(offset(A, -0.16, 2), offset(level, 0, -2), level),
      line(o),
    );
    const fore = piece(
      'forepart',
      np,
      ...edge,
      ...(db
        ? [
            curve(offset(measured, -1.5), offset(cut, 1.4, -0.09), cut),
            curve(offset(cut, -1.4, 0.09), offset(bottom, 1, -0.13), bottom),
          ]
        : [
            curve(offset(toe, -1.6, 1.6), offset(cut, 1.3, -0.5), cut),
            curve(offset(cut, -1.3, 0.5), offset(bottom, 1, -0.12), bottom),
          ]),
      curve(offset(bottom, 0.2, 0.8), offset(fw, 0, -0.65), fw),
      curve(offset(fw, 0, 2.25), offset(under, 0, -2.4), under),
      curve(offset(under, 1, db ? 0.18 : 0.15), along(scye, handle, db ? -0.85 : -1.1), scye),
      curve(handle, upperHandle, tip),
      shoulderCurve(tip, np, db ? -0.035 : 0.2),
    );
    const skeleton = guides(
      table,
      db
        ? 'O-2 O-5 5-6 1-10 2-11 4-13 12-14 6-14 15-17 8-22 9-21 16-17 20-21 10-23'
        : 'O-2 O-5 5-6 1-10 2-11 4-13 12-14 6-14 15-17 8-23 9-21 16-17 20-21 opening-10 10-24 25-24',
    );
    return {
      table,
      skeleton,
      pieces: [backPiece, fore],
      annotations: [
        ...skeleton,
        ...(db
          ? dbMarkings(np, tip, base, ten, stand, cf, cut, bottom, measured)
          : buildAnnotations<string>({}, { guides: [], labelled: [], markings: marks })),
      ],
    };
  }
  const pocketEnd = offset(cf, -3, 0.5);
  if (corp) {
    const extension = front(
      24,
      onLineAtY(ten, cf, measured.y),
      'Continue the line from 10, 21 to 24.',
      'Continue the sloping centre line.',
    );
    front(25, lerp(measured, extension, 0.5), '25 is midway 22 to 24.', 'Halfway along the hem.');
    front(
      33,
      pocketEnd,
      'Reduce the quantity shown from 22 to 23 from the cut up to the pocket at 33.',
      'Pivot at pocket end, placement guessed.',
    );
    marks.push(...dart(cut, toe, pocketEnd, dist(measured, toe)));
  } else marks.push(...dart(cut, toe, offset(cut, 0.5, 6), dress ? 0.25 : 0.375));
  function welt(a: Point, l: number, height = 0.6) {
    const b = offset(a, -Math.sqrt(l * l - 0.75 ** 2), 0.75);
    marks.push([a, b], [b, offset(b, 0, height)], [a, offset(a, 0, height)], [offset(a, 0, height), offset(b, 0, height)]);
  }
  const dressFront = dress ? dressWaistcoatDetails(cf) : undefined;
  if (dressFront) {
    marks.push(...dressFront.welt);
    for (const at of dressFront.buttons) marks.push([offset(at, -0.45), offset(at, 0.4)]);
  } else {
    welt(pocketEnd, 4.75);
    welt(offset(ten, -2.5, -2.5), 4.25, BREAST_WELT_HEIGHT);
  }
  const backPiece = piece(
    'back',
    o,
    neckRun,
    line(shoulder),
    curve(offset(shoulder, -0.6, -4), offset(rear, -3, 1), rear),
    line(bw),
    line(bb),
    curve(offset(bb, -3, -0.25), offset(low, 3, -0.4), low),
    line(cb),
    line(A),
    line(level),
    line(o),
  );
  const arm: Segment[] = [
    curve(offset(bottom, 0.3, 2), offset(under, 0, -2), under),
    curve(offset(under, 1, 0.2), offset(scye, 0, -1), scye),
    curve(offset(scye, 0.4, 1), offset(tip, 0.5, -1), tip),
    line(np),
  ];
  arm.splice(0, 1, line(fw), line(under));
  const fore = piece(
    'forepart',
    np,
    ...edge,
    curve(offset(toe, -2, 1), offset(cut, 1, -0.4), cut),
    line(bottom),
    ...arm,
  );
  const skeleton = guides(
    table,
    'O-2 1-10 2-' + (dress ? 21 : 11) + ' 4-' + (dress ? 14 : 13) + ' 8-' + (corp ? 27 : dress || db ? 22 : 23),
  );
  return {
    table,
    skeleton,
    pieces: [backPiece, fore],
    annotations: [...skeleton, ...buildAnnotations<string>({}, {
      guides: [], labelled: [], markings: marks,
      ...(dressFront && { buttons: dressFront.buttons, buttonDiameter: 0.375 }),
    })],
  };
}
function moduleFor(
  n: Style,
  slug: string,
  name: string,
  example: Measures,
  backless = false,
): DraftModule<Measures> {
  const build = (m: Measures) => waistcoat(n, m, backless);
  return {
    key: 'cpg-' + slug + '-waistcoat',
    name,
    source: {
      ...book,
      at: 'Diagram ' + n + ', pp. ' + (10 + n * 2) + '–' + (11 + n * 2),
      plate:
        'docs/sources/cpg/diagram-' + n + '-' + (backless ? 'dress' : slug) + '-waistcoat/diagram-' + n + '.jpg',
    },
    note: 'Proportional waistcoat with separate forepart and ' + (backless ? 'neck and waist straps.' : 'back.'),
    fields: fields(example),
    exampleMeasures: example,
    ...(n === 11 ? { chartSuggestions: false as const } : {}),
    open: [
      ...(n === 9
        ? [
            'Apply the opening to 26 on the extended front and the full length to 24 on centre front. Both include 1¼in for making up. The example uses 24⅜in estimated from the engraving. The printed length is 25½in.',
            'Estimated centre-back shaping, shoulder hollows, hem springs, turn into 26, height of 27, welt placement and waist cut direction. The ½in front scye round is engraved.',
          ]
        : n === 10
          ? [
              'Read 21–24 as 11–24 across the waist. Point 29 follows the text below 3. The engraving also labels the front cut 29.',
              'Use the Diagram 9 back neck. Read the printed 1in addition at 5 as ½in.',
              'Estimated shoulder, armhole and hem curves, 1in rise at 30, sewn-on lapel, welts and buttons. Estimated dart intakes of ⅜in at the waist cut and ⅛in near 10.',
            ]
          : [
              'Free curves, pocket positions, lapel details and unmeasured darts are estimates. Check opening and shoulder fit.',
            ]),
      ...(n === 11 ? ['Diagram 11 retains the wedge before transfer to the side seam.'] : []),
      ...(backless
        ? [
            'Use the printed 19½in scale at chest 40, rounding the formula to half inches. Measure 12–29 after deducting O–5. Strap position, curved edges, welt and four buttonholes estimated from Diagram 12.',
          ]
        : n === 12
          ? [
              'Diagram 12 uses the printed 19½in scale at chest 40, rounded to half inches, and the main rounded lapel.',
            ]
          : []),
    ],
    validate(m) {
      const errors = positive(m);
      if (
        m.naturalWaist <= m.chest / 6 + 4 ||
        (m.length !== undefined && m.length <= m.naturalWaist) ||
        (m.opening !== undefined && m.opening >= m.length!)
      )
        errors.push('Check waist, opening and full lengths.');
      return errors;
    },
    points: (m) => build(m).table,
    skeleton: (m) => build(m).skeleton,
    draft(m) {
      const cut = build(m);
      return { ...cut, sewingLines: sewingLinesOf(waistcoatRings(cut.pieces)) };
    },
  };
}
const dress = { chest: 40, waist: 37, naturalWaist: 17.5, length: 25.5 };
export const WAISTCOATS = [
  moduleFor(9, 'sb', 'S.B. Waistcoat', {
    chest: 36,
    waist: 33,
    naturalWaist: 16.5,
    opening: 12,
    length: SB_FRONT_LENGTH,
  }),
  moduleFor(10, 'db', 'D.B. Waistcoat', { chest: 36, waist: 33, naturalWaist: 16.5 }),
  moduleFor(11, 'corpulent', 'S.B. Corpulent Waistcoat', {
    chest: 42,
    waist: 44,
    naturalWaist: 18,
    opening: 12,
    length: 27,
  }),
  moduleFor(12, 'dress', 'S.B. Dress Waistcoat', dress),
  moduleFor(12, 'backless-dress', 'Backless Dress Waistcoat', dress, true),
];
