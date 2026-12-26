/**
 * The stand-collar Hungarian jacket, "Az állógalléros magyaros zakó", Szabószaklap,
 * 1 January 1941, pp. 2–3 (PDF pages 4–5), Hegedűs Lajos, on the joint system of the
 * Müller academy in Munich and the Rundschau.
 *
 * Drawn as the plate draws it: the back on the right, the front on the left, centimetres,
 * y up, Rb at the origin. **The pattern is net**, by the tailor's ruling: every line is
 * sewn on, and seams are added in the cutting, as the page says of the neck: "hagyjunk ½ cm-t
 * a gallér felvarrására". Three figures speak of seams: the across-back "varrással együtt"
 * and T2–L3's "plusz 1 cm-t a két varrásra", drafted as printed, and the waist's "7 cm
 * varrásokra és kényelemre", drafted less 3 for the seams (`waistSeams`). On the drawn lines,
 * at the printed 7, the two sides of the blade seam agree
 * within 0.3 cm; ½ cm in on each they would be 1.7 apart.
 *
 * THE PLATE is a true scale drawing. Its construction lines alone give 13.7 px to the
 * centimetre across and 13.8 down, no point more than 0.18 cm out, so its spans are
 * evidence. It departs from the text in these places, each a figure below or a line in
 * the module's open list:
 *
 *  - **A.** The text says ¼ half-chest + 7, the plate draws + 4 (16.0 of 16). The same
 *    system's jackets in the same volume take + 4 with the same 3 cm raised above it
 *    (April p. 11, December p. 5), and the December p. 15 coat adds ½ "more than on the
 *    jacket" to reach 4½. With + 7 the back shoulder falls 4 cm in 13 and the front 3½ in
 *    25. Drafted at + 4.
 *  - **The front dart.** The text gives it what is left of the 6 cm, here 2; the plate
 *    draws 0.5. The text wins.
 *  - **T2.** The text puts it 2 cm over the waist line, the plate 1. The text wins.
 *
 * The page uses H twice and h twice. The front's are H and h, the back's Hb and hb.
 */

import type { Path, Point, Segment } from '../../geom/types';
import { add, dist, lerp, normalize, rotate, scale, sub } from '../../geom/vec';

import { along, at, down, halfway, left, right, up } from '../bookGeometry';
import { lastAnswer, resolvePoints, type DraftPoints, type PointDef } from '../engine';
import { edgeLength } from '../../geom/arclen';
import { startTangent } from '../../geom/path';
import { figureIn, type SeamFigure, type SeamTuning } from '../figures';
import { fairThrough } from '../seams';
import { waistSurplus, type MagyarosMeasures } from './measures';

export const MAGYAROS_FIGURES: readonly SeamFigure[] = [
  { key: 'shoulderAdd', label: 'Shoulder height R–A, over ¼ half-chest', unit: 'cm', value: 4, min: 4, max: 7, step: 0.25, basis: 'read',
    why: 'Printed 7. The plate draws 4 to scale, and the jackets on this system elsewhere in the volume print 4 with the same 3 cm above it.' },
  { key: 'bladeIntake', label: 'Taken out at the blade seam, t1–t2', unit: 'cm', value: 2, min: 2, max: 3, step: 0.25, basis: 'read',
    why: '"2—3 cm-t"; the plate marks 2. The front dart takes what is left.' },
  { key: 'waistSeams', label: 'Seams inside the waist’s 7 cm', unit: 'cm', value: 3, min: 0, max: 3, step: 0.25, basis: 'guessed',
    why: '"még 7 cm varrásokra és kényelemre", and the pattern is net, so whatever part of the 7 is seams is left in as looseness. The page does not split it. The July number (PDF p. 99) splits the same 7 as 4 for ease and 3 for the four edges of the blade and side seams. What is set here comes off those four edges equally: 3 by the tailor’s ruling.' },
  { key: 'skirtRise', label: 'T2 above the waist line', unit: 'cm', value: 2, min: 1, max: 2, step: 0.25, basis: 'read',
    why: 'Printed 2, drawn 1. More swings the skirt further over the back at the hem.' },
  { key: 'sideRise', label: 't2 above the waist line', unit: 'cm', value: 0.5, min: 0, max: 1, step: 0.1, basis: 'read',
    why: 'No text. The plate runs the side piece’s bottom up ½ cm to the blade seam.' },
  { key: 'skirtDart', label: 'Dart in the skirt under the side seam', unit: 'cm', value: 0.75, min: 0.25, max: 1.5, step: 0.25, basis: 'read',
    why: 'The text allows one and gives no width; the plate draws 0.75.' },
  { key: 'skirtDartLength', label: 'Length of the skirt dart', unit: 'cm', value: 7.5, min: 5, max: 10, step: 0.5, basis: 'read', why: 'No text; the plate’s dart runs 7.5 down from t4.' },
  { key: 'frontDartFoot', label: 'Front dart below the waist', unit: 'cm', value: 9.5, min: 6, max: 13, step: 0.5, basis: 'read',
    why: '"tetszés szerinti mélységig", as deep as you like; the plate draws 9.4.' },
  { key: 'tailSpread', label: 'Back wider at the hem than at the waist', unit: 'cm', value: 1, min: 1, max: 2, step: 0.25, basis: 'read', why: '"1—2 cm-rel több"; the plate draws about 1.' },
  { key: 'frontScyeBow', label: 'Front scye hollowed off the line 5–f1', unit: 'cm', value: 1, min: 0.6, max: 1.25, step: 0.05, basis: 'read', why: 'Printed 1; the plate draws 0.6.' },
  { key: 'standHeight', label: 'Stand collar height', unit: 'cm', value: 4, min: 3, max: 5, step: 0.25, basis: 'guessed',
    why: '"A gallér magassága ízlés szerint." The back view draws it about 4 cm high.' },
];
const fig = (key: string, t: SeamTuning | undefined): number => figureIn(MAGYAROS_FIGURES, key, t);

export type MagyarosPointId =
  | 'Rb' | 'Ob' | 'Ad' | 'H' | 'H2' | 'At' | 'T1' | 'h' | 'c' | 'R' | 'Rh' | 'Hb' | 'T' | 'L' | 't' | 'L1' | 'r'
  | 'hb' | 'H1' | 'A' | '3' | 'S' | 'V' | 'a' | 'r1' | 't1' | 'L2' | 'A1' | 'H3' | 'f' | 'f1' | 'H4' | 'O' | 'm' | 'M' | 'U'
  | 't2' | 'a1' | 'a2' | 'r3' | 'r3s' | 't3' | '5' | 't4' | 'i' | 'ib' | '4' | 'id' | 'T2' | 'G' | 'g' | 'L3' | 'L4' | 'L5'
  | 'me' | 'Me' | 'Ue' | 'Le' | 'P' | 'Pb';
export type MagyarosPoints = DraftPoints<MagyarosPointId>;
type Rule = PointDef<MagyarosPointId, MagyarosMeasures, null>;

/** The three amounts taken out at the waist. Below the page's 6 cm they shrink together. */
export function intakes(m: MagyarosMeasures, t?: SeamTuning): { blade: number; side: number; front: number } {
  const all = waistSurplus(m), k = Math.min(1, all / 6);
  const blade = fig('bladeIntake', t) * k, side = 2 * k;
  return { blade, side, front: all - blade - side };
}

const rule = (part: string) => (id: MagyarosPointId, book: string, reading: string, resolve: Rule['resolve']): Rule => ({ id, part, book, reading, resolve });
const frame = rule('frame'), back = rule('back'), fore = rule('forepart'), side = rule('sidebody'), skirt = rule('skirt');

/** A distance along the waist line T–T1, + towards the back. */
const onWaist = (p: (id: MagyarosPointId) => Point, from: Point, d: number): Point =>
  add(from, scale(normalize(sub(p('T'), p('T1'))), d));
/** The rear leg of the skirt's own dart, at the waist. */
const skirtDartRear = (p: (id: MagyarosPointId) => Point, t?: SeamTuning): Point => onWaist(p, p('t4'), fig('skirtDart', t));

/** About R, towards the front, by a chord as good as level. */
const forwardArc = (R: Point, from: Point, angle: number): Point => add(R, rotate(sub(from, R), angle));

/** The side piece's scye, r3 to a2, off the plate and rounded to bend one way. */
const sideScyeHandles = (from: Point, to: Point): [Point, Point] => [handled(from, to, [0.3, -0.22]), handled(from, to, [0.66, -0.12])];

export const MAGYAROS_POINTS: readonly Rule[] = [
  frame('Rb', 'Húzzuk meg az Ob—Rb—R derékszög alapvonalait.', 'The square everything hangs from.', () => at(0, 0)),
  frame('Ob', 'A félmellbőség plusz 1 cm mennyiségből vonjuk le a 19 cm-es hátszélességet és a különbséggel Rb ponttól előre mérve jelöljük ki Ob pontot.',
    'Half the chest plus 1, less the across-back, forward of Rb.', ({ p, m }) => left(p('Rb'), m.chest / 2 + 1 - m.acrossBack)),
  frame('Ad', 'Mérjük Rb ponttól hónaljszélességként előre Ad pontig a félmellbőség egynegyedét plusz 2 cm-t.',
    'The width of the armhole: ¼ of half the chest plus 2.', ({ p, m }) => left(p('Rb'), m.chest / 8 + 2)),
  fore('H', 'Mérjük vissza Ob ponttól a hátnyakszélességet, amely a nyakbőség egyhatoda mínusz ½ cm, jelen esetben 7 cm, H nyakcsúcspont kijelölésére.',
    'Back from Ob by the back neck width, ⅙ of the neck less ½.', ({ p, m }) => right(p('Ob'), m.neck / 6 - 0.5)),
  fore('H2', 'A karöltő egyenesebbre állítására vigyük 2 cm-rel előrébb a nyakcsúcspontot H2 pontba.', 'The neck point 2 cm forward of H.', ({ p }) => left(p('H'), 2)),
  frame('At', 'Mérjük Ad ponttól lefelé At hónaljmélységi pont kijelölésére a 25 cm-es hónaljmélységet.', 'The depth of scye straight down from Ad.', ({ p, m }) => down(p('Ad'), m.scyeDepth)),
  frame('T1', 'Mérjük tovább lefelé At hónaljmélységi ponttól T1 derékpont kijelölésére az oldalmagasságot, azaz a derékhosszúságnak és a hátmagasságnak a különbségét.',
    'Waist length less back height, down from At.', ({ p, m }) => down(p('At'), m.waistLength - m.backHeight)),
  frame('h', 'Mérjünk T1 ponttól előre h pontig és hátra c pontig 1½—1½ cm-t.', '1½ forward of T1, for the forepart.', ({ p }) => left(p('T1'), 1.5)),
  frame('c', 'Mérjünk T1 ponttól előre h pontig és hátra c pontig 1½—1½ cm-t.', '1½ behind T1, for the chest line.', ({ p }) => right(p('T1'), 1.5)),
  frame('R', 'Kössük össze c pontot At hónaljmélységi ponttal és húzzuk meg innen derékszögben hátrafelé a hónaljmélységi vonalat, majd a metszésnél jelöljük ki R pontot.',
    'Square to c–At, back from At, to the plumb line from Rb. The line rises to the back.', ({ p }) => {
      const s = sub(p('At'), p('c'));
      return at(p('Rb').x, p('At').y + (p('Rb').x - p('At').x) * (-s.x / s.y));
    }),
  frame('Rh', 'Mérjük R ponttól hátrafelé Rh pont kijelölésére a 19 cm-es hátszélességet és még 1 cm-t.', 'Level from R, "nem folytatása a kissé emelkedő At—R … vonalnak", the across-back plus 1.',
    ({ p, m }) => right(p('R'), m.acrossBack + 1)),
  back('Hb', 'Mérjük Rh pontból felfelé H hátnyakközéppont kijelölésére a 23 cm-es hátmagasságot.', 'The page calls it H, as it does the front neck point.', ({ p, m }) => up(p('Rh'), m.backHeight)),
  back('T', 'Mérjük H ponttól lefelé T pontig a 43 cm-es derékhosszúságot', 'The waist, down the back line.', ({ p, m }) => down(p('Hb'), m.waistLength)),
  back('L', 'majd L pontig az egészhosszúságot.', 'The full length, down the back line from the nape.', ({ p, m }) => down(p('Hb'), m.fullLength)),
  back('t', 'T ponttól 1 cm-t mérjünk előre t pontig', 'On the waist line T–T1.', ({ p }) => onWaist(p, p('T'), -1)),
  back('L1', 'lent L ponttól ugyancsak 1 cm-t mérjünk L1 pontig.', '1 cm forward of L, level with it.', ({ p }) => left(p('L'), 1)),
  back('r', 'Rajzoljuk meg most már H—t—L1 hátközépvonalat ábránk szerint. A hátmagassági vonallal való metszésnél kapjuk r pontot.', 'H–t crosses the level line R–Rh.',
    ({ p }) => lerp(p('Hb'), p('t'), (p('Hb').y - p('R').y) / (p('Hb').y - p('t').y))),
  back('hb', 'Húzzunk H pontból előre derékszögű vonalat, mérjük H ponttól h pontig hátnyakszélességként a nyakbőség egyhatodát mínusz ½ cm-t, azaz 7 cm-t.', 'The back neck width, level from Hb. The page calls it h.', ({ p, m }) => left(p('Hb'), m.neck / 6 - 0.5)),
  back('H1', 'Mérjünk innen derékszögben felfelé 2 cm-t H1 pontig', 'Straight up from the back’s h.', ({ p }) => up(p('hb'), 2)),
  back('A', 'Mérjük R ponttól felfelé A pontig a félmellbőség egynegyedét plusz 7 cm-t.', 'Drafted at + 4, as the plate draws it: see the shoulder height figure.', ({ p, m, t }) => up(p('R'), m.chest / 8 + fig('shoulderAdd', t))),
  back('3', 'Mérjünk tovább A ponttól felfelé 3 cm-t', '3 cm straight up above A.', ({ p }) => up(p('A'), 3)),
  back('S', 'majd innen 1 cm-t előre. Ez a vállcsúcspont.', 'The back’s shoulder point, unlettered on the plate.', ({ p }) => left(p('3'), 1)),
  back('V', 'Emeljük a vállvarrást H1 pontnál 1 cm-rel', 'Square off the line S–H1, the neck curve running on to it "H1 ponttól tovább vezetve". Unlettered on the plate.', ({ p }) => {
    const d = normalize(sub(p('H1'), p('S')));
    return add(p('H1'), { x: -d.y, y: d.x });
  }),
  back('a', 'Jelöljük ki „a“ pontot R—A távolság felső egyharmadánál.', 'Two thirds up from R.', ({ p }) => lerp(p('R'), p('A'), 2 / 3)),
  back('r1', 'Felezzük meg R—r távolságot és jelöljük r1 ponttal.', 'Half way from R to the centre back.', ({ p }) => halfway(p('R'), p('r'))),
  back('t1', 't1 pontig, amelynek a távolsága t ponttól a félhasbőség egyhatoda.', '⅙ of half the belly along the waist line from t, less a quarter of the seams inside the 7.', ({ p, m, t }) => onWaist(p, p('t'), -(m.belly / 12 - fig('waistSeams', t) / 4))),
  back('L2', 'A hátarésznek az alja L1 és L2 pontok között 1—2 cm-rel több mint derékban t—t1 távolság.', 'Level from L1, 1 more than t–t1.', ({ p, m, t }) => left(p('L1'), m.belly / 12 - fig('waistSeams', t) / 4 + fig('tailSpread', t))),
  fore('A1', 'Húzzunk R középponttal körívet A pontból előre és a metszésnél jelöljük ki A1 pontot.', 'Where the arc meets the line from R square to At–R, "innen derékszögben felfelé a vállmagassági vonalat". The plate draws both lines from R.', ({ p }) =>
    forwardArc(p('R'), p('A'), Math.atan2(p('R').y - p('At').y, p('R').x - p('At').x))),
  fore('H3', 'Helyezzük a nyakcsúcsot H2 pontból 1½ cm-rel mélyebbre H3 pontba.', '1½ straight down below H2.', ({ p }) => down(p('H2'), 1.5)),
  fore('f', 'Húzzunk irányvonalat H3 pontból A1 pontig, majd mérjük rá vállszélességként H3 ponttól f pontig a fél cm-rel megkisebbített hátavállszélességet.', 'The back shoulder less ½, along H3–A1.', ({ p }) =>
    along(p('H3'), p('A1'), dist(p('V'), p('S')) - 0.5)),
  fore('f1', 'Jelöljük ki alatta ½ cm-rel f1 pontot.', '½ straight down below f.', ({ p }) => down(p('f'), 0.5)),
  fore('H4', 'Mérjük Ob ponttól lefelé H4 pontig a nyakbőség egyhatodát, azaz 7½ cm-t.', 'The depth of the neck.', ({ p, m }) => down(p('Ob'), m.neck / 6)),
  fore('O', 'Húzzuk meg At hónaljmélységi pontból előre vízszintesen a mellvonalat és a metszésnél jelöljük ki O pontot.', 'Level from At, under Ob.', ({ p }) => at(p('Ob').x, p('At').y)),
  fore('m', 'Mérjünk H4 pontból előre m pontig 4 cm-t', 'Along the line through H4 towards Rb, carried forward: "Húzzunk H4 ponton keresztül előre és hátra irányvonalat Rb pont felé."', ({ p }) => along(p('H4'), p('Rb'), -4)),
  fore('M', 'a mellvonalon mérjünk O ponttól előre M pontig 6 cm-t.', 'On the chest line, 6 in front of O.', ({ p }) => left(p('O'), 6)),
  fore('U', 'Mérjük a derékvonalon h ponttól előre U pontig a félhasbőség felét.', 'Half of half the belly along the waist line.', ({ p, m }) => onWaist(p, p('h'), -m.belly / 4)),
  side('t2', 'A 6 cm-es többletből vegyünk ki a lapockavarrásnál t1 és t2 pontok között 2—3 cm-t.', 'Forward of t1 along the waist line. The side piece’s bottom rises above it by the plate’s ½.', ({ p, m, t }) =>
    up(onWaist(p, p('t1'), -(intakes(m, t).blade + fig('waistSeams', t) / 2)), fig('sideRise', t))),
  side('a1', 'Húzzunk R középponttal körívet „a“ pontból előre és jelöljük ki ezen 1½ cm-rel előrébb „a1“ pontot.', 'Along the arc about R.', ({ p }) => forwardArc(p('R'), p('a'), 1.5 / dist(p('a'), p('R')))),
  side('a2', 'Mérjünk innen lefelé ½ cm-t és rajzoljuk meg ide ábránk szerint a lapockavarrásvonalat.', 'The top of the side piece, unlettered on the plate.', ({ p }) => down(p('a1'), 0.5)),
  side('r3', 'Az oldalrész szélessége fent r1 ponttól r3 pontig a félmellbőség egynegyede plusz 2 cm.', 'From r1 to R level, on along R–At.', ({ p, m }) => {
    const x = p('r1').x - (m.chest / 8 + 2);
    return lerp(p('R'), p('At'), (p('R').x - x) / (p('R').x - p('At').x));
  }),
  side('r3s', 'Rajzoljuk meg az oldalrész karöltőjét', 'The scye crosses the side seam ½ cm above r3, where the plate draws a second dot.', ({ p }) => up(p('r3'), 0.5)),
  side('t3', 'Lent a derékvonalon t2 ponttól t3 pontig mérjük a félhasbőség egynegyedét plusz 1 cm-t.', 'Along the waist line from under t2.', ({ p, m, t }) => onWaist(p, down(p('t2'), fig('sideRise', t)), -(m.belly / 8 + 1 - fig('waistSeams', t) / 2))),
  fore('5', 'Mérjünk At hónaljmélységi ponttól felfelé 5 cm-t', '5 straight up above At.', ({ p }) => up(p('At'), 5)),
  fore('t4', 'Vegyünk ki t3 és t4 pontok között 2 cm-t', 'Along the waist line.', ({ p, m, t }) => onWaist(p, p('t3'), -(intakes(m, t).side + fig('waistSeams', t) / 2))),
  fore('i', 'Jelöljük ki i pontot h pont előtt a hasbőség egyhatodával.', '⅙ of HALF the belly, 7.17: the plate draws 7.3, and ⅙ of the full 86 would put it past the middle of the front.', ({ p, m }) => onWaist(p, p('h'), -m.belly / 12)),
  fore('ib', 'A mellbevágással a többletnek megmaradt mennyiségét vegyük ki.', 'The dart’s rear leg at the waist: what the blade and side seams leave of the 6 cm.', ({ p, m, t }) => onWaist(p, p('i'), intakes(m, t).front)),
  fore('4', 'A bevágás a nyakcsúcspont felé irányul, felső végződése 4 cm-rel a mellvonal alatt van.', 'On the line from i to H3, 4 below the chest line.', ({ p }) => lerp(p('H3'), p('i'), (p('H3').y - (p('At').y - 4)) / (p('H3').y - p('i').y))),
  fore('id', 'Vezessük tovább lefelé a derékvonal alá a mellbevágást tetszés szerinti mélységig.', 'Under the rear leg, as the plate draws it.', ({ p, t }) => down(p('ib'), fig('frontDartFoot', t))),
  skirt('T2', 'Mérjük ki a felsőrésznek a szélességét a mellbevágás hátsó vonalától t2 pontig, természetesen a bevágások nélkül. Ugyanezt a mennyiséget kell tartalmaznia a sószrész derékszélességének. … Így jelöltük ki T2 pontot, amely 2 cm-rel a derékalapvonal fölött fekszik.',
    '2 over the waist line, where the skirt’s top, less its own dart, sews evenly to the two upper widths.', ({ p, t }) => {
      const from = skirtDartRear(p, t), rise = fig('skirtRise', t), slope = normalize(sub(p('T'), p('T1'))).y;
      const chord = dist(p('t2'), p('t3')) * (bent(SIDE_WAIST) / bent(SKIRT_WAIST));
      return up(onWaist(p, from, Math.sqrt(chord ** 2 - rise ** 2 + (slope * rise) ** 2) - slope * rise), rise);
    }),
  skirt('G', 'Húzzunk T2 pontból derékszögű vonalat lefelé. Mérjük T2 ponttól G pontig a derékhosszúságnak egyharmadát.', 'Square to the skirt’s top, ib–T2. The plate’s line leans back as that one does.', ({ p, m }) => {
    const d = normalize(sub(p('T2'), p('ib')));
    return add(p('T2'), scale({ x: d.y, y: -d.x }, m.waistLength / 3));
  }),
  skirt('g', 'Húzzunk innen rövid derékszögű vonalat hátrafelé és mérjünk g pontig 2 cm-t.', 'Square to T2–G, 2 back.', ({ p }) => add(p('G'), scale(normalize(sub(p('T2'), p('ib'))), 2))),
  skirt('L3', 'Húzzunk T2 pontból segédvonalat g ponton keresztül lefelé és mérjük T2 ponttól L3 pont kijelölésére a hátarész t1—L2 távolságát plusz 1 cm-t a két varrásra.', 'Down T2–g, the back’s length and 1, as printed.', ({ p }) =>
    along(p('T2'), p('g'), dist(p('t1'), p('L2')) + 1)),
  skirt('L4', 'U pontig, majd innen tovább derékszögben lefelé.', 'Square to the waist line from U, to the level of L.', ({ p }) => {
    const w = sub(p('T'), p('T1'));
    return at(p('U').x + (p('U').y - p('L').y) * (w.y / w.x), p('L').y);
  }),
  skirt('L5', 'Hosszabbítsuk meg az elejét a mellközépvonalnál L4 ponttól L5 pontig a félhasbőség egytizedével.', 'Down the centre line.', ({ p, m }) => along(p('L4'), p('U'), -m.belly / 20)),
  ...([['me', 'm', 1.5], ['Me', 'M', 1.5], ['Ue', 'U', 1.5], ['Le', 'L5', 3]] as const).map(([id, from, d]) =>
    fore(id, 'Az átmenetnek a szélessége m, M és U pontok előtt 1½—1½ cm, ettől lefelé kissé szélesedik, szélessége lent az aljánál pedig 3 cm', `The front edge, ${d} in front of ${from}.`, ({ p }) => left(p(from), d))),
  skirt('P', '15 cm (on the plate only)', 'The front end of the pocket mouth, on the dart’s rear leg, 4 below the waist. The text has no pocket.', ({ p }) => down(p('ib'), 4)),
  skirt('Pb', '15 cm (on the plate only)', 'The mouth falls 42° to the back, as drawn.', ({ p }) => add(p('P'), rotate(at(15, 0), (-42 * Math.PI) / 180))),
];

export const draftMagyarosPoints = (m: MagyarosMeasures, t?: SeamTuning): MagyarosPoints => resolvePoints(MAGYAROS_POINTS, m, null, 'magyaros zakó', t);

// ---------------------------------------------------------------------------
// THE EDGES. Each shaped run was fitted to the plate's ink through the frame; its handles
// are kept as fractions of its own chord (along, square to the left), so they ride with
// the drafted ends.
// ---------------------------------------------------------------------------

type Handle = readonly [number, number];
export const line = (to: Point): Segment => ({ kind: 'line', to });
const curve = (c1: Point, c2: Point, to: Point): Segment => ({ kind: 'cubic', c1, c2, to });
export const run = (start: Point, ...segments: Segment[]): Path => ({ start, segments });
export function handled(a: Point, b: Point, [u, v]: Handle): Point {
  const d = sub(b, a);
  return at(a.x + u * d.x - v * d.y, a.y + u * d.y + v * d.x);
}
const traced = (a: Point, b: Point, h1: Handle, h2: Handle): Segment => curve(handled(a, b, h1), handled(a, b, h2), b);
/** The side piece's bottom edge, and the skirt's top that is sewn to it. */
const SIDE_WAIST: [Handle, Handle] = [[0.33, 0.003], [0.665, 0.013]];
const SKIRT_WAIST: [Handle, Handle] = [[0.306, 0.018], [0.68, 0.015]];
/** How much longer a traced edge is than its chord. */
const bent = (h: [Handle, Handle]): number => edgeLength(run(at(0, 0), traced(at(0, 0), at(1, 0), ...h)));
/** On through a point, `k` past it, in the direction `from` arrives in. */
const onward = (from: Point, through: Point, k: number): Point => add(through, scale(normalize(sub(through, from)), k));

/** One round from `a`, leaving along `da`, to `b`, arriving along `db`: it cannot bend back. */
export function round(a: Point, da: Point, b: Point, db: Point, k = 0.6): Segment {
  const d = sub(b, a);
  const meet = add(a, scale(da, (d.x * db.y - d.y * db.x) / (da.x * db.y - da.y * db.x)));
  return curve(lerp(a, meet, k), lerp(b, meet, k), b);
}

export type MagyarosEdges = Readonly<Record<string, Path>>;

export function magyarosEdges(p: MagyarosPoints, t?: SeamTuning): MagyarosEdges {
  // The blade seam, "2 cm-t … ezzel az íveléssel" off the line a–r1, then on to t1.
  const blade = (a: Point, h1: Handle, h2: Handle, end: Point, k: Handle, bow?: number): Path => {
    const s = bow === undefined ? 1 : bow / (0.375 * (h1[1] + h2[1]) * dist(a, p.r1));
    const c2 = handled(a, p.r1, [h2[0], h2[1] * s]);
    return run(a, curve(handled(a, p.r1, [h1[0], h1[1] * s]), c2, p.r1),
      curve(onward(c2, p.r1, dist(p.r1, end) / 3), handled(p.r1, end, k), end));
  };
  const backBlade = blade(p.a, [0.293, 0.198], [0.695, 0.155], p.t1, [0.669, 0.006], 2);
  const sideBlade = blade(p.a2, [0.295, 0.2], [0.687, 0.214], p.t2, [0.701, -0.002]);

  // The scye. Under the arm it lies along the chest line; it crosses the side seam in one
  // direction once that seam is sewn, the two edges having spread apart below it.
  const [scyeLeaves, scyeEnds] = sideScyeHandles(p.r3s, p.a2);
  const sideScye = run(p.r3s, curve(scyeLeaves, scyeEnds, p.a2));
  const bearing = (q: Point) => Math.atan2(q.y - p.r3.y, q.x - p.r3.x);
  const arrives = normalize(rotate(sub(scyeLeaves, p.r3s), bearing(p.t4) - bearing(p.t3)));
  const chest = normalize(sub(p.R, p.At));
  const low = add(p.At, scale(chest, 0.53 * (p.r3.x - p.At.x)));
  const L = dist(p.f1, p['5']);
  const c2 = up(p['5'], 0.35 * L);
  // Bow 1 at the middle of the chord with the lower end plumb at 5.
  const chord = scale(sub(p['5'], p.f1), 1 / L);
  const off = (q: Point) => (q.x - p.f1.x) * chord.y - (q.y - p.f1.y) * chord.x;
  const c1v = -(fig('frontScyeBow', t) / 0.375 - off(c2)) / L;
  const frontScye = run(p.f1,
    curve(handled(p.f1, p['5'], [0.35, c1v]), c2, p['5']),
    curve(down(p['5'], 0.52 * (p['5'].y - low.y)), add(low, scale(chest, -0.5 * (low.x - p['5'].x))), low),
    round(low, chest, p.r3s, arrives, 0.65));

  // Over the shoulder the back's scye runs on from the front's, once that seam is sewn.
  const backShoulder = traced(p.V, p.S, [0.33, 0.018], [0.67, 0.018]);
  const frontShoulder = traced(p.H3, p.f1, [0.307, 0.05], [0.693, 0.044]);
  const tip = (s: Segment): number => {
    const from = (s as Segment & { c2: Point }).c2;
    return Math.atan2(s.to.y - from.y, s.to.x - from.x);
  };
  const overShoulder = scale(rotate(normalize(startTangent(frontScye.start, frontScye.segments)), tip(backShoulder) - tip(frontShoulder)), -1);

  const cb = normalize(sub(p.t, p.Hb));
  const neckLine = normalize(sub(p.Rb, p.H4));
  const depth = p.H3.y - p.H4.y;
  const dartRear = skirtDartRear((id) => p[id], t);
  const skirtDartTip = down(halfway(p.t4, dartRear), fig('skirtDartLength', t));
  const edgeDown = normalize(sub(p.Le, p.Ue));

  const edges: Record<string, Path> = {
    'back neck': run(p.Hb, curve(add(p.Hb, scale({ x: cb.y, y: -cb.x }, 0.4 * (p.Hb.x - p.V.x))), handled(p.Hb, p.V, [0.635, 0.175]), p.V)),
    'back shoulder': run(p.V, backShoulder),
    'back scye': run(p.S, curve(add(p.S, scale(overShoulder, 0.347 * dist(p.S, p.a))), handled(p.S, p.a, [0.656, 0.045]), p.a)),
    'back blade seam': backBlade,
    'back vent': run(p.t1, line(p.L2)),
    'back hem': run(p.L2, line(p.L1)),
    'centre back fold': run(p.L1, line(p.t), line(p.Hb)),

    'sidebody scye': sideScye,
    'sidebody blade seam': sideBlade,
    'sidebody waist': run(p.t2, traced(p.t2, p.t3, ...SIDE_WAIST)),
    'sidebody side seam': run(p.t3, line(p.r3), line(p.r3s)),

    'forepart shoulder': run(p.H3, frontShoulder),
    'front scye': frontScye,
    'forepart side seam': run(p.r3s, line(p.r3), line(p.t4)),
    'forepart waist': run(p.t4, line(p.ib)),
    'dart rear, above': run(p.ib, line(p['4'])),
    'dart front, above': run(p['4'], line(p.i)),
    'dart front, below': run(p.i, line(p.id)),
    'dart rear, below': run(p.id, line(p.ib)),
    'skirt waist, front': run(p.ib, line(p.t4)),
    'skirt dart': run(p.t4, line(skirtDartTip), line(dartRear)),
    'skirt waist, back': run(dartRear, traced(dartRear, p.T2, ...SKIRT_WAIST)),
    'skirt vent': run(p.T2, traced(p.T2, p.L3, [0.331, 0.027], [0.667, 0.036])),
    'skirt hem': run(p.L3, traced(p.L3, p.L5, [0.333, -0.002], [0.668, 0.015]), line(p.Le)),
    'front edge': run(p.Le, line(p.Ue), ...fairThrough([p.Ue, p.Me, p.me], { start: scale(edgeDown, -1), end: normalize(at(0.25, 1)) })),
    'front neck': run(p.me, line(p.m), curve(add(p.m, at(1.3, 0.2)), add(p.H4, scale(neckLine, -1.3)), p.H4),
      curve(add(p.H4, scale(neckLine, 0.36 * depth)), add(p.H3, scale(at(-0.18, -1), 0.5 * depth)), p.H3)),
  };
  return edges;
}

/** The front neck the collar is sewn to, measured from the shoulder edge: "A gallér nyílása elül m ponttól számítva hátrafelé 2 cm." */
export const collaredFront = (p: MagyarosPoints, e: MagyarosEdges): number => edgeLength(e['front neck']!) - dist(p.me, p.m) - 2;

/** What the collar is sewn to on one half: the neck from the nape to 2 cm behind m. */
export const collarSpan = (p: MagyarosPoints, e: MagyarosEdges): { back: number; front: number } =>
  ({ back: edgeLength(e['back neck']!), front: collaredFront(p, e) });

export const draftMagyaros = lastAnswer((m: MagyarosMeasures, t?: SeamTuning) => {
  const points = draftMagyarosPoints(m, t);
  return { points, edges: magyarosEdges(points, t) };
});

