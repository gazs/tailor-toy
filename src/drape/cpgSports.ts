import type { DrapeEntry, SewingHelpers } from './garments';
import { ENTRIES, type Built, type Entry } from '../draft/trouserCatalog';
import { type AllowedRing, cutLine } from '../draft/allowances';
import { bandedTrouserSewingPlan, garmentSewingPlan, type PieceRun } from '../draft/sewingPlan';
import { flipRing, FLIP } from '../draft/pieces';
import { applyToPath } from '../geom/mat';
import { reverseRun } from '../geom/path';
import { along } from '../draft/bookGeometry';
import { dist, lerp } from '../geom/vec';
import type { Point, Path, Segment } from '../geom/types';
import { insidePolygon } from '../geom/triangulate';
import { sewGarter } from './plusFours';
import { CM_PER_IN } from '../units';
import { tuned } from '../draft/figures';
import { HEM_HEIGHT, hisPlusFourMeasures, hisEnglishTrouserMeasures, CLOTHES_UNDER_TROUSER_TAPES } from './body';

const skiHem = {
  ...HEM_HEIGHT, value: 2.5, max: 4,
  why: 'Trial ankle height over the shoe. The hollow rises another 1¼″ over the instep.',
};

const line = (to: Point): Segment => ({ kind: 'line', to });
type Stretch = AllowedRing['stretches'][number];
const plain = (to: Point): Stretch => ({ by: 0, segments: [line(to)] });
const dart = (tip: Point, to: Point): Stretch => ({ by: 0, dart: 'wedge', segments: [line(tip), line(to)] });

// Replace the marked mouths by wedges for the sewing mesh, retaining
// the entire cut outline in the flat draft.
function withWedges(ring: AllowedRing, edits: Map<Point, Stretch[]>) {
  const cut = flipRing(ring);
  return flipRing({
    ...cut,
    stretches: cut.stretches.flatMap((s) => {
      for (const [end, replacement] of edits) if (dist(s.segments.at(-1)!.to, end) < 1e-6) return replacement;
      return [s];
    }),
  });
}
function banded(e: Entry, plus: boolean, h: SewingHelpers): DrapeEntry {
  return {
    family: 'trousers',
    form: () => 'plain',
    figures: plus ? [CLOTHES_UNDER_TROUSER_TAPES] : [CLOTHES_UNDER_TROUSER_TAPES, skiHem],
    pleated: true,
    drafted: () =>
      plus
        ? 'Diagram 4 · figure measures, 10″ fall and a pointed garter. Estimated hem dart positions.'
        : 'Diagram 7 · figure measures, 12″ ankle · trial overlap at 31 and 32 with elastic underfoot. Closure positions and strap are estimates.',
    build(t, lay) {
      const m = plus
        ? hisPlusFourMeasures(0.75, t)
        : { ...hisEnglishTrouserMeasures(0.75, tuned(skiHem, t) * CM_PER_IN, 23, 12, t), ankle: 12 };
      const b: Built = e.build(m);
      const p = (id: number) => b.points[id]!;
      const j = e.joins;
      const crotch = { ...j.inseamEdges(b.points, b.seams) };
      const side = { ...j.sideSeamEdges(b.points, b.seams) };
      const waistEnd = p(plus ? 24 : 23),
        waistStart = p(plus ? 23 : 22);
      const waist: Stretch[] = [];
      for (const id of plus ? [25] : [25, 24]) {
        const at = p(id),
          half = plus ? 0.5 : 0.375;
        waist.push(
          plain(along(at, waistStart, half)),
          dart(plus ? p(26) : { x: at.x - 0.3, y: at.y - 4 }, along(at, waistEnd, half)),
        );
      }
      waist.push(plain(waistEnd));
      const under = new Map([[waistEnd, waist]]),
        top = new Map<Point, Stretch[]>();
      if (plus) {
        for (const back of [false, true]) {
          const end = p(back ? 30 : 11);
          const mid = p(9),
            height = back ? -0.25 : 0.5;
          const hem = (x: number) => ({ x, y: mid.y + height * (1 - ((x - mid.x) / (end.x - mid.x)) ** 2) });
          const stretches: Stretch[] = [];
          for (const id of [35, 34, 33]) {
            const tip = p(id);
            stretches.push(plain(hem(tip.x + 2.5 / 6)), dart(tip, hem(tip.x - 2.5 / 6)));
          }
          stretches.push(plain(end));
          (back ? under : top).set(end, stretches);
        }
      } else {
        // Stop both layers at the catch. Preserve the unsewn extensions.
        const stop = (path: Path, to: Point) => ({ ...path, segments: [...path.segments.slice(0, -1), line(to)] });
        const a = along(p(8), p(10), 3.5),
          c = along(p(9), p(11), 3.5);
        top.set(p(8), [plain(a), plain(p(8))]);
        top.set(p(11), [plain(c), plain(p(11))]);
        side.onto = stop(side.onto, a);
        crotch.onto = stop(crotch.onto, c);
      }
      const rings = {
        topside: withWedges(b.rings.topside!, top),
        underside: withWedges(b.rings.underside!, under),
      };
      const mouths = (
        plus
          ? [
              [16, 17],
              [18, 19],
            ]
          : [
              [15, 16],
              [17, 18],
            ]
      ).map(([a, b]) => ({ fly: p(a!), side: p(b!), depth: 4.5, under: 4.5 }));
      const legs = bandedTrouserSewingPlan(
        rings,
        {
          inseam: crotch,
          sideSeam: side,
          flySeam: j.flySeamEdge(b.points, b.seams),
          seatSeam: j.seatSeamEdge(b.points, b.seams),
          waist: {
            arriving: { start: p(plus ? 1 : 2), segments: [line(p(plus ? 6 : 4))] },
            leaving: reverseRun({ start: waistStart, segments: waist.flatMap((s) => s.segments) }),
          },
          marks: [p(plus ? 8 : 7).y],
        },
        { width: 1.5, length: m.waist / 2, pleats: mouths.map((q) => ({ from: q.fly, to: q.side })), lay },
      );
      const ridge = lay === 'forward' ? mouths[0]!.side : mouths[0]!.fly;
      // Point 8 is halfway down the inside leg. Stop the press an inch
      // above the actual turn, using the knee without the ½″ making-up allowance.
      const knee = 'forkToSmall' in m ? m.forkToSmall - 0.5 : 0;
      const fall = 4;
      const end = plus ? { x: p(8).x, y: 1 - knee - fall } : p(6);
      const creases = {
        ...h.pressed('topside', [{ x: ridge.x, y: ridge.y - 4.5 }, end]),
        ...h.pressed('underside', [p(plus ? 7 : 5), end]),
      };
      let plan = legs;
      if (plus && 'small' in m) {
        // Rotate the drafted strap into the garter panel's local frame.
        const strap = cutLine(b.rings.strap!);
        const throat = strap.segments[1]!.to;
        const tab = {
          start: { x: 0, y: 0 },
          segments: strap.segments
            .slice(2, 8)
            .map((s) => line({ x: s.to.y - throat.y, y: (s.to.x - throat.x) * 0.75 })),
        };
        plan = { ...sewGarter(legs, tab, m.small), fallBelowKnee: fall };
      }
      if (!plus) {
        // Lap the full inch of the back catch behind the front. Place
        // three trial tacks ½″ inside the front edge. No hardware
        // is specified on the plate.
        const catches = [1, -1].flatMap(sign => {
          const suffix = sign === 1 ? '' : ' mirrored';
          return [1, -1].map(side => {
            const outer = side === 1;
            const site = (hem: number, knee: number, up: number, inset: number) => {
              const q = along(p(hem), p(knee), up);
              return { x: sign * (q.x + side * inset), y: -q.y };
            };
            return {
              join: 'fastening' as const, a: 'topside' + suffix, b: 'underside' + suffix,
              at: [0.5, 1.75, 3].map(up => [
                site(outer ? 8 : 9, outer ? 10 : 11, up, -0.5),
                site(outer ? 8 : 28, outer ? 10 : 27, up, 0.5),
              ] as const),
            };
          });
        });
        // Allow an estimated eighth for the raised back fork.
        plan = { ...plan, underForkEase: 0.125, ties: [...legs.ties, ...catches] };
      }
      return { plan, waist: p(1).y + 0.75, pleatFolds: h.pleatFolds(mouths, lay), creases };
    },
  };
}

function riding(e: Entry, j: boolean): DrapeEntry {
  return {
    family: 'trousers',
    form: () => 'plain',
    figures: [],
    drafted: () =>
      e.name +
      ' · worked example with temporary braces, knee gores basted at the drawn lines and estimated waist dart.',
    build() {
      const b: Built = e.build(e.example);
      const p = (id: number | string) => b.points[id]!;
      const paths = Object.fromEntries(
        Object.entries(b.rings).map(([label, r]) => [label, applyToPath(FLIP, cutLine(r))]),
      );
      const front = 'topside',
        back = 'underside',
        calf = 'underside calf';
      // Walk 36–44 up from 22 so both lower inseams reach the gore together.
      const knee = p(j ? 21 : 16);
      const split = j ? along(p(22), p(21), dist(p(36), p(44))) : along(p(17), p(16), dist(p(34), p(40)));
      const mouth = p(j ? 48 : 28),
        side = p(j ? 31 : 25);
      const under = flipRing(b.rings.underside!);
      const stretches = under.stretches.flatMap((s) => {
        const seg = s.segments[0]!;
        if (dist(seg.to, mouth) > 1e-6) return [j ? s : { ...s, by: 0 }];
        return [
          { by: 0, segments: [{ ...seg, to: along(mouth, side, -0.25) }] },
          dart(p(j ? 50 : 30), along(mouth, side, 0.25)),
        ];
      });
      const splitRun = [split, knee].map((to) => ({ by: j ? 0.25 : 0, segments: [line(to)] }));
      const lowerRing = b.rings[calf]!;
      const rings = {
        [front]: withWedges(b.rings.topside!, new Map([[knee, splitRun]])),
        [back]: flipRing({ ...under, stretches }),
        [calf]: j ? lowerRing : { ...lowerRing, stretches: lowerRing.stretches.map((s) => ({ ...s, by: 0 })) },
      };
      paths[front] = applyToPath(FLIP, cutLine(rings[front]));
      function edge(piece: string, from: Point, to: Point, rev = false): PieceRun {
        const path = paths[piece]!;
        const start =
          dist(path.start, from) < 1e-6 ? 0 : path.segments.findIndex((s) => dist(s.to, from) < 1e-6) + 1;
        const stop = path.segments.findIndex((s) => dist(s.to, to) < 1e-6) + 1;
        if (stop <= start) throw Error('Missing riding seam on ' + piece);
        const run = { start: from, segments: path.segments.slice(start, stop) };
        return { piece, run: rev ? reverseRun(run) : run };
      }
      const inner = p(j ? 44 : 40),
        upper = p(j ? 43 : 39),
        lower = p(j ? 47 : 41);
      const plan = garmentSewingPlan(rings, {
        seams: [
          {
            join: 'inseam',
            onto: edge(front, split, p(j ? 25 : 20), true),
            moving: edge(back, inner, p(j ? 34 : 32), true),
          },
          {
            join: 'sideSeam',
            onto: edge(front, p(7), p('T')),
            moving: edge(back, side, upper),
            // Fitting estimates. Keep the pocket and upper thigh level, then
            // ease the extra topside length into the turn above the knee.
            marks: j ? [p(5).y, (p(5).y + p(26).y) / 2] : [p(5).y, [p('A').y, p('B').y]],
          },
          {
            join: 'inseam',
            onto: edge(front, p(j ? 24 : 18), split, true),
            moving: edge(calf, p(j ? 38 : 35), inner, true),
          },
          {
            join: 'sideSeam',
            onto: edge(front, p('T'), p(j ? 17 : 12)),
            moving: edge(calf, lower, p(j ? 42 : 38)),
          },
          { join: 'kneeGore', onto: edge(back, upper, inner, true), moving: edge(calf, inner, lower) },
        ],
        mirrors: [
          { join: 'flySeam', edge: edge(front, p(j ? 25 : 20), p(3), true) },
          { join: 'seatSeam', edge: edge(back, p(j ? 34 : 32), p(j ? 28 : 22), true) },
        ],
      });
      const ties = [...plan.ties];
      // Estimate button placement from the raised edge, as on the plain
      // trousers. Two tabs at each front and a single tab on each back peak.
      const peak = p(j ? 33 : 27);
      const rear = along(peak, p(j ? 32 : 26), 1);
      const buttons = [
        { label: front, points: [0.27, 0.67].map((t) => lerp(p(3), p(7), t)).map((q) => ({ x: q.x, y: 0.8 - q.y })) },
        { label: back, points: [{ x: rear.x, y: -rear.y }] },
      ];
      for (const { label, points } of buttons) {
        const panel = plan.panels.find((panel) => panel.label === label)!;
        if (!points.every((q) => insidePolygon(panel.points, q))) throw Error('Brace button outside ' + label);
        ties.push({
          join: 'braces',
          a: label,
          b: label + ' mirrored',
          at: points.map((q) => [q, { x: -q.x, y: q.y }] as const),
        });
      }
      // 2–6 is the measured waist. 1–7 is the raised top edge, two inches
      // above it. Aligning the top with the mannequin waist drops the forks
      // and pulls the knee gores down onto the calves.
      return { plan: { ...plan, ties }, waist: p(2).y };
    },
  };
}

export function cpgSportsPlans(h: SewingHelpers) {
  const find = (slug: string) => ENTRIES.find((e) => e.key === 'cpg-' + slug + '-trousers')!;
  return {
    'cpg-plus-fours-trousers': banded(find('plus-fours'), true, h),
    'cpg-ski-trousers': banded(find('ski'), false, h),
    'cpg-breeches-trousers': riding(find('breeches'), false),
    'cpg-jodhpurs-trousers': riding(find('jodhpurs'), true),
  };
}
