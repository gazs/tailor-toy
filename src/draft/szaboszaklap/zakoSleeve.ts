/**
 * The two-piece sleeve, "A modern zakóujja szerkesztése", Szabószaklap, 1 July 1941,
 * pp. 8–10 (PDF pages 104–106), after Der Schneidermeister, Hannover.
 *
 * Drawn as the plate draws it: the front on the left, the hindarm on the right, y up, A at
 * the origin. Both halves lie on one frame. **Seams are in the pattern** ("Ujjamintánkon a
 * varrásokra szükséges mennyiség mindenütt benne van"), 1¼ cm to two of them. The hem is
 * net: "hajtásokra azonban … külön kell hozzáadnunk".
 *
 * THE ARMHOLE is the coat's own, which is drafted net. The page has a table
 * of what an armhole should be for the chest, and says which to use: a measured one smaller
 * than the table's is passed over for the table's, "mivel később még mindig könnyebb a
 * nagyobból kisebbet csinálni".
 *
 * Its point 4 and its point 1 are one place, a seam in from the under crown's front end.
 */

import type { Path, Point, Segment } from '../../geom/types';
import { edgeLength, lengthTo, runPointAtLength, trimRun } from '../../geom/arclen';
import { offsetRun } from '../../geom/offset';
import { reverseRun, startTangent } from '../../geom/path';
import { add, dist, normalize, scale, sub } from '../../geom/vec';
import type { AllowedRing } from '../allowances';
import { at, down, halfway, left, normalTo, rayMeetsLine, right, up } from '../bookGeometry';
import { lastAnswer, resolvePoints, type DraftPoints, type PointDef } from '../engine';
import { figureIn, type SeamFigure, type SeamTuning } from '../figures';
import { flipRing } from '../pieces';
import { fairThrough } from '../seams';
import { line, round, run } from './magyarosZako';
import { draftMagyarosPieces } from './magyarosZakoPieces';
import type { MagyarosMeasures } from './measures';

/** "két varrásra egy és egynegyed cm-t". */
export const SLEEVE_SEAM = 0.625;

export const SLEEVE_FIGURES: readonly SeamFigure[] = [
  { key: 'forearmUnder', label: 'Forearm seam carried under the arm', unit: 'cm', value: 1.25, min: 0.25, max: 2.25, step: 0.25, basis: 'read',
    why: '"vegyünk le az alsóujja végéig … egy és egynegyed cm-t, a felsőujjához pedig adjunk … 2½ cm-t": the under sleeve less this, the top plus this and two seams.' },
  { key: 'elbowCut', label: 'Hindarm cut inside E1', unit: 'cm', value: 0.35, min: 0.1, max: 0.9, step: 0.05, basis: 'read',
    why: '"E1 pont előtt persze átívelődik": no figure. The plate crosses the elbow line 0.35 inside E1, and as much inside e1.' },
  { key: 'hemHollow', label: 'Hem hollowed off L2–L3', unit: 'cm', value: 0.2, min: 0, max: 0.6, step: 0.05, basis: 'guessed',
    why: '"kevés mélyítéssel", a little; the plate is too small to measure it.' },
];
const fig = (key: string, t?: SeamTuning): number => figureIn(SLEEVE_FIGURES, key, t);

/** The coat's armhole: its three net edges, as the table's is "varrások leszámításával". */
export function coatArmhole(m: MagyarosMeasures, t?: SeamTuning): number {
  const { edges } = draftMagyarosPieces(m, t);
  return ['back scye', 'sidebody scye', 'front scye'].reduce((sum, n) => sum + edgeLength(edges[n]!), 0);
}

/** The table's karlyukkerület: half the chest to 44, then ½ less for every 2 cm. */
export const tableArmhole = (m: MagyarosMeasures): number => m.chest / 2 - Math.max(0, m.chest / 2 - 44) / 4;

interface Derived { readonly armhole: number }
export type SleevePointId =
  | 'A' | 'a' | 'u' | 'k1' | 'k' | 'k2' | 'k3' | 'k4' | 'k7' | 'k8' | 'k5' | 'k9' | 'k6' | 'u2' | 'u3' | 'u1' | 'uT' | 'u4'
  | 'L' | 'L1' | 'L2' | 'E' | 'E1' | 'e' | 'L3' | 'e1';
export type SleevePoints = DraftPoints<SleevePointId>;
type Rule = PointDef<SleevePointId, MagyarosMeasures, Derived>;
const rule = (id: SleevePointId, book: string, reading: string, resolve: Rule['resolve'], part = 'topsleeve'): Rule => ({ id, part, book, reading, resolve });
const under = (id: SleevePointId, book: string, reading: string, resolve: Rule['resolve']) => rule(id, book, reading, resolve, 'undersleeve');

export const SLEEVE_POINTS: readonly Rule[] = [
  rule('A', 'Húzzunk papírosunk baloldali szélén függőleges alapvonalat és jelöljük ki ezen A kezdőpontot.', 'The front base line, plumb.', () => at(0, 0)),
  rule('a', 'Mérjünk innen „a“ pontig 1 cm-t, amely mennyiség a vállvattázás kiegyenlítésére szolgál.', '1 below A, for the shoulder padding.', ({ p }) => down(p('A'), 1)),
  rule('u', 'Mérjük „a“ ponttól lefelé u pontig a kargolyómagasságot.', 'The height of the head: a third of the armhole less ½, the table’s 15.2 on 47.', ({ p, d }) => down(p('a'), d.armhole / 3 - 0.5)),
  rule('k1', 'Mérjük „a“ ponttól k1 pontig az a—u távolság egyötödét.', 'A fifth of the head’s height.', ({ p }) => down(p('a'), dist(p('a'), p('u')) / 5)),
  rule('k', 'Mérjük azután u ponttól felfelé k pontig az a—k1 távolságot minusz ½ cm-t.', 'The front pitch, up the base line from u.', ({ p }) => up(p('u'), dist(p('a'), p('k1')) - 0.5)),
  rule('k2', 'Az ujjának a szélességét a karlyukkerület fele adja. Ezt mindig ferdén mérjük … k ponttól k2 pont kijelölésére, amely utóbbi a k1 pontból húzott vízszintes segédvonalon kell, hogy feküdjék.',
    'Half the armhole, slanting from k to the level of k1.', ({ p, d }) => right(p('k1'), Math.sqrt((d.armhole / 2) ** 2 - dist(p('k'), p('k1')) ** 2))),
  rule('k3', 'Jelöljük ki k3 pontot a k1—k2 távolság felezési pontjában.', 'Half way from k1 to k2.', ({ p }) => halfway(p('k1'), p('k2'))),
  rule('k4', 'Jelöljük ki k4 pontot a k3—k2 pont első egyharmadánál', 'A third of the way on from k3 to k2.', ({ p }) => right(p('k3'), dist(p('k3'), p('k2')) / 3)),
  rule('k7', 'majd húzzunk k3 és k4 pontból rövid derékszögű vonalat felfelé és a metszéseknél jelöljük ki k7 és k8 pontot.', 'Above k4, as the figure letters it.', ({ p }) => at(p('k4').x, p('A').y)),
  rule('k8', 'majd húzzunk k3 és k4 pontból rövid derékszögű vonalat felfelé és a metszéseknél jelöljük ki k7 és k8 pontot.', 'Above k3, as the figure letters it.', ({ p }) => at(p('k3').x, p('A').y)),
  rule('k5', 'Felezzük meg k5 ponttal a k4—k3 távolságot', 'Half of k1–k3: all three figures draw it there, and k9 in front of it on the crown.', ({ p }) => halfway(p('k1'), p('k3'))),
  rule('k9', 'majd mérjünk k5 ponttól előre k9 pontig 1 cm-t.', '1 in front of k5, on the level of k1.', ({ p }) => left(p('k5'), 1)),
  rule('k6', 'Húzzunk k2 pontból függőleges vonalat lefelé és mérjünk erre k2 ponttól k6 pontig 1 cm-t.', '"csak akkor … ha jó bőre van szabva a hátarész": this back is cut with 1 cm of ease at Rh.', ({ p }) => down(p('k2'), 1)),
  under('u2', 'Húzzunk k6 pontból rövid derékszögű vonalat előre, majd mérjük erre k6 ponttól u2 pont kijelölésére az a—k1 távolságot.', 'The under sleeve’s hindarm.', ({ p }) => left(p('k6'), dist(p('a'), p('k1')))),
  under('u3', 'Mérjünk u2 ponttól tovább előre u3 pontig két varrásra egy és egynegyed cm-t.', 'Two seams in front of u2.', ({ p }) => left(p('u2'), 2 * SLEEVE_SEAM)),
  under('u1', 'Mérjük u ponttól vízszintesen hátrafelé u1 pontig az a—u kargolyómagasság felét.', 'Level from u, half the head’s height.', ({ p }) => right(p('u'), dist(p('a'), p('u')) / 2)),
  under('uT', 'lent pedig az u—u1 vonalat annak második egyharmadánál érinti.', 'Where the under crown touches u–u1. Unlettered; figure 2 marks it.', ({ p }) => right(p('u'), dist(p('u'), p('u1')) * (2 / 3))),
  under('u4', 'Húzzunk u1 pontból u3 ponthoz irányvonalat, majd felezzük meg ezt ½ ponttal és itt ½ cm-es íveléssel rajzoljuk meg az alsókargolyóvonalat', '½ below the middle of u1–u3.', ({ p }) => {
    const mid = halfway(p('u1'), p('u3'));
    return add(mid, scale(normalTo(p('u1'), p('u3'), mid, p('k'), true), 0.5));
  }),
  rule('L', 'Hagyjuk el egy varrásnyival k6 pont alatt a hátszélességet, majd mérjük tovább L pont kijelölésére az ujjahosszúságot.', 'The tape reads the across-back a seam below k6 and runs on to the sleeve length.', ({ p, m }) => down(p('k6'), SLEEVE_SEAM + m.sleeveLength - m.acrossBack)),
  rule('L1', 'Húzzunk L pontból előre vízszintes vonalat és az elülső alapvonallal való metszésnél jelöljük ki L1 pontot.', 'On the front base line.', ({ p }) => at(p('A').x, p('L').y)),
  rule('L2', 'Mérjünk L1 ponttól felfelé L2 pontig közepes nagyságú zakóknál 3 cm-t.', '3 up the front base line from L1.', ({ p }) => up(p('L1'), 3)),
  rule('E', 'Felezzük meg az L2—k távolságot E ponttal … Előnyösnek tartjuk, ha E pontot nem a felezésben, hanem 1 cm-rel magasabban jelöljük ki.', 'The elbow, 1 above half way, as the page prefers.', ({ p }) => up(halfway(p('L2'), p('k')), 1)),
  rule('E1', 'majd húzzuk meg innen vízszintesen a könyökvonalat és hátul a metszésnél jelöljük ki E1 könyökpontot.', 'On the plumb line k2–L.', ({ p }) => at(p('L').x, p('E').y)),
  rule('e', 'Mérjünk E ponttól hátra „e“ pontig 1½ cm-t.', 'The hollow of the forearm.', ({ p }) => right(p('E'), 1.5)),
  rule('L3', 'Mérjük a kézfejszélesség felét plusz egy varrásnyit L2 ponttól az alsó alapvonalra L3 pont kijelölésére.', 'Half the hand and a seam, from L2 down to L–L1.', ({ p, m }) => right(p('L1'), Math.sqrt((m.hand / 2 + SLEEVE_SEAM) ** 2 - dist(p('L1'), p('L2')) ** 2))),
  under('e1', 'Mérjünk tehát E1 ponttól előre e1 pontig 1 cm-t', 'The under sleeve is a little narrower at the elbow.', ({ p }) => left(p('E1'), 1)),
];

function edgesOf(p: SleevePoints, t?: SeamTuning): Record<string, Path> {
  const UP = at(0, 1);
  // The middle of the sleeve in front, k–e–L2, plumb at both k and e.
  const upper = p.k.y - p.e.y, lower = p.e.y - p.L2.y;
  const middle = run(p.k, { kind: 'cubic', c1: down(p.k, upper / 3), c2: up(p.e, upper / 3), to: p.e },
    { kind: 'cubic', c1: down(p.e, lower / 3), c2: at(p.L2.x + (p.e.x - p.L2.x) / 3, p.L2.y + lower / 3), to: p.L2 });

  // The under crown: k, touching u–u1, then straight from u4 on through u3 to the hindarm.
  const away = normalize(sub(p.u3, p.u4));
  const hindOf = (top: Point, elbow: Point, leaving?: Point): Path => {
    const waist = left(elbow, fig('elbowCut', t));
    return { start: top, segments: fairThrough([top, waist, p.L3], { start: leaving ?? normalize(at(0.02 + (waist.x - top.x) / (top.y - waist.y), -1)), end: normalize(sub(p.L3, waist)) }) };
  };
  const underFromU2 = hindOf(p.u2, p.e1);
  const peak = rayMeetsLine(p.u3, away, p.u2, add(p.u2, scale(startTangent(underFromU2.start, underFromU2.segments), -1)));
  // The top head leaves k upwards as steeply as its ¼ bow to k9 asks, and the under crown falls
  // from k as steeply: "semmiesetre sem szabad … k pont körül mélyítettnek lennie".
  const rise = normalize(sub(p.k9, p.k)), lift = 4 * (0.25 / dist(p.k, p.k9));
  const atK = normalize(sub(rise, scale(at(rise.y, -rise.x), lift)));
  const whole = run(p.k, round(p.k, at(atK.x, -atK.y), p.uT, at(1, 0)), round(p.uT, at(1, 0), p.u4, away), line(peak));
  const crownAt = (x: number): number => {
    let lo = 0, hi = lengthTo(whole, p.uT);
    for (let i = 0; i < 50; i++) {
      const mid = (lo + hi) / 2;
      if (runPointAtLength(whole.start, whole.segments, mid).x < x) lo = mid; else hi = mid;
    }
    return lo;
  };
  const by = fig('forearmUnder', t), out = by + 2 * SLEEVE_SEAM;
  // Out to the forearm seam both crowns run straight from just inside where their sewing lines
  // meet, `turn` back from the middle line, so that sewn a seam in they still run on without a corner.
  let turn = by, inward = at(1, 0);
  for (let i = 0; i < 8; i++) {
    const rest = trimRun(whole.start, whole.segments, crownAt(turn), 0);
    inward = normalize(startTangent(rest.start, rest.segments));
    const fall = Math.atan2(-inward.y, inward.x);
    turn = Math.min(out, by + (SLEEVE_SEAM / Math.tan((Math.PI / 2 - fall) / 2)) * Math.cos(fall) + 0.15);
  }
  const inner = trimRun(whole.start, whole.segments, crownAt(turn), 0);
  // On from `from` along `d` to a point `x` clear of the middle line, + behind it.
  const clear = (from: Point, d: Point, x: number): Point => {
    let q = from;
    for (let i = 0; i < 8; i++) {
      const foot = runPointAtLength(middle.start, middle.segments, lengthTo(middle, q));
      q = add(q, scale(d, (x - (q.x < foot.x ? -1 : 1) * dist(q, foot)) / d.x));
    }
    return q;
  };
  const start = clear(inner.start, inward, by);
  const cap: Path = { start, segments: [line(inner.start), ...inner.segments] };
  // Reflected over the middle line, the under crown carries the top crown to its own seam.
  // "Húzzunk most 1-es pontból az ujja középvonalára derékszögű vonalat": square to that line, which leans.
  const beside = runPointAtLength(middle.start, middle.segments, lengthTo(middle, inner.start));
  const nearK = sub(scale(beside, 2), inner.start);
  const square = normalize(sub(inner.start, beside));
  const up1 = sub(scale(square, 2 * (inward.x * square.x + inward.y * square.y)), inward);
  const top = clear(nearK, up1, -out);
  // Straight a little past the corner as well, so that both sewing lines cross on the straight.
  const past = add(nearK, scale(up1, 0.35));
  // "A kargolyóvonal ívelése k6 és k7 pontok között fél cm, k8 és k9 pontok között egy cm, k9 és
  // k pontok között pedig negyed cm."
  const bowed = (a: Point, b: Point, by: number): Point => {
    const mid = halfway(a, b);
    return add(mid, scale(normalTo(a, b, mid, p.k3, true), by));
  };
  // At the hindarm the head runs on from the under crown, carried across the seam as sewn.
  const topHind = hindOf(p.k6, p.E1);
  const fold = normalize(add(startTangent(topHind.start, topHind.segments), startTangent(underFromU2.start, underFromU2.segments)));
  const carried = sub(away, scale(fold, 2 * (away.x * fold.x + away.y * fold.y)));
  const crown: Path = { start: top, segments: [line(past), ...fairThrough([past, p.k], { start: up1, end: atK }), ...fairThrough([p.k, bowed(p.k, p.k9, 0.25), p.k9, bowed(p.k9, p.k8, 1), p.k8, p.k7, bowed(p.k7, p.k6, 0.5), p.k6], { start: atK, end: carried })] };

  // "Ezek az új ujjavarrások tehát végig párhuzamosak az ujja középvonalával."
  const parallel = (from: Point, d: number): Path => {
    const cut = trimRun(middle.start, middle.segments, lengthTo(middle, from), 0);
    return { ...offsetRun(cut.start, cut.segments, Math.abs(d), d > 0 ? 'left' : 'right'), start: from };
  };
  const hollow = fig('hemHollow', t);
  const hemC = (f: number): Point => add(add(p.L2, scale(sub(p.L3, p.L2), f)), scale(UP, hollow / 0.75));
  const hem: Segment = { kind: 'cubic', c1: hemC(1 / 3), c2: hemC(2 / 3), to: p.L3 };
  const topFore = parallel(top, -out);
  const underFore = parallel(start, by);
  // The under forearm runs on, as straight as it ends, to the hem.
  const foot = underFore.segments.at(-1)!.to;
  const back = startTangent(foot, reverseRun(underFore).segments);
  let near = 0, hemAt = dist(p.L2, p.L3) / 2;
  for (let i = 0; i < 40; i++) {
    const mid = (near + hemAt) / 2, q = sub(runPointAtLength(p.L2, [hem], mid), foot);
    if (q.x * back.y - q.y * back.x < 0) near = mid; else hemAt = mid;
  }
  const onHem = runPointAtLength(p.L2, [hem], hemAt);
  return {
    middle,
    'top sleeve cap': crown,
    'top sleeve hindarm': topHind,
    'top sleeve hem': reverseRun(run(topFore.segments.at(-1)!.to, line(p.L2), hem)),
    'top sleeve forearm': topFore,
    'under sleeve cap': cap,
    'under sleeve hindarm': hindOf(peak, p.e1, startTangent(underFromU2.start, underFromU2.segments)),
    'under sleeve hem': reverseRun({ start: onHem, segments: trimRun(p.L2, [hem], hemAt, 0).segments }),
    'under sleeve forearm': { start: underFore.start, segments: [...underFore.segments, ...(dist(foot, onHem) > 1e-6 ? [line(onHem)] : [])] },
  };
}

export interface DraftedZakoSleeve {
  readonly points: SleevePoints;
  readonly armhole: number;
  readonly edges: Readonly<Record<string, Path>>;
  /** y down. */
  readonly rings: Readonly<Record<'topsleeve' | 'undersleeve', AllowedRing>>;
}

/** The sleeve as the page has it cut, before the coat's armhole is final. */
export const draftZakoSleeve = lastAnswer((m: MagyarosMeasures, t?: SeamTuning): DraftedZakoSleeve =>
  zakoSleeveOn(Math.max(coatArmhole(m), tableArmhole(m)), m, t));

/** The sleeve on a stated armhole: the Drape page's, "amikor már … végleges a karlyuk". */
export function zakoSleeveOn(armhole: number, m: MagyarosMeasures, t?: SeamTuning): DraftedZakoSleeve {
  // The engine keeps its last answer by the measures object alone, and the armhole is no part
  // of it: a fresh object each time, or every armhole gets the first one's sleeve.
  const points = resolvePoints(SLEEVE_POINTS, { ...m }, { armhole }, 'zakóujja', t);
  const edges = edgesOf(points, t);
  const ring = (half: 'top' | 'under'): AllowedRing => {
    const e = (n: string) => edges[`${half} sleeve ${n}`]!;
    return flipRing({ start: e('cap').start, stretches: [
      { segments: e('cap').segments, by: SLEEVE_SEAM }, { segments: e('hindarm').segments, by: SLEEVE_SEAM },
      { segments: e('hem').segments, by: 0 }, { segments: reverseRun(e('forearm')).segments, by: SLEEVE_SEAM },
    ] });
  };
  return { points, armhole, edges, rings: { topsleeve: ring('top'), undersleeve: ring('under') } };
}
