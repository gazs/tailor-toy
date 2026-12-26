import { cpgPeakEnd, FREE_TIP } from '../draft/peakMouth';
import { wholeBack } from './wholeBack';
import { tuned, type SeamFigure } from '../draft/figures';
import { defaultStandHeight, fittedStandCollar } from '../draft/mtoc2/standCollar';
import { peakCollarTip, openPeakTip } from './peakCollar';
import { armyPleat, navalPleat, rafPleat, skirtInlay, pleatDepth } from '../draft/cpg/uniforms/backPleat';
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
import { add, cross, dot, rotate, sub } from '../geom/vec';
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

// GUESSED: how far a notched collar's end opens off the run of the gorge, and its length.
// The angle is the Diagram 14 collar's, off Marsh's template. Diagram 58A prints 2″ for 9–10
// with a seam at 9. The net length follows MTOC Diagram 25's 1½″.
const NOTCH_OPENING = 62 * Math.PI / 180;
const NOTCH_END = 1.5;
// The hunt lapel keeps the book's 56–57, but its edge falls once turned, so the tailor has the
// collar end as a notch. All three come off the tailor's line on the hung coat, not the book. The
// collar is sewn this far along 56–57, then a 2″ end opens this far off it to its own point.
const HUNT_GORGE = 1.625;
const HUNT_OPENING = 28 * Math.PI / 180;
const HUNT_END = 2;
// GUESSED: where the reshaped fall leaves the blank, in eighteenths back from the front. Diagram
// 58 sweeps 6–10 in one line on both lapels, so join behind the shoulder.
const FALL_JOIN = 8;

// Diagram 58B gives the 2″ peak end for a jacket's 2″ fall. The deeper overcoat falls of the
// ulster and naval greatcoat carry the end up a long lapel, as 58D draws, to Marsh's mark.
const JACKET_WIDTH = 3.25;

// Fig. 7.18, turned through 90 degrees into the coat's drafting axes.
// Keep the two independent outlines and the sloped end. Grade the CB
// depth to the style, then walk the neckline before marking the shoulder.
export function turnedCoatCollar(
  shoulder: number, span: number, width: number, gorgeLength = 0,
  style: 'plain' | 'lounge' | 'peak' | 'notch' | 'raf' | 'army' | 'dinner' | 'morning' | 'shawl' = 'plain',
  rising?: { gorge: Path; point: Point; departure?: Point; stand?: number; sewnLength?: number; opens?: boolean },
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
  const stand = rising?.stand ?? (style === 'peak' || style === 'lounge' ? 1 : 1.125);
  const roll = Array.from({ length: 19 }, (_, i) => {
    const u = i / 18;
    const t = Math.max(0, (u * span - shoulder) / (span - shoulder));
    return at(u, 1 - stand * 25.4 / breadth * (gorgeLength ? 1 - t * t : 1));
  });
  if (gorgeLength) roll[18] = end;
  // Estimate the angle for each style. Walk the seam from the turned
  // front, excluding the dart mouth on the mess jacket.
  const raf = style === 'raf';
  const notched = style === 'notch' || style === 'lounge';
  const gorgeAngle = raf ? 40 : style === 'morning' ? 28 : style === 'dinner' || notched ? 20 : 35;
  const angle = gorgeAngle * Math.PI / 180;
  const notch = { x: end.x + gorgeLength * Math.cos(angle), y: end.y + gorgeLength * Math.sin(angle) };
  const gorge: Path = { start: end, segments: gorgeLength ? [line(notch)] : [] };
  let finish: Segment[] = [line(fall.start), ...fall.segments];
  let peakEnd: Path | undefined;
  if (notched) {
    const tip = { x: notch.x + NOTCH_END * Math.cos(angle + NOTCH_OPENING), y: notch.y + NOTCH_END * Math.sin(angle + NOTCH_OPENING) };
    const join = point(fall, FALL_JOIN);
    peakEnd = { start: notch, segments: [line(tip)] };
    finish = [line(tip), { kind: 'cubic', c1: { x: tip.x - 1.25, y: tip.y + 0.25 },
      c2: { x: join.x + 1.5, y: join.y }, to: join }, ...fall.segments.slice(FALL_JOIN)];
  } else if (style === 'shawl') {
    // The seam reaches the rim. Blend directly into the fall without a step.
    const join = point(fall, 7);
    finish = [{ kind: 'cubic', c1: { x: notch.x - 1.25, y: notch.y + 0.75 },
      c2: { x: join.x + 1.5, y: join.y }, to: join }, ...fall.segments.slice(7)];
  } else if (rising) {
    const edge = peakCollarTip(rising.gorge, rising.point, gorgeLength ? gorge : front, rising.departure, rising.sewnLength, width > JACKET_WIDTH);
    const join = point(fall, FALL_JOIN);
    peakEnd = { start: notch, segments: [line(edge)] };
    const turn = Math.atan2(edge.y - notch.y, edge.x - notch.x) + HUNT_OPENING;
    const tip = { x: edge.x + HUNT_END * Math.cos(turn), y: edge.y + HUNT_END * Math.sin(turn) };
    const reach = (tip.x - join.x) / 3;
    finish = rising.opens ? [line(edge), line(tip), { kind: 'cubic', c1: { x: tip.x - reach, y: tip.y + (join.y - tip.y) / 3 },
      c2: { x: join.x + reach, y: join.y }, to: join }, ...fall.segments.slice(FALL_JOIN)] : [line(edge), { kind: 'cubic', c1: { x: edge.x - 1.25, y: edge.y + 0.25 },
      c2: { x: join.x + 1.5, y: join.y }, to: join }, ...fall.segments.slice(FALL_JOIN)];
  } else if (style === 'army') {
    // The 1940 Pattern photograph shows a broad, softly rounded end.
    // Carry the fall out across the chest, leaving an open lapel notch.
    const join = point(fall, 7);
    const tip = { x: notch.x + 1.125, y: notch.y + 3.25 };
    finish = [
      line({ x: tip.x - 0.1875, y: tip.y - 0.54 }),
      { kind: 'cubic', c1: { x: tip.x - 0.0625, y: tip.y - 0.18 },
        c2: { x: tip.x - 0.1875, y: tip.y + 0.0125 }, to: { x: tip.x - 0.5625, y: tip.y + 0.0375 } },
      { kind: 'cubic', c1: { x: tip.x - 2.25, y: tip.y + 0.15 },
        c2: { x: join.x + 2, y: join.y }, to: join }, ...fall.segments.slice(7),
    ];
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

const standHeight: SeamFigure = {
  key: 'cpgStandHeight', label: 'Stand collar height', unit: 'in',
  min: 1.75, max: 2.25, step: 0.125, value: defaultStandHeight, basis: 'guessed',
  why: 'CPG fitting height within the range in MTOC Vol. II, Diagram 71, Section A.',
};

function build(mod: (typeof CPG_UNIFORMS)[number], h: SewingHelpers, height: number) {
  const m = mod.exampleMeasures;
  const number = Number(/^Diagrams? (\d+)/.exec(mod.source.at)![1]);
  const draft = uniform(number, m);
  const { pieces, table, darts, patches, hipWelt, breastWelt, buttons: showButtons, rows, armEnd, turnIndex, backEndIndex } = draft;
  const points = new Map(table.map((t) => [t.id, t.at]));
  const at = (id: string) => points.get(id)!;
  const waist = at('2').y;
  const key = mod.key;
  const hunt = key === 'cpg-hunt-tail-coat';
  const patrol = key === 'cpg-patrol-jacket';
  const mess = key === 'cpg-mess-jacket';
  const reefer = number === 50;
  const service = number === 54;
  const raf = key === 'cpg-raf-greatcoat';
  const naval = key === 'cpg-naval-greatcoat';
  const great = key.endsWith('greatcoat');
  const clerical = number === 47;
  const longArmy = number === 53;
  const army = number === 52;
  const highNeck = clerical || patrol || army;
  const paths = new Map(pieces.map((q) => [q.label, h.mapPath(q.path, flipPoint)]));
  // Fold the two short cuts between 27 and 28 as one step at the
  // blade join. The blade seam ends at 27 on both panels.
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
          ...skirt.segments.slice(4),
        ],
      };
  }
  let back = paths.get(B)!,
    front = paths.get(F)!;
  const sideCount = raf ? 5 : 3;
  const backSide = backEndIndex + (!raf && !side ? 1 : 0);
  const backHem = backSide + sideCount;
  if (reefer) {
    // Fold both slit facings away. Keep tack and foot as separate vertices.
    back = { ...back, segments: [...back.segments.slice(0, backHem - 1), ...back.segments.slice(backHem + 1)] };
    front = { ...front, segments: [...front.segments.slice(0, -6), ...front.segments.slice(-4)] };
  }
  if (service) {
    // Walk the fold 7–tack. openVent adds the return to the underlap only.
    back = { ...back, segments: [...back.segments.slice(0, backHem + 1), ...back.segments.slice(backHem + 3)] };
  }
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
  const sideScyeStart = mess || skirt ? 2 : 1;
  const sideHead = sideScyeStart + 2;
  const frontHead = front.segments.length - (raf ? 0 : 1);
  const panelSideCount = army ? 4 : patrol ? 3 : 2;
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
    // D52 leaves the last two stretches (tack to hip and hip to hem) free.
    const sewnCount = army ? 2 : panelSideCount;
    pair('sideSeam', on(S, slice(side, sideHead, sideHead + sewnCount)), on(F, slice(front, frontHead, frontHead - sewnCount)));
    centre = bladeEnd + 1;
    if (skirt) {
      // The tail hangs from the skirt seam. Stop the centre-back join
      // at the waist, leaving its vent free below.
      centre = hunt ? 8 : 9;
      const sideWaist = slice(side, sideHead + panelSideCount + 1, sideHead + panelSideCount);
      const frontWaist = hem.slice().reverse().map(run => on(F, reverseRun(run)));
      rings.skirt = ring(skirt);
      const skirtWaist = slice(skirt, 0, 1);
      if (clerical) {
        // The long seam is buried in the pleat. Catch the head from
        // 34/38 to the seam, folding the last half inch onto itself.
        pair('sideSeam', on(B, slice(back, 7, 8)), on(K, slice(skirt, 7, 5)));
        pair('centreFold', on(B, slice(back, 6, 7)), on(K, slice(skirt, 10, 9)));
        pair('centreFold', on(K, slice(skirt, 7, 8)), on(K, slice(skirt, 9, 8)));
      } else {
        pair('sideSeam', on(B, slice(back, centre - 2, centre - 1)), on(K, slice(skirt, skirt.segments.length, -2)));
      }
      // Walk the button stand to the front dart without any gathering.
      const outer = frontWaist[1]!;
      const split = edgeLength(skirtWaist) - edgeLength(outer.run);
      const inner = frontWaist[0]!;
      const rear = edgeLength(sideWaist);
      const surplus = split - rear - edgeLength(inner.run);
      if (number === 46 && surplus > 0.25) {
        // Close a skirt dart at the side seam. Leave ⅛″ ease at
        // the waist and release the full paper width over the hip.
        const before = h.head(skirtWaist, rear + 0.0625);
        const after = h.tail(skirtWaist, split - edgeLength(inner.run) - 0.0625);
        const a = before.segments.at(-1)!.to, b = after.start;
        const tip = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 - 5 };
        rings.skirt = { ...rings.skirt, stretches: [
          ...ring(before).stretches,
          { by: 0, dart: 'wedge', segments: [line(flipPoint(tip)), line(flipPoint(b))] },
          ...ring(after).stretches, ...rings.skirt.stretches.slice(1),
        ] };
        pair('waistSeam', on(S, sideWaist), on(K, before));
        pair('waistSeam', inner, on(K, h.head(after, edgeLength(inner.run) + 0.0625)));
      } else {
        chain('waistSeam', [on(S, sideWaist), inner], [on(K, h.head(skirtWaist, split))]);
      }
      pair('waistSeam', outer, on(K, h.tail(skirtWaist, split)));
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
    const onto = on(B, slice(back, backSide, reefer ? backHem - 1 : backHem));
    const moving = on(F, slice(front, frontHead, frontHead - sideCount + (reefer ? 1 : 0)));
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
  } else if (longArmy) {
    // Sew the buried return and the short centre seam down to the vent.
    for (const i of [2, 4])
      mirrors.push({ join: 'centreBackSeam', edge: on(B, slice(back, centre + i + 1, centre + i)) });
    for (const i of [3, 5]) {
      const edge = slice(back, centre + i, centre + i + 1);
      const half = edgeLength(edge) / 2;
      pair('centreFold', on(B, h.head(edge, half)), on(B, reverseRun(h.tail(edge, half))));
    }
  } else if (army) {
    mirrors.push({ join: 'centreFold', edge: on(B, slice(back, centre)) });
  } else mirrors.push({ join: 'centreBackSeam', edge: on(B, reverseRun(slice(back, service ? centre + 1 : centre))) });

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
  let messPitch: Point | undefined;
  let sleeveMatch: { piece: string; at: Point };
  if (setIn) {
    const coat = overcoatSleeve(34, { chest: m.chest, forearm: 19, cuff: 14, scye: setIn.scye }, setIn);
    const fitted = setInSleeves(h, coat, setIn, seams);
    Object.assign(rings, fitted.rings);
    sleeveMatch = fitted.sleeveMatch;
  } else {
    // Transfer Diagram 14's 22 to the level of 17 on the mess jacket.
    // Diagram 15 takes the shoulder distance on paper and the sleeve
    // walk on the inset scye. Both stop short of the blade seam at 27.
    if (!side) rings.back = closeBackStep(rings.back!, backEndIndex);
    if (mess || skirt) rings.sidebody = closeBackStep(rings.sidebody!, 1);
    const station = point(front, turnIndex);
    const sewnBack = sewnScye(rings, B, 2, backEndIndex);
    if (mess) messPitch = h.crossing(sewnBack.run, at('17'), { x: at('17').x + 1, y: at('17').y });
    const rear = messPitch ?? (side ? point(back, 3) : { x: point(back, backEndIndex).x, y: chest / 2 });
    const x = station.x - 0.625;
    const sleeve = fitCpgSleeve(h, {
      front: sewnFront!,
      back: sewnBack,
      pitchAboveSide: mess,
      ...(side && { side: sewnScye(rings, S, sideScyeStart, sideScyeStart + 1) }),
      pitch: h.crossing(slice(front, turnIndex, 0), { x, y: 0 }, { x, y: 1 }),
      rear, depth: rear.y - chest, rise: station.y - chest,
      frontTo29: edgeLength(slice(front, armEnd, turnIndex)),
      backTo22: mess ? h.lengthTo(backScye, at('BP')) : side ? edgeLength(backScye) : h.lengthTo(backScye, rear),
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
  const neckRuns = raf || longArmy ? [frontNeck] : cutWedge(gorge, frontNeck, neckStart);
  // On the peaked fronts the curved neck ends where the straight gorge begins.
  // Only the curved part is sewn to the stand. The rest joins the fall.
  const peaked = hunt || mess || naval || reefer;
  const notched = service || number === 46;
  let collarRuns = peaked || notched ? [slice(front, neckStart, neckStart + 1)] : neckRuns;
  let lapelRuns = peaked || notched ? [h.tail(neckRuns[0]!, edgeLength(collarRuns[0]!)), ...neckRuns.slice(1)] : [];
  const coatFoot = raf || longArmy ? at('break') : undefined;
  if (coatFoot && gorge) {
    // On 53 the neck dart straddles 28. Keep the roll clear of both legs.
    // On 56 the dart starts at 28, beyond the curved gorge.
    const half = longArmy ? gorge.width / 2 : 0;
    const split = h.lengthTo(frontNeck, h.crossing(frontNeck, at(longArmy ? 'roll' : '30'), coatFoot));
    const stand = h.head(frontNeck, split);
    const curve = h.tail(half ? h.head(frontNeck, edgeLength(frontNeck) - half) : frontNeck, split);
    // The extra sewn length past 28 is estimated from the photograph.
    const peakEdge = slice(front, 5, 6);
    const inset = longArmy ? 2 : 1.5;
    const straight = h.head(h.tail(peakEdge, gorge.width - half), inset);
    collarRuns = [stand];
    lapelRuns = [curve, straight];
    // Retain exact roll and notch vertices when the rim is resampled.
    const rim = rings.forepart!;
    rings.forepart = { ...rim, stretches: [
      ...rim.stretches.slice(0, 4),
      ...ring(stand).stretches, ...ring(curve).stretches,
      { by: 0, dart: 'wedge', segments: [line(flipPoint(gorge.tipDown)), line(flipPoint(straight.start))] },
      ...ring(straight).stretches,
      ...ring(h.tail(peakEdge, inset + gorge.width - half)).stretches,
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
  const y = hunt ? rows[2]!.y + 0.625 : chest - (great ? 1.25 : 2.5);
  const foot = highNeck ? undefined : service ? at('46') : naval ? at('break') : coatFoot ??
    (mess || reefer ? at('44') : number === 46 ? free.segments[1]!.to : h.crossing(free, { x: 0, y }, { x: 1, y }));
  const roll = foot && (peaked || coatFoot || notched ? collarRuns[0]!.segments.at(-1)!.to
    : h.crossing(frontNeck, foot, { x: frontNeck.start.x + 1, y: frontNeck.start.y }));
  // The mess revers curves into its point. Match the tangent at the
  // gorge and measure the mouth along the curved edge.
  const topEdge = free.segments[0];
  // Closing 53–14–56 swings the hunting lapel about 14. Walk 56–57 from the notch at 53.
  const fromTip = (id: string) => sub(at(id), at('14'));
  const swing = hunt ? Math.atan2(cross(fromTip('56'), fromTip('53')), dot(fromTip('56'), fromTip('53'))) : 0;
  const rising = topEdge && peaked
    ? { gorge: frontNeck, point: hunt
        ? add(at('53'), rotate(sub(topEdge.to, at('56')), swing)) : topEdge.to,
        ...(hunt && { opens: true, sewnLength: HUNT_GORGE - FREE_TIP }),
        ...((mess || reefer) && { sewnLength: cpgPeakEnd(edgeLength(slice(free, 0, 1))) - FREE_TIP }),
        ...(topEdge.kind === 'cubic' && { departure: topEdge.c1 }) } : undefined;
  const turned = highNeck ? undefined : turnedCoatCollar(shoulder, span, great ? 4 : 3, gorgeLength, notched ? 'notch' : longArmy ? 'army' : raf ? 'raf' : mess || reefer ? 'peak' : 'plain', rising);
  const collar = turned?.path ?? fittedStandCollar(span, shoulder, height);
  rings.collar = ring(collar);
  pair('collar', on('collar', turned?.back ?? slice(collar, 0, 1)), on(B, neck));
  chain(
    'collar',
    [on('collar', turned?.front ?? slice(collar, 1, 2))],
    collarRuns.map((run) => on(F, run)),
  );
  if ((hunt || mess || reefer) && turned?.peakEnd) {
    // Sew up the rising edge of the revers, leaving the outer
    // point free. Leave ⅛″ of collar beyond the last stitch, or open at the notch.
    const sewn = edgeLength(turned.peakEnd) - (hunt ? 0 : FREE_TIP);
    const peakStart = hunt ? huntNotch + 1 : neckStart + frontNeck.segments.length;
    const peak = slice(front, peakStart, peakStart + 1);
    const split = (label: string, index: number, edge: Path) => {
      const rim = rings[label]!;
      const joined = h.head(edge, sewn);
      const freeEnd = h.tail(edge, sewn);
      const freeTip = label === F ? freeEnd : openPeakTip(freeEnd);
      rings[label] = { ...rim, stretches: [
        ...rim.stretches.slice(0, index), ...ring(joined).stretches,
        ...ring(freeTip).stretches, ...rim.stretches.slice(index + 1),
      ] };
      return on(label, reverseRun(joined));
    };
    const corner = collar.segments.findIndex(s => s.to === turned.peakEnd!.start) + 1;
    // Cutting the mess or reefer gorge dart replaces one stretch with two legs
    // of the gorge and the wedge between them.
    const peakIndex = peakStart + (mess || reefer ? 2 : 0);
    pair('gorge', hunt ? on('collar', reverseRun(turned.peakEnd)) : split('collar', corner, turned.peakEnd), split(F, peakIndex, peak));
  }
  if (lapelRuns.length && turned) {
    // Traverse the gorge from notch to roll, in the same order on both pieces.
    chain('gorge', [on('collar', reverseRun(turned.gorge))], lapelRuns.reverse().map(r => on(F, reverseRun(r))));
  }
  mirrors.push({ join: 'centreBackSeam', edge: on('collar', slice(collar, collar.segments.length, -1)) });
  if (highNeck) mirrors.push({ join: 'fastening', edge: on('collar', slice(collar, 2, 3)) });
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
  const buttons = army || service || patrol || clerical || number === 46 ? showButtons : mess ? [{ x: centreX - 0.625, y: waist + 0.75 }, { x: centreX - 0.875, y: waist - 1.5 }] : [
    { x: centreX, y: waist + spacing },
    { x: centreX, y: waist },
  ];
  const double = hunt || great || reefer;
  const sampled = garmentSewingPlan(rings, {
    seams, mirrors, ties: double ? [] : [{ piece: F, at: buttons }],
    ...(raf && { skipNotchDarts: [B] }),
  });
  // Keep the pitch on the actual offset curve instead of rounding it
  // to the nearest quarter-inch sample. Both sleeve halves share it.
  const bp = messPitch;
  const sewn = bp ? { ...sampled, panels: sampled.panels.map(panel => {
    if (panel.label !== B && panel.label !== B + ' mirrored') return panel;
    const lower = sampled.seams.find(s => s.a === panel.label && s.b.startsWith('undersleeve'))!;
    const i = lower.pairs[0]![0];
    const points = panel.points.slice();
    points[i] = { x: panel.label === B ? bp.x : -bp.x, y: -bp.y };
    return { ...panel, points };
  }) } : sampled;
  const drafted = underarm ? h.joinDartToScye(sewn, underarm.tipUp) : sewn;
  const shell = army && side ? openVent(wholeBack(drafted), 'side', 0, 1, {
    coverPiece: S, back: point(side, sideHead + panelSideCount), front: point(front, frontHead - panelSideCount), rise: 0.25,
  }) : reefer ? openVent(drafted, 'side', 0, 1.25, { back: at('back hem'), front: at('front hem'), rise: 0.25 })
    : service ? openVent(drafted, 'centre', 0, 1.5, { back: at('7'), front: at('7'), rise: 0.25 })
    : skirt ? openVent(drafted, 'centre', m.fullLength! - m.naturalWaist - 1, 1.25, hunt ? { hook: 1 } : undefined) : drafted;
  const creases = clerical && skirt ? {
    ...h.pressed(B, [at('34'), { x: at('34').x, y: at('4').y }]),
    ...h.pressed(K, flatten(slice(skirt, 7, 5), 0.005).map(q => ({ x: q.x + skirtInlay - pleatDepth, y: q.y }))),
  } : {};
  const inner = centreX - 2.5,
    outer = centreX + 2.5;
  const lapelEyes = naval || longArmy ? 2 : raf ? 1 : 0;
  const frontTies = rows.slice(lapelEyes).map(({ x, y }) =>
    [{ x, y: -y }, { x: x - 2 * centreX, y: -y }] as const);
  if (hunt || reefer) {
    // Keep the jigger at the waist on 50 and at the bottom row on 45.
    const [eye, button] = frontTies[reefer ? 2 : 0]!;
    frontTies.push([{ x: -button.x, y: button.y }, { x: -eye.x, y: eye.y }]);
  }
  const plan = double
    ? {
        ...shell,
        ...(hunt && { seams: shell.seams.map(s => s.b.startsWith('skirt') ? { ...s, evenStitches: true } : s) }),
        ...(longArmy && { mirrorGrid: true, backPleat: {
          start: 0, top: armyPleat.top, hem: armyPleat.ventDepth, length: -at('4').y,
          waist: -waist, waistPleat: at('waist pleat').x - armyPleat.intake / 2,
          waistLength: armyPleat.waistLength, intake: armyPleat.intake,
          shortReturn: { chest: -chest, suppression: at('7').x, end: -at('pleat end').y, vent: -at('vent').y },
        } }),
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
            at: hunt || reefer || lapelEyes ? frontTies : [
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
  const buttonMarks = hunt || reefer || lapelEyes ? rows.flatMap(({ x, y }, i) => {
    const show = longArmy && i < lapelEyes;
    const button = show ? at(i ? 'lapel button' : 'collar button') : { x: 2 * centreX - x, y };
    return [
      ...(show ? [{ ...button, mirrored: false }] : []),
      { ...button, mirrored: i < lapelEyes },
      { x, y, mirrored: false, buttonhole: true, holeOnly: i < lapelEyes },
    ];
  }) : mess
    ? showButtons.flatMap(q => [{ ...q, mirrored: false }, { ...q, mirrored: true }])
    : double
      ? (great ? rows.map(q => q.y) : [waist + spacing, waist, waist - spacing]).flatMap((y) => [
          { x: inner, y, mirrored: false },
          { x: outer, y, mirrored: false, buttonhole: true },
        ])
      : h.singleBreasted(buttons, buttons.length);
  return {
    plan: {
      ...plan,
      ...(facing && { lapelPoint: facing.point }),
      ...(rising && { peakedLapel: true, collarOverShoulders: true }),
    },
    creases,
    waist,
    folds,
    buttonMarks,
    ...(hipWelt && { pockets: { style: 'welts' as const,
      hip: hipWelt.map((q, i) => [q, hipWelt[(i + 1) % hipWelt.length]!] as const) } }),
    ...(breastWelt && { pockets: { style: 'jets' as const, hip: [], breast: breastWelt } }),
    ...(patches && { pockets: {
      style: 'patch' as const,
      hip: patches.hip.map((p, i, outline) => [p, outline[(i + 1) % outline.length]!] as const),
      ...(patches.pleat && { pleat: patches.pleat }), ...(patches.flapButtons && { flapButtons: patches.flapButtons }),
      patchFlap: patches.hipFlap, breast: patches.breast, breastFlap: patches.breastFlap,
    } }),
    ...(great && { pockets: { style: 'flap' as const,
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
        figures: mod.exampleMeasures.standHeight ? [standHeight] : [],
        form: () => 'plain' as const,
        build: (t) => build(mod, h, tuned(standHeight, t)),
        drafted: () =>
          mod.name +
          ' · example measures, body basted on cut edges. ' +
          (mod.key.endsWith('greatcoat') ? 'Diagram 34 overcoat sleeve with estimated pitch, length and widths.' : 'Diagram 15 sleeve fitted on ¼″ stitching lines with estimated pitch, length and widths.') +
          (mod.exampleMeasures.standHeight ? ' MTOC Diagram 71 Section A stand fitted to the neckline. Estimated canvas and fastenings.' : ' Estimated collar, canvas and fastenings.') +
          (mod.key === 'cpg-clerical-frock-coat' ? ' Estimated tail pleats with waist tacks and a separate centre vent.' : mod.key.endsWith('-greatcoat') ? ' Folded back with waist tacks and a surface-mounted half-belt.' : ' Hidden pleat cloth and separate belts omitted.') +
          (mod.key === 'cpg-army-greatcoat' ? ' Diagram 53 turnback cuffs and buttoned shoulder straps.' : '') +
          (mod.key === 'cpg-hunt-frock-coat' ? ' Rounded front hem as indicated on Diagram 46.' : ''),
      } satisfies DrapeEntry,
    ]),
  );
  // Show the dedicated Diagram 34B fitting on the same Diagram 56 body.
  entries[RAF_SLEEVE.key] = { ...entries['cpg-raf-greatcoat']!, variant: 'set into the RAF greatcoat' };
  return entries;
}
