import { fitStepCollar, paperRings, stitchRuns } from './cpgJackets';
import { MARSH_NOTCH } from '../draft/cpg/jackets/sbCollar';
import { fittedStandCollar } from '../draft/mtoc2/standCollar';
// Example cuts with temporary braces and approximate sleeve pitch.
// These use the same construction as the before/after fitting photographs.
import { draftFcSleeve } from '../draft/firstCourse/sleeve';
import { BREAST_WELT_HEIGHT, flapRun } from '../draft/pockets';
import { FC_JACKET_EXAMPLE_MEASURES, JACKET_SEAM_ALLOWANCE } from '../draft/jacketMeasures';
import { VENT_WIDTH } from '../draft/mtoc/overcoatAnnotations';
import { openVent } from './vents';
import { draftFigure } from './customFigure';
import type { Canvas, DrapeEntry, SewingHelpers } from './garments';
import type { Entry } from '../draft/trouserCatalog';
import type { BuiltCoat } from '../draft/coatCatalog';
import type { AllowedRing } from '../draft/allowances';
import type { GarmentJoins, PieceRun, SewingPlan, SewnJoin } from '../draft/sewingPlan';
import type { Point, Path, Segment } from '../geom/types';
import { ENTRIES as coats } from '../draft/coatCatalog';
import { ENTRIES as trousers } from '../draft/trouserCatalog';
import { draftVincentWaistcoatPieces } from '../draft/vincent/waistcoatPieces';
import { FRONT_DART_TOP_ABOVE_32 } from '../draft/firstCourse/singleBreastedWaistcoat';
import { draftFcWaistcoatPieces } from '../draft/firstCourse/waistcoatPieces';
import { eveningBodyDarts, eveningSkirtDart, EVENING_DRESS_COAT_EXAMPLE_MEASURES } from '../draft/mtoc/eveningDressCoat';
import { MORNING_COAT_EXAMPLE_MEASURES, frontButton as morningButton, type MorningPoints } from '../draft/mtoc/morningCoat';
import { patrolBodyDarts, patrolNeckDart, patrolPockets } from '../draft/mtoc2/no1DressJacketAnnotations';
import { frontButtons as patrolButtons } from '../draft/mtoc2/no1DressJacket';
import { frontDart as fcFront, underArmDart as fcUnder, frontButtons as fcButtons, pocketMouth as fcMouth, FC_POCKET_FLAP } from '../draft/firstCourse/loungeJacket';
import { underarmCut, frontButtons as vincentButtons, pocketMouth as vincentMouth, weltMouth, VINCENT_POCKET_FLAP, WELT_DEPTH } from '../draft/vincent/loungeJacket';
import { frontButtons as srjmButtons } from '../draft/srjm/jacket';
import { draftSrjmJacketPieces } from '../draft/srjm/jacketPieces';
import { draftSrjmSleevePieces } from '../draft/srjm/sleevePieces';
import { draftVincentSleevePieces } from '../draft/vincent/sleevePieces';
import { frontButtons as panelButtons } from '../draft/mtoc2/panelJacket';
import { draftPanelJacketPieces } from '../draft/mtoc2/panelJacketPieces';
import { draftNo1DressSleeve } from '../draft/mtoc2/no1DressSleeve';
import { NO1_DRESS_EXAMPLE_MEASURES } from '../draft/mtoc2/uniformMeasures';
import { draftLadiesSleevePieces } from '../draft/mtoc2/sleevePieces';
import { garmentSewingPlan, trouserSewingPlan, unmirrored } from '../draft/sewingPlan';
import { flattenCubic } from '../geom/bezier';
import { lineRun, reverseRun as rev } from '../geom/path';
import { add, lerp, rotate, sub, scale } from '../geom/vec';
import { edgeLength, runPointAtLength } from '../geom/arclen';
import { insidePolygon } from '../geom/triangulate';
import { flipPoint, flipRing } from '../draft/pieces';
import { sewnCrease } from './sewnCrease';

// MTOC Diagram 23 A and D applied to Diagram 27. The waist seam and
// sidebody seam already cut the forepart to shape. Clip the main canvas
// to that cloth, including the peak, without a lounge coat's lower strip.
function morningCanvas(p: MorningPoints, plan: SewingPlan): Canvas {
  const back = p['17'].x - 1, front = Math.max(p.LB.x, p.LP.x, p['42'].x) + 1;
  const top = p['23'].y + 1, bottom = p['37'].y - 1;
  const forepart = plan.panels.find(panel => panel.label === 'forepart')!;
  const drawn = sewnCrease([p['42'], p.C].map(flipPoint), forepart).map(flipPoint);
  const near = drawn.at(-2)!, neck = drawn.at(-1)!;
  const roll = (y: number) => lerp(drawn[0]!, drawn[1]!, (y - drawn[0]!.y) / (drawn[1]!.y - drawn[0]!.y));
  // Section D's hair canvas E sweeps from the scye to the bridle.
  // Estimate the depth at about 2 inches below chest, rounding back
  // tangent to the roll so the extra layer stays out of the lapel.
  const chest = p['1'].y;
  const sweep = flattenCubic({
    p0: p['26'], c1: { x: p['26'].x + 1, y: chest - 3 },
    c2: roll(chest - 3), p3: roll(chest),
  }, 0.03);
  // Continue across the whole forepart waist. In the one-piece skirt
  // take the rear edge from that seam junction to the foot of the tail
  // at 36, leaving the cloth under the sidebody free to swing.
  const skirt = plan.panels.find(panel => panel.label === 'skirt')!;
  const waist = plan.seams.find(s => s.join === 'waistSeam' && s.a === 'forepart' && s.b === 'skirt')!;
  const junction = skirt.points[waist.pairs[0]![1]]!;
  const start = { x: junction.x, y: -junction.y };
  const foot = p['36'];
  const rear = (y: number) => lerp(start, foot, (y - start.y) / (foot.y - start.y));
  const high = p['3'].y + 2, low = foot.y - 1;
  return {
    piece: 'forepart',
    sidePanel: {
      piece: 'skirt', chest: [],
      main: [rear(high), rear(low), { x: front, y: low }, { x: front, y: high }],
    },
    main: [{ x: back, y: bottom }, { x: front, y: bottom }, { x: front, y: top }, { x: back, y: top }],
    chest: [{ x: back, y: p['26'].y }, p['26'], ...sweep, ...drawn.slice(1, -1), lerp(near, neck, (top - near.y) / (neck.y - near.y)), { x: back, y: top }],
  };
}

// Adapt the lounge canvas to Diagram 39. The panel seam divides the full
// length front from the waist-length side. Cut the shield with the bust
// dart closed, then open it back out so the curved edge matches across
// the seam. Shoulder to two-thirds down the scye follows ASG's "Jacket
// Tailoring: The Chest Shield". The curvature is a fitting estimate.
function panelCanvas({ points: p, edges }: ReturnType<typeof draftPanelJacketPieces>): Canvas {
  const bust = p['19'], neck = p['17'], scye = edges['front scye']!;
  const angle = (q: Point) => Math.atan2(q.y - bust.y, q.x - bust.x);
  const dart = angle(p['22']) - angle(p['18']);
  const pivot = (q: Point, radians: number) => add(bust, rotate(sub(q, bust), radians));
  const start = runPointAtLength(scye.start, scye.segments, edgeLength(scye) * 2 / 3);
  const end = pivot(neck, dart);
  const control = { x: end.x, y: start.y };
  const shield = Array.from({ length: 13 }, (_, i) => {
    const t = i / 12;
    return lerp(lerp(start, control, t), lerp(control, end, t), t);
  });
  // Extend past the cut edges. The actual cloth clips each polygon.
  const left = p['24'].x - 1, right = p.LP.x + 1, top = neck.y + 2;
  shield.push({ x: end.x, y: top }, { x: left, y: top }, { x: left, y: start.y });
  const main = (y: number) => [{ x: left, y }, { x: right, y }, { x: right, y: top }, { x: left, y: top }];
  return {
    piece: 'front panel', main: main(p.FH.y - 1), chest: shield.map(q => pivot(q, -dart)),
    sidePanel: { piece: 'side panel', main: main(p.X.y), chest: shield },
  };
}

function legs(t: Entry, pressedTurnUp: SewingHelpers['pressedTurnUp']) {
  const { rings, points: p, seams: s } = t.build(t.example),
    j = t.joins;
  const corpulent = t.key.endsWith('-corpulent-trousers');
  const pressed = corpulent ? pressedTurnUp(rings) : undefined;
  const plan = trouserSewingPlan(pressed?.rings ?? rings, {
    inseam: j.inseamEdges(p, s),
    sideSeam: j.sideSeamEdges(p, s),
    flySeam: j.flySeamEdge(p, s),
    seatSeam: j.seatSeamEdge(p, s),
  });
  // The extra rise over the abdomen belongs above the waist (point 2).
  const waist = corpulent ? p['2']!.y : -Math.min(...plan.panels[0]!.points.map(q => q.y)) - 1;
  const ties = [...plan.ties];
  // Put temporary braces inside the upper edge on each half.
  for (const panel of plan.panels.slice(0, 2)) {
    const y = -waist,
      xs = panel.points.filter((q) => Math.abs(q.y - y) < 0.5).map((q) => q.x);
    const at = [0.3, 0.7]
      .map((f) => ({ x: Math.min(...xs) * (1 - f) + Math.max(...xs) * f, y }))
      .filter((q) => insidePolygon(panel.points, q))
      .map((q) => [q, { x: -q.x, y }] as const);
    if (!at.length) throw Error('No support on ' + panel.label);
    ties.push({ join: 'braces' as const, a: panel.label, b: panel.label + ' mirrored', at });
  }
  return { plan: { ...plan, ties }, waist, ...(pressed && { turnUp: pressed.turnUp }) };
}
export function provisionalEntries(
  { cutGorgeDart, forepartWithDartList, dartAtScye, joinDartToScye, d24Sleeve, mtocCanvas, pressedTurnUp, lengthTo, facingCut, singleBreasted, stepCollarPlan, pressed, crossing, sewRound, mapRing, mapPath, head, tail }: SewingHelpers,
) {
  const extra: Record<string, DrapeEntry> = {};
  function addEntry(key: string, family: DrapeEntry['family'], build: DrapeEntry['build']) {
    const chart = key === 'mtoc2-sb-panel-jacket' ? 'women'
      : key.endsWith('-corpulent-trousers') ? 'corpulent' : undefined;
    extra[key] = {
      family,
      build,
      form: () => chart ?? 'plain',
      ...(chart && { landmarks: () => {
        const { tapes, marks } = draftFigure(chart);
        return { tapes, marks };
      } }),
      figures: [],
      drafted: () => ({
        'first-course-lounge-jacket': 'First Course · example measures · standard sleeve, dropped pitch (pp. 91–93), MTOC step collar',
        'vincent-lounge-jacket': 'Vincent · example measures · book sleeve and pitches, MTOC step collar',
        'first-course-single-breasted-waistcoat': 'First Course · example measures · estimated six-button row anchored at 27',
        'mtoc2-no1-dress-jacket': 'No. 1 Dress · example measures · Diagram 71 pockets and fitted standing collar',
      } as Record<string, string>)[key] ?? key + ' · temporary basting, example measures',
    };
  }
  for (const key of [
    'cpg-corpulent-trousers', 'cpg18-corpulent-trousers', 'cpg19-corpulent-trousers',
    'vincent-fly-front-trousers',
  ]) {
    const t = trousers.find(entry => entry.key === key)!;
    addEntry(key, 'trousers', () => legs(t, pressedTurnUp));
  }
  for (const key of [
    'mtoc-morning-coat',
    'mtoc-evening-dress-coat',
    'first-course-single-breasted-waistcoat',
    'first-course-lounge-jacket',
    'vincent-lounge-jacket',
    'srjm-jacket',
    'mtoc2-sb-panel-jacket',
    'mtoc2-no1-dress-jacket',
    'vincent-single-breasted-waistcoat',
  ]) {
    addEntry(key, 'torso', () => {
      const c = coats.find((e) => e.key === key);
      const unitName = c?.unit ?? 'in';
      const marsh = key === 'srjm-jacket' ? draftSrjmJacketPieces() : undefined;
      const panel = key === 'mtoc2-sb-panel-jacket' ? draftPanelJacketPieces() : undefined;
      const b: BuiltCoat = panel ?? marsh ?? (key.includes('waistcoat')
        ? key.startsWith('vincent')
          ? draftVincentWaistcoatPieces()
          : draftFcWaistcoatPieces()
        : c!.build(c!.example));
      const { edges: e, points: p } = b,
        rings = { ...b.rings } as Record<string, AllowedRing>,
        seams: GarmentJoins['seams'][number][] = [];
      const front = rings.front ? 'front' : rings['front panel'] ? 'front panel' : 'forepart';
      const cf = key.includes('waistcoat')
        ? p[key.startsWith('vincent') ? 'P′' : '27']
        : { x: c!.centres(p).front, y: c!.waistY(p) };
      // As on the other lounge coats, show the lowest button undone.
      const buttons = (marks: readonly Point[], fastened = marks.length) => ({
        at: marks.slice(0, fastened), buttonMarks: singleBreasted(marks, fastened),
      });
      function closure() {
        switch (key) {
          case 'mtoc-evening-dress-coat': {
            // MTOC leaves the show buttons unmarked. Transfer the three
            // centres from CPG Pocket 17th ed., Diagram 28, p. 67.
            // Estimate from the plate: relative to the rise C–53 the
            // centres are 30%, 86%, 142% above C. Across, the inset
            // from C is about 0.8 of C–53's horizontal run, increasing
            // by 0.55 per button. Round to quarters and anchor to 37
            // since waist mark 28 can lie outside a stout forepart.
            const rise = p['42'].y - p['37'].y;
            const buttonMarks = [0, 1, 2].flatMap(i => [false, true].map(mirrored => ({
              x: p['37'].x - 1 - i * 0.75, y: p['37'].y + rise * (0.30 + i * 0.56), mirrored,
            })));
            return { at: [], buttonMarks };
          }
          case 'mtoc-morning-coat': return buttons(morningButton(p));
          case 'mtoc2-no1-dress-jacket': return buttons(patrolButtons(p));
          case 'first-course-lounge-jacket': return buttons(fcButtons(p), 2);
          case 'vincent-lounge-jacket': return buttons(vincentButtons(p), 1);
          case 'srjm-jacket': return buttons(srjmButtons(p), 1);
          case 'mtoc2-sb-panel-jacket': return buttons(panelButtons(p), 1);
          case 'vincent-single-breasted-waistcoat': {
            // Diagram 2 shows six equally spaced dots, about 1½in below
            // the opening to 1½in below the waist. K′ is lower on the draft.
            const top = p['K′'].y - 1.5, bottom = cf.y - 1.5;
            return buttons(Array.from({ length: 6 }, (_, i) => ({ x: cf.x, y: top + (bottom - top) * i / 5 })));
          }
          case 'first-course-single-breasted-waistcoat': {
            // p. 49 marks the opening B and waist 27 but gives no row.
            // Estimate six evenly spaced buttons, four above the waist.
            const spacing = (p.B.y - cf.y) / 5;
            return buttons(Array.from({ length: 6 }, (_, i) => ({ x: cf.x, y: cf.y + (4 - i) * spacing })));
          }
          default: throw Error('Missing closure for ' + key);
        }
      }
      const { at, buttonMarks } = closure();
      const piece = (piece: string, run: Path | string): PieceRun => ({ piece, run: typeof run === 'string' ? e[run]! : run, within: 0.3 });
      const pair = (a: string, x: Path | string, b: string, y: Path | string, join: SewnJoin = 'sideSeam') => seams.push({ join, onto: piece(a, x), moving: piece(b, y) });
      function chain(a: PieceRun[], b: PieceRun[], join: SewnJoin) {
        for (const { onto, moving } of sewRound(a, b))
          pair(onto.piece, onto.run, moving.piece, moving.run, join);
      }
      if (front === 'front panel') {
        chain(
          [piece('back', 'back shoulder')],
          [piece(front, 'front panel shoulder'), piece('side panel', 'side panel shoulder')],
          'shoulderSeam',
        );
        pair('back', 'back side seam', 'sidebody', rev(e['sidebody back']!));
        pair('sidebody', 'sidebody front', 'side panel', 'side panel back');
        pair('side panel', rev(e['side panel front']!), front, 'front panel back');
      } else {
        pair('back', 'back shoulder', front, front + ' shoulder', 'shoulderSeam');
        if (rings.skirt) {
          // The two ways round the inset sidebody are nearly equal
          // in length. Match at M so the rear seam follows the blade.
          const blade = e['blade seam']!, rear = e['sidebody rear']!;
          const mb = lengthTo(blade, p.M), mr = lengthTo(rear, p.M);
          pair('back', head(blade, mb), 'sidebody', head(rear, mr));
          // 5X marks the natural waist. Continue down the tail to
          // meet the sewn bottom of the sidebody at the fashion waist.
          const strap = e['back below waist']!, drop = p['5X'].y - p['3'].y;
          const lower = tail(blade, mb);
          pair('back', { start: lower.start, segments: [...lower.segments, ...head(strap, drop).segments] },
            'sidebody', tail(rear, mr));
          pair('sidebody', 'sidebody front', front, 'forepart back');
          // Press the long seam open to keep the narrow back and tail
          // hanging together, leaving the centre vent free.
          seams.push({ join: 'sideSeam', onto: piece('back', tail(strap, drop)),
            moving: piece('skirt', rev(e['skirt back']!)),
            ...(key === 'mtoc-evening-dress-coat' && { construction: { kind: 'pressedOpen' as const } }),
          });
          if (key === 'mtoc-evening-dress-coat') {
            // End each waist run at a dart leg. Walking the unsplit
            // outline would sew both legs into the waist seam.
            const waist = e['skirt waist']!, bottom = e['forepart bottom']!;
            const { cutL, cutR, tip } = eveningSkirtDart(p, waist);
            const rear = head(waist, lengthTo(waist, cutL));
            const frontWaist = tail(waist, lengthTo(waist, cutR));
            const skirt = flipRing(rings.skirt!);
            rings.skirt = flipRing({ ...skirt, stretches: [
              { by: skirt.stretches[0]!.by, segments: rear.segments },
              { by: 0, dart: 'wedge', segments: lineRun([rear.segments.at(-1)!.to, tip, frontWaist.start]) },
              { by: skirt.stretches[0]!.by, segments: frontWaist.segments },
              ...skirt.stretches.slice(1),
            ] });
            pair('sidebody', 'sidebody bottom', 'skirt', rear, 'waistSeam');
            const atR = lengthTo(bottom, p.R);
            chain([piece(front, head(bottom, atR)), piece(front, tail(bottom, atR))],
              [piece('skirt', frontWaist)], 'waistSeam');
          } else chain(
            [piece('sidebody', 'sidebody bottom'), piece(front, 'forepart bottom')],
            [piece('skirt', 'skirt waist')],
            'waistSeam',
          );
        } else if (rings['side panel']) {
          pair('back', 'back side seam', 'side panel', 'side panel back seam');
          chain(
            [piece('side panel', rev(e['side panel front seam']!))],
            [piece(front, 'front side seam, chest to pocket'), piece(front, 'front side seam, pocket to hem')],
            'sideSeam',
          );
        } else if (rings.sidebody) {
          pair(
            'back',
            e['back patrol seam'] ?? e['back side seam']!,
            'sidebody',
            rev(e['sidebody patrol seam'] ?? e['sidebody back']!),
          );
          if (marsh) {
            // Match both ends of the pocket step to 48. The half inch
            // between them closes with the dart, outside the side seam.
            const side = e['sidebody front']!;
            const above = { start: side.start, segments: side.segments.slice(0, -1) };
            const below = { start: p['48'], segments: side.segments.slice(-1) };
            const panel = flipRing(rings.sidebody!);
            const seam = panel.stretches[2]!;
            rings.sidebody = flipRing({ ...panel, stretches: [
              ...panel.stretches.slice(0, 2),
              { ...seam, segments: above.segments }, { ...seam, segments: below.segments },
              ...panel.stretches.slice(3),
            ] });
            pair('sidebody', above, front, 'forepart side seam');
            pair('sidebody', below, front, 'forepart below pocket');

            // Open the slit slightly for triangulation so its two lips
            // have distinct vertices before the pocket is sewn shut.
            const backLeg = { ...p['47B'], y: p['47B'].y + 0.01 };
            const opening = { start: p['49'], segments: lineRun([p['49'], backLeg]) };
            const entry = { start: p['47F'], segments: lineRun([p['47F'], p['48']]) };
            const fore = flipRing(rings.forepart!);
            rings.forepart = flipRing({ ...fore, stretches: [
              ...fore.stretches.slice(0, 4),
              { by: 0, segments: opening.segments },
              // Preserve the waist stations so both dart legs sample equally.
              { by: 0, segments: lineRun([backLeg, p.DB]) },
              { by: 0, segments: lineRun([p.DB, p['50']]) },
              { by: 0, segments: lineRun([p['50'], p.DF]) },
              { by: 0, segments: lineRun([p.DF, p['47F']]) },
              { by: 0, segments: entry.segments },
              ...fore.stretches.slice(5),
            ] });
            pair(front, rev(opening), front, entry, 'pocket');
          } else pair('sidebody', e['sidebody side seam'] ?? e['sidebody front']!, front, 'forepart side seam');
        } else pair('back', 'back side seam', front, 'forepart side seam');
      }
      const morning = rings.skirt ? setBodyCoatSleeve() : undefined;
      function setBodyCoatSleeve() {
        // NX is less than one mitre from the first ruler subdivision.
        // Carry its end tangents in one cubic so the inset cannot run
        // backwards over that subdivision and look like a dart.
        const side = rings.sidebody!;
        const [scye, ...rest] = side.stretches;
        const [first, last] = scye!.segments;
        if (first?.kind === 'cubic' && last?.kind === 'cubic' && scye!.segments.length === 2) {
          const end = last.to;
          const cubic: Segment = { kind: 'cubic', to: end,
            c1: add(side.start, scale(sub(first.c1, side.start), (end.y - side.start.y) / (3 * (first.c1.y - side.start.y)))),
            c2: add(end, scale(sub(last.c2, end), (side.start.y - end.y) / (3 * (last.c2.y - end.y)))) };
          rings.sidebody = { ...side, stretches: [{ ...scye!, segments: [cubic] }, ...rest] };
        }
        const fore = rings.forepart!;
        if (key === 'mtoc-evening-dress-coat') {
          rings.forepart = forepartWithDartList(fore, eveningBodyDarts(p), p['21']);
        } else {
          // Close the chest V and sew LC–D to the fall. Only D–LP is free.
          const paper = flipRing(fore);
          rings.forepart = flipRing({ ...paper, stretches: [
            ...paper.stretches.slice(0, -3),
            { by: 0, segments: lineRun([p.LP, p.D]) },
            { by: paper.stretches.at(-1)!.by, segments: lineRun([p.D, p.LC]) },
            { by: 0, dart: 'wedge', segments: e['chest dart']!.segments },
            paper.stretches.at(-1)!,
          ] });
        }

        // Walk Diagram 24 over all three pieces. Translate NX onto N for
        // the tape, then split the lower walk back onto the actual panels.
        const back = e['back scye']!, panel = e['sidebody scye']!;
        const delta = sub(p.N, p.NX);
        const joined = { start: back.start, segments: [...back.segments, ...mapPath(panel, q => add(q, delta)).segments] };
        const edges = { ...e, 'back scye': joined };
        const sleeve = d24Sleeve(key === 'mtoc-evening-dress-coat' ? EVENING_DRESS_COAT_EXAMPLE_MEASURES : MORNING_COAT_EXAMPLE_MEASURES, {
          points: { '1': p['1'], '12': p['12'], '13': p['11'], '14': p['14'] }, edges,
        }, edges);
        Object.assign(rings, sleeve.rings);
        for (const seam of sleeve.seams) {
          if (seam.onto.piece !== 'back' || seam.moving.piece !== 'undersleeve') {
            seams.push(seam);
            continue;
          }
          const pitch = lengthTo(back, seam.onto.run.start);
          chain([piece('back', tail(back, pitch)), piece('sidebody', panel)], [seam.moving], 'armhole');
        }
        return sleeve;
      }
      const srjm = marsh && draftSrjmSleevePieces();
      // Diagram 71 puts the back pitch at 12, exactly where the
      // patrol seam meets the scye. The lower walk starts on the sidebody.
      const patrolPitch = key === 'mtoc2-no1-dress-jacket' ? lengthTo(e['front scye']!, p.FP) : undefined;
      const lounge = key === 'first-course-lounge-jacket' ? draftFcSleeve(FC_JACKET_EXAMPLE_MEASURES, p, e)
        : key === 'vincent-lounge-jacket' ? draftVincentSleevePieces() : undefined;
      const sleeve = patrolPitch === undefined ? srjm ?? lounge ?? (panel ? draftLadiesSleevePieces() : undefined)
        : draftNo1DressSleeve(NO1_DRESS_EXAMPLE_MEASURES, p,
            edgeLength(e['sidebody scye']!) + edgeLength(e['front scye']!) - patrolPitch);
      if (sleeve) {
        const ladies = front === 'front panel';
        const up = (q: Point) => (ladies ? { x: 35 - q.y, y: q.x } : q);
        for (const [name, ring] of Object.entries(sleeve.rings)) rings[name] = flipRing(mapRing(flipRing(ring), up));
        const se = Object.fromEntries(Object.entries(sleeve.edges).map(([n, r]) => [n, mapPath(r, up)]));
        const top = 'topsleeve',
          under = 'undersleeve';
        const fore = se.forearm ?? se['top sleeve forearm']!;
        pair(top, fore, under, se.forearm ?? se['under sleeve forearm']!, 'forearmSeam');
        pair(top, se['top sleeve hindarm']!, under, se['under sleeve hindarm']!, 'hindarmSeam');
        const cap = se['top sleeve head'] ?? se['top sleeve cap']!,
          low = se['under sleeve head'] ?? se['under sleeve cap'] ?? se['under sleeve scye']!;
        const f = e['front scye']!,
          r = e['back scye']!,
          fp = ladies ? 'side panel' : front;
        const orient = (run: Path, ref: Point) => (Math.hypot(run.start.x - ref.x, run.start.y - ref.y) < 1 ? run : rev(run));
        // Marsh swings the crown from the front pitch ¼″ above chest
        // and the back pitch at 13. Walk those same lengths from the shoulders.
        const fa = patrolPitch ?? srjm?.derived.frontArmhole ?? (lounge ? lengthTo(f, lounge.scye.forearmPitch) : edgeLength(f) * 0.66),
          rb = patrolPitch !== undefined ? edgeLength(r) : srjm?.derived.backArmhole ?? (lounge ? lengthTo(r, lounge.scye.backPitch) : edgeLength(r) * 0.72);
        if (srjm) {
          // Marsh's head runs 5 → 4 → 6. Sample 4 as a stretch boundary so
          // the shoulder gets its exact inset vertex at every mesh resolution.
          const mark = srjm.points['4'];
          const split = cap.segments.findIndex(({ to }) => Math.hypot(to.x - mark.x, to.y - mark.y) < 1e-8) + 1;
          if (!split || split === cap.segments.length) throw new Error('SRJM: missing shoulder point 4 on the crown');
          const ring = rings[top]!;
          const [crown, ...rest] = ring.stretches;
          rings[top] = { ...ring, stretches: [
            { ...crown!, segments: crown!.segments.slice(0, split) },
            { ...crown!, segments: crown!.segments.slice(split) },
            ...rest,
          ] };
          pair(fp, rev(head(f, fa)), top, rev({ start: mark, segments: cap.segments.slice(split) }), 'armhole');
          pair('back', head(r, rb), top, rev({ start: cap.start, segments: cap.segments.slice(0, split) }), 'armhole');
        } else {
          chain(
            [piece(fp, rev(head(f, fa))), piece('back', head(r, rb))],
            [piece(top, orient(cap, fore.start))],
            'armhole',
          );
        }
        chain(
          [
            ...(patrolPitch === undefined ? [piece('back', tail(r, rb))] : []),
            ...(rings.sidebody ? [piece('sidebody', 'sidebody scye')] : []),
            piece(fp, rev(tail(f, fa))),
          ],
          [piece(under, rev(orient(low, (se.forearm ?? se['under sleeve forearm']!).start)))],
          'armhole',
        );
      }
      const metric = unitName === 'cm',
        unit = metric ? 2.54 : 1;
      const mirrors: GarmentJoins['mirrors'][number][] = [
        { join: 'centreBackSeam', edge: piece('back', rev(e['centre back seam'] ?? e['centre back fold']!)) },
      ];
      const joins = {
        seams, mirrors,
        ties: [{ piece: front, at }],
      };
      if (key === 'mtoc2-no1-dress-jacket') {
        // Diagram 71A. Cut the V into the final forepart stretch so
        // garmentSewingPlan sews its legs. Walk only the remaining neck.
        const back = e['back neck']!, neck = rev(e['front neck']!);
        const { l, r, tip } = patrolNeckDart(p, neck);
        const inner = head(neck, lengthTo(neck, l)), outer = tail(neck, lengthTo(neck, r));
        const withNeck = cutGorgeDart(rings.forepart!, neck, { mouthA: l, mouthB: r, tip });
        rings.forepart = forepartWithDartList(withNeck, patrolBodyDarts(p), e['forepart hem']!.start, 5);
        const span = edgeLength(back) + edgeLength(inner) + edgeLength(outer);
        const { start: cb, segments } = fittedStandCollar(span, edgeLength(back));
        const lower = segments[1]!.to, upper = segments[2]!.to, top = segments[3]!.to;
        rings.collar = flipRing({ start: cb, stretches: segments.map(segment => ({ by: 0, segments: [segment] })) });
        pair('collar', { start: cb, segments: [segments[0]!] }, 'back', back, 'collar');
        chain([piece('collar', { start: segments[0]!.to, segments: [segments[1]!] })],
          [piece(front, inner), piece(front, outer)], 'collar');
        mirrors.push({ join: 'centreBackSeam', edge: piece('collar', { start: cb, segments: [{ kind: 'line', to: top }] }) });
        // Model a concealed closure along the two standing edges. It
        // releases with the front buttons and adds no visible buttons.
        mirrors.push({ join: 'fastening', edge: piece('collar', { start: lower, segments: [{ kind: 'line', to: upper }] }) });
      }
      if (panel) {
        // Diagram 39 gives a crease through 17. Supply a one-inch stand for this fitting only.
        const gorge = { start: e.gorge!.start, segments: [...e.gorge!.segments, ...e['front neck']!.segments] };
        const lapel: NonNullable<BuiltCoat['lapel']> = { ...panel.lapel, crease: [p.BK, { x: p['17'].x + 1, y: p['17'].y }],
          edges: [e['lapel edge']!, e['lapel top edge']!, gorge] };
        const sew: Parameters<typeof stepCollarPlan>[3] = (collar) => garmentSewingPlan({ ...rings, ...collar.rings }, {
          ...joins, seams: [...seams, ...collar.seams.map(s => s.moving.piece === 'forepart'
            ? { ...s, moving: { ...s.moving, piece: front } } : s)], mirrors: [...joins.mirrors, collar.mirror],
        }, unitName);
        const { plan, collar } = stepCollarPlan(e, lapel, undefined, sew, true);
        return { plan, waist: cf.y, grain: collar.grain,
          buttonMarks,
          canvas: panelCanvas(panel),
          facing: facingCut(front, lapel, p['2'].y),
          folds: { ...pressed(front, [p.BK, crossing(gorge, ...lapel.crease)]), ...collar.folds } };
      }
      const under = key === 'first-course-lounge-jacket' ? fcUnder(p)
        : key === 'vincent-lounge-jacket' ? underarmCut(p) : undefined;
      const sewnUnder = under && dartAtScye(rings.forepart!, under);
      const canvasFor = (plan: ReturnType<typeof garmentSewingPlan>) => c && mtocCanvas(
        plan, cf.y, c.chestY(p), b.lapel?.crease,
        key === 'mtoc2-no1-dress-jacket' ? { tipUp: p.H, belly: p.UW } : sewnUnder, front,
      );
      if (marsh && srjm) {
        // Keep the paper break at G. Split LP–G at Marsh's template
        // mark so the notch and roll each have their own stitch.
        const { lapel } = marsh;
        const top = e['lapel top']!, fore = flipRing(rings.forepart!);
        rings.forepart = flipRing({ ...fore, stretches: [
          ...fore.stretches.slice(0, -2),
          { by: 0, segments: head(top, MARSH_NOTCH).segments },
          { by: 0, segments: tail(top, MARSH_NOTCH).segments },
          fore.stretches.at(-1)!,
        ] });
        const run = stitchRuns({ back: rings.back!, forepart: rings.forepart! });
        const back = run('back', 0, 1), neck = rev(run(front, -2, -1)), gorge = run(front, -3, -2);
        // No dart on this block. Divide the straight gorge at its midpoint.
        const collar = fitStepCollar({ head, tail }, p['32'], lapel.crease[0], p.G,
          back, neck, gorge, edgeLength(gorge) / 2);
        rings.collar = paperRings({ collar: collar.path }).collar!;
        pair('collar', collar.back, 'back', back, 'collar');
        pair('collar', collar.front, front, neck, 'collar');
        pair('collar', collar.gorge, front, gorge, 'gorge');
        mirrors.push({ join: 'centreBackSeam', edge: piece('collar', collar.centre) });
        const plan = { ...garmentSewingPlan(rings, joins), mirrorGrid: true };
        return { plan, waist: cf.y, buttonMarks, canvas: canvasFor(plan)!,
          facing: facingCut(front, lapel, c!.chestY(p)), sleeveMatch: { piece: 'topsleeve', at: srjm.points['6'] },
          folds: { ...pressed(front, [lapel.crease[0], p.G]), ...pressed('collar', collar.roll) } };
      }
      // Fit a separate Diagram 25A collar only where the block supplies a
      // lapel and its stand. These are fitting adaptations across systems.
      if (b.lapel && front === 'forepart' && !metric && !key.includes('waistcoat')) {
        const evening = key === 'mtoc-evening-dress-coat';
        const lapel: NonNullable<BuiltCoat['lapel']> = {
          ...b.lapel, edges: b.lapel.edges.slice(-3),
          notch: key === 'mtoc-morning-coat' ? p.D : b.lapel.notch,
        };
        // Diagrams 27 and 28. LC–D continues the gorge beyond the chest dart.
        const dart = morning ? { mouthA: p.GE, mouthB: p.LC, tip: p.CD } : undefined;
        if (lounge) {
          if (key === 'vincent-lounge-jacket') {
            // Vincent splits the gorge at the notch in the draft. The
            // scye and side seam meet without a step at SS.
            rings.forepart = { ...rings.forepart!, trueCorners: [2] };
          } else {
            // First Course continues the gorge to the lapel point.
            const fore = flipRing(rings.forepart!);
            const gorge = e.gorge!, notch = lengthTo(gorge, lapel.notch);
            rings.forepart = flipRing({ ...fore, stretches: [
              ...fore.stretches.slice(0, -1),
              { by: 0, segments: rev(tail(gorge, notch)).segments },
              { by: fore.stretches.at(-1)!.by, segments: rev(head(gorge, notch)).segments },
            ] });
          }
          if (sewnUnder) {
            const fc = key === 'first-course-lounge-jacket';
            rings.forepart = forepartWithDartList(rings.forepart, fc ? [sewnUnder, fcFront(p)] : [sewnUnder],
              fc ? p['28'] : p.FH, fc ? 4 : 3);
          }
        }
        const sew: Parameters<typeof stepCollarPlan>[3] = (collar) => garmentSewingPlan({ ...rings, ...collar.rings }, {
          ...joins, seams: [...seams, ...collar.seams], mirrors: [...joins.mirrors, collar.mirror],
        }, unitName);
        const { plan, collar } = stepCollarPlan(e, lapel, undefined, sew, true, dart, c?.lapel === 'peaked' ? 'sewn' : undefined);
        const joined = sewnUnder ? joinDartToScye(plan, sewnUnder.tipUp) : plan;
        // Leave the tails free below the fashion waist. Diagram 27
        // gives no underlap width, so use the other MTOC coats' inlay.
        // Estimated evening inlay, tapering from 1¼″ at each hem to
        // nothing at the tack. The narrow tails spread over the seat.
        // Vincent p. 31 already ends the back seam at VT. Turn one
        // inlay back to the fold and leave only the other as underlap.
        const body = morning ? openVent(plan, 'centre', p['3'].y - p['4'].y - JACKET_SEAM_ALLOWANCE, VENT_WIDTH,
          evening ? { spring: 1.25 } : undefined)
          : key === 'vincent-lounge-jacket' ? openVent(joined, 'centre', 0, p.VT.x - p.VS.x, { back: p['32'], front: p['32'] })
          : joined;
        const match = morning?.match ?? (lounge && ('forearm' in lounge.edges
          ? lounge.edges.forearm!.start : lounge.edges['top sleeve forearm']!.start));
        const pockets = !lounge ? undefined : key === 'first-course-lounge-jacket'
          ? { style: 'flap' as const, hip: flapRun(fcMouth(p), FC_POCKET_FLAP) }
          : { style: 'flap' as const, hip: flapRun(vincentMouth(p), VINCENT_POCKET_FLAP),
              breast: flapRun(weltMouth(p), { depth: WELT_DEPTH, backKick: 0, frontRound: 0, sides: 'plumb' }).map(([a]) => a) };
        // Keep Vincent's pitches and shoulder match. Spread the cap fullness
        // between those marks and walk the undersleeve across the side seam.
        const placed = key === 'vincent-lounge-jacket' ? {
          ...body, collarOverShoulders: true, easeBackShoulder: true, walkUndersleeve: true,
          seams: body.seams.map(s => s.join === 'armhole' && unmirrored(s.b) === 'topsleeve'
            ? { ...s, evenStitches: true } : s),
        } : evening ? {
          ...body, openFrontX: cf.x,
        } : body;
        return { plan: placed, waist: cf.y, grain: { ...collar.grain, ...morning?.grain },
          buttonMarks, canvas: morning ? morningCanvas(p, plan) : canvasFor(plan)!,
          ...(match && {
            ...(pockets && { pockets }),
            facing: facingCut(front, lapel, c!.chestY(p)),
            sleeveMatch: { piece: 'topsleeve', at: match },
          }),
          folds: { ...pressed(front, [lapel.crease[0], crossing(e.gorge!, ...lapel.crease)]), ...collar.folds } };
      }
      let plan = garmentSewingPlan(rings, joins, unitName);
      if (key === 'mtoc2-no1-dress-jacket') {
        // The patrol seam runs to the hem. Only the sidebody–forepart
        // join stops at the vent. Turn the sidebody inlay back over it.
        const foot = (piece: string) => e[piece + ' vent fold']!.segments.at(-1)!.to;
        plan = openVent({ ...plan, mirrorGrid: true }, 'side', 0, p.V30.x - p.V30X.x, {
          coverPiece: 'sidebody', back: foot('sidebody'), front: foot('forepart'),
        });
      }
      if (key === 'first-course-single-breasted-waistcoat') {
        // Whife p. 48. The lower welt seam meets the dart. Estimate
        // the slant and ⅞-inch depth from the plate on p. 49.
        const lower = p['32'].y + FRONT_DART_TOP_ABOVE_32;
        const centre = lerp(p['32'], p['16'], (lower - p['32'].y) / (p['16'].y - p['32'].y));
        const welt = (rise: number, length: number, depth = 0.875) => {
          // Keep the openings 4½″ apart when the breast welt is taller.
          const y = lower + 0.875 + rise;
          const top = (x: number) => ({ x, y: y - (x - centre.x) / 6 });
          const x = p['29'].x - 3.25;
          return flapRun({ front: top(x), back: top(x - length / Math.hypot(1, 1/6)) },
            { depth, backKick: 0, frontRound: 0, sides: 'plumb' });
        };
        return { plan, waist: cf.y, buttonMarks,
          pockets: { style: 'welts', hip: welt(0, 5.25), breast: welt(4.5, 4.25, BREAST_WELT_HEIGHT).map(([a]) => a) } };
      }
      const canvas = canvasFor(plan);
      if (key === 'mtoc2-no1-dress-jacket') {
        const patrol = patrolPockets(p);
        return { plan, waist: cf.y, buttonMarks, ...(canvas && { canvas }),
          pockets: { style: 'patch', hip: patrol.hip, breast: patrol.breast.map(([a]) => a), patrol } };
      }
      return { plan, waist: cf.y / unit, buttonMarks, ...(canvas && { canvas }) };
    });
  }
  return extra;
}
