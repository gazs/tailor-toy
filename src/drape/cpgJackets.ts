import { coatRings } from '../draft/cpg/bodySeams';
import { turnedCoatCollar } from './cpgUniforms';
import { wholeBack } from './wholeBack';
import { openVent } from './vents';
import type { DrapeEntry, SewingHelpers } from './garments';
import {
  garmentSewingPlan,
  type GarmentJoins,
  type PieceRun,
  type SewnJoin,
} from '../draft/sewingPlan';
import type { AllowedRing } from '../draft/allowances';
import { flipPoint, flipRing } from '../draft/pieces';
import type { Path, Point } from '../geom/types';
import { reverseRun as reverse } from '../geom/path';
import { edgeLength as len, runPointAtLength } from '../geom/arclen';
import { closeBackStep, fitCpgSleeve, sewnScye } from './cpgJacketSleeve';
import { CPG_JACKETS } from '../draft/cpg/jackets';
import { draftFigure } from './customFigure';
import { construct, type Measures } from '../draft/cpg/jackets/construction';
import { fullChest } from '../draft/cpg/jackets/components';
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
function blouseBands(h: SewingHelpers, paths: Record<string, Path>, seams: Seams, frontHem: PieceRun, sleeve: ReturnType<typeof fitCpgSleeve>) {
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
      on('topsleeve', reverse(sleeve.top.wrist)),
      on('undersleeve', sleeve.bottom.wrist),
    ],
    [on('cuff', span(cuff, 0, 1))],
  );
  seam(seams, 'cuff', on('cuff', span(cuff, 1, 2)), on('cuff', reverse(span(cuff, 3))));
  return { x: band.segments[0]!.to.x - 1.25, y: band.segments[1]!.to.y / 2 };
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
  const rings = paperRings(paths);
  const firstBack = e['back neck']!.segments.length + e['back shoulder']!.segments.length;
  const firstFront = e['forepart shoulder']!.segments.length;
  rings.back = closeBackStep(rings.back!, firstBack + rear.segments.length);
  const sleeve = fitCpgSleeve(h, {
    front: sewnScye(rings, side, firstFront, firstFront + front.segments.length),
    back: sewnScye(rings, 'back', firstBack, firstBack + rear.segments.length),
    pitch: p.P, rear: p['22'],
    frontTo29: h.lengthTo(front, p['29']),
    backTo22: h.lengthTo(rear, p['22']),
    depth: p['22'].y - p['21'].y, rise: p['29'].y - p['13'].y,
  });
  const sleeveMatch = { piece: 'topsleeve', at: sleeve.match };
  seams.push(...sleeve.seams);
  // A is fixed by the alteration. Carry the Diagram 14 crease and
  // neckline through the same swing as the centre panel and buttons.
  const crease = [rotate(p['43']), rotate(p['44'])] as const;
  const gorge = h.mapPath(e.gorge!, rotate);
  const split = h.lengthTo(gorge, h.crossing(gorge, ...crease));
  const neck = h.head(gorge, split), fall = h.tail(gorge, split);
  const shoulder = len(e['back neck']!);
  const collar = turnedCoatCollar(shoulder, shoulder + len(neck), 2.625, len(fall), 'lounge');
  const main = paths[centre]!;
  rings[centre] = paperRings({ [centre]: {
    start: main.start, segments: [...main.segments.slice(0, -gorge.segments.length),
      ...reverse(fall).segments, ...reverse(neck).segments],
  } })[centre]!;
  rings.collar = paperRings({ collar: collar.path }).collar!;
  seam(seams, 'collar', on('collar', collar.back), on('back', e['back neck']!));
  seam(seams, 'collar', on('collar', collar.front), on(centre, neck));
  seam(seams, 'gorge', on('collar', reverse(collar.gorge)), on(centre, reverse(fall)));
  const buttons = frontButtons(p).map(rotate);
  const plan = garmentSewingPlan({ ...rings, ...sleeve.rings }, {
    seams,
    mirrors: [
      { join: 'centreBackSeam', edge: on('back', e['centre back seam']!) },
      { join: 'centreBackSeam', edge: on('collar', reverse(span(collar.path, -1))) },
    ],
    ties: [{ piece: centre, at: buttons.slice(0, 2) }],
  });
  return {
    plan: { ...plan, collarOverShoulders: true }, waist: p['2'].y, sleeveMatch,
    buttonMarks: h.singleBreasted(buttons, 2),
    facing: { piece: centre, point: rotate(p.LP), chest: p['1'].y },
    folds: { ...h.pressed(centre, crease), ...h.pressed('collar', collar.roll) },
  };
}

export function stitchRuns(rings: Record<string, AllowedRing>) {
  // Walk the same trimmed corners and folded steps as the finished panels.
  const { panels } = garmentSewingPlan(rings, { seams: [], mirrors: [] });
  function run(piece: string, from: number, to: number): Path {
    const panel = panels.find(p => p.label === piece)!;
    const start = panel.drafted!.at(from)!.index;
    const end = panel.drafted!.at(to)!.index || panel.points.length;
    const points = panel.points.slice(start, end);
    points.push(panel.points[end % panel.points.length]!);
    return { start: flipPoint(points[0]!), segments: points.slice(1).map(p => ({ kind: 'line', to: flipPoint(p) })) };
  }
  return run;
}

// Keep both neck curves and the hem net. Short armhole steps have no inset.
// Diagram 60 (p. 130) instead includes ⅜″ seams and has a finished hem.
function stitchedBody(n: 16 | 17 | 29 | 31 | 60, h: SewingHelpers, back: Path, forepart: Path, armEnd: number,
  dart: NonNullable<ReturnType<typeof construct>['gorgeDart']>) {
  const tail = n === 29 || n === 31;
  const rings = coatRings(n, { back, forepart }, armEnd);
  if (!tail) rings.back = closeBackStep(rings.back!, 4);
  rings.forepart = h.cutGorgeDart(rings.forepart!, reverse(span(forepart, -1)), dart);
  const run = stitchRuns(rings);
  return {
    rings,
    run,
    backArm: on('back', run('back', 2, tail ? 3 : 4)),
    frontArm: on('forepart', run('forepart', 1, armEnd)),
    backNeck: run('back', 0, 1),
    neck: reverse(run('forepart', -2, -1)),
    gorge: run('forepart', -4, -3),
  };
}

function jacket(h: SewingHelpers, n: number, m: Measures): ReturnType<DrapeEntry['build']> {
  if (n === 27) return splitFront(h, m);
  const {
    paths,
    buttons,
    showButton,
    gorgeDart,
    waistCuts,
    hemWedge,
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
    weltPockets,
  } = construct(n, m);
  const back = paths.back!,
    front = paths.forepart!;
  const tail = !!paths.sidebody,
    blouse = n === 26;
  // Cut to the vent fold on both backs. openVent then extends only the
  // underlap and keeps the folded side clear until the tack is sewn.
  let foot: Point | undefined;
  if (tail || n === 23) {
    const tack = tail ? 9 : 11;
    const end = back.segments[tack]!.to;
    foot = tail ? { x: end.x, y: back.segments[6]!.to.y } : back.segments[8]!.to;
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
  const stitched = n === 16 || n === 17 || n === 29 || n === 31 || n === 60 ? stitchedBody(n, h, paths.back!, front, armEnd, gorgeDart!) : undefined;
  const wholesale = n === 60 ? stitched : undefined;
  const hacking = n === 23 || n === 24;
  const notched = n === 22 || hacking || n === 60;
  const seams: Seams = [];
  const mirrors: GarmentJoins['mirrors'][number][] = [];
  const b = (i: number, j?: number) => on('back', span(back, i, j));
  const f = (i: number, j?: number) => on('forepart', span(front, i, j));
  if (stitched && n !== 60) {
    seam(seams, 'shoulderSeam', on('back', stitched.run('back', 1, 2)), on('forepart', stitched.run('forepart', 0, 1)));
  } else seam(seams, 'shoulderSeam', b(1, 2), f(0, 1));
  const sideScye = 7;
  const wedges: { piece: string; index: number; before: Path; after: Path; tip: Point }[] = [];
  if (hemWedge) {
    const index = armEnd + 4;
    const run = span(front, index, index + 1);
    wedges.push({ piece: 'forepart', index, tip: hemWedge.tip,
      before: h.head(run, h.lengthTo(run, hemWedge.mouthA)),
      after: h.tail(run, h.lengthTo(run, hemWedge.mouthB)) });
  }
  if (waistCuts) {
    // The flats at 32 and on both sides of 30 belong to neither seam.
    const side = paths.sidebody!, skirt = paths.skirt!;
    if (n !== 29 && n !== 31) {
      seam(seams, 'sideSeam', b(3, 6), on('sidebody', span(side, 0, 3)));
      seam(seams, 'sideSeam', on('sidebody', reverse(span(side, 4, 6))), f(4, 6));
      seam(seams, 'sideSeam', b(6, 7), on('skirt', reverse(span(skirt, 2))));
    }
    mirrors.push({ join: 'centreBackSeam', edge: on('back', reverse(b(10).run)) });
    const separate = (piece: string, index: number, dart: typeof waistCuts.forepart,
      run = span(paths[piece]!, index, index + 1)) => {
      const { mouthA, mouthB, tip } = dart;
      const before = h.head(run, h.lengthTo(run, mouthA));
      const after = h.tail(run, h.lengthTo(run, mouthB));
      wedges.push({ piece, index, before, after, tip });
      return [on(piece, before), on(piece, after)] as const;
    };
    const [fore, extension] = separate('forepart', 6, waistCuts.forepart);
    const sideWaist = on('sidebody', span(side, 3, 4));
    if (waistCuts.skirt) {
      const [rear, forward] = separate('skirt', 0, waistCuts.skirt);
      seam(seams, 'waistSeam', sideWaist, rear);
      seam(seams, 'waistSeam', fore, forward);
    } else if (waistCuts.second) {
      // The second cut is on the free front beyond the skirt seam.
      separate('forepart', 8, waistCuts.second, extension.run);
    } else if (n !== 31) {
      walk(h, seams, 'waistSeam', [sideWaist, fore, extension], [on('skirt', span(skirt, 0, 1))]);
    }
  } else if (blouse) {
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
    // Leave the hacking vents open between their tacks and the hem.
    if (stitched && n !== 60)
      seam(seams, 'sideSeam', on('back', stitched.run('back', 5, 8)), on('forepart', stitched.run('forepart', armEnd + 1, armEnd + 4)));
    else seam(seams, 'sideSeam', b(5, n === 24 ? 7 : 8), f(armEnd + 1, armEnd + (n === 24 ? 3 : 4)));
    mirrors.push({
      join: n === 22 ? 'centreFold' : 'centreBackSeam',
      edge: n === 23 ? on('back', reverse(b(12).run)) : b(n === 24 ? 11 : 9),
    });
  }
  // Diagram 58 A–C. Walk the actual neckline for the two joining
  // stretches. Set the roll above them with the printed 1¼in stand
  // and 2in fall. The front tip and outside curve remain estimates.
  const folds: ReturnType<SewingHelpers['pressed']> = {};
  let crease: readonly [Point, Point] | undefined;
  if (collarRoll) Object.assign(folds, h.pressed('collar', collarRoll));
  if (n === 21) {
    // The shawl continues across 42–47. Walk from the roll to the rim,
    // closing the cut at 48 before measuring the fall.
    const gorge = reverse(f(-1).run);
    const opening = front.segments.at(-4)!.to;
    const roll = h.crossing(gorge, opening, { x: front.start.x + 1, y: front.start.y });
    const neck = h.head(gorge, h.lengthTo(gorge, roll));
    const inner = h.head(gorge, h.lengthTo(gorge, gorgeDart!.mouthA));
    const outer = h.tail(gorge, h.lengthTo(gorge, gorgeDart!.mouthB));
    const extension = reverse(f(-2, -1).run);
    const fall = len(inner) - len(neck) + len(outer) + len(extension);
    const shoulder = len(b(0, 1).run);
    const collar = turnedCoatCollar(shoulder, shoulder + len(neck), 3.25, fall, 'shawl');
    paths.collar = collar.path;
    seam(seams, 'collar', on('collar', collar.back), b(0, 1));
    const edge = { start: collar.front.start, segments: [...collar.front.segments, ...collar.gorge.segments] };
    walk(h, seams, 'collar', [on('collar', edge)], [
      on('forepart', inner), on('forepart', { start: outer.start, segments: [...outer.segments, ...extension.segments] }),
    ]);
    mirrors.push({ join: 'centreBackSeam', edge: on('collar', reverse(span(collar.path, -1))) });
    crease = [opening, roll];
    Object.assign(folds, h.pressed('forepart', crease), h.pressed('collar', collar.roll));
  } else if (peaked || notched) {
    // Carry the roll across the seam at one stitch. The stand stops
    // there and the rest of the gorge is sewn to the fall.
    const gorge = reverse(f(-1).run);
    // The tuxedo carries a short rounded segment between the two peak edges.
    const opening = front.segments.at(n === 20 ? -5 : -4)!.to;
    // On D60 the roll crosses the gorge beside the dart. Use its inner
    // lip as the stand endpoint so no sub-stitch sliver is sewn twice.
    const roll = n === 60 ? gorgeDart!.mouthA : h.crossing(gorge, opening, { x: front.start.x + 1, y: front.start.y });
    const at = h.lengthTo(gorge, roll);
    const neck = h.head(gorge, at), lapel = h.tail(gorge, at);
    const backNeck = stitched?.backNeck ?? b(0, 1).run;
    const shoulder = len(backNeck);
    // On 16 and 17 the roll meets the sewn neckline between shoulder and dart.
    // Split at a real stitch so the stand and fall share a single vertex.
    let stand = wholesale?.neck ?? neck;
    let rise: [Path, Path] | undefined;
    if (stitched && n !== 60) {
      const inner = stitched.neck;
      const cross = h.crossing(inner, opening, { x: front.start.x + 1, y: front.start.y });
      const gap = (q: Point) => Math.hypot(q.x - cross.x, q.y - cross.y);
      const split = inner.segments.reduce((best, s, i) => gap(s.to) < gap(inner.segments[best]!.to) ? i : best, 0) + 1;
      stand = span(inner, 0, split);
      rise = [stitched.gorge, reverse(span(inner, split))];
    }
    // Walk the collar from the notch to the roll, skipping the dart mouth.
    const runs = rise ?? (wholesale ? [wholesale.gorge] : gorgeDart
      ? [reverse(h.tail(lapel, h.lengthTo(lapel, gorgeDart.mouthB))),
         reverse(h.head(lapel, h.lengthTo(lapel, gorgeDart.mouthA)))]
      : [reverse(lapel)]);
    const gorgeLength = runs.reduce((sum, run) => sum + len(run), 0);
    // Diagram 60 gives no collar dimensions. Use the Section A lounge
    // proportions (1″ stand, 1⅝″ fall) on the measured neckline.
    const collar = turnedCoatCollar(shoulder, shoulder + len(stand), wholesale ? 2.625 : 3.25, gorgeLength,
      wholesale ? 'lounge' : n === 24 ? 'semiHacking' : n === 23 ? 'hacking' : n === 22 ? 'blazer' : n === 30 || n === 31 ? 'morning' : n === 19 || n === 20 || tail ? 'dinner' : 'plain',
      notched ? undefined : { gorge, point: front.segments.at(-3)!.to });
    paths.collar = collar.path;
    seam(seams, 'collar', on('collar', collar.back), on('back', backNeck));
    seam(seams, 'collar', on('collar', collar.front), on('forepart', stand));
    if (waistCuts && collar.peakEnd) {
      // Follow the rising revers as on the hunt tail coat. Leave ⅛″ of
      // the collar tip and the outer part of the peak free.
      const peak = reverse(f(-2, -1).run);
      const sewn = len(collar.peakEnd) - 0.125;
      const collarJoin = h.head(collar.peakEnd, sewn);
      const peakJoin = h.head(peak, sewn);
      const corner = collar.path.segments.findIndex(s => s.to === collar.peakEnd!.start) + 1;
      const tip = h.tail(collar.peakEnd, sewn);
      const angle = 5 * Math.PI / 180;
      const freeTip = h.mapPath(tip, p => {
        const a = tip.start, dx = p.x - a.x, dy = p.y - a.y;
        return { x: a.x + dx * Math.cos(angle) - dy * Math.sin(angle),
          y: a.y + dx * Math.sin(angle) + dy * Math.cos(angle) };
      });
      paths.collar = { ...collar.path, segments: [
        ...collar.path.segments.slice(0, corner), ...collarJoin.segments,
        ...freeTip.segments, ...collar.path.segments.slice(corner + 1),
      ] };
      paths.forepart = { ...front, segments: [
        ...front.segments.slice(0, -2), ...reverse(h.tail(peak, sewn)).segments,
        ...front.segments.slice(-2),
      ] };
      seam(seams, 'gorge', on('collar', reverse(collarJoin)), on('forepart', reverse(peakJoin)));
    }
    if (rise) {
      // Give the collar a vertex opposite the closed dart. Otherwise the
      // nearest sample transfers length from one side of the cut to the other.
      const i = collar.back.segments.length + collar.front.segments.length;
      const to = runPointAtLength(collar.gorge.start, collar.gorge.segments, len(rise[1]));
      paths.collar = { ...paths.collar!, segments: [
        ...paths.collar!.segments.slice(0, i), { kind: 'line', to }, ...paths.collar!.segments.slice(i),
      ] };
    }
    if (!gorgeDart) paths.forepart = { start: front.start, segments: [
      ...front.segments.slice(0, -1), ...reverse(lapel).segments, ...reverse(neck).segments,
    ] };
    const edge = on('collar', reverse(collar.gorge));
    if (gorgeDart) walk(h, seams, 'gorge', [edge], runs.map(run => on('forepart', run)));
    else seam(seams, 'gorge', edge, on('forepart', runs[0]!));
    mirrors.push({ join: 'centreBackSeam', edge: on('collar', reverse(span(collar.path, -1))) });
    crease = [opening, roll];
    Object.assign(folds, h.pressed('forepart', crease), h.pressed('collar', collar.roll));
  } else if (n === 25) {
    // Buttoned to the neck. Keep the stand all the way to 39.
    const neck = reverse(f(-1).run);
    const shoulder = len(b(0, 1).run);
    const collar = turnedCoatCollar(shoulder, shoulder + len(neck), 3.25);
    paths.collar = collar.path;
    seam(seams, 'collar', on('collar', collar.back), b(0, 1));
    seam(seams, 'collar', on('collar', collar.front), on('forepart', neck));
    mirrors.push({ join: 'centreBackSeam', edge: on('collar', reverse(span(collar.path, -1))) });
    Object.assign(folds, h.pressed('collar', collar.roll));
  } else if (!blouse && n !== 13) {
    const stand = 1.25,
      fall = 2;
    const raise = 0.75;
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
    // Follow the marked roll from the front break to one inch beyond
    // the high shoulder. All fronts have an explicit lapel corner.
    const opening = front.segments.at(-4)!.to;
    const roll = h.crossing(gorge.run, opening, { x: front.start.x + 1, y: front.start.y });
    crease = [opening, roll];
    Object.assign(folds, h.pressed('forepart', crease));
  }
  const open = n === 13 || n === 28 || n === 29;
  const db = n === 18 || n === 20 || n === 21;
  const row = buttons.length ? buttons : [{ x: frontX, y: waistY + 3 }];
  const at = open ? [] : db ? [{ x: frontX, y: waistY }] : row.slice(0, tail || hacking ? 1 : n === 25 ? 3 : 2);
  const ties: { piece: string; at: readonly Point[] }[] = at.length ? [{ piece: 'forepart', at }] : [];
  const rings = paperRings(paths);
  if (n === 29 || n === 31) {
    Object.assign(rings, coatRings(n, { sidebody: paths.sidebody!, skirt: paths.skirt! }));
    // Preserve the peak match inserted above when replacing the gorge with its dart.
    if (paths.forepart !== front) {
      const rim = stitched!.rings.forepart!;
      stitched!.rings.forepart = { ...rim, stretches: [
        ...rim.stretches.slice(0, 9), ...rings.forepart!.stretches.slice(9, 11), ...rim.stretches.slice(10),
      ] };
    }
  }
  if (stitched) Object.assign(rings, stitched.rings);
  if (waistCuts) {
    // Fold the diagonal and flat into the same stitch at the sidebody head.
    rings.sidebody = closeBackStep(closeBackStep(rings.sidebody!, sideScye + 1), sideScye + 2);
  }
  if (!tail && !blouse && !stitched) rings.back = closeBackStep(rings.back!, 4);
  const armFront = stitched?.frontArm ?? sewnScye(rings, 'forepart', 1, armEnd);
  const paper = f(1, armEnd).run;
  const frontTo29 = h.lengthTo(paper, pitch);
  const sleeve = fitCpgSleeve(h, {
    front: armFront,
    back: stitched?.backArm ?? sewnScye(rings, 'back', 2, tail ? 3 : 4),
    ...(tail && { side: sewnScye(rings, 'sidebody', sideScye, sideScye + 1, true) }),
    pitch: pitchMark ?? runPointAtLength(paper.start, paper.segments, frontTo29 + len(f(2, 3).run) * 0.29),
    rear: backArm, frontTo29, backTo22: len(b(2, 3).run),
    depth: backArm.y - chestY, rise: pitch.y - chestY,
  }, blouse ? paths : undefined);
  Object.assign(rings, sleeve.rings);
  seams.push(...sleeve.seams);
  const sleeveMatch = { piece: 'topsleeve', at: sleeve.match };
  if (blouse) {
    const button = blouseBands(h, paths, seams, f(armEnd + 1, armEnd + 2), sleeve);
    Object.assign(rings, paperRings({ waistband: paths.waistband!, cuff: paths.cuff! }));
    mirrors.push({ join: 'centreFold', edge: on('waistband', span(paths.waistband!, 3)) });
    ties.push({ piece: 'waistband', at: [button] });
  }
  if (gorgeDart && !stitched) rings.forepart = h.cutGorgeDart(rings.forepart!, reverse(f(-1).run), gorgeDart);
  // The marked underarm cut terminates where its axis meets the sewn
  // scye. Keep the dart tip and sleeve pitch joined at the same vertex.
  const under = darts.find((d) => d.underarm);
  if (under) under.tipUp = h.crossing(reverse(armFront.run), under.tipUp, under.tipDown);
  if (darts.length) {
    const hem = armEnd + (n === 24 ? 6 : 4);
    rings.forepart = h.forepartWithDartList(rings.forepart!, darts, span(front, hem).start, hem);
  }
  for (const { piece, index, before, after, tip } of wedges) {
    const ring = rings[piece]!;
    const by = ring.stretches[index]!.by;
    rings[piece] = { ...ring, stretches: [
      ...ring.stretches.slice(0, index),
      { by, segments: h.mapPath(before, flipPoint).segments },
      { by: 0, dart: 'wedge', segments: [
        { kind: 'line', to: flipPoint(tip) }, { kind: 'line', to: flipPoint(after.start) },
      ] },
      { by: n === 29 && piece === 'forepart' ? 0 : by, segments: h.mapPath(after, flipPoint).segments },
      ...ring.stretches.slice(index + 1),
    ] };
  }
  if (n === 29 || n === 31) {
    const run = stitchRuns({ back: rings.back!, forepart: rings.forepart!, sidebody: rings.sidebody!, skirt: rings.skirt! });
    const edge = (piece: string, i: number, j: number) => on(piece, run(piece, i, j));
    seam(seams, 'sideSeam', edge('back', 3, 6), edge('sidebody', 0, 3));
    seam(seams, 'sideSeam', on('sidebody', reverse(run('sidebody', 4, 6))), edge('forepart', 4, 6));
    seam(seams, 'sideSeam', edge('back', 6, 7), on('skirt', reverse(run('skirt', 2, 0))));
    const waist = [edge('sidebody', 3, 4), edge('forepart', 6, 7)];
    if (n === 31) waist.push(edge('forepart', 8, 9));
    walk(h, seams, 'waistSeam', waist, [edge('skirt', 0, 1)]);
    foot = run('back', 8, 9).start;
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
    ? openVent({ ...cut, mirrorGrid: true }, 'centre', 0, 1.5, { back: foot, front: foot, ...(n === 23 && { rise: back.segments[10]!.to.y - back.segments[11]!.to.y }) })
    : n === 24
      ? openVent({ ...cut, mirrorGrid: true }, 'side', 0, 1.25, {
          back: back.segments[9]!.to, front: front.segments[armEnd + 5]!.to, rise: 0,
        })
      : n === 22 ? wholeBack(cut) : cut;
  const plan = open
    ? { ...body, openFrontX: frontX }
    : db
      ? h.buttonDoubleBreasted(body, [buttons[1]!], [buttons[0]!])
      : body;
  // The wholesale front carries a turning at the peak. Use its finished corner.
  const tip = wholesale?.run('forepart', -5, -4).start ?? front.segments.at(-3)!.to;
  return {
    plan: {
      ...plan,
      ...((peaked || n === 21 || n === 25 || notched) && { collarOverShoulders: true }),
      ...(n === 21 && { shawlFacing: true }),
      ...(peaked && { peakedLapel: true }),
    },
    folds,
    // The draft starts at the lower seam. The renderer takes the opening first.
    ...(weltPockets && { pockets: {
      style: hacking ? 'flap' as const : 'jets' as const, hip: weltPockets.hip,
      ...(weltPockets.breast.length > 0 && { [weltPockets.breastFlap ? 'breastFlap' : 'breast']: [...weltPockets.breast].reverse() }),
    } }),
    ...(patch && {
      pockets: {
        style: 'patch' as const,
        hip: patch.outline.map((p, i) => [p, patch.outline[(i + 1) % patch.outline.length]!] as const),
        ...(patch.flap && { patchFlap: patch.flap }),
        ...(patch.breast && { breast: patch.breast }),
        ...(patch.breastFlap && { breastFlap: patch.breastFlap }),
        ...(patch.belt && { belt: patch.belt }),
        ...(patch.buckle && { buckle: patch.buckle }),
      },
    }),
    ...(n === 22 && { grain: { back: [[{ x: 0, y: 1 }, { x: 0, y: 0 }]] } }),
    waist: waistY,
    sleeveMatch,
    // Each DB row already has both marks. Only the outer column has holes.
    buttonMarks: n === 28 || n === 29 ? buttons.flatMap(q => [q, { ...q, mirrored: true }]) : db
      ? [
          ...buttons.map((q, i) => ({ ...q, buttonhole: i % 2 === 0 })),
          ...(showButton ? [showButton, { ...showButton, mirrored: true }] : []),
        ]
      : h.singleBreasted(buttons, at.length),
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
    const chart = n === 17 ? 'corpulentJacket' : n === 29 ? 'corpulentDress' : n === 31 ? 'corpulentMorning' : undefined;
    entries[mod.key] = {
      family: 'torso',
      form: () => chart ?? 'plain',
      ...(chart && { landmarks: () => {
        const { tapes, marks } = draftFigure(chart);
        return { tapes, marks };
      } }),
      figures: [],
      build: () => jacket(h, n, mod.exampleMeasures),
      drafted: () =>
        'Pocket CPG 17th ed., Diagram ' +
        n +
        (n === 60 ? ' · example measures, ⅜″ body seams · ' : n === 16 || n === 17 || n === 29 || n === 31 ? ' · example measures, ¼″ body seams · ' : ' · example measures, provisional cut-line basting · ') +
        (n === 26
          ? 'pivot sleeves and collar, gathered waistband and cuffs, estimated wrist girth'
          : 'Diagram 15 sleeves with estimated pitch, cuff and elbow' +
            (n === 13 ? ', before collar fitting' : n === 60 || n === 27 ? ', lounge collar with 1″ stand and 1⅝″ fall' : ', provisional Diagram 58 collar')),
    };
  }
  return entries;
}
