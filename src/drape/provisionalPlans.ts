// Example cuts with temporary braces and approximate sleeve pitch.
// These use the same construction as the before/after fitting photographs.
import { JACKET_SEAM_ALLOWANCE } from '../draft/jacketMeasures';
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
import { draftFcWaistcoatPieces } from '../draft/firstCourse/waistcoatPieces';
import { MORNING_COAT_EXAMPLE_MEASURES, frontButton as morningButton, type MorningPoints } from '../draft/mtoc/morningCoat';
import { frontButtons as patrolButtons } from '../draft/mtoc2/no1DressJacket';
import { frontButtons as cpgButtons } from '../draft/cpg18/sbJacket';
import { frontButtons as fcButtons } from '../draft/firstCourse/loungeJacket';
import { frontButtons as vincentButtons } from '../draft/vincent/loungeJacket';
import { frontButtons as srjmButtons } from '../draft/srjm/jacket';
import { draftSrjmJacketPieces } from '../draft/srjm/jacketPieces';
import { draftSrjmSleevePieces } from '../draft/srjm/sleevePieces';
import { draftVincentSleevePieces } from '../draft/vincent/sleevePieces';
import { frontButtons as panelButtons } from '../draft/mtoc2/panelJacket';
import { draftPanelJacketPieces } from '../draft/mtoc2/panelJacketPieces';
import { draftNo1DressSleeve } from '../draft/mtoc2/no1DressSleeve';
import { NO1_DRESS_EXAMPLE_MEASURES } from '../draft/mtoc2/uniformMeasures';
import { draftLadiesSleevePieces } from '../draft/mtoc2/sleevePieces';
import { garmentSewingPlan, trouserSewingPlan } from '../draft/sewingPlan';
import { flattenCubic } from '../geom/bezier';
import { reverseRun as rev } from '../geom/path';
import { add, lerp, rotate, sub, scale } from '../geom/vec';
import { edgeLength, runPointAtLength } from '../geom/arclen';
import { insidePolygon } from '../geom/triangulate';
import { flipRing } from '../draft/pieces';

// MTOC Diagram 23 A and D applied to Diagram 27. The waist seam and
// sidebody seam already cut the forepart to shape. Clip the main canvas
// to that cloth, including the peak, without a lounge coat's lower strip.
function morningCanvas(p: MorningPoints, plan: SewingPlan): Canvas {
  const back = p['17'].x - 1, front = Math.max(p.LB.x, p.LP.x, p['42'].x) + 1;
  const top = p['23'].y + 1, bottom = p['37'].y - 1;
  const roll = (y: number) => lerp(p['42'], p.C, (y - p['42'].y) / (p.C.y - p['42'].y));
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
    chest: [{ x: back, y: p['26'].y }, p['26'], ...sweep, roll(top), { x: back, y: top }],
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
  const pressed = corpulent || t.key === 'mtoc-west-end-trousers' ? pressedTurnUp(rings) : undefined;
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
const sleeves: Record<string, () => { rings: Readonly<Record<string, AllowedRing>>; edges: Readonly<Record<string, Path>> }> = {
  'vincent-lounge-jacket': draftVincentSleevePieces,
  'mtoc2-sb-panel-jacket': draftLadiesSleevePieces,
};
export function provisionalEntries(
  { d24Sleeve, mtocCanvas, pressedTurnUp, lengthTo, facingCut, singleBreasted, stepCollarPlan, pressed, crossing, sewRound, mapRing, mapPath, head, tail }: SewingHelpers,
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
      drafted: () => key + ' · temporary basting, example measures',
    };
  }
  for (const key of [
    'cpg-corpulent-trousers', 'cpg18-corpulent-trousers', 'cpg19-corpulent-trousers',
    'mtoc-west-end-trousers', 'vincent-fly-front-trousers',
  ]) {
    const t = trousers.find(entry => entry.key === key)!;
    addEntry(key, 'trousers', () => legs(t, pressedTurnUp));
  }
  for (const key of [
    'mtoc-morning-coat',
    'cpg18-sb-jacket',
    'first-course-single-breasted-waistcoat',
    'first-course-lounge-jacket',
    'vincent-lounge-jacket',
    'muller-basic-jacket',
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
          case 'mtoc-morning-coat': return buttons(morningButton(p));
          case 'mtoc2-no1-dress-jacket': return buttons(patrolButtons(p));
          case 'cpg18-sb-jacket': return buttons(cpgButtons(p), 2);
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
          case 'muller-basic-jacket':
            // The block ends at centre front. Keep the tie 1cm inside the cloth.
            return buttons([{ x: p.waistCF.x - 1, y: p.waistCF.y }]);
          default: return buttons([cf]);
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
          pair('back', tail(strap, drop), 'skirt', rev(e['skirt back']!));
          chain(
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
          pair('sidebody', e['sidebody side seam'] ?? e['sidebody front']!, front, 'forepart side seam');
        } else pair('back', 'back side seam', front, 'forepart side seam');
      }
      const morning = key === 'mtoc-morning-coat' ? setMorningSleeve() : undefined;
      function setMorningSleeve() {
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
        // The V on the gorge is seamed in the marks.
        const fore = rings.forepart!;
        rings.forepart = { ...fore, stretches: fore.stretches.map((s, i) => i === 8 ? { ...s, by: 0 } : s) };

        // Walk Diagram 24 over all three pieces. Translate NX onto N for
        // the tape, then split the lower walk back onto the actual panels.
        const back = e['back scye']!, panel = e['sidebody scye']!;
        const delta = sub(p.N, p.NX);
        const joined = { start: back.start, segments: [...back.segments, ...mapPath(panel, q => add(q, delta)).segments] };
        const edges = { ...e, 'back scye': joined };
        const sleeve = d24Sleeve(MORNING_COAT_EXAMPLE_MEASURES, {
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
      const sleeve = patrolPitch === undefined ? srjm ?? sleeves[key]?.()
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
        const fa = patrolPitch ?? srjm?.derived.frontArmhole ?? edgeLength(f) * 0.66,
          rb = patrolPitch !== undefined ? edgeLength(r) : srjm?.derived.backArmhole ?? edgeLength(r) * 0.72;
        chain(
          [piece(fp, rev(head(f, fa))), piece('back', head(r, rb))],
          [piece(top, orient(cap, fore.start))],
          'armhole',
        );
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
        // Diagram 71A. 1–2 is on the fold. Fit the lower edge to the
        // unshaped neckline here since the audit shell omits the neck dart.
        const back = e['back neck']!, neck = rev(e['front neck']!);
        const span = edgeLength(back) + edgeLength(neck);
        const height = 1.75, rise = 0.25, rake = 0.375;
        const cb = { x: 0, y: 0 }, top = { x: 0, y: height };
        const lower = { x: span, y: rise };
        const upper = { x: span - rake, y: rise + Math.sqrt(height ** 2 - rake ** 2) };
        const bow = (a: Point, b: Point): Segment => ({ kind: 'cubic', c1: { x: a.x + (b.x - a.x) / 3, y: a.y },
          c2: { x: 2 * b.x / 3 + a.x / 3, y: b.y }, to: b });
        const seam = { start: cb, segments: [bow(cb, lower)] };
        rings.collar = flipRing({ start: cb, stretches: [
          ...seam.segments, { kind: 'line' as const, to: upper }, ...rev({ start: top, segments: [bow(top, upper)] }).segments,
          { kind: 'line' as const, to: cb },
        ].map(segment => ({ by: 0, segments: [segment] })) });
        pair('collar', head(seam, edgeLength(back)), 'back', back, 'collar');
        pair('collar', tail(seam, edgeLength(back)), front, neck, 'collar');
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
      const canvasFor = (plan: ReturnType<typeof garmentSewingPlan>) => c && mtocCanvas(
        plan, cf.y, c.chestY(p), b.lapel?.crease,
        key === 'mtoc2-no1-dress-jacket' ? { tipUp: p.H, belly: p.UW } : undefined, front,
      );
      // Fit a separate Diagram 25A collar only where the block supplies a
      // lapel and its stand. These are fitting adaptations across systems.
      if (b.lapel && front === 'forepart' && !metric && !key.includes('waistcoat')) {
        const lapel: NonNullable<BuiltCoat['lapel']> = {
          ...b.lapel, edges: b.lapel.edges.slice(-3),
          // Stop at the morning coat dart. SRJM ends at the crease,
          // so extend along the lapel top to give the fall room to turn.
          notch: e['chest dart'] ? e.gorge!.start : key === 'srjm-jacket'
            ? { x: b.lapel.notch.x + 1, y: b.lapel.notch.y } : b.lapel.notch,
        };
        const sew: Parameters<typeof stepCollarPlan>[3] = (collar) => garmentSewingPlan({ ...rings, ...collar.rings }, {
          ...joins, seams: [...seams, ...collar.seams], mirrors: [...joins.mirrors, collar.mirror],
        }, unitName);
        const { plan, collar } = stepCollarPlan(e, lapel, undefined, sew, true);
        // Leave the tails free below the fashion waist. Diagram 27
        // gives no underlap width, so use the other MTOC coats' inlay.
        const body = morning ? openVent(plan, 'centre', p['3'].y - p['4'].y - JACKET_SEAM_ALLOWANCE, VENT_WIDTH) : plan;
        const match = morning?.match ?? srjm?.points['6'];
        return { plan: body, waist: cf.y, grain: { ...collar.grain, ...morning?.grain },
          buttonMarks, canvas: morning ? morningCanvas(p, plan) : canvasFor(plan)!,
          ...(match && {
            facing: facingCut(front, lapel, p['1'].y),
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
      const canvas = canvasFor(plan);
      return { plan, waist: cf.y / unit, buttonMarks, ...(canvas && { canvas }) };
    });
  }
  return extra;
}
