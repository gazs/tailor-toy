import { turnedCoatCollar } from './cpgUniforms';
import { openVent } from './vents';
import type { DrapeEntry, SewingHelpers } from './garments';
import {
  garmentSewingPlan,
  type GarmentJoins,
  type SewingPlan,
  type PieceRun,
  type SewnJoin,
} from '../draft/sewingPlan';
import type { AllowedRing } from '../draft/allowances';
import { flipRing } from '../draft/pieces';
import type { Path, Point } from '../geom/types';
import { reverseRun as reverse } from '../geom/path';
import { edgeLength as len } from '../geom/arclen';
import { applyToPath, fromRotate } from '../geom/mat';
import { CPG_JACKETS } from '../draft/cpg/jackets';
import { construct, type Measures } from '../draft/cpg/jackets/construction';
import { fullChest, sleeveForScye } from '../draft/cpg/jackets/components';
import { frontButtons } from '../draft/cpg18/sbJacket';

/** Draft space to sewing space. Use the drawn outline directly until the
 * allowance on each stretch has been verified. Keep every seam endpoint. */
export function paperRings(paths: Record<string, Path>): Record<string, AllowedRing> {
  return Object.fromEntries(
    Object.entries(paths).map(([piece, path]) => [
      piece,
      flipRing({ start: path.start, stretches: path.segments.map((seg) => ({ segments: [seg], by: 0 })) }),
    ]),
  );
}
export function cpgPlan(paths: Record<string, Path>, joins: GarmentJoins): SewingPlan {
  return garmentSewingPlan(paperRings(paths), joins);
}

type Seams = GarmentJoins['seams'][number][];
const on = (piece: string, run: Path): PieceRun => ({ piece, run, within: 0.35 });
function span(p: Path, i: number, j = p.segments.length): Path {
  return { start: i === 0 ? p.start : p.segments.at(i - 1)!.to, segments: p.segments.slice(i, j) };
}
function seam(seams: Seams, join: SewnJoin, onto: PieceRun, moving: PieceRun) {
  seams.push({ join, onto, moving, construction: { kind: 'pressedOpen' } });
}
function walk(h: SewingHelpers, seams: Seams, join: SewnJoin, a: PieceRun[], b: PieceRun[]) {
  for (const { onto, moving } of h.sewRound(a, b))
    seams.push({ join, onto: on(onto.piece, onto.run), moving: on(moving.piece, moving.run) });
}

// Diagram 26, pp. 62–63. Model the two layers of the folded strip as
// one finished band. The two quarter-inch allowances leave 2in depth.
// Close the cuff at its button line, consuming the 1¾in for seams and
// stand. Keep the waistband's 1¼in overlap to fasten across the front.
function blouseBands(h: SewingHelpers, paths: Record<string, Path>, seams: Seams, frontHem: PieceRun) {
  const folded = (strip: Path, takeUp: number): Path => {
    const width = len(span(strip, 0, 1)) - takeUp;
    const depth = (len(span(strip, 1, 2)) - 0.5) / 2;
    const start = { x: 0, y: 0 };
    return {
      start,
      segments: [{ x: width, y: 0 }, { x: width, y: -depth }, { x: 0, y: -depth }, start].map((to) => ({
        kind: 'line',
        to,
      })),
    };
  };
  const band = (paths.waistband = folded(paths.waistband!, 0));
  const cuff = (paths.cuff = folded(paths.cuff!, 1.75));
  // Keep the body and wrist hems at their full cut lengths. Gather
  // the excess into the shorter strips in proportion to each panel.
  walk(
    h,
    seams,
    'waistband',
    [on('waistband', span(band, 0, 1))],
    [on('back', reverse(span(paths.back!, 5, 6))), frontHem],
  );
  walk(
    h,
    seams,
    'wrist',
    [
      on('topsleeve', reverse(span(paths.topsleeve!, -3, -2))),
      on('undersleeve', span(paths.undersleeve!, -3, -2)),
    ],
    [on('cuff', span(cuff, 0, 1))],
  );
  seam(seams, 'cuff', on('cuff', span(cuff, 1, 2)), on('cuff', reverse(span(cuff, 3))));
  return { x: band.segments[0]!.to.x - 1.25, y: band.segments[1]!.to.y / 2 };
}

interface Armhole {
  front: PieceRun;
  back: PieceRun;
  side?: PieceRun;
  toPitch: number;
  toShoulder: number;
  toRear: number;
  depth: number;
}

/** Walk the sleeve head round the garment's own armhole. Start at the
 * front pitch, carry the upper half across the shoulder, then walk the
 * underside from the back pitch, including the sidebody where present. */
function sleeves(h: SewingHelpers, m: Measures, paths: Record<string, Path>, seams: Seams, arm: Armhole) {
  const { front, back, side, toPitch, toShoulder, toRear, depth } = arm;
  const total = len(front.run) + len(back.run) + (side ? len(side.run) : 0);
  const blouse = !!paths.topsleeve;
  if (!blouse) {
    const under = total - toPitch - toRear;
    const measures = { ...m, forearm: 18, cuff: 12, elbow: 16 };
    Object.assign(paths, sleeveForScye(measures, total, depth, 1.5, toShoulder, toRear, under).paths);
  }
  // On the plate length runs to the left. Hang the wrist below the head.
  const upright = fromRotate(Math.PI / 2);
  const top = (paths.topsleeve = applyToPath(upright, paths.topsleeve!));
  const bottom = (paths.undersleeve = applyToPath(upright, paths.undersleeve!));
  const cap = span(top, 0, -5),
    under = span(bottom, 0, -5);
  for (const [join, from, to] of [
    ['forearmSeam', -2, undefined],
    ['hindarmSeam', -5, -3],
  ] as const)
    seam(seams, join, on('topsleeve', span(top, from, to)), on('undersleeve', span(bottom, from, to)));
  walk(
    h,
    seams,
    'armhole',
    [on(front.piece, reverse(h.head(front.run, toPitch))), on(back.piece, h.head(back.run, toRear))],
    [on('topsleeve', cap)],
  );
  const rest = len(back.run) - toRear > 0.05 ? h.tail(back.run, toRear) : undefined;
  walk(
    h,
    seams,
    'armhole',
    [
      ...(rest ? [on(back.piece, rest)] : []),
      ...(side ? [side] : []),
      on(front.piece, reverse(h.tail(front.run, toPitch))),
    ],
    [on('undersleeve', reverse(under))],
  );
  return { piece: 'topsleeve', at: cap.start };
}

// Diagram 27 splits the Diagram 14 front from the neck to the lower
// edge and swings the centre portion, including the fastenings, about A.
function splitFront(h: SewingHelpers, m: Measures) {
  const base = CPG_JACKETS.find((mod) => mod.key === 'cpg-sb-jacket')!;
  const { paths, edges: e, basePoints: p, rotate } = fullChest(m, base);
  const side = 'side forepart',
    centre = 'centre forepart';
  const back = [
    'back neck',
    'back shoulder',
    'back scye',
    'back step',
    'back side seam',
    'back hem',
    'centre back seam',
  ];
  paths.back = { start: p.O, segments: back.flatMap((name) => e[name]!.segments) };
  const seams: Seams = [];
  seam(seams, 'shoulderSeam', on('back', e['back shoulder']!), on(side, e['forepart shoulder']!));
  seam(seams, 'sideSeam', on('back', e['back side seam']!), on(side, e['forepart side seam']!));
  seam(seams, 'sideSeam', on(side, reverse(span(paths[side]!, -4))), on(centre, span(paths[centre]!, 0, 4)));
  const front = e['front scye']!,
    rear = e['back scye']!;
  const sleeveMatch = sleeves(h, m, paths, seams, {
    front: on(side, front),
    back: on('back', rear),
    toPitch: h.lengthTo(front, p.P),
    toShoulder: h.lengthTo(front, p['29']),
    toRear: h.lengthTo(rear, p['22']),
    depth: p['22'].y - p['21'].y,
  });
  const buttons = frontButtons(p).map(rotate);
  const plan = cpgPlan(paths, {
    seams,
    mirrors: [{ join: 'centreBackSeam', edge: on('back', e['centre back seam']!) }],
    ties: [{ piece: centre, at: buttons.slice(0, 2) }],
  });
  return { plan, waist: p['2'].y, sleeveMatch, buttonMarks: h.singleBreasted(buttons, 2) };
}

function jacket(h: SewingHelpers, n: number, m: Measures): ReturnType<DrapeEntry['build']> {
  if (n === 27) return splitFront(h, m);
  const {
    paths,
    buttons,
    darts,
    waistY,
    chestY,
    frontX,
    backArm,
    pitch,
    pitchMark,
    armEnd,
    collarRoll,
    peaked,
    patch,
  } = construct(n, m);
  const back = paths.back!,
    front = paths.forepart!;
  const tail = !!paths.sidebody,
    blouse = n === 26;
  const seams: Seams = [];
  const mirrors: GarmentJoins['mirrors'][number][] = [];
  const b = (i: number, j?: number) => on('back', span(back, i, j));
  const f = (i: number, j?: number) => on('forepart', span(front, i, j));
  seam(seams, 'shoulderSeam', b(1, 2), f(0, 1));
  let rear: PieceRun, side: PieceRun | undefined;
  if (tail) {
    // Three curved seams meet the fashion waist. Walk the two waist
    // runs against the single skirt top, stopping short of the dress front.
    const s = (i: number, j: number) => on('sidebody', span(paths.sidebody!, i, j));
    const skirt = paths.skirt!;
    seam(seams, 'sideSeam', b(3, 6), s(0, 3));
    seam(seams, 'sideSeam', on('sidebody', reverse(s(4, 6).run)), f(3, 5));
    seam(seams, 'sideSeam', b(6, 7), on('skirt', reverse(span(skirt, 3))));
    const waist = f(5, 6);
    const foreWaist = n < 30 ? h.head(waist.run, len(span(skirt, 0, 1)) - len(s(3, 4).run)) : waist.run;
    walk(h, seams, 'waistSeam', [s(3, 4), on('forepart', foreWaist)], [on('skirt', span(skirt, 0, 1))]);
    mirrors.push({ join: 'centreBackSeam', edge: on('back', reverse(b(10).run)) });
    rear = b(2, 3);
    side = on('sidebody', reverse(s(6, 7).run));
  } else if (blouse) {
    rear = b(2, 4);
    seam(seams, 'sideSeam', b(4, 5), f(armEnd, armEnd + 1));
    mirrors.push({ join: 'centreBackSeam', edge: b(6) });
    const collar = paths.collar!;
    mirrors.push({ join: 'centreBackSeam', edge: on('collar', span(collar, 0, 1)) });
    walk(
      h,
      seams,
      'collar',
      [on('collar', reverse(span(collar, -1)))],
      [b(0, 1), on('forepart', reverse(f(-1).run))],
    );
  } else {
    rear = b(2, 4);
    // Leave the hacking vents open between their tacks and the hem.
    seam(seams, 'sideSeam', b(5, n === 24 ? 7 : 8), f(armEnd + 1, armEnd + (n === 24 ? 3 : 4)));
    mirrors.push({
      join: 'centreBackSeam',
      edge: n === 23 ? on('back', reverse(b(12).run)) : b(n === 24 ? 11 : 9),
    });
  }
  // Diagram 58 A–C. Walk the actual neckline for the two joining
  // stretches. Set the roll above them with the printed 1¼in stand
  // and 2in fall. The front tip and outside curve remain estimates.
  const folds: ReturnType<SewingHelpers['pressed']> = {};
  let crease: readonly [Point, Point] | undefined;
  if (collarRoll) Object.assign(folds, h.pressed('collar', collarRoll));
  if (peaked) {
    // Carry the roll across the seam at one stitch. The stand stops
    // there and the rest of the gorge is sewn to the fall.
    const gorge = reverse(f(-1).run);
    const opening = front.segments.at(-4)!.to;
    const roll = h.crossing(gorge, opening, { x: front.start.x + 1, y: front.start.y });
    const at = h.lengthTo(gorge, roll);
    const neck = h.head(gorge, at), lapel = h.tail(gorge, at);
    const shoulder = len(b(0, 1).run);
    const collar = turnedCoatCollar(shoulder, shoulder + len(neck), 3.25, len(lapel), 'plain',
      { gorge, point: front.segments.at(-3)!.to });
    paths.collar = collar.path;
    paths.forepart = { start: front.start, segments: [
      ...front.segments.slice(0, -1), ...reverse(lapel).segments, ...reverse(neck).segments,
    ] };
    seam(seams, 'collar', on('collar', collar.back), b(0, 1));
    seam(seams, 'collar', on('collar', collar.front), on('forepart', neck));
    seam(seams, 'gorge', on('collar', reverse(collar.gorge)), on('forepart', reverse(lapel)));
    mirrors.push({ join: 'centreBackSeam', edge: on('collar', reverse(span(collar.path, -1))) });
    crease = [opening, roll];
    Object.assign(folds, h.pressed('forepart', crease), h.pressed('collar', collar.roll));
  } else if (!blouse && n !== 13) {
    const stand = 1.25,
      fall = 2;
    const raise = n === 21 ? 0.5 : 0.75;
    const backNeck = b(0, 1),
      gorge = on('forepart', reverse(f(-1).run));
    const cb = { x: 0, y: raise };
    const atNeck = { x: Math.sqrt(len(backNeck.run) ** 2 - raise ** 2), y: 0 };
    const notch = { x: atNeck.x + len(gorge.run), y: 0 };
    const peak = { x: notch.x + 0.25, y: fall };
    const ridge = { x: 0, y: raise + stand },
      outer = { x: -0.25, y: ridge.y + fall };
    const line = (to: Point) => ({ kind: 'line' as const, to });
    const collar: Path = {
      start: cb,
      segments: [
        line(atNeck),
        line(notch),
        line(peak),
        { kind: 'cubic', c1: { x: peak.x - 2, y: peak.y + 0.75 }, c2: { x: 3, y: outer.y }, to: outer },
        line(ridge),
        line(cb),
      ],
    };
    paths.collar = collar;
    seam(seams, 'collar', on('collar', span(collar, 0, 1)), backNeck);
    seam(seams, 'collar', on('collar', span(collar, 1, 2)), gorge);
    mirrors.push({ join: 'centreBackSeam', edge: on('collar', span(collar, 4)) });
    Object.assign(folds, h.pressed('collar', [ridge, notch]));
    if (n !== 25) {
      // Follow the marked roll from the front break to one inch beyond
      // the high shoulder. All fronts have an explicit lapel corner.
      const opening = front.segments.at(-4)!.to;
      const roll = h.crossing(gorge.run, opening, { x: front.start.x + 1, y: front.start.y });
      crease = [opening, roll];
      Object.assign(folds, h.pressed('forepart', crease));
    }
  }
  const armFront = f(1, armEnd);
  const toShoulder = h.lengthTo(armFront.run, pitch);
  const toRear = len(b(2, 3).run);
  const sleeveMatch = sleeves(h, m, paths, seams, {
    front: armFront,
    back: rear,
    ...(side ? { side } : {}),
    toShoulder,
    toRear,
    toPitch: pitchMark ? h.lengthTo(armFront.run, pitchMark) : toShoulder + len(f(2, 3).run) * 0.29,
    depth: backArm.y - chestY,
  });
  const open = n === 13 || n === 28 || n === 29;
  const db = n === 18 || n === 20 || n === 21;
  const row = buttons.length ? buttons : [{ x: frontX, y: waistY + 3 }];
  const at = open ? [] : db ? [{ x: frontX, y: waistY }] : row.slice(0, tail ? 1 : n === 25 ? 3 : 2);
  const ties: { piece: string; at: readonly Point[] }[] = at.length ? [{ piece: 'forepart', at }] : [];
  if (blouse) {
    const button = blouseBands(h, paths, seams, f(armEnd + 1, armEnd + 2));
    mirrors.push({ join: 'centreFold', edge: on('waistband', span(paths.waistband!, 3)) });
    ties.push({ piece: 'waistband', at: [button] });
  }
  // Cut to the vent fold on both backs. openVent then extends only the
  // underlap and keeps the folded side clear until the tack is sewn.
  let foot: Point | undefined;
  if (tail || n === 23) {
    const tack = tail ? 9 : 11;
    const end = back.segments[tack]!.to;
    foot = { x: end.x, y: back.segments[tail ? 6 : 8]!.to.y };
    paths.back = {
      ...back,
      segments: [
        ...back.segments.slice(0, tail ? 7 : 8),
        { kind: 'line', to: foot },
        { kind: 'line', to: end },
        ...back.segments.slice(tack + 1),
      ],
    };
  }
  const rings = paperRings(paths);
  // The marked underarm cut terminates where its axis meets the sewn
  // scye. Keep the dart tip and sleeve pitch joined at the same vertex.
  const under = darts.find((d) => d.underarm);
  // D60 carries the mark through the hem. End the sewn fish just
  // inside that edge to keep the bridge to the hem distinct.
  if (n === 60) {
    const fish = darts.find((d) => !d.underarm)!;
    fish.tipDown = { ...fish.tipDown, y: front.segments[armEnd + 3]!.to.y + 0.125 };
  }
  if (under) under.tipUp = h.crossing(reverse(armFront.run), under.tipUp, under.tipDown);
  if (darts.length) {
    const hem = armEnd + (n === 24 ? 6 : 4);
    rings.forepart = h.forepartWithDartList(rings.forepart!, darts, span(front, hem).start, hem);
  }
  const sewn = garmentSewingPlan(rings, { seams, mirrors, ties });
  const cut = under
    ? h.joinDartToScye(sewn, under.tipUp)
    : blouse
      ? {
          ...sewn,
          seams: sewn.seams.map((s) =>
            s.join === 'waistband' || s.join === 'wrist' ? { ...s, evenStitches: true } : s,
          ),
        }
      : sewn;
  const body = foot
    ? openVent({ ...cut, mirrorGrid: true }, 'centre', 0, 1.5, { back: foot, front: foot })
    : cut;
  const plan = open
    ? { ...body, openFrontX: frontX }
    : db
      ? h.buttonDoubleBreasted(body, [buttons[1]!], [buttons[0]!])
      : body;
  const tip = front.segments.at(-3)!.to;
  return {
    plan: peaked ? { ...plan, peakedLapel: true, collarOverShoulders: true } : plan,
    folds,
    ...(patch && {
      pockets: {
        style: 'patch' as const,
        hip: patch.outline.map((p, i) => [p, patch.outline[(i + 1) % patch.outline.length]!] as const),
        patchFlap: patch.flap,
        ...(patch.breast && { breast: patch.breast }),
        ...(patch.breastFlap && { breastFlap: patch.breastFlap }),
        ...(patch.belt && { belt: patch.belt }),
        ...(patch.buckle && { buckle: patch.buckle }),
      },
    }),
    waist: waistY,
    sleeveMatch,
    // Each DB row already has both marks. Only the outer column has holes.
    buttonMarks: db ? buttons.map((q, i) => ({ ...q, buttonhole: i % 2 === 0 })) : h.singleBreasted(buttons, at.length),
    ...(crease && {
      facing: { piece: 'forepart', point: tip, chest: chestY },
      canvas: h.mtocCanvas(plan, waistY, chestY, crease),
    }),
  };
}

export function cpgJacketPlans(h: SewingHelpers): Record<string, DrapeEntry> {
  const entries: Record<string, DrapeEntry> = {};
  for (const mod of CPG_JACKETS) {
    const n = Number(/^Diagram (\d+)/.exec(mod.source.at)![1]);
    if (n === 14 || n === 15) {
      entries[mod.key] = {
        ...h.cpgJacket,
        ...(n === 15 ? { variant: 'set into the Diagram 14 jacket' } : {}),
      };
      continue;
    }
    entries[mod.key] = {
      family: 'torso',
      form: () => ([17, 29, 31].includes(n) ? 'corpulent' : 'plain'),
      figures: [],
      build: () => jacket(h, n, mod.exampleMeasures),
      drafted: () =>
        'Pocket CPG 17th ed., Diagram ' +
        n +
        ' · example measures, provisional cut-line basting · ' +
        (n === 26
          ? 'pivot sleeves and collar, gathered waistband and cuffs, estimated wrist girth'
          : 'Diagram 15 sleeves with estimated pitch, cuff and elbow' +
            ([13, 27].includes(n) ? ', before collar fitting' : ', provisional Diagram 58 collar')),
    };
  }
  return entries;
}
