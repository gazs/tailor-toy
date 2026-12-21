import { openVent } from './vents';
import { uniform, type UniformDart } from '../draft/cpg/uniforms/uniform';
import { CPG_UNIFORMS } from '../draft/cpg/uniforms';
import { sleeveForScye } from '../draft/cpg/jackets/components';
import type { DrapeEntry, SewingHelpers } from './garments';
import { garmentSewingPlan, type GarmentJoins, type PieceRun, type SewnJoin } from '../draft/sewingPlan';
import { flipRing, flipPoint } from '../draft/pieces';
import { edgeLength } from '../geom/arclen';
import { reverseRun } from '../geom/path';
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

function build(mod: (typeof CPG_UNIFORMS)[number], h: SewingHelpers) {
  const m = mod.exampleMeasures;
  const number = Number(/^Diagrams? (\d+)/.exec(mod.source.at)![1]);
  const { pieces, table, darts } = uniform(number, m);
  const points = new Map(table.map((t) => [t.id, t.at]));
  const at = (id: string) => points.get(id)!;
  const waist = at('2').y;
  const key = mod.key;
  const hunt = key === 'cpg-hunt-tail-coat';
  const mess = key === 'cpg-mess-jacket';
  const great = key.endsWith('greatcoat');
  const highNeck = ['cpg-clerical-frock-coat', 'cpg-patrol-jacket', 'cpg-army-no1-jacket'].includes(key);
  const paths = new Map(pieces.map((q) => [q.label, h.mapPath(q.path, flipPoint)]));
  // Keep the entire sprung skirt in positive x. Torso placement uses
  // absolute x to lay the two halves, then rotates about the skirt seam.
  const side = paths.get(S),
    rawSkirt = paths.get(K);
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
  // The greatcoat backs include folded extensions. Baste on the marked
  // centre back, leaving the hidden cloth and half-belt off this mesh.
  if (great) {
    const foot = point(back, 6);
    back = {
      start: back.start,
      segments: [
        ...back.segments.slice(0, 6),
        line({ x: 0, y: foot.y }),
        ...(key.startsWith('cpg-naval') ? [] : [line({ x: 0.5, y: waist })]),
        line(back.start),
      ],
    };
  }
  // Join the hunting lapel to its forepart before meshing. Transfer the
  // lapel's outer curve between the printed gorge and waist seam endpoints.
  if (hunt) {
    const lapel = paths.get('lapel')!;
    const shift = { x: at('53').x - lapel.start.x, y: at('53').y - lapel.start.y };
    const peak = h.mapPath(slice(lapel, 0, 2), (q) => ({ x: q.x + shift.x, y: q.y + shift.y }));
    front = {
      start: front.start,
      segments: [...front.segments.slice(0, 6), ...peak.segments, ...front.segments.slice(6)],
    };
  }
  if (skirt) {
    // The tail is cut with an extension both sides of the back line.
    // Return to the marked centre, then lay the extension on one side
    // only after sampling the seam, so the two folds do not coincide.
    const hem = point(back, 8);
    back = {
      start: back.start,
      segments: [...back.segments.slice(0, 8), line({ x: 0, y: hem.y }), ...back.segments.slice(10)],
    };
  }
  if (key === 'cpg-naval-greatcoat') {
    // 27 and 28 overlap by two inches at the armhole. Baste on the
    // breast line between them so both seam heads reach the same level.
    const meet = { x: back.segments[2]!.to.x, y: at('1').y };
    const sideStart = back.segments[3]!;
    back = {
      start: back.start,
      segments: back.segments.map((s, i) =>
        i === 2
          ? { ...s, to: meet }
          : i === 3 && sideStart.kind === 'cubic'
            ? { ...sideStart, c1: { x: meet.x, y: meet.y - 2 } }
            : s,
      ),
    };
    front = { ...front, start: meet, segments: [...front.segments.slice(0, -1), line(meet)] };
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
  const hemIndex = front.segments.length - (side ? 3 : 4);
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
  // All eleven backs start at O with neck, shoulder and scye. All
  // foreparts start under the arm, with three scye curves then shoulder.
  pair('shoulderSeam', on(B, slice(back, 1, 2)), on(F, slice(front, 4, 3)));
  let centre: number;
  if (side) {
    rings.sidebody = ring(side);
    const bladeEnd = skirt || mess ? 6 : 7;
    // Pitch down to the breast junction, then to the hem. Split at that
    // junction so the panel with the shorter lower edge cannot steal pitch.
    pair('sideSeam', on(B, slice(back, 3, 4)), on(S, slice(side, 1, 0)));
    pair('sideSeam', on(B, slice(back, 4, bladeEnd)), on(S, slice(side, side.segments.length, 5)));
    pair('sideSeam', on(S, slice(side, 2, 4)), on(F, slice(front, front.segments.length, -2)));
    centre = bladeEnd + 1;
    if (skirt) {
      rings.skirt = ring(skirt);
      // The tail hangs from the skirt seam. Stop the centre-back join
      // at the waist, leaving its vent free below.
      centre = 9;
      pair('sideSeam', on(B, slice(back, 7, 8)), on(K, slice(skirt, skirt.segments.length, -1)));
      chain(
        'waistSeam',
        [
          on(S, slice(side, 5, 4)),
          ...hem
            .slice()
            .reverse()
            .map((run) => on(F, reverseRun(run))),
        ],
        [on(K, slice(skirt, 0, 1))],
      );
    }
  } else {
    pair('sideSeam', on(B, slice(back, 3, 6)), on(F, slice(front, front.segments.length, -3)));
    centre = 7;
  }
  mirrors.push({ join: 'centreBackSeam', edge: on(B, reverseRun(slice(back, centre))) });

  const backScye = slice(back, 2, 3);
  const panelScye = side ? slice(side, 1, 2) : undefined;
  const frontScye = slice(front, 3, 0);
  // A fish dart enters and leaves the hem at the same point. Begin
  // its loop on the side encountered first walking the hem, right to left.
  const marked = darts.find((d) => d.kind === 'underarm');
  const underarm = marked && { ...marked, tipUp: h.crossing(reverseRun(frontScye), marked.tipUp, marked.tipDown) };
  if (underarm) {
    rings.forepart = h.forepartWithDartList(
      rings.forepart!,
      [underarm, ...darts.filter((d) => d.kind === 'front')],
      hem[0]!.start,
      hemIndex,
    );
  }
  const backDart = darts.find((d) => d.kind === 'back');
  if (backDart) rings.back = h.forepartWithDartList(rings.back!, [backDart], point(back, 6), 6);
  const total = edgeLength(frontScye) + edgeLength(backScye) + (panelScye ? edgeLength(panelScye) : 0);
  // Diagram 15 measured on each coat. In the sidebody cuts the rear
  // pitch coincides with the panel join. On a two-piece body estimate it
  // at the same fraction of chest depth. P is ⅝ in behind the scye line.
  const frontTo29 = edgeLength(slice(front, 3, 2));
  const chest = at('1').y;
  const rise = point(front, 2).y - chest;
  const rearMark = side ? point(back, 3) : { x: point(back, 3).x, y: chest / 2 };
  const backTo22 = side ? edgeLength(backScye) : h.lengthTo(backScye, rearMark);
  const depth = rearMark.y - chest;
  const behind = point(front, 2).x - 0.625;
  const lower = slice(front, 2, 0);
  const pitch = frontTo29 + h.lengthTo(lower, h.crossing(lower, { x: behind, y: 0 }, { x: behind, y: 1 }));
  const under = total - pitch - backTo22;
  const sleeve = sleeveForScye(
    {
      ...m,
      seat: m.seat ?? m.chest + 2,
      fullLength: m.fullLength ?? m.naturalWaist + 4,
      xBack: m.xBack ?? rearMark.x,
      toCuff: 32,
      toElbow: 21,
      forearm: great ? 19 : 18,
      cuff: great ? 14 : 12,
      elbow: great ? 18 : 16,
    },
    total,
    depth,
    rise,
    frontTo29,
    backTo22,
    under,
  );
  const sleeves = ['topsleeve', 'undersleeve'].map((name, i) => {
    const path = h.mapPath(sleeve.paths[name]!, (q) => ({ x: 35 - q.y, y: q.x }));
    rings[name] = ring(path, 0.25);
    const cap = i === 0 ? 4 : 2;
    return {
      name,
      head: slice(path, 0, cap),
      hind: slice(path, cap, cap + 2),
      fore: slice(path, path.segments.length, cap + 3),
    };
  });
  const top = sleeves[0]!,
    bottom = sleeves[1]!;
  pair('forearmSeam', on(top.name, top.fore), on(bottom.name, bottom.fore));
  pair('hindarmSeam', on(top.name, top.hind), on(bottom.name, bottom.hind));
  chain(
    'armhole',
    [on(F, reverseRun(h.head(frontScye, pitch))), on(B, side ? backScye : h.head(backScye, backTo22))],
    [on(top.name, top.head)],
  );
  chain(
    'armhole',
    [panelScye ? on(S, panelScye) : on(B, h.tail(backScye, backTo22)), on(F, reverseRun(h.tail(frontScye, pitch)))],
    [on(bottom.name, reverseRun(bottom.head))],
  );

  // A fitted stand, walked from centre back to the gorge. Width and rise
  // are estimates. Keep the shoulder match as an explicit stand vertex.
  const neck = slice(back, 0, 1);
  const frontNeck = slice(front, 4, highNeck || key === 'cpg-army-greatcoat' || key === 'cpg-raf-greatcoat' ? 5 : 6);
  const gorge = darts.find((d) => d.kind === 'gorge');
  // Diagram 53 puts half the mouth on the free lapel. Only the first
  // stretch, up to the inside leg, belongs to the collar stand.
  const neckRuns =
    key === 'cpg-army-greatcoat' ? cutWedge(gorge, slice(front, 4, 6), 4).slice(0, 1) : cutWedge(gorge, frontNeck, 4);
  const shoulder = edgeLength(neck),
    span = shoulder + neckRuns.reduce((sum, r) => sum + edgeLength(r), 0);
  const width = highNeck ? 1.5 : great ? 4 : 3;
  const cb = { x: 0, y: 0 },
    end = { x: span, y: 0.375 },
    cbTop = { x: 0, y: width };
  const collar: Path = {
    start: cb,
    segments: [
      line({ x: shoulder, y: 0 }),
      line(end),
      line({ x: span + (highNeck ? -0.25 : 0.5), y: width + 0.375 }),
      line(cbTop),
      line(cb),
    ],
  };
  rings.collar = ring(collar);
  pair('collar', on('collar', slice(collar, 0, 1)), on(B, neck));
  chain(
    'collar',
    [on('collar', slice(collar, 1, 2))],
    neckRuns.map((run) => on(F, run)),
  );
  mirrors.push({ join: 'centreBackSeam', edge: on('collar', slice(collar, 5, 4)) });
  const folds = highNeck
    ? {}
    : h.pressed('collar', [
        { x: 0, y: 1.125 },
        { x: span, y: 1.375 },
      ]);
  let crease: readonly [Point, Point] | undefined;
  if (!highNeck) {
    // The roll starts on the free front edge. The uniform plates mark it
    // from a collar stand beyond the neck point towards the breast line.
    const y = mess ? waist : great ? chest - 1.25 : chest - 2.5;
    const free = slice(front, frontNeck.segments.length + 4, -3);
    const foot = h.crossing(free, { x: 0, y }, { x: 1, y });
    const roll = h.crossing(frontNeck, foot, { x: frontNeck.start.x + 1, y: frontNeck.start.y });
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
  const buttons = [
    { x: centreX - (hunt ? 0.5 : mess ? 1 : 0), y: waist + 2.5 },
    { x: centreX - (hunt ? 0.5 : mess ? 1 : 0), y: waist },
  ];
  const double = great || key === 'cpg-naval-reefer-jacket';
  const sewn = garmentSewingPlan(rings, { seams, mirrors, ties: double ? [] : [{ piece: F, at: buttons }] });
  const drafted = underarm ? h.joinDartToScye(sewn, underarm.tipUp) : sewn;
  const shell = skirt ? openVent(drafted, 'centre', m.fullLength! - m.naturalWaist - 1, 1.25) : drafted;
  const inner = centreX - 2.5,
    outer = centreX + 2.5;
  const plan = double
    ? {
        ...shell,
        ties: [
          {
            join: 'fastening' as const,
            a: F,
            b: 'forepart mirrored',
            at: [
              // Work the top visible button of the naval greatcoat too.
              // The long fronts otherwise pivot about the waist pair.
              ...(key === 'cpg-naval-greatcoat'
                ? [[{ x: outer, y: -buttons[0]!.y }, { x: -inner, y: -buttons[0]!.y }] as const]
                : []),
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
  const buttonMarks = double
    ? [waist + 2.5, waist, waist - 2.5].flatMap((y) => [
        { x: inner, y, mirrored: false },
        { x: outer, y, mirrored: false, buttonhole: true },
      ])
    : h.singleBreasted(buttons, buttons.length);
  return {
    plan,
    waist,
    folds,
    buttonMarks,
    canvas: h.mtocCanvas(plan, waist, chest, crease, underarm),
    sleeveMatch: { piece: top.name, at: top.head.start },
  };
}

export function cpgUniformPlans(h: SewingHelpers): Record<string, DrapeEntry> {
  return Object.fromEntries(
    CPG_UNIFORMS.map((mod) => [
      mod.key,
      {
        family: 'torso',
        figures: [],
        form: () => 'plain' as const,
        build: () => build(mod, h),
        drafted: () =>
          mod.name +
          ' · example measures, body basted on cut edges. Diagram 15 sleeve with estimated pitch, length and widths. Estimated collar, canvas and fastenings. Hidden pleat cloth and separate belts omitted.' +
          (mod.key === 'cpg-hunt-frock-coat' ? ' Rounded front hem as indicated on Diagram 46.' : ''),
      } satisfies DrapeEntry,
    ]),
  );
}
