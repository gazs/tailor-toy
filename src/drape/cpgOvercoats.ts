import { turnedCoatCollar } from './cpgUniforms';
import { body, example, type Body } from '../draft/cpg/overcoats/body';
import { sleeve, type Sleeve } from '../draft/cpg/overcoats/sleeves';
import { CPG_OVERCOATS, sleeveExample } from '../draft/cpg/overcoats';
import { shift, OVERCOAT_BUTTON_DIAMETER } from '../draft/cpg/overcoats/drawing';
import { reverseRun as reverse } from '../geom/path';
import { lerp } from '../geom/vec';
import { edgeLength } from '../geom/arclen';
import type { Path, Point, Segment } from '../geom/types';
import type { GarmentJoins, PieceRun, SewnJoin } from '../draft/sewingPlan';
import type { DrapeEntry, SewingHelpers } from './garments';
import { openVent } from './vents';
import { paperRings } from './cpgJackets';
import { garmentSewingPlan } from '../draft/sewingPlan';
import { setInSleeves } from './cpgSetIn';
import { measureSetIn } from '../draft/cpg/overcoats/setIn';

type Edges = Record<string, Path>;
const line = (to: Point): Segment => ({ kind: 'line', to });
const vertex = (p: Path, i: number) => (i === 0 ? p.start : p.segments[i - 1]!.to);
// Positions here are corners of the drafted runs, before winding or sampling.
function edge(p: Path, from: number, to = p.segments.length): Path {
  if (to < from) return reverse(edge(p, to, from));
  return { start: vertex(p, from), segments: p.segments.slice(from, to) };
}
function span(piece: string, run: Path): PieceRun {
  return { piece, run, within: 0.3 };
}

function sew(h: SewingHelpers, id: Body, arm: Sleeve) {
  const m = example(id);
  const cut = body(id, m);
  const { d, waist, chest, centreFront, cb, bh, vent } = cut;
  const back = d.outline('back'),
    forepart = d.outline('forepart');
  const paths: Edges = { back, forepart };
  const seams: GarmentJoins['seams'][number][] = [];
  function pair(join: SewnJoin, a: string, x: Path, b: string, y: Path) {
    seams.push({ join, onto: span(a, x), moving: span(b, y),
      ...(join !== 'armhole' && { construction: { kind: 'pressedOpen' as const } }) });
  }
  const raglan = id === 37 || id === 40;
  // The notched coats have a further gorge segment ahead of the neck.
  const neckPoint = raglan ? cut.frontHorn : cut.neck;
  const frontNeck = forepart.segments.findIndex(s=>s.to === neckPoint) + 1;
  if (!frontNeck) throw Error('Missing front neck on CPG overcoat ' + id);
  const rearStart = raglan ? 1 : 2,
    frontStart = raglan ? frontNeck : frontNeck + 1;
  const step = cut.sideStep;
  const backSide = rearStart + 2 + step,
    frontSide = frontStart + (id === 40 ? 2 : 3) + step;
  const locate = (q: Point) => back.segments.findIndex((s) => s.to === q) + 1;
  pair('sideSeam', 'back', edge(back, backSide, locate(bh)), 'forepart', edge(forepart, frontSide));
  if (!raglan) pair('shoulderSeam', 'back', edge(back, 1, 2), 'forepart', edge(forepart, frontNeck, frontStart));
  const frontScye = edge(forepart, frontStart, frontSide - step);
  const backScye = edge(back, rearStart, backSide - step);
  const top = 'topsleeve',
    under = 'undersleeve';
  const armhole = (bodyRuns: PieceRun[], cap: PieceRun[]) => {
    for (const { onto, moving } of h.sewRound(bodyRuns, cap))
      pair('armhole', onto.piece, onto.run, moving.piece, moving.run);
  };
  const fit = arm === 34 ? measureSetIn(frontScye, backScye) : undefined;
  const sleeves = sleeve(arm, { ...sleeveExample(arm), chest: m.chest, ...(fit && { scye: fit.scye }) }, fit);
  const fitted = fit ? setInSleeves(h, sleeves, fit, seams) : undefined;
  if (fit) {
    // Keep P as a vertex between the two lower front runs.
    paths.forepart = { start: forepart.start, segments: [
      ...forepart.segments.slice(0, frontStart), ...fit.upperFront.segments,
      ...fit.lowerFront.segments, ...forepart.segments.slice(frontSide - step),
    ] };
  } else if (arm === 39 || arm === 41) {
    // The dressing code wraps two halves between the two long seams.
    // Split the pivot on its centre line purely for the mesh and sew that
    // line back together. The seam from notch to neck is the real dart.
    let f: Path, b: Path;
    if (arm === 41) {
      const full = sleeves.outline('pivot sleeve');
      const wrist = vertex(full, 9);
      f = { start: full.start, segments: [...edge(full, 0, 3).segments, line(wrist), ...edge(full, 9).segments] };
      b = {
        start: vertex(full, 6),
        segments: [...edge(full, 6, 3).segments, line(wrist), ...edge(full, 9, 6).segments],
      };
    } else {
      f = sleeves.outline('front sleeve');
      b = sleeves.outline('back sleeve');
    }
    paths[top] = f;
    paths[under] = b;
    const cuff = arm === 41 ? 4 : 5;
    pair('forearmSeam', top, edge(f, cuff + 2, cuff + 1), under, edge(b, cuff + 2, cuff + 1));
    pair('hindarmSeam', top, edge(f, 2, cuff), under, edge(b, 2, cuff));
    const crown = (p: Path) => ({
      start: vertex(p, 1),
      segments: [...edge(p, 1, 0).segments, ...edge(p, cuff + 3, cuff + 2).segments],
    });
    pair('armhole', 'forepart', frontScye, top, crown(f));
    pair('armhole', 'back', backScye, under, crown(b));
  } else {
    const lower = sleeves.outline(under);
    paths[under] = lower;
    // Pre-join the split top along A–B. Both jaws carry an overlap,
    // so share the crown endpoint and discard their internal turnings.
    const front = sleeves.outline('front topsleeve'),
      rear = sleeves.outline('back topsleeve');
    const crown = lerp(vertex(front, 5), rear.start, 0.5);
    const hind = edge(rear, 3);
    const joined = [...hind.segments.slice(0, -1), { ...hind.segments.at(-1)!, to: crown }];
    const upper: Path = {
      start: front.start,
      segments: [...edge(front, 0, 2).segments, line(hind.start), ...joined, ...edge(front, 5).segments],
    };
    paths[top] = upper;
    pair('forearmSeam', top, edge(upper, 0, 2), under, edge(lower, 0, 2));
    pair('hindarmSeam', top, edge(upper, 5, 3), under, edge(lower, 5, 3));
    const underside = span(under, edge(lower, 5));
    if (arm === 38) {
      // Rear horn 6–7–8, shoulder cut 8–9–10, front horn 10–11–12.
      // The sewing plan closes the two lips of 8–9–10 as a dart.
      armhole(
        [span('forepart', frontScye), span('back', reverse(backScye))],
        [span(top, edge(upper, 11)), span(under, reverse(underside.run)), span(top, edge(upper, 5, 7))],
      );
    } else {
      armhole(
        [span('back', backScye), span('forepart', reverse(frontScye))],
        [span(top, edge(upper, 6, 5)), underside, span(top, edge(upper, upper.segments.length, 6))],
      );
    }
  }
  // Diagram 58, p.126. Use the cut neck walk in place of a second
  // allowance. The fall and stand depths are taken from A/B and D.
  // Collar spring and point angle remain estimates. Include both sleeve
  // horns between neck and gorge on the raglan versions.
  const neck = [span('back', edge(back, 0, 1))];
  if (arm === 38) neck.push(span(top, edge(paths[top]!, 7, 8)), span(top, edge(paths[top]!, 10, 11)));
  if (arm === 39 || arm === 41) neck.push(span(under, edge(paths[under]!, 1, 2)), span(top, edge(paths[top]!, 2, 1)));
  neck.push(span('forepart', edge(forepart, frontNeck, frontNeck - 1)));
  const peaked = id === 32 || id === 42 || id === 43 || id === 44;
  let rollEnd = shift(cut.neck, 1.25, 0);
  const makeCollar = () => {
    if (id === 33 || peaked) {
      // Split the hollow at the roll line 48–44. The fall continues
      // down the last part of the hollow and along 51–47–50.
      const hollow = neck[1]!.run;
      const split = h.lengthTo(hollow, h.crossing(hollow, rollEnd, cut.frontBreak));
      const stand = h.head(hollow, split);
      const tail = h.tail(hollow, split);
      rollEnd = tail.start;
      // Guards and corpulent coats continue one stretch beyond the throat.
      const notch = frontNeck - (id === 33 ? 3 : id === 43 || id === 44 ? 2 : 1);
      const gorge = { start: rollEnd, segments: [
        ...tail.segments, ...edge(forepart, frontNeck - 1, notch).segments,
      ] };
      const front = paths.forepart!;
      paths.forepart = { start: front.start, segments: [
        ...front.segments.slice(0, frontNeck - 1), ...reverse(tail).segments,
        ...reverse(stand).segments, ...front.segments.slice(frontNeck),
      ] };
      const shoulder = edgeLength(neck[0]!.run);
      if (peaked) {
        const turned = turnedCoatCollar(shoulder, shoulder + edgeLength(stand),
          id === 42 ? 5 : 3.25, edgeLength(gorge), 'plain', { gorge, point: cut.lapel!, stand: id === 42 ? 1.5 : 1.25 });
        paths.collar = turned.path;
        pair('collar', 'collar', turned.back, 'back', neck[0]!.run);
        pair('collar', 'collar', turned.front, 'forepart', stand);
        pair('gorge', 'collar', reverse(turned.gorge), 'forepart', reverse(gorge));
        return h.pressed('collar', turned.roll);
      }
      const turned = turnedCoatCollar(shoulder, shoulder + edgeLength(stand), 3.25, edgeLength(gorge), {
        peak: cut.lapel!, notch: vertex(forepart, frontNeck - 3), gorgeFrom: vertex(forepart, frontNeck - 2),
      });
      // Continue past 50 along the rising lapel, leaving the peak free.
      const peak = edge(forepart, frontNeck - 3, frontNeck - 4);
      const sewn = 1.875;
      const lapelEnd = h.head(peak, sewn);
      const collarEnd = h.head(turned.peakEnd!, sewn);
      const rim = paths.forepart;
      paths.forepart = { start: rim.start, segments: [
        ...rim.segments.slice(0, frontNeck - 4), ...reverse(h.tail(peak, sewn)).segments,
        ...reverse(lapelEnd).segments, ...rim.segments.slice(frontNeck - 3),
      ] };
      const corner = turned.path.segments.findIndex(s => s.to === turned.peakEnd!.start) + 1;
      paths.collar = { start: turned.path.start, segments: [
        ...turned.path.segments.slice(0, corner), ...collarEnd.segments,
        ...h.tail(turned.peakEnd!, sewn).segments, ...turned.path.segments.slice(corner + 1),
      ] };
      pair('collar', 'collar', turned.back, 'back', neck[0]!.run);
      pair('collar', 'collar', turned.front, 'forepart', stand);
      pair('gorge', 'collar', reverse(turned.gorge), 'forepart', reverse(gorge));
      pair('gorge', 'collar', reverse(collarEnd), 'forepart', reverse(lapelEnd));
      return h.pressed('collar', turned.roll);
    }
    const stand = 1.25, fall = 2;
    const centre = { x: 0, y: 0 };
    const ridge = shift(centre, 0, stand),
      outer = shift(ridge, 0.25, fall);
    let mark = centre;
    const collar: Segment[] = [];
    for (const run of neck) {
      const length = edgeLength(run.run);
      const next = shift(mark, length, 0);
      collar.push(line(next));
      pair('collar', 'collar', { start: mark, segments: [line(next)] }, run.piece, run.run);
      mark = next;
    }
    const peak = shift(mark, 0.5, fall);
    collar.push(
      line(peak),
      { kind: 'cubic', c1: shift(peak, -2, stand * 0.75), c2: shift(outer, 3, 0), to: outer },
      line(ridge),
      line(centre),
    );
    paths.collar = { start: centre, segments: collar };
    return h.pressed('collar', [ridge, shift(mark, 0, raglan ? stand : 0)]);
  };
  const roll = makeCollar();
  const count = paths.collar!.segments.length;
  const buttons = d.buttons;
  const db = id === 32 || id === 33 || id === 42 || id === 43;
  const eyes = buttons.map((q) => ({ x: 2 * centreFront - q.x, y: q.y }));
  const base = garmentSewingPlan({ ...paperRings(paths), ...fitted?.rings }, {
    seams,
    mirrors: [
      { join: 'centreBackSeam', edge: span('back', reverse(edge(back, locate(vent)))) },
      { join: 'centreBackSeam', edge: span('collar', edge(paths.collar!, count, count - (id === 33 || peaked ? 1 : 2))) },
    ],
    ties: db ? [] : [{ piece: 'forepart', at: buttons.slice(0, 2) }],
  });
  const opened = openVent({ ...base, mirrorGrid: true }, 'centre', 0, 1.5, { back: cb, front: cb });
  const tie = (a: Point, b: Point) =>
    [
      { x: a.x, y: -a.y },
      { x: -b.x, y: -b.y },
    ] as const;
  const plan = db
    ? {
        ...opened,
        ties: [
          {
            join: 'fastening' as const,
            a: 'forepart',
            b: 'forepart mirrored',
            at: [tie(eyes[1]!, buttons[1]!), tie(buttons[1]!, eyes[1]!), tie(eyes[2]!, buttons[2]!)],
          },
        ],
      }
    : opened;
  const buttonMarks = db
    ? [...buttons, ...eyes.map((q, i) => id === 33 && i === 0 ? { ...buttons[0]!, mirrored: true } : { ...q, buttonhole: true })]
    : h.singleBreasted(buttons, 2);
  const crease = [cut.frontBreak, rollEnd] as const;
  return {
    plan: peaked ? { ...plan, peakedLapel: true, collarOverShoulders: true } : plan,
    ...(fitted && { sleeveMatch: fitted.sleeveMatch }),
    waist,
    buttonMarks,
    ...(cut.lapel && { facing: { piece: 'forepart', point: cut.lapel, chest } }),
    canvas: h.mtocCanvas(plan, waist, chest, raglan ? undefined : crease),
    folds: { ...roll, ...(!raglan && h.pressed('forepart', crease)) },
  };
}

export function cpgOvercoatPlans(h: SewingHelpers): Record<string, DrapeEntry> {
  const entries: Record<string, DrapeEntry> = {};
  const matches: readonly [Body, Sleeve][] = [
    [32, 34],
    [33, 34],
    [35, 36],
    [37, 38],
    [37, 39],
    [40, 41],
    [42, 34],
    [43, 34],
    [44, 34],
  ];
  function entry(key: number, id: Body, arm: Sleeve) {
    const module = CPG_OVERCOATS.find((m) => m.source.at.startsWith('Diagram ' + key + ','))!;
    entries[module.key] = {
      frontButtonDiameter: OVERCOAT_BUTTON_DIAMETER,
      family: 'torso',
      figures: [],
      form: () => (id === 44 ? 'corpulent' : 'plain'),
      build: () => sew(h, id, arm),
      drafted: () =>
        'CPG 17th · example measures · overcoat ' +
        id +
        ' and sleeve ' +
        arm +
        (arm === 34 ? ' · set-in sleeve walked on the coat scye, finished wrist' : ' · temporary basting on cut edges') +
        ' · estimated pitch and collar from Diagram 58' +
        (id === 42 ? ' · separate belt omitted' : ''),
    };
  }
  for (const [id, arm] of matches) {
    if (arm !== 39) entry(id, id, arm);
    if (id === 33 || arm !== 34) entry(arm, id, arm);
  }
  return entries;
}
