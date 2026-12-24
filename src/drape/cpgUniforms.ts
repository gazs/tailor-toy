import { peakCollarTip } from './peakCollar';
import { navalPleat, rafPleat, skirtInlay, pleatDepth } from '../draft/cpg/uniforms/backPleat';
import { OVERCOAT_BUTTON_DIAMETER } from '../draft/cpg/overcoats/drawing';
import { measureSetIn } from '../draft/cpg/overcoats/setIn';
import { sleeve as overcoatSleeve } from '../draft/cpg/overcoats/sleeves';
import { setInSleeves } from './cpgSetIn';
import { flapRun } from '../draft/pockets';
import { blankPoint } from './universalCollar';
import { openVent } from './vents';
import { uniform, type UniformDart } from '../draft/cpg/uniforms/uniform';
import { RAF_SLEEVE } from '../draft/cpg/uniforms/rafSleeve';
import { CPG_UNIFORMS } from '../draft/cpg/uniforms';
import { closeBackStep, fitCpgSleeve, sewnScye } from './cpgJacketSleeve';
import type { DrapeEntry, FacingCut, SewingHelpers } from './garments';
import { garmentSewingPlan, type GarmentJoins, type PieceRun, type SewnJoin } from '../draft/sewingPlan';
import { flipRing, flipPoint } from '../draft/pieces';
import { edgeLength, trimRun } from '../geom/arclen';
import { flatten, reverseRun } from '../geom/path';
import type { Point, Path, Segment } from '../geom/types';

const B = 'back',
  F = 'forepart',
  S = 'sidebody',
  K = 'skirt';
const line = (to: Point): Segment => ({ kind: 'line', to });
const point = (run: Path, index: number): Point => (index === 0 ? run.start : run.segments.at(index - 1)!.to);
function slice(run: Path, first: number, last: number = run.segments.length): Path {
  const end = last < 0 ? run.segments.length + last : last;
  const start = first < 0 ? run.segments.length + first : first;
  if (start > end) return reverseRun(slice(run, end, start));
  return { start: point(run, start), segments: run.segments.slice(start, end) };
}
const on = (piece: string, run: Path): PieceRun => ({ piece, run, within: 0.35 });

// Walk the cut pattern directly for this basting pass. Each original vertex
// remains a possible balance mark even where neighbouring edges are tangent.
function ring(path: Path, by = 0) {
  return flipRing({ start: path.start, stretches: path.segments.map((seg) => ({ by, segments: [seg] })) });
}

// Fig. 7.18, turned through 90 degrees into the coat's drafting axes.
// Keep the two independent outlines and the sloped end. Grade the CB
// depth to the style, then walk the neckline before marking the shoulder.
export function turnedCoatCollar(
  shoulder: number, span: number, width: number, gorgeLength = 0,
  style: 'plain' | 'mess' | 'blazer' | 'hacking' | 'semiHacking' | 'raf' | 'dinner' | 'shawl' | { peak: Point; notch: Point; gorgeFrom: Point } = 'plain',
  rising?: { gorge: Path; point: Point; departure?: Point; stand?: number },
) {
  const [depth] = blankPoint(0, 1);
  const [, run] = blankPoint(1, 1);
  const breadth = Math.max(depth, width * 25.4);
  const fallEdge = 1 - width * 25.4 / breadth;
  // Keep CB fixed and trim the front. Only work stock
  // longer or wider when a coat actually exceeds the unpressed blank.
  let extent = 1;
  const at = (u: number, across: number): Point => {
    const [x, y] = blankPoint(u * Math.min(1, extent), across);
    return { x: y * Math.max(1, extent) / 25.4, y: (1 - x / depth) * breadth / 25.4 };
  };
  // Interpolate the measured ordinates with shared tangents. A square
  // start on both edges prevents a peak when the two halves are joined.
  function trace(across: number): Path {
    const knots = Array.from({ length: 19 }, (_, i) => at(i / 18, across));
    const slope = knots.map((q, i) => {
      if (!i) return 0;
      const a = knots[i - 1]!, b = knots[i + 1] ?? q;
      return (b.y - a.y) / (b.x - a.x);
    });
    const segments = knots.slice(1).map((to, i): Segment => {
      const from = knots[i]!, h = (to.x - from.x) / 3;
      return { kind: 'cubic', c1: { x: from.x + h, y: from.y + h * slope[i]! },
        c2: { x: to.x - h, y: to.y - h * slope[i + 1]! }, to };
    });
    return { start: knots[0]!, segments };
  }
  let lo = 0, hi = Math.max(1, span * 25.4 / run);
  for (let i = 0; i < 32; i++) {
    extent = (lo + hi) / 2;
    if (edgeLength(trace(1)) < span) lo = extent;
    else hi = extent;
  }
  const neck = trace(1), fall = reverseRun(trace(fallEdge));
  const back = trimRun(neck.start, neck.segments, 0, edgeLength(neck) - shoulder);
  const front = trimRun(neck.start, neck.segments, shoulder, 0);
  const end = front.segments.at(-1)!.to;
  const stand = rising?.stand ?? (style === 'mess' ? 1 : 1.125);
  const roll = Array.from({ length: 19 }, (_, i) => {
    const u = i / 18;
    const t = Math.max(0, (u * span - shoulder) / (span - shoulder));
    return at(u, 1 - stand * 25.4 / breadth * (gorgeLength ? 1 - t * t : 1));
  });
  if (gorgeLength) roll[18] = end;
  // Estimate the angle for each style. Walk the seam from the turned
  // front, excluding the dart mouth on the mess jacket.
  const raf = style === 'raf';
  const hacking = style === 'hacking' || style === 'semiHacking';
  const gorgeAngle = typeof style === 'object' ? 47 : raf ? 40 : style === 'dinner' || hacking ? 20 : 35;
  const angle = gorgeAngle * Math.PI / 180;
  const notch = { x: end.x + gorgeLength * Math.cos(angle), y: end.y + gorgeLength * Math.sin(angle) };
  const gorge: Path = { start: end, segments: gorgeLength ? [line(notch)] : [] };
  let finish: Segment[] = [line(fall.start), ...fall.segments];
  let peakEnd: Path | undefined;
  if (typeof style === 'object') {
    // Carry the peak's direction across the gorge seam onto the turned
    // blank. Keep the end broad enough to lie against the rising lapel.
    const { peak, notch: base, gorgeFrom } = style;
    const top = Math.atan2(peak.y - base.y, peak.x - base.x);
    const seam = Math.atan2(base.y - gorgeFrom.y, base.x - gorgeFrom.x);
    const direction = angle + top - seam;
    const tip = { x: notch.x + 2.125 * Math.cos(direction), y: notch.y + 2.125 * Math.sin(direction) };
    peakEnd = { start: notch, segments: [line(tip)] };
    const join = point(fall, 8);
    finish = [
      line(tip),
      { kind: 'cubic', c1: { x: tip.x - 1.25, y: tip.y - 0.15 },
        c2: { x: join.x + 1.55, y: join.y - 0.12 }, to: join },
      ...fall.segments.slice(8),
    ];
  } else if (style === 'blazer' || hacking) {
    // Set the point square to the notch on Diagram 24 and ¼″ ahead
    // on Diagram 23. Keep both stitched sections of the gorge intact.
    const tip = hacking
      ? { x: notch.x + (style === 'semiHacking' ? 0 : 0.25), y: notch.y + 1.5 }
      : { x: notch.x + 0.75, y: notch.y + 1.625 };
    const join = point(fall, 6);
    peakEnd = { start: notch, segments: [line(tip)] };
    finish = [line(tip), { kind: 'cubic', c1: { x: tip.x - 1.25, y: tip.y + 0.25 },
      c2: { x: join.x + 1.5, y: join.y }, to: join }, ...fall.segments.slice(6)];
  } else if (style === 'shawl') {
    // The seam reaches the rim. Blend directly into the fall without a step.
    const join = point(fall, 7);
    finish = [{ kind: 'cubic', c1: { x: notch.x - 1.25, y: notch.y + 0.75 },
      c2: { x: join.x + 1.5, y: join.y }, to: join }, ...fall.segments.slice(7)];
  } else if (rising) {
    const tip = peakCollarTip(rising.gorge, rising.point, gorgeLength ? gorge : front, width * 2 / 3, rising.departure);
    // On the mess and dinner fronts the handles would cross near the
    // point. Fair the fall from the shoulder to keep the edge smooth.
    const blend = style === 'dinner' || style === 'mess' ? 8 : gorgeLength ? 2 : 4;
    const join = point(fall, blend);
    peakEnd = { start: notch, segments: [line(tip)] };
    finish = [line(tip), { kind: 'cubic', c1: { x: tip.x - 1.25, y: tip.y + 0.25 },
      c2: { x: join.x + 1.5, y: join.y }, to: join }, ...fall.segments.slice(blend)];
  } else if (raf) {
    // Extend the RAF fall into a rounded point above the open notch.
    // Blend back into the measured blank behind the shoulder.
    const tip = { x: notch.x + 1.2, y: notch.y + 3.0 };
    const join = point(fall, 7);
    finish = [
      line({ x: tip.x - 0.092, y: tip.y - 0.23 }),
      { kind: 'cubic', c1: tip, c2: tip, to: { x: tip.x - 0.26, y: tip.y + 0.035 } },
      { kind: 'cubic', c1: { x: tip.x - 2, y: tip.y + 0.27 }, c2: { x: join.x + 2, y: join.y - 0.13 }, to: join },
      ...fall.segments.slice(7),
    ];
  }
  const path: Path = {
    start: neck.start,
    segments: [...back.segments, ...front.segments, ...gorge.segments, ...finish, line(neck.start)],
  };
  return { path, roll, back, front, gorge, peakEnd };
}

function build(mod: (typeof CPG_UNIFORMS)[number], h: SewingHelpers) {
  const m = mod.exampleMeasures;
  const number = Number(/^Diagrams? (\d+)/.exec(mod.source.at)![1]);
  const draft = uniform(number, m);
  const { pieces, table, darts, patches, buttons: showButtons, rows, armEnd, turnIndex, backEndIndex } = draft;
  const points = new Map(table.map((t) => [t.id, t.at]));
  const at = (id: string) => points.get(id)!;
  const waist = at('2').y;
  const key = mod.key;
  const hunt = key === 'cpg-hunt-tail-coat';
  const patrol = key === 'cpg-patrol-jacket';
  const mess = key === 'cpg-mess-jacket';
  const raf = key === 'cpg-raf-greatcoat';
  const naval = key === 'cpg-naval-greatcoat';
  const great = key.endsWith('greatcoat');
  const clerical = number === 47;
  const highNeck = clerical || patrol || key === 'cpg-army-no1-jacket';
  const paths = new Map(pieces.map((q) => [q.label, h.mapPath(q.path, flipPoint)]));
  // Fold the two short cuts between 27 and 28 as one step at the
  // sleeve pitch. The blade seam ends at 27 on both panels.
  const panel = paths.get(S);
  const side = mess && panel ? { ...panel, segments: [
    panel.segments[0]!, ...panel.segments.slice(2),
  ] } : panel;
  // Keep the entire sprung skirt in positive x. Torso placement uses
  // absolute x to lay the two halves, then rotates about the skirt seam.
  const rawSkirt = paths.get(K);
  let skirt = rawSkirt && h.mapPath(rawSkirt, (q) => ({ x: q.x + 8, y: q.y }));
  // Diagram 46 shows a second, rounded hem in broken line below 50.
  // Use that option here so the squared corners do not interpenetrate
  // when the two fronts swing in. The freehand rounding is estimated.
  if (skirt && key === 'cpg-hunt-frock-coat') {
    const waistFront = point(skirt, 1),
      corner = point(skirt, 3),
      hem = skirt.segments[3]!;
    const rounded = {
      kind: 'cubic' as const,
      c1: { x: waistFront.x, y: waistFront.y - 16 },
      c2: { x: waistFront.x, y: corner.y + 1 },
      to: { x: corner.x - 6, y: corner.y },
    };
    if (hem.kind === 'cubic')
      skirt = {
        start: skirt.start,
        segments: [
          skirt.segments[0]!,
          line({ x: waistFront.x, y: waistFront.y - 9 }),
          rounded,
          { ...hem, c1: { x: rounded.to.x - 4, y: rounded.to.y - 1 } },
          skirt.segments[4]!,
        ],
      };
  }
  let back = paths.get(B)!,
    front = paths.get(F)!;
  // Only the Army cut still uses its pressed centre line.
  const sideCount = raf ? 5 : 3;
  const jacket = !great && !skirt;
  const backSide = backEndIndex + (!raf && !side ? 1 : 0);
  const backHem = backSide + sideCount;
  if (raf) {
    // Open the internal slit marked on 56. Separate its two edges by a
    // sixteenth for triangulation, stopping just short of the waist tack.
    const cut = backHem + 3;
    const mouth = point(back, cut);
    const end = at('2');
    back = { ...back, segments: [
      ...back.segments.slice(0, cut),
      line({ x: end.x - 0.2, y: end.y + 0.075 }),
      line({ x: mouth.x, y: mouth.y + 1 / 16 }),
      ...back.segments.slice(cut),
    ] };
  }
  if (great && !naval && !raf) {
    const foot = point(back, backHem);
    back = {
      start: back.start,
      segments: [
        ...back.segments.slice(0, backHem),
        line({ x: 0, y: foot.y }),
        line({ x: 0.5, y: waist }),
        line(back.start),
      ],
    };
  }
  // Keep both sides of the cut above 14. The temporary 53–56
  // bridge becomes a sewn wedge after inserting the waist dart.
  const huntNotch = armEnd + 3;
  if (hunt) {
    const lapel = paths.get('lapel')!;
    // Close the half-inch lower seam allowance at 59. The extra
    // length below 43 continues down the front of the skirt from 44.
    const foot = { x: at('43').x, y: at('59').y };
    front = {
      start: front.start,
      segments: [...front.segments.slice(0, huntNotch), line(lapel.start),
        ...slice(lapel, 0, 3).segments, line(foot), ...front.segments.slice(huntNotch + 1)],
    };
  }
  if (skirt) {
    // The tail is cut with an extension both sides of the back line.
    // Return to the marked centre, then lay the extension on one side
    // only after sampling the seam, so the two folds do not coincide.
    const hem = point(back, 8);
    // On 45 the outside seam continues straight down from 34. Keep
    // the full width to the centre fold and omit only the vent inlay.
    back = hunt ? { start: back.start, segments: [...back.segments.slice(0, 8), ...back.segments.slice(11)] } : {
      start: back.start,
      segments: [...back.segments.slice(0, 8), line({ x: clerical ? at('6').x : 0, y: hem.y }), ...back.segments.slice(10)],
    };
  }
  const rings: Record<string, ReturnType<typeof ring>> = { back: ring(back), forepart: ring(front) };
  // The waist or gorge is a seam as well as a dart mouth. Walk the two
  // remaining stretches separately, keeping the legs out of that seam.
  // Insert from the hem upwards so the original edge numbers stay valid.
  function cutWedge(d: UniformDart | undefined, edge: Path, index: number): Path[] {
    if (!d) return [edge];
    const length = edgeLength(edge);
    const centre = h.lengthTo(edge, d.belly);
    // A mouth marked at the notch consumes the last part of the gorge.
    const right = centre + d.width / 2 > length - 0.125 ? length : centre + d.width / 2;
    const before = h.head(edge, right - d.width);
    const after = right === length ? undefined : h.tail(edge, right);
    const tip = d.kind === 'waist' ? d.tipUp : d.tipDown;
    const end = after?.start ?? edge.segments.at(-1)!.to;
    const original = rings.forepart!;
    rings.forepart = {
      ...original,
      stretches: [
        ...original.stretches.slice(0, index),
        ...ring(before).stretches,
        { by: 0, dart: 'wedge', segments: [line(flipPoint(tip)), line(flipPoint(end))] },
        ...(after ? ring(after).stretches : []),
        ...original.stretches.slice(index + edge.segments.length),
      ],
    };
    return after ? [before, after] : [before];
  }
  // The short flats at the side seam are net steps. Exclude them
  // from both the sleeve measurement and the side seam.
  const sideScyeStart = mess ? 2 : 1;
  const sideHead = mess ? 4 : jacket || clerical || hunt ? 3 : 2;
  const frontHead = front.segments.length - (!raf && (!skirt || clerical || hunt) ? 1 : 0);
  const panelSideCount = patrol ? 3 : 2;
  const hemIndex = frontHead - (side ? panelSideCount : sideCount) - 1;
  const hem = cutWedge(
    darts.find((d) => d.kind === 'waist'),
    slice(front, hemIndex, hemIndex + 1),
    hemIndex,
  );
  const seams: GarmentJoins['seams'][number][] = [];
  const mirrors: GarmentJoins['mirrors'][number][] = [];
  const pair = (join: SewnJoin, onto: PieceRun, moving: PieceRun) =>
    seams.push(
      join === 'armhole' ? { join, onto, moving } : { join, onto, moving, construction: { kind: 'pressedOpen' } },
    );
  const chain = (join: SewnJoin, a: PieceRun[], b: PieceRun[]) => {
    for (const seam of h.sewRound(a, b))
      pair(join, on(seam.onto.piece, seam.onto.run), on(seam.moving.piece, seam.moving.run));
  };
  // Each forepart starts under the arm and reaches the neck via the shoulder.
  const neckStart = armEnd + 1;
  pair('shoulderSeam', on(B, slice(back, 1, 2)), on(F, slice(front, neckStart, armEnd)));
  let centre: number;
  if (side) {
    rings.sidebody = ring(side);
    const bladeEnd = skirt || mess ? 6 : 7;
    // Pitch down to the breast junction, then to the hem. Split at that
    // junction so the panel with the shorter lower edge cannot steal pitch.
    pair('sideSeam', on(B, slice(back, 3, 4)), on(S, slice(side, 1, 0)));
    pair('sideSeam', on(B, slice(back, 4, bladeEnd)), on(S, slice(side, side.segments.length, sideHead + panelSideCount + 1)));
    pair('sideSeam', on(S, slice(side, sideHead, sideHead + panelSideCount)), on(F, slice(front, frontHead, frontHead - panelSideCount)));
    centre = bladeEnd + 1;
    if (skirt) {
      rings.skirt = ring(skirt);
      // The tail hangs from the skirt seam. Stop the centre-back join
      // at the waist, leaving its vent free below.
      centre = hunt ? 8 : 9;
      const sideWaist = slice(side, sideHead + panelSideCount + 1, sideHead + panelSideCount);
      const frontWaist = hem.slice().reverse().map(run => on(F, reverseRun(run)));
      const skirtWaist = slice(skirt, 0, 1);
      if (clerical) {
        // The long seam is buried in the pleat. Catch the head from
        // 34/38 to the seam, folding the last half inch onto itself.
        pair('sideSeam', on(B, slice(back, 7, 8)), on(K, slice(skirt, 7, 5)));
        pair('centreFold', on(B, slice(back, 6, 7)), on(K, slice(skirt, 10, 9)));
        pair('centreFold', on(K, slice(skirt, 7, 8)), on(K, slice(skirt, 9, 8)));
      } else {
        pair('sideSeam', on(B, slice(back, centre - 2, centre - 1)), on(K, slice(skirt, skirt.segments.length, -1)));
      }
      if (clerical || hunt) {
        // Walk from the front corner to the dart without ease. Put
        // skirt fullness around the side seam, clear of the fastening.
        const outer = frontWaist[1]!;
        const split = edgeLength(skirtWaist) - edgeLength(outer.run);
        chain('waistSeam', [on(S, sideWaist), frontWaist[0]!], [on(K, h.head(skirtWaist, split))]);
        pair('waistSeam', outer, on(K, h.tail(skirtWaist, split)));
      } else {
        chain('waistSeam', [on(S, sideWaist), ...frontWaist], [on(K, skirtWaist)]);
      }
      if (hunt) {
        const extension = slice(front, hemIndex, hemIndex - 1);
        const edge = slice(skirt, 1, 2);
        const join = h.head(edge, edgeLength(extension));
        // 59 already excludes the ½″ turning at 45. Finish the skirt
        // at the same stitch and run directly from there to 46.
        rings.skirt = ring({ start: skirt.start, segments: [
          skirt.segments[0]!, ...join.segments, ...skirt.segments.slice(2),
        ] });
        pair('waistSeam', on(F, extension), on(K, join));
      }
    }
  } else {
    const onto = on(B, slice(back, backSide, backHem));
    const moving = on(F, slice(front, frontHead, frontHead - sideCount));
    if (raf) seams.push({ join: 'sideSeam', onto, moving, marks: [at('balance mark (back)').y], construction: { kind: 'pressedOpen' } });
    else pair('sideSeam', onto, moving);
    centre = backHem + 1;
  }
  if (naval) {
    // Sew 50–49 and 48–O down the centre. The short horizontal edge
    // folds back onto itself, independently on each half of the coat.
    mirrors.push({ join: 'centreBackSeam', edge: on(B, slice(back, centre + 1, centre)) });
    mirrors.push({ join: 'centreBackSeam', edge: on(B, slice(back, centre + 3, centre + 2)) });
    const head = slice(back, centre + 1, centre + 2);
    const half = edgeLength(head) / 2;
    pair('centreFold', on(B, h.head(head, half)), on(B, reverseRun(h.tail(head, half))));
  } else if (raf) {
    // The upper back is cut on the double. Keep the lower vent edges free.
    mirrors.push({ join: 'centreBackSeam', edge: on(B, slice(back, centre + 6, centre + 4)) });
    const head = slice(back, centre + 6, centre + 7);
    const half = edgeLength(head) / 2;
    pair('centreFold', on(B, h.head(head, half)), on(B, reverseRun(h.tail(head, half))));
  } else mirrors.push({ join: 'centreBackSeam', edge: on(B, reverseRun(slice(back, centre))) });

  const backScye = slice(back, 2, backEndIndex);

  const frontScye = slice(front, armEnd, 0);
  const sewnFront = great ? undefined : sewnScye(rings, F, 0, armEnd, true);
  // A fish dart enters and leaves the hem at the same point. Begin
  // its loop on the side encountered first walking the hem, right to left.
  const marked = darts.find((d) => d.kind === 'underarm');
  const underarm = marked && { ...marked, tipUp: h.crossing(reverseRun(sewnFront?.run ?? frontScye), marked.tipUp, marked.tipDown) };
  if (mess || patrol) {
    rings.forepart = h.forepartWithDartList(rings.forepart!, darts.filter(d => d.kind === 'front'), hem[0]!.start, hemIndex);
  }
  if (underarm) {
    rings.forepart = h.forepartWithDartList(
      rings.forepart!,
      [underarm, ...darts.filter((d) => d.kind === 'front')],
      hem[0]!.start,
      hemIndex,
    );
  }
  const backDart = darts.find((d) => d.kind === 'back');
  if (backDart) rings.back = h.forepartWithDartList(rings.back!, [backDart], point(back, backHem), backHem);
  const chest = at('1').y;
  const setIn = great ? measureSetIn(frontScye, backScye, {
    frontX: at('front pitch').x,
    backY: at(raf ? 'S' : 'back pitch').y,
  }) : undefined;
  let sleeveMatch: { piece: string; at: Point };
  if (setIn) {
    const coat = overcoatSleeve(34, { chest: m.chest, forearm: 19, cuff: 14, scye: setIn.scye }, setIn);
    const fitted = setInSleeves(h, coat, setIn, seams);
    Object.assign(rings, fitted.rings);
    sleeveMatch = fitted.sleeveMatch;
  } else {
    // Diagram 15 for the jacket cuts. On 48, transfer 22 to the half-depth line at 17, above the blade seam.
    if (!side) rings.back = closeBackStep(rings.back!, backEndIndex);
    if (mess) {
      // Fold both net steps so the blade and side seams reach the scye
      // at 28 and 26 even before the undersleeve is set in.
      const blade = closeBackStep(rings.sidebody!, 1);
      rings.sidebody = closeBackStep(blade, sideScyeStart + 1);
    }
    const station = point(front, turnIndex);
    const sewnBack = sewnScye(rings, B, 2, backEndIndex);
    const at17 = (run: Path) => h.crossing(run, at('17'), {x: at('17').x + 1, y: at('17').y});
    const rear = mess ? at17(sewnBack.run) : side ? point(back, 3) : { x: point(back, backEndIndex).x, y: chest / 2 };
    const x = station.x - 0.625;
    const sleeve = fitCpgSleeve(h, {
      front: sewnFront!,
      back: sewnBack,
      pitchAboveSide: mess,
      ...(side && { side: sewnScye(rings, S, sideScyeStart, sideScyeStart + 1) }),
      pitch: h.crossing(slice(front, turnIndex, 0), { x, y: 0 }, { x, y: 1 }),
      rear, depth: rear.y - chest, rise: station.y - chest,
      frontTo29: edgeLength(slice(front, armEnd, turnIndex)),
      backTo22: mess ? h.lengthTo(backScye, at17(backScye)) : side ? edgeLength(backScye) : h.lengthTo(backScye, rear),
    });
    Object.assign(rings, sleeve.rings);
    seams.push(...sleeve.seams);
    sleeveMatch = { piece: 'topsleeve', at: sleeve.match };
  }

  // A fitted stand, walked from centre back to the gorge. Width and rise
  // are estimates. Keep the shoulder match as an explicit stand vertex.
  const neck = slice(back, 0, 1);
  // Diagram 47 sews through 55 to centre front at 54. Leave 54–56 free.
  const shortNeck = patrol || key === 'cpg-army-no1-jacket' || key === 'cpg-army-greatcoat' || raf;
  const frontNeck = slice(front, neckStart, neckStart + (shortNeck ? 1 : 2));
  if (hunt) {
    const rim = rings.forepart!;
    rings.forepart = { ...rim, stretches: [
      ...rim.stretches.slice(0, huntNotch),
      { by: 0, dart: 'wedge', segments: [line(flipPoint(at('14'))), line(flipPoint(at('56')))] },
      ...rim.stretches.slice(huntNotch + 1),
    ] };
  }
  const gorge = hunt ? undefined : darts.find((d) => d.kind === 'gorge');
  // Diagram 53 puts half the mouth on the free lapel. Only the first
  // stretch, up to the inside leg, belongs to the collar stand.
  const neckRuns =
    raf ? [frontNeck] : key === 'cpg-army-greatcoat' ? cutWedge(gorge, slice(front, 4, 6), 4).slice(0, 1) : cutWedge(gorge, frontNeck, neckStart);
  // On the peaked fronts the curved neck ends where the straight gorge begins.
  // Only the curved part is sewn to the stand. The rest joins the fall.
  const peaked = hunt || mess || naval || key === 'cpg-naval-reefer-jacket';
  let collarRuns = peaked ? [slice(front, neckStart, neckStart + 1)] : neckRuns;
  let lapelRuns = peaked ? [h.tail(neckRuns[0]!, edgeLength(collarRuns[0]!)), ...neckRuns.slice(1)] : [];
  const rafFoot = raf ? at('break') : undefined;
  if (rafFoot && gorge) {
    // Use the actual break below 19. Close the dart down from 28
    // before walking the fall, excluding its mouth from the seam.
    const split = h.lengthTo(frontNeck, h.crossing(frontNeck, at('30'), rafFoot));
    const stand = h.head(frontNeck, split);
    const curve = h.tail(frontNeck, split);
    // The extra sewn length past 28 is estimated from the photograph.
    const peakEdge = slice(front, 5, 6);
    const inset = 1.5;
    const straight = h.head(h.tail(peakEdge, gorge.width), inset);
    collarRuns = [stand];
    lapelRuns = [curve, straight];
    // Retain exact roll and notch vertices when the rim is resampled.
    const rim = rings.forepart!;
    rings.forepart = { ...rim, stretches: [
      ...rim.stretches.slice(0, 4),
      ...ring(stand).stretches, ...ring(curve).stretches,
      { by: 0, dart: 'wedge', segments: [line(flipPoint(gorge.tipDown)), line(flipPoint(straight.start))] },
      ...ring(straight).stretches,
      ...ring(h.tail(peakEdge, inset + gorge.width)).stretches,
      ...rim.stretches.slice(6),
    ] };
  }
  if (setIn) {
    // Preserve the pitch vertices after the collar and dart insertions.
    for (const [label, index, segments] of [
      [B, 2, [...setIn.upperBack.segments, ...setIn.lowerBack.segments]],
      [F, 1, reverseRun({ start: point(front, turnIndex), segments: [
        setIn.upperFront.segments[1]!, setIn.lowerFront.segments[0]!,
      ] }).segments],
    ] as const) {
      const rim = rings[label]!;
      rings[label] = { ...rim, stretches: [
        ...rim.stretches.slice(0, index),
        ...ring({ start: point(label === B ? back : front, index), segments: [...segments] }).stretches,
        ...rim.stretches.slice(index + 1),
      ] };
    }
  }
  const gorgeLength = lapelRuns.reduce((sum, r) => sum + edgeLength(r), 0);
  const shoulder = edgeLength(neck),
    span = shoulder + collarRuns.reduce((sum, r) => sum + edgeLength(r), 0);
  const free = slice(front, frontNeck.segments.length + neckStart + (hunt ? 1 : 0), frontHead - sideCount);
  // Walk the roll to the same point on the forepart and on the stand.
  const y = hunt ? rows[2]!.y + 0.75 : chest - (great ? 1.25 : 2.5);
  const foot = highNeck ? undefined : naval ? at('break') : rafFoot ??
    (mess ? at('44') : h.crossing(free, { x: 0, y }, { x: 1, y }));
  const roll = foot && (peaked || raf ? collarRuns[0]!.segments.at(-1)!.to
    : h.crossing(frontNeck, foot, { x: frontNeck.start.x + 1, y: frontNeck.start.y }));
  // The mess revers curves into its point. Match the tangent at the
  // gorge and use the full chord only to size the end.
  const topEdge = free.segments[0];
  // Walk the sewn portion of 56–57 from the closed notch at 53.
  const rising = topEdge && peaked
    ? { gorge: frontNeck, point: hunt
        ? { x: topEdge.to.x + at('53').x - at('56').x, y: topEdge.to.y } : topEdge.to,
        ...(topEdge.kind === 'cubic' && { departure: topEdge.c1 }) } : undefined;
  const turned = highNeck ? undefined : turnedCoatCollar(shoulder, span, great ? 4 : 3, gorgeLength, raf ? 'raf' : mess ? 'mess' : 'plain', rising);
  // The three upright uniforms have a stand only.
  const cb = { x: 0, y: 0 };
  // Keep the raised clerical stand the same sewn length as 19–55–54.
  const standEnd = clerical ? shoulder + Math.sqrt((span - shoulder) ** 2 - 0.375 ** 2) : span;
  const collar: Path = turned?.path ?? {
    start: cb,
    segments: [
      line({ x: shoulder, y: 0 }),
      line({ x: standEnd, y: 0.375 }),
      line({ x: standEnd - 0.25, y: 1.875 }),
      line({ x: 0, y: 1.5 }),
      line(cb),
    ],
  };
  rings.collar = ring(collar);
  pair('collar', on('collar', turned?.back ?? slice(collar, 0, 1)), on(B, neck));
  chain(
    'collar',
    [on('collar', turned?.front ?? slice(collar, 1, 2))],
    collarRuns.map((run) => on(F, run)),
  );
  if ((hunt || mess) && turned?.peakEnd) {
    // Sew up the rising edge of the revers, leaving the outer
    // point free. Leave ⅛″ of collar beyond the last stitch.
    const sewn = edgeLength(turned.peakEnd) - 0.125;
    const peakStart = hunt ? huntNotch + 1 : neckStart + frontNeck.segments.length;
    const peak = slice(front, peakStart, peakStart + 1);
    const split = (label: string, index: number, edge: Path) => {
      const rim = rings[label]!;
      const joined = h.head(edge, sewn);
      const freeEnd = h.tail(edge, sewn);
      // Open the tip five degrees away from the lapel.
      const angle = 5 * Math.PI / 180;
      const freeTip = label === F ? freeEnd : h.mapPath(freeEnd, q => {
        const a = freeEnd.start, dx = q.x - a.x, dy = q.y - a.y;
        return { x: a.x + dx * Math.cos(angle) - dy * Math.sin(angle),
          y: a.y + dx * Math.sin(angle) + dy * Math.cos(angle) };
      });
      rings[label] = { ...rim, stretches: [
        ...rim.stretches.slice(0, index), ...ring(joined).stretches,
        ...ring(freeTip).stretches, ...rim.stretches.slice(index + 1),
      ] };
      return on(label, reverseRun(joined));
    };
    const corner = collar.segments.findIndex(s => s.to === turned.peakEnd!.start) + 1;
    // Cutting the mess gorge dart replaces one stretch with two legs
    // of the gorge and the wedge between them.
    const peakIndex = peakStart + (mess ? 2 : 0);
    pair('gorge', split('collar', corner, turned.peakEnd), split(F, peakIndex, peak));
  }
  if (lapelRuns.length && turned) {
    // Traverse the gorge from notch to roll, in the same order on both pieces.
    chain('gorge', [on('collar', reverseRun(turned.gorge))], lapelRuns.reverse().map(r => on(F, reverseRun(r))));
  }
  mirrors.push({ join: 'centreBackSeam', edge: on('collar', slice(collar, collar.segments.length, -1)) });
  if (patrol || clerical) mirrors.push({ join: 'fastening', edge: on('collar', slice(collar, 2, 3)) });
  const folds = turned ? h.pressed('collar', turned.roll) : {};
  let crease: readonly [Point, Point] | undefined;
  let facing: FacingCut | undefined;
  if (foot && roll) {
    // The first free segment runs from the gorge to the lapel point.
    // This also picks up the hunting lapel after joining it to the front.
    facing = { piece: F, point: free.segments[0]!.to, chest };
    crease = [foot, roll];
    Object.assign(folds, h.pressed(F, crease));
  }
  const centreX = at(
    key === 'cpg-naval-greatcoat'
      ? '12'
      : key === 'cpg-army-greatcoat'
        ? '21'
        : key === 'cpg-raf-greatcoat'
          ? '18'
          : key === 'cpg-raf-service-jacket'
            ? '15'
            : key === 'cpg-army-no1-jacket'
              ? '28'
              : mess
                ? '11'
                : '14',
  ).x;
  const spacing = 2.5;
  const buttons = patrol || clerical ? showButtons : mess ? [{ x: centreX - 0.625, y: waist + 0.75 }, { x: centreX - 0.875, y: waist - 1.5 }] : [
    { x: centreX, y: waist + spacing },
    { x: centreX, y: waist },
  ];
  const double = hunt || great || key === 'cpg-naval-reefer-jacket';
  const sewn = garmentSewingPlan(rings, {
    seams, mirrors, ties: double ? [] : [{ piece: F, at: buttons }],
    ...(raf && { skipNotchDarts: [B] }),
  });
  if (mess) {
    // The plan samples about every quarter inch. Put the shared BP stitch
    // on the exact half-depth line, retaining the separate blade corner.
    for (const suffix of ['', ' mirrored']) {
      const back = sewn.panels.find(p => p.label === B + suffix)!;
      const cap = sewn.seams.find(s => s.a === back.label && s.b === 'topsleeve' + suffix)!;
      const i = cap.pairs.at(-1)![0];
      const q = back.points[i]!, before = back.points[i-1]!;
      const y = -at('17').y;
      const t = (y - q.y) / (before.y - q.y);
      Object.assign(q, { x: q.x + t*(before.x-q.x), y });
    }
  }
  const drafted = underarm ? h.joinDartToScye(sewn, underarm.tipUp) : sewn;
  const shell = skirt ? openVent(drafted, 'centre', m.fullLength! - m.naturalWaist - 1, 1.25, hunt ? { hook: 1 } : undefined) : drafted;
  const creases = clerical && skirt ? {
    ...h.pressed(B, [at('34'), { x: at('34').x, y: at('4').y }]),
    ...h.pressed(K, flatten(slice(skirt, 7, 5), 0.005).map(q => ({ x: q.x + skirtInlay - pleatDepth, y: q.y }))),
  } : {};
  const inner = centreX - 2.5,
    outer = centreX + 2.5;
  const lapelEyes = naval ? 2 : raf ? 1 : 0;
  const frontTies = rows.slice(lapelEyes).map(({ x, y }) =>
    [{ x, y: -y }, { x: x - 2 * centreX, y: -y }] as const);
  if (hunt) {
    // Inside jigger opposite the bottom working button.
    const [eye, button] = frontTies[0]!;
    frontTies.push([{ x: -button.x, y: button.y }, { x: -eye.x, y: eye.y }]);
  }
  const plan = double
    ? {
        ...shell,
        ...(hunt && { seams: shell.seams.map(s => s.b.startsWith('skirt') ? { ...s, evenStitches: true } : s) }),
        ...(raf && { mirrorGrid: true, backPleat: {
          start: 0, top: rafPleat.top, hem: rafPleat.hem, length: -at('4').y,
          waist: -waist, waistPleat: (at('2').x + at('13').x - rafPleat.intake) / 2,
          waistLength: rafPleat.waistLength, intake: rafPleat.intake,
          vent: { chest: -chest, suppression: at('2').x, release: rafPleat.release, returnX: -2 },
        } }),
        ...(naval && { mirrorGrid: true, backPleat: {
          start: -at('48').y, top: -at('49').x, hem: -at('50').x, length: -at('50').y,
          waist: -waist, waistPleat: at('37').x, waistLength: navalPleat.waistLength, intake: at('B').x,
        } }),
        ties: [
          {
            join: 'fastening' as const,
            a: F,
            b: 'forepart mirrored',
            // Below the break each eye works to its opposite button.
            at: hunt || lapelEyes ? frontTies : [
              [
                { x: outer, y: -waist },
                { x: -inner, y: -waist },
              ] as const,
              [
                { x: inner, y: -waist },
                { x: -outer, y: -waist },
              ] as const,
            ],
          },
        ],
      }
    : shell;
  // The slanting rows on the mess fronts are decorative. The concealed
  // centre fastening must not pull the two rows together.
  const buttonMarks = hunt || lapelEyes ? rows.flatMap(({ x, y }, i) => [
    { x: 2 * centreX - x, y, mirrored: i < lapelEyes },
    { x, y, mirrored: false, buttonhole: true, holeOnly: i < lapelEyes },
  ]) : mess
    ? showButtons.flatMap(q => [{ ...q, mirrored: false }, { ...q, mirrored: true }])
    : double
      ? (great ? rows.map(q => q.y) : [waist + spacing, waist, waist - spacing]).flatMap((y) => [
          { x: inner, y, mirrored: false },
          { x: outer, y, mirrored: false, buttonhole: true },
        ])
      : h.singleBreasted(buttons, buttons.length);
  return {
    plan: rising ? { ...plan, peakedLapel: true, collarOverShoulders: true } : plan,
    creases,
    waist,
    folds,
    buttonMarks,
    ...(patches && { pockets: {
      style: 'patch' as const,
      hip: patches.hip.map((p, i, outline) => [p, outline[(i + 1) % outline.length]!] as const),
      patchFlap: patches.hipFlap, breast: patches.breast, breastFlap: patches.breastFlap,
    } }),
    ...((raf || naval) && { pockets: { style: 'flap' as const,
      hip: flapRun({ back: at('pocket back'), front: at('pocket front') },
        { depth: naval ? 3 : 2.5, frontRound: naval ? 0 : 0.125, backKick: 0, sides: 'plumb' }) } }),
    ...(facing && { facing }),
    canvas: h.mtocCanvas(plan, waist, chest, crease, underarm),
    sleeveMatch,
  };
}

export function cpgUniformPlans(h: SewingHelpers): Record<string, DrapeEntry> {
  const entries: Record<string, DrapeEntry> = Object.fromEntries(
    CPG_UNIFORMS.map((mod) => [
      mod.key,
      {
        family: 'torso',
        ...(mod.key.endsWith('-greatcoat') && { frontButtonDiameter: OVERCOAT_BUTTON_DIAMETER }),
        figures: [],
        form: () => 'plain' as const,
        build: () => build(mod, h),
        drafted: () =>
          mod.name +
          ' · example measures, body basted on cut edges. ' +
          (mod.key.endsWith('greatcoat') ? 'Diagram 34 overcoat sleeve with estimated pitch, length and widths.' : 'Diagram 15 sleeve fitted on ¼″ stitching lines with estimated pitch, length and widths.') +
          ' Estimated collar, canvas and fastenings.' +
          (mod.key === 'cpg-clerical-frock-coat' ? ' Estimated tail pleats with waist tacks and a separate centre vent.' : ['cpg-naval-greatcoat', 'cpg-raf-greatcoat'].includes(mod.key) ? ' Folded back with waist tacks and a surface-mounted half-belt.' : ' Hidden pleat cloth and separate belts omitted.') +
          (mod.key === 'cpg-hunt-frock-coat' ? ' Rounded front hem as indicated on Diagram 46.' : ''),
      } satisfies DrapeEntry,
    ]),
  );
  // Show the dedicated Diagram 34B fitting on the same Diagram 56 body.
  entries[RAF_SLEEVE.key] = { ...entries['cpg-raf-greatcoat']!, variant: 'set into the RAF greatcoat' };
  return entries;
}
