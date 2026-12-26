import { directedSlice as edge, runVertex as vertex, pieceRunWithin } from './pieceRuns';
import { MARSH_NOTCH } from '../draft/cpg/jackets/sbCollar';
import { openPeakTip } from './peakCollar';
import { cpgPeakEnd, FREE_TIP } from '../draft/peakMouth';
import { draftLandmarks } from './customFigure';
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
import { carrySeams, ENGLISH_SEAM } from '../draft/englishSeams';
import { flipPoint } from '../draft/pieces';
import type { AllowedRing } from '../draft/allowances';
import { fitStepCollar, paperRings, readSeams, stitchRuns } from './cpgJackets';
import { garmentSewingPlan } from '../draft/sewingPlan';
import { setInSleeves, sewnFit } from './cpgSetIn';
import { measureSetIn } from '../draft/cpg/overcoats/setIn';

type Edges = Record<string, Path>;
const line = (to: Point): Segment => ({ kind: 'line', to });
// The runs follow the cut edge, one seam outside the stitching line.
const span = pieceRunWithin(0.3 + ENGLISH_SEAM);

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
  let fit = arm === 34 ? measureSetIn(frontScye, backScye) : undefined;
  if (fit) {
    // Keep P as a vertex between the two lower front runs.
    paths.forepart = { start: forepart.start, segments: [
      ...forepart.segments.slice(0, frontStart), ...fit.upperFront.segments,
      ...fit.lowerFront.segments, ...forepart.segments.slice(frontSide - step),
    ] };
  }
  const coat = id === 44 ? { back: d.rings.back!, forepart: d.rings.forepart! } : undefined;
  const sewn = coat && stitchRuns(coat);
  const run = sewn ?? stitchRuns(readSeams(paperRings(paths), d.rings));
  const added = paths.forepart!.segments.length - forepart.segments.length;
  const sewnFront = run('forepart', frontStart, frontSide - step + (sewn ? 0 : added)), sewnBack = run('back', rearStart, backSide - step);
  if (fit) fit = sewnFit(fit, sewnFront, sewnBack);
  const sleeves = sleeve(arm, { ...sleeveExample(arm), chest: m.chest, ...(fit && { scye: fit.scye }), ...(arm === 36 && { scye: edgeLength(sewnFront) + edgeLength(sewnBack) }) }, fit);
  // The two halves of a sleeve may be sewn up from more drafted pieces, or cut from one.
  const sleeveSeams = (rings: Record<string, AllowedRing>) => {
    for (const half of [top, under]) if (rings[half]) rings[half] = carrySeams(rings[half], ...Object.values(sleeves.rings));
    return rings;
  };
  let fitted = fit ? setInSleeves(h, sleeves, fit, seams) : undefined;
  if (arm === 39 || arm === 41) {
    // The dressing code wraps two halves between the two long seams.
    // Split the pivot on its centre line purely for the mesh and sew that
    // line back together. The seam from notch to neck is the real dart.
    let f: Path, b: Path;
    if (arm === 41) {
      const full = sleeves.outline('pivot sleeve');
      const wrist = vertex(full, 10); // point 10 between the two shaped cuff runs
      f = { start: full.start, segments: [...edge(full, 0, 3).segments, line(wrist), ...edge(full, 10).segments] };
      b = {
        start: vertex(full, 6),
        segments: [...edge(full, 6, 3).segments, line(wrist), ...edge(full, 10, 6).segments],
      };
    } else {
      f = sleeves.outline('front sleeve');
      b = sleeves.outline('back sleeve');
    }
    paths[top] = f;
    paths[under] = b;
    const cuff = arm === 41 ? 4 : 5;
    // The forearm half of 41 includes 13 and 19, the back half only 18.
    const seamEnd = (p: Path) => p.segments.length - 1;
    pair('forearmSeam', top, edge(f, seamEnd(f), seamEnd(f) - 1), under, edge(b, seamEnd(b), seamEnd(b) - 1));
    pair('hindarmSeam', top, edge(f, 2, cuff), under, edge(b, 2, cuff));
    const crown = (p: Path) => ({
      start: vertex(p, 1),
      segments: [...edge(p, 1, 0).segments, ...edge(p, p.segments.length, seamEnd(p)).segments],
    });
    pair('armhole', 'forepart', frontScye, top, crown(f));
    pair('armhole', 'back', backScye, under, crown(b));
  } else if (!fit) {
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
    if (arm === 38) {
      pair('forearmSeam', top, edge(upper, 0, 2), under, edge(lower, 0, 2));
      pair('hindarmSeam', top, edge(upper, 5, 3), under, edge(lower, 5, 3));
      const underside = span(under, edge(lower, 5));
      // Rear horn 6–7–8, shoulder cut 8–9–10, front horn 10–11–12.
      // The sewing plan closes the two lips of 8–9–10 as a dart.
      armhole(
        [span('forepart', frontScye), span('back', reverse(backScye))],
        [span(top, edge(upper, 11)), span(under, reverse(underside.run)), span(top, edge(upper, 5, 7))],
      );
    } else {
      // Diagram 36 shares the set-in seam allowances. Keep P and R
      // fixed so the crown fullness cannot migrate into the underscye.
      const pitch = (path: Path, mark: string) => {
        const at = h.lengthTo(path, d.points.find(q => q.id === mark)!.at);
        return [h.head(path, at), h.tail(path, at)] as const;
      };
      const [upperFront, lowerFront] = pitch(frontScye, 'P');
      const [upperBack, lowerBack] = pitch(backScye, 'R');
      paths.forepart = { start: forepart.start, segments: [
        ...forepart.segments.slice(0, frontStart), ...upperFront.segments,
        ...lowerFront.segments, ...forepart.segments.slice(frontSide),
      ] };
      paths.back = { start: back.start, segments: [
        ...back.segments.slice(0, rearStart), ...upperBack.segments,
        ...lowerBack.segments, ...back.segments.slice(backSide),
      ] };
      fitted = setInSleeves(h, { outline: name => paths[name]!, rings: sleeveSeams(paperRings({ [top]: upper, [under]: lower })) },
        { upperFront, lowerFront, upperBack, lowerBack }, seams);
    }
  }
  // Diagram 58, p.126. Use the cut neck walk in place of a second
  // allowance. The fall and stand depths are taken from A/B and D.
  // Collar spring and point angle remain estimates. Include both sleeve
  // horns between neck and gorge on the raglan versions.
  const neck = [span('back', edge(back, 0, 1))];
  if (raglan) {
    // Walk the inset neckline. Each sleeve horn loses its scye
    // allowance before the collar is attached.
    const stitch = stitchRuns(sleeveSeams(readSeams(paperRings(paths), d.rings)));
    neck[0] = span('back', stitch('back', 0, 1));
    if (arm === 38) neck.push(span(top, stitch(top, 7, 8)), span(top, stitch(top, 10, 11)));
    else neck.push(span(under, stitch(under, 1, 2)), span(top, reverse(stitch(top, 1, 2))));
    neck.push(span('forepart', reverse(stitch('forepart', frontNeck - 1, frontNeck))));
  } else neck.push(span('forepart', edge(forepart, frontNeck, frontNeck - 1)));
  if (sewn) {
    neck[0] = span('back', sewn('back', 0, 1));
    neck[1] = span('forepart', reverse(sewn('forepart', 6, 7)));
  }
  const peaked = id === 32 || id === 42 || id === 43 || id === 44;
  let rollEnd = shift(cut.neck, 1.25, 0);
  const makeCollar = () => {
    if (!raglan) {
      // Split the hollow where the lapel rolls. On 35 continue
      // past 34 to the template notch. On 33 continue along 51–47–50.
      const hollow = neck[1]!.run;
      const cross = h.crossing(hollow, rollEnd, cut.frontBreak);
      // Share one actual neckline stitch between the fall and stand.
      const distance = (q: Point) => Math.hypot(q.x - cross.x, q.y - cross.y);
      const match = sewn ? hollow.segments.reduce((a, b) => distance(a.to) < distance(b.to) ? a : b).to : cross;
      const split = h.lengthTo(hollow, match);
      const stand = h.head(hollow, split);
      const tail = h.tail(hollow, split);
      rollEnd = tail.start;
      // Guards and corpulent coats continue one stretch beyond the throat.
      const notch = frontNeck - (id === 33 ? 3 : id === 43 || id === 44 ? 2 : 1);
      const gorge = { start: rollEnd, segments: [
        ...tail.segments, ...(sewn ? reverse(sewn('forepart', 5, 6)) : edge(forepart, frontNeck - 1, notch)).segments,
      ] };
      const front = paths.forepart!;
      paths.forepart = { start: front.start, segments: [
        ...front.segments.slice(0, frontNeck - 1), ...reverse(tail).segments,
        ...reverse(stand).segments, ...front.segments.slice(frontNeck),
      ] };
      if (id === 35) {
        const topEdge = edge(forepart, frontNeck - 2, frontNeck - 1);
        const rim = paths.forepart!;
        paths.forepart = { start: rim.start, segments: [
          ...rim.segments.slice(0, frontNeck - 2), ...h.head(topEdge, MARSH_NOTCH).segments,
          ...h.tail(topEdge, MARSH_NOTCH).segments, ...rim.segments.slice(frontNeck - 1),
        ] };
        const stitch = stitchRuns(readSeams(paperRings(paths), d.rings));
        const backRun = stitch('back', 0, 1), frontRun = reverse(stitch('forepart', frontNeck + 1, frontNeck + 2));
        const outer = stitch('forepart', frontNeck - 1, frontNeck + 1);
        const to34 = edgeLength(stitch('forepart', frontNeck - 1, frontNeck));
        const collar = fitStepCollar(h, cut.neck, cut.frontBreak, rollEnd, backRun, frontRun, outer, to34);
        paths.collar = collar.path;
        pair('collar', 'collar', collar.back, 'back', backRun);
        pair('collar', 'collar', collar.front, 'forepart', frontRun);
        pair('gorge', 'collar', collar.gorge, 'forepart', outer);
        return h.pressed('collar', collar.roll);
      }
      const shoulder = edgeLength(neck[0]!.run);
      if (id !== 33) {
        const turned = turnedCoatCollar(shoulder, shoulder + edgeLength(stand),
          id === 42 ? 5 : 3.25, edgeLength(gorge), 'plain',
          { gorge, point: cut.lapel!, stand: id === 42 ? 1.5 : 1.25 });
        paths.collar = turned.path;
        pair('collar', 'collar', turned.back, 'back', neck[0]!.run);
        pair('collar', 'collar', turned.front, 'forepart', stand);
        pair('gorge', 'collar', reverse(turned.gorge), 'forepart', reverse(gorge));
        return h.pressed('collar', turned.roll);
      }
      // Walk the curved Chesterfield peak to the same mouth mark.
      const peak = edge(forepart, frontNeck - 3, frontNeck - 4);
      const sewnLength = cpgPeakEnd(edgeLength(peak)) - FREE_TIP;
      const turned = turnedCoatCollar(shoulder, shoulder + edgeLength(stand), 3.25, edgeLength(gorge), 'plain',
        { gorge, point: cut.lapel!, sewnLength });
      const lapelEnd = h.head(peak, sewnLength);
      const collarEnd = h.head(turned.peakEnd!, sewnLength);
      const rim = paths.forepart;
      paths.forepart = { start: rim.start, segments: [
        ...rim.segments.slice(0, frontNeck - 4), ...reverse(h.tail(peak, sewnLength)).segments,
        ...reverse(lapelEnd).segments, ...rim.segments.slice(frontNeck - 3),
      ] };
      const corner = turned.path.segments.findIndex(s => s.to === turned.peakEnd!.start) + 1;
      paths.collar = { start: turned.path.start, segments: [
        ...turned.path.segments.slice(0, corner), ...collarEnd.segments,
        ...openPeakTip(h.tail(turned.peakEnd!, sewnLength)).segments, ...turned.path.segments.slice(corner + 1),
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
    // The closed raglan roll stays at stand height to the front.
    // Measure its fall from the roll, as at centre back.
    const peak = shift(mark, 0.5, stand + fall);
    collar.push(
      line(shift(mark, 0, stand)), line(peak),
      { kind: 'cubic', c1: shift(peak, -2, 0), c2: shift(outer, 3, 0), to: outer },
      line(ridge),
      line(centre),
    );
    paths.collar = { start: centre, segments: collar };
    return h.pressed('collar', [ridge, shift(mark, 0, stand)]);
  };
  const roll = makeCollar();
  const count = paths.collar!.segments.length;
  const buttons = d.buttons;
  const db = id === 32 || id === 33 || id === 42 || id === 43;
  const eyes = buttons.map((q) => ({ x: 2 * centreFront - q.x, y: q.y }));
  const rings = coat ? { ...paperRings(paths), ...coat } : sleeveSeams(readSeams(paperRings(paths), d.rings));
  if (cut.hemWedge) {
    const { mouthA, mouthB, tip } = cut.hemWedge;
    const hem = edge(forepart, 0, 1);
    const before = h.head(hem, h.lengthTo(hem, mouthA)), after = h.tail(hem, h.lengthTo(hem, mouthB));
    const rim = rings.forepart!, by = rim.stretches[0]!.by;
    rings.forepart = { ...rim, stretches: [
      { by, segments: h.mapPath(before, flipPoint).segments },
      { by: 0, dart: 'wedge', segments: [line(flipPoint(tip)), line(flipPoint(after.start))] },
      { by, segments: h.mapPath(after, flipPoint).segments },
      ...rim.stretches.slice(1),
    ] };
  }
  for (const dart of cut.waistDarts) {
    if (sewn) dart.tipUp = h.crossing(sewn('forepart', 8, 11), dart.tipUp, dart.tipDown);
    const { piece } = dart;
    const hem = piece === 'back' ? locate(bh) : 0;
    rings[piece] = h.forepartWithDartList(rings[piece]!, [dart], vertex(paths[piece]!, hem), hem);
  }
  const fastened = id === 37 ? buttons.length : 2;
  const base = garmentSewingPlan({ ...rings, ...fitted?.rings }, {
    seams,
    mirrors: [
      { join: 'centreBackSeam', edge: span('back', reverse(edge(back, locate(vent)))) },
      { join: 'centreBackSeam', edge: span('collar', edge(paths.collar!, count, count - (raglan || id === 35 ? 2 : 1))) },
    ],
    ties: db ? [] : [{ piece: 'forepart', at: buttons.slice(0, fastened) }],
  });
  const joined = sewn ? h.joinDartToScye(base, cut.waistDarts[0]!.tipUp) : base;
  const foot = sewn ? sewn('back', 9, 10).start : cb;
  const opened = openVent({ ...joined, mirrorGrid: true }, 'centre', 0, 1.5, { back: foot, front: foot });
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
    : h.singleBreasted(buttons, fastened);
  const crease = [cut.frontBreak, rollEnd] as const;
  return {
    plan: peaked ? { ...plan, peakedLapel: true } : plan,
    ...(fitted && { sleeveMatch: fitted.sleeveMatch }),
    waist,
    buttonMarks,
    ...(cut.hipPocket.length > 0 && { pockets: {
      style: cut.patchFlap ? 'patch' as const : cut.breast ? 'flap' as const : 'welts' as const,
      hip: cut.hipPocket,
      ...(cut.patchFlap && { patchFlap: cut.patchFlap }),
      ...(cut.breast && { breast: cut.breast }),
      ...(cut.belt && cut.buckle && { belt: cut.belt, buckle: cut.buckle }),
    } }),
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
      form: () => (id === 44 ? 'corpulentMorning' : 'plain'),
      ...(id === 44 && { landmarks: () => draftLandmarks('corpulentMorning') }),
      build: () => sew(h, id, arm),
      drafted: () =>
        'CPG 17th · example measures · overcoat ' +
        id +
        ' and sleeve ' +
        arm +
        (arm === 34 ? ' · set-in sleeve walked on the coat scye, finished wrist' : ' · temporary basting on cut edges') +
        ' · estimated pitch and collar from Diagram 58' +
        (id === 42 ? ' · surface belt with estimated buckle' : ''),
    };
  }
  for (const [id, arm] of matches) {
    if (arm !== 39) entry(id, id, arm);
    if (id === 33 || arm !== 34) entry(arm, id, arm);
  }
  return entries;
}
