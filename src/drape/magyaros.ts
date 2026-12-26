/**
 * The magyaros zakó sewn up, off `draft/szaboszaklap/`: the back on the fold, the side
 * piece, the forepart with its skirt, the stand collar, and the July number's sleeve on this
 * coat's own armhole.
 *
 * The draft lies with the back to the right. The Drape page wants the centre back at x = 0
 * and the front beyond it, so every ring and run is turned over about the centre back.
 */

import { edgeLength, runPointAtLength } from '../geom/arclen';
import { flatten, lineRun, reverseRun as rev } from '../geom/path';
import type { Path, Point } from '../geom/types';
import { dist } from '../geom/vec';
import { flipRing } from '../draft/pieces';
import { garmentSewingPlan, type GarmentJoins, type PieceRun, type SewingPlan, type SewnJoin } from '../draft/sewingPlan';
import { MAGYAROS_FIGURES, collaredFront } from '../draft/szaboszaklap/magyarosZako';
import { OUTLINES, draftMagyarosPieces, frogs, magyarosCollar } from '../draft/szaboszaklap/magyarosZakoPieces';
import { MAGYAROS_EXAMPLE_MEASURES } from '../draft/szaboszaklap/measures';
import { coatArmhole, zakoSleeveOn } from '../draft/szaboszaklap/zakoSleeve';
import { CM_PER_IN } from '../units';
import type { DrapeEntry, SewingHelpers } from './garments';
import type { Ironwork } from './ironwork';
import { wholeBack } from './wholeBack';

/**
 * The vents: the draft swings the skirt behind the back by L2–L3 at the hem, and that is the
 * underlap. Names it so that the skirt is laid under the back and not edge to edge with it.
 */
function lapVents(plan: SewingPlan, p: Readonly<Record<'L2' | 'L3', Point>>): SewingPlan {
  const panels = [...plan.panels], back = panels.findIndex((q) => q.label === 'back');
  for (const side of ['', ' mirrored']) {
    const hand = side ? -1 : 1, front = panels.findIndex((q) => q.label === 'forepart' + side);
    const nearest = (panel: number, target: Point) => {
      const off = (q: Point) => dist({ x: hand * q.x, y: -q.y }, target);
      return panels[panel]!.points.reduce((best, q, i, all) => (off(q) < off(all[best]!) ? i : best), 0);
    };
    const tack = plan.seams.find((s) => s.a === 'back' && s.b === 'sidebody' + side)!.pairs.at(-1)![0];
    // The skirt's end of its waist seam is the one nearer the centre back.
    const waist = plan.seams.find((s) => s.join === 'waistSeam' && s.a === 'sidebody' + side)!.pairs;
    const top = [waist[0]![1], waist.at(-1)![1]].reduce((a, b) => (Math.abs(panels[front]!.points[a]!.x) < Math.abs(panels[front]!.points[b]!.x) ? a : b));
    const hem = nearest(back, p.L2);
    // The skirt laps as far as the back's own corner stands over it on paper.
    const foot = { x: p.L2.x, y: p.L3.y };
    panels[back] = { ...panels[back]!, [side ? 'ventEdgeMirrored' : 'ventEdge']: [tack, hem] };
    panels[front] = { ...panels[front]!, underlap: [top, top, nearest(front, p.L3), nearest(front, foot)] };
  }
  return { ...plan, panels };
}

/** How far each lip of the forepart's waist cut stands off the drafted line, cm. */
const HAIR = 0.05;
const WAIST_LIPS = (['forepart waist', 'skirt waist, front'] as const).map((n) => OUTLINES.forepart.indexOf(n));

/**
 * "A darab kidolgozása": what the page has done with the iron. It gives no amounts, only
 * "kissé", a little: every figure here is a guess. The neck is left alone: "A nyakvágást ne nyujtsuk."
 */
function ironwork(e: Readonly<Record<string, Path>>): Ironwork[] {
  const worked = (piece: string, run: Path, take: number): Ironwork => ({ piece, take, run: flatten(run, 0.02).map((q) => ({ x: q.x / CM_PER_IN, y: q.y / CM_PER_IN })) });
  const near = (run: Path, cm: number): Path => {
    const length = edgeLength(run), at = Math.max(0, length - cm);
    return { start: runPointAtLength(run.start, run.segments, at), segments: lineRun(Array.from({ length: 13 }, (_, i) => runPointAtLength(run.start, run.segments, at + ((length - at) * i) / 12))) };
  };
  const rearAbove = near(rev(e['dart rear, above']!), 8), rearBelow = near(e['dart rear, below']!, 8);
  return [
    // "A darabot kissé dolgozzuk be az eleje szélénél, valamint a karöltő előtt."
    worked('forepart', e['front edge']!, 0.01),
    worked('forepart', e['front scye']!, 0.015),
    // "A vállcsont kényelmére szolgáló kezelést végezzük gondosan."
    worked('forepart', e['forepart shoulder']!, -0.015),
    // "A mellbevágásnak a hátsó részét nyujtsuk meg kissé a derékvonal alatt és felett".
    worked('forepart', { start: rearAbove.start, segments: [...rearAbove.segments, ...rev(rearBelow).segments] }, -0.02),
    // "Nyujtsuk meg kissé az oldalrészt szokás szerint": at the waist, on both its long edges.
    worked('sidebody', near(e['sidebody blade seam']!, 14), -0.02),
    worked('sidebody', near(rev(e['sidebody side seam']!), 14), -0.02),
  ];
}

export function magyarosPlans({ lengthTo, mapPath, mapRing, sewRound, head, tail, mtocCanvas, singleBreasted }: SewingHelpers): Record<string, DrapeEntry> {
  const build: DrapeEntry['build'] = (t) => {
    const m = MAGYAROS_EXAMPLE_MEASURES;
    const drafted = draftMagyarosPieces(m, t);
    const over = (q: Point): Point => ({ x: drafted.points.Hb.x - q.x, y: q.y });
    const p = Object.fromEntries(Object.entries(drafted.points).map(([k, q]) => [k, over(q)])) as typeof drafted.points;
    const e = Object.fromEntries(Object.entries(drafted.edges).map(([k, r]) => [k, mapPath(r, over)]));
    const collar = magyarosCollar(drafted.points, drafted.edges, t);
    const sleeve = zakoSleeveOn(coatArmhole(m, t), m, t);
    const se = sleeve.edges;
    const turned = (ring: Parameters<typeof mapRing>[0]) => flipRing(mapRing(flipRing(ring), over));
    const rings = {
      back: turned(drafted.rings.back!), sidebody: turned(drafted.rings.sidebody!), forepart: turned({ ...drafted.rings.forepart!, stretches: drafted.rings.forepart!.stretches.map((s, i) => (WAIST_LIPS.includes(i) ? { ...s, by: HAIR } : s)) }),
      ...sleeve.rings,
      collar: flipRing({ start: collar.start, stretches: collar.segments.map((s) => ({ by: 0, segments: [s] })) }),
    };

    const seams: GarmentJoins['seams'][number][] = [];
    const on = (piece: string, run: Path): PieceRun => ({ piece, run, within: 0.8 });
    const sew = (join: SewnJoin, a: string, x: Path, b: string, y: Path) => seams.push({ join, onto: on(a, x), moving: on(b, y) });
    const chain = (join: SewnJoin, a: { piece: string; run: Path }[], b: { piece: string; run: Path }[]) => {
      for (const { onto, moving } of sewRound(a, b)) sew(join, onto.piece, onto.run, moving.piece, moving.run);
    };
    sew('shoulderSeam', 'back', e['back shoulder']!, 'forepart', e['forepart shoulder']!);
    // Both edges of the blade seam pass through r1, and are matched there.
    seams.push({ join: 'sideSeam', onto: on('back', e['back blade seam']!), moving: on('sidebody', e['sidebody blade seam']!), marks: [p.r1.y] });
    sew('sideSeam', 'sidebody', rev(e['sidebody side seam']!), 'forepart', e['forepart side seam']!);
    // The cut from the front dart to the blade seam: the forepart's own skirt, then the side piece's.
    // Its two lips are one line on paper, so the cloth's cut is opened a hair to tell them apart.
    const lip = (run: Path, dy: number): PieceRun => ({ piece: 'forepart', run: mapPath(run, (q) => ({ x: q.x, y: q.y + dy })) });
    seams.push({ join: 'waistSeam', onto: lip(rev(e['forepart waist']!), HAIR), moving: lip(e['skirt waist, front']!, -HAIR) });
    sew('waistSeam', 'sidebody', rev(e['sidebody waist']!), 'forepart', e['skirt waist, back']!);

    // The sleeve's front pitch k stands as far over the coat's armpit level as it does over the
    // sleeve's own, u. From there round to the blade seam the under half goes in without ease.
    const front = e['front scye']!, sp = sleeve.points;
    const level = p.At.y + sp.k.y - sp.u.y;
    const pitch = lengthTo(front, flatten(front, 0.01).find((q) => q.y <= level)!);
    chain('armhole',
      [{ piece: 'forepart', run: rev(head(front, pitch)) }, { piece: 'back', run: e['back scye']! }],
      [{ piece: 'topsleeve', run: se['top sleeve cap']! }]);
    chain('armhole',
      [{ piece: 'forepart', run: tail(front, pitch) }, { piece: 'sidebody', run: e['sidebody scye']! }],
      [{ piece: 'undersleeve', run: se['under sleeve cap']! }]);
    // Sewn mark to mark at the quarters: "A jelzéseket leghelyesebben a felső és alsó egynegyed távolságoknál jelöljük ki."
    const fore = [se['top sleeve forearm']!, se['under sleeve forearm']!] as const;
    const level4 = (r: Path, f: number) => runPointAtLength(r.start, r.segments, f * edgeLength(r)).y;
    seams.push({ join: 'forearmSeam', onto: on('topsleeve', fore[0]), moving: on('undersleeve', fore[1]),
      marks: [0.25, 0.75].map((f) => [level4(fore[0], f), level4(fore[1], f)] as const) });
    sew('hindarmSeam', 'topsleeve', se['top sleeve hindarm']!, 'undersleeve', se['under sleeve hindarm']!);

    // The collar runs from the centre back to 2 cm behind m, and its ends stand that far apart
    // each side of the centre: the cover ties a bow in the gap.
    const stand = collar.segments, foot = stand[0]!.to, fold = stand[3]!.to;
    sew('collar', 'collar', { start: collar.start, segments: [stand[0]!] }, 'back', e['back neck']!);
    sew('collar', 'collar', { start: foot, segments: [stand[1]!] }, 'forepart', head(rev(e['front neck']!), collaredFront(drafted.points, drafted.edges)));

    const marks = frogs(drafted.points, drafted.edges).map(over);
    // The back has no centre seam, and its fold is bent 1 cm in at t. Straightened, each level
    // keeps the width it is drafted.
    const straight = (sewn: SewingPlan): SewingPlan => ({ ...sewn, panels: sewn.panels.map((q) => (q.label !== 'back' ? q
      : { ...q, points: q.points.map((v) => ({ x: v.x - p.t.x * Math.max(0, Math.min(1, (p.Hb.y + v.y) / (p.Hb.y - p.t.y))), y: v.y })) })) });
    const plan = lapVents(wholeBack(straight(garmentSewingPlan(rings, {
      skipNotchDarts: ['forepart'],
      seams,
      mirrors: [
        { join: 'centreFold', edge: on('back', e['centre back fold']!) },
        { join: 'centreBackSeam', edge: on('collar', { start: collar.start, segments: lineRun([collar.start, fold]) }) },
      ],
      ties: [{ piece: 'forepart', at: marks }],
    }, 'cm'))), p);
    return {
      plan, waist: p.t.y / CM_PER_IN,
      buttonMarks: singleBreasted(marks, marks.length),
      ironwork: ironwork(e),
      canvas: mtocCanvas(plan, p.t.y, p.R.y, undefined, { tipUp: p['4'], belly: p.ib }),
      // The cords shorten down the front, by eye off the cover.
      pockets: { style: 'jets', hip: [[p.Pb, p.P]], braid: marks.map((q, i) => ({ at: q, reach: 12 - 1.25 * i })) },
      sleeveMatch: { piece: 'topsleeve', at: se['top sleeve forearm']!.start },
    };
  };
  return {
    'szaboszaklap-magyaros-zako': {
      family: 'torso', form: () => 'plain', figures: MAGYAROS_FIGURES, build,
      drafted: () => 'Szabószaklap 1941 · example measures · chest 96 cm, belly 86 cm · July number sleeve on this armhole, stand collar after MTOC II Diagram 71',
    },
  };
}
