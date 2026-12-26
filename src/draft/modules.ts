/**
 * The registered draft modules — the sample picker's list, in its order.
 *
 * Adding a draft is: write its own point table, assembly, annotations and seat seam,
 * glue it into a `DraftModule`, and add it here. Most of the assembly is already
 * written — see `trouserPieces.ts` for what a trouser draft gets for free, and
 * the `new-garment-draft` skill for the order of work. A non-trouser shares the point
 * engine, the shaper, the allowance model and the annotation builder, and none of
 * `trouserPieces.ts`'s garment-specific half.
 */

import type { DraftModule } from './registry';
import { NAVAL_CAPE_MODULE } from './mtoc2/navalCapeModule';
import { BASIC_SKIRT_MODULE } from './mtoc2/basicSkirtModule';
import { RAF_SLEEVE } from './cpg/uniforms/rafSleeve';
import { CPG_UNIFORMS } from './cpg/uniforms';
import { CPG_OVERCOATS } from './cpg/overcoats';
import { WAISTCOATS } from './cpg/waistcoats';
import { CPG_JACKETS } from './cpg/jackets';
import { withJoins } from './cpg/sportsSeams';
import { BREECHES, JODHPURS } from './cpg/riding';
import { SKI } from './cpg/ski';
import { PLUS_FOURS } from './cpg/sports';
import { NORMAL_TROUSERS_MODULE } from './cpg/normalTrousersModule';
import { PLEATED_TROUSERS_MODULE } from './cpg/pleatedTrousersModule';
import { CORPULENT_TROUSERS_MODULE } from './cpg/corpulentTrousersModule';
import { CPG18_NORMAL_TROUSERS_MODULE } from './cpg18/normalTrousersModule';
import { CPG18_CORPULENT_TROUSERS_MODULE } from './cpg18/corpulentTrousersModule';
import { CPG18_PLEATED_TROUSERS_MODULE } from './cpg18/pleatedTrousersModule';
import { CPG18_SB_JACKET_MODULE } from './cpg18/sbJacketModule';
import { CPG19_NORMAL_TROUSERS_MODULE } from './cpg19/normalTrousersModule';
import { CPG19_CORPULENT_TROUSERS_MODULE } from './cpg19/corpulentTrousersModule';
import { CPG19_PLEATED_TROUSERS_MODULE } from './cpg19/pleatedTrousersModule';
import { PLAIN_TOP_TROUSERS_MODULE } from './mtoc/plainTopTrousersModule';
import { PLEATED_TOP_TROUSERS_MODULE } from './mtoc/pleatedTopTrousersModule';
import { WEST_END_TROUSERS_MODULE } from './mtoc/westEndTrousersModule';
import { PLUS_FOURS_TROUSERS_MODULE } from './mtoc/plusFoursTrousersModule';
import { WAISTCOAT_MODULE } from './mtoc/waistcoatModule';
import { LOUNGE_JACKET_MODULE } from './mtoc/loungeJacketModule';
import { REEFER_JACKET_MODULE } from './mtoc/reeferJacketModule';
import { HACKING_JACKET_MODULE } from './mtoc/hackingJacketModule';
import { DINNER_JACKET_MODULE } from './mtoc/dinnerJacketModule';
import { DB_DINNER_JACKET_MODULE } from './mtoc/dbDinnerJacketModule';
import { SHAWL_DINNER_JACKET_MODULE } from './mtoc/shawlDinnerJacketModule';
import { BLAZER_MODULE } from './mtoc/blazerModule';
import { EVENING_DRESS_COAT_MODULE } from './mtoc/eveningDressCoatModule';
import { MORNING_COAT_MODULE } from './mtoc/morningCoatModule';
import { WEST_END_LOUNGE_MODULE } from './mtoc/westEndLoungeModule';
import { OVERCOAT_MODULE } from './mtoc/overcoatModule';
import { SLEEVE_MODULE } from './mtoc/sleeveModule';
import { FC_PLAIN_TOP_TROUSERS_MODULE } from './firstCourse/plainTopTrousersModule';
import { FC_PLEATED_TROUSERS_MODULE } from './firstCourse/pleatedTrousersModule';
import { FC_PLUS_FOURS_TROUSERS_MODULE } from './firstCourse/plusFoursTrousersModule';
import { VINCENT_FLY_FRONT_TROUSERS_MODULE } from './vincent/flyFrontTrousersModule';
import { FC_WAISTCOAT_MODULE } from './firstCourse/waistcoatModule';
import { FC_LOUNGE_JACKET_MODULE } from './firstCourse/loungeJacketModule';
import { VINCENT_LOUNGE_JACKET_MODULE } from './vincent/loungeJacketModule';
import { MAGYAROS_ZAKO_MODULE } from './szaboszaklap/magyarosZakoModule';
import { ZAKO_SLEEVE_MODULE } from './szaboszaklap/zakoSleeveModule';
import { VINCENT_SLEEVE_MODULE } from './vincent/sleeveModule';
import { ONE_PLEAT_TROUSERS_MODULE } from './muller/onePleatTrouserPieces';
import { TWO_PLEAT_TROUSERS_MODULE } from './muller/twoPleatTrouserPieces';
import { DART_TROUSERS_MODULE } from './muller/dartTrouserPieces';
import { NO_DART_TROUSERS_MODULE } from './muller/noDartTrouserPieces';
import { MULLER_SHIRT_MODULE } from './muller/shirtModule';
import { MULLER_WAISTCOAT_MODULE } from './muller/waistcoatModule';
import { MULLER_JACKET_MODULE } from './muller/jacketModule';
import { MULLER_ROLL_COLLAR_JACKET_MODULE } from './muller/rollLapelCollarModule';
import { MULLER_TWO_BUTTON_JACKET_MODULE } from './muller/twoButtonJacketModule';
import { MULLER_THREE_BUTTON_JACKET_MODULE } from './muller/threeButtonJacketModule';
import { MULLER_SLEEVE_MODULE } from './muller/twoPieceSleeveModule';
import { TC_DB_REEFER_MODULE } from './tailorAndCutter/reeferModule';
import { TC_DB_REEFER_SLEEVE_MODULE } from './tailorAndCutter/sleeveModule';
import { LAB_LOUNGE_JACKET_MODULE } from './lab/loungeJacketModule';
import { LAB_SLEEVE_MODULE } from './lab/sleeveModule';
import { LAB_FRONT_SLEEVE_MODULE } from './lab/frontSleeveModule';
import { SRJM_JACKET_MODULE } from './srjm/jacketModule';
import { MTOC2_SB_PANEL_JACKET_MODULE } from './mtoc2/panelJacketModule';
import { MTOC2_PANEL_JACKET_SLEEVE_MODULE } from './mtoc2/sleeveModule';
import { MTOC2_NO1_DRESS_JACKET_MODULE } from './mtoc2/no1DressJacketModule';
import { VINCENT_WAISTCOAT_MODULE } from './vincent/waistcoatModule';
import { SRJM_SLEEVE_MODULE } from './srjm/sleeveModule';
import { oneOffModule, registerBaseModule } from './oneOff/module';
import type { Variation } from './oneOff/variation';

// Keep component and garment drafts together in page order. Only Diagram 14
// already has a checked coat assembly shared with the later printing.
const pocketDrafts: readonly DraftModule<any>[] = [
  withJoins(4, PLUS_FOURS),
  withJoins(5, BREECHES),
  withJoins(6, JODHPURS),
  withJoins(7, SKI),
  ...WAISTCOATS,
  ...CPG_JACKETS,
  ...CPG_OVERCOATS,
  RAF_SLEEVE,
  ...CPG_UNIFORMS,
];
const diagramNumber = (m: DraftModule<any>) => Number(m.source.at.match(/\d+/)?.[0]);

export const DRAFT_MODULES: readonly DraftModule<any>[] = [
  NORMAL_TROUSERS_MODULE,
  CORPULENT_TROUSERS_MODULE,
  PLEATED_TROUSERS_MODULE,
  ...pocketDrafts.map(m => m.key === 'cpg-sb-jacket' ? m : {
    ...m,
    workingDraft: true,
    note: m.note.startsWith('Working draft') ? m.note : 'Working draft. ' + m.note,
  }).sort((a, b) => diagramNumber(a) - diagramNumber(b)),
  // The EIGHTEENTH: the 17th's text and engraving blocks with a few figures moved, so
  // its tables are the 17th's built with `variantDefs`. `docs/sources/cpg18/README.md`.
  CPG18_NORMAL_TROUSERS_MODULE,
  CPG18_CORPULENT_TROUSERS_MODULE,
  CPG18_PLEATED_TROUSERS_MODULE,
  // The same book two editions on: the Pocket CPG's NINETEENTH, whose trouser
  // chapter was redrafted rather than reset. Same three diagrams and the same
  // numbering, a narrower leg and a closer seat, and two sentences that settle
  // readings the 17th leaves to the trade. `docs/sources/cpg19/README.md` has the
  // diff; the two editions never vote on each other's figures.
  CPG19_NORMAL_TROUSERS_MODULE,
  CPG19_CORPULENT_TROUSERS_MODULE,
  CPG19_PLEATED_TROUSERS_MODULE,
  PLAIN_TOP_TROUSERS_MODULE,
  PLEATED_TOP_TROUSERS_MODULE,
  // The West End Models' trouser, from the book's back half — its own lettering,
  // built from the hem upward, five measures with no knee.
  WEST_END_TROUSERS_MODULE,
  // MTOC's breeches half of Ch VIII — leg-wear that is not a trouser.
  // Five measures rather than six — no knee, no bottom, and the **small** instead —
  // and four pieces, the waistband and the garter being drafted as the book drafts
  // them. It is also the draft that falsifies `sideSeamRun`'s straight lower leg.
  PLUS_FOURS_TROUSERS_MODULE,
  // A First Course in Gentlemen's Garment Cutting, the Tailor and Cutter's
  // beginners' book and MTOC's own house twenty years on. Its plain top corresponds to MTOC's point for point, which is what
  // made it cheap; the differences are figures, a fork-line station on the side
  // seam, and a dart that is a fish with a mouth.
  FC_PLAIN_TOP_TROUSERS_MODULE,
  // Its variation: a separate waistband, two pleats, a V dart and no fishtail.
  // The book calls the foundation "exactly the same" and renumbers every point.
  FC_PLEATED_TROUSERS_MODULE,
  // And its breech: the same bag below the small as MTOC's. Its own five measures,
  // four pieces, and a seat line set by a right angle rather than by two points.
  FC_PLUS_FOURS_TROUSERS_MODULE,
  // Vincent and Iley's Elementary Class trouser: CPG's author, a centre-line system with
  // a seat angle line off the fork, and a second version drafted on the cloth that
  // settles two of the first's silences.
  VINCENT_FLY_FRONT_TROUSERS_MODULE,
  // Its measures are its own type, not the trousers'.
  WAISTCOAT_MODULE,
  // MTOC's lounge: two pieces a side, with an under-arm dart doing the side body's work,
  // and an engraving that measures true — so on this page a drawn distance is evidence.
  // Eight measures, two of them the sleeve's.
  LOUNGE_JACKET_MODULE,
  // The lounge with double-breasted fronts, built as the book builds it — the shared table with the fronts swapped (`variantDefs`).
  REEFER_JACKET_MODULE,
  // The variation that changes the BODY rather than the fronts: an inch of flare either side of D, side slits with inlays left on, and a
  // front rolling to a button at the waist.
  HACKING_JACKET_MODULE,
  // The variation that changes the FRONT without changing the closure count: a straighter cut (23 half an inch wider), a peaked lapel, and a single
  // link button at the waist that the whole chest rolls to.
  DINNER_JACKET_MODULE,
  // ...and that variation varied twice more, off ITS table: the same coat with
  // double-breasted fronts (a 3½in overlap, the roll to 2½in below the waist,
  // button-one-show-two), and with a shawl collar — the gorge curved down to L and the
  // front edge one round from L to the roll foot, with no lapel point at all.
  DB_DINNER_JACKET_MODULE,
  SHAWL_DINNER_JACKET_MODULE,
  // The variation that changes the CLOTH: a striped blazer, so the centre back
  // seam is marked straight down the construction line, the pockets are patches without
  // flaps, and the waist is left easy — one dart of half an inch and no front dart at all.
  // Its plate is the only one in the chapter not drawn to its own page's measures.
  BLAZER_MODULE,
  // The chapter's other half, a BODY-COAT: cut across at the waist. Four pieces a side —
  // back, sidebody, forepart and a skirt seamed on at a fashion waist ¾in above the
  // natural one — its own point table rather than a variation of the lounge's, and a
  // join that runs across the garment instead of down it.
  MORNING_COAT_MODULE,
  EVENING_DRESS_COAT_MODULE,
  // ...and the lounge again, from the book's own back half: the West End Models,
  // pp. 263-313. Diagram 15's coat on Diagram 15's body — laid over it, point for point —
  // cut fuller. What differs is figures, all one way, and the DRAPE: an inch of surplus
  // left at the top of the forepart's side seam, where Diagram 15 has a quarter inch of
  // allowance made visible.
  WEST_END_LOUNGE_MODULE,
  // The Pocket CPG's lounge, from its 18th edition: the same house's two-piece coat.
  CPG18_SB_JACKET_MODULE,
  // ...and Ch XI, Overcoat Cutting's own block: the lounge's two pieces on a body two sizes bigger than the one that was
  // measured, seventeen inches longer, with a vent and a skirt whose two pieces overlap
  // four inches at the hem. Its measures are Ch X's eight, so it lays over the three
  // lounges on one set of numbers and drafts itself larger.
  OVERCOAT_MODULE,
  SLEEVE_MODULE,
  // ...and the same waistcoat from the same house twenty years later, drafted for the
  // same body, and the pair is the point: where one book says
  // "shape" the other gives a construction, and the differences between the two
  // finished garments are half an inch of ease and a quarter inch of shoulder.
  FC_WAISTCOAT_MODULE,
  // ...and the same for the COAT: MTOC's lounge twenty years on, drafted over two
  // chapters — the back on pp. 69-70, the forepart on pp. 71-72 — on the same eight
  // measures and the same body, so the two can be laid over each other. Where MTOC
  // states two shaping figures this book states none and says so; where MTOC leaves
  // the pocket's length and the buttons to the trade, this one prints them.
  FC_LOUNGE_JACKET_MODULE,
  // The T&C Elementary Class's lounge, by CPG's author a generation earlier: a direct-measure
  // system, its neck and shoulder points found by the front-shoulder and over-shoulder sweeps.
  VINCENT_LOUNGE_JACKET_MODULE,
  // ...and its two-piece sleeve, drafted off that coat's armhole by four measures of the scye.
  VINCENT_SLEEVE_MODULE,
  // Müller, the German system: its own measures type, in centimeters, and drafted net.
  ONE_PLEAT_TROUSERS_MODULE,
  // Its two-pleat variation — the same block with a wider front.
  TWO_PLEAT_TROUSERS_MODULE,
  // And its dart variation — the same block drawn slim, sewn suppression in
  // place of the folded pleat.
  DART_TROUSERS_MODULE,
  // And the end of that progression: no front suppression at all — the fit
  // cut away at the edges, the rise shortened, the narrowest leg.
  NO_DART_TROUSERS_MODULE,
  MULLER_SHIRT_MODULE,
  // The German waistcoat. Its own measures type — three body figures where the trouser
  // chart takes five, sharing no name with it — and the two pieces laid out with a
  // deliberate 4 cm of paper between them.
  MULLER_WAISTCOAT_MODULE,
  // The German book's COAT, three body pieces a side: back, side panel, front. Two deliberate paper gaps between them — 8 cm and
  // 2 cm — and a waist dart whose mouth is the pocket.
  MULLER_JACKET_MODULE,
  // ...and that coat cut as a two-button lounge — the book's first FRONT VARIATION,
  // with a lapel, a gorge and a COLLAR piece of its own. The body
  // is the block's, edge for edge; what is new is the front's outer edges, mirrored
  // over the lapel break, and a fourth pattern piece drafted off them.
  MULLER_TWO_BUTTON_JACKET_MODULE,
  // ...with its collar cut into shape (pp. 129–130): an upper collar with its stand cut
  // off and the fall spread, and the basic collar as a felt under collar.
  MULLER_ROLL_COLLAR_JACKET_MODULE,
  // ...and the same block cut as a three-button lounge — the book's second front
  // variation, and a SIBLING of the two-button rather than a child: it derives from the
  // block too. The construction that separates them is where the lapel breaks. Twelve
  // and a half centimetres higher, the cut-away has left its own guideline, so the
  // break's foot is taken off the overlap the page limits at the upper buttonhole.
  MULLER_THREE_BUTTON_JACKET_MODULE,
  // And its sleeve, drafted off that coat's own armhole.
  MULLER_SLEEVE_MODULE,
  // The Tailor & Cutter's own weekly, 15 April 1938, p. 404 — a page with no prose on it. Every figure is written on the drawing,
  // and the drawing is a Reduced Model that holds its scale — the frame fitted
  // from the page's own construction lines is right to within 0.02in, so a drawn span
  // is evidence here.
  TC_DB_REEFER_MODULE,
  // ...and the sleeve on the lower half of the same page, drafted off that coat's own
  // armhole: a two-piece whose drawn cap can be laid under the drafted one.
  TC_DB_REEFER_SLEEVE_MODULE,
  // LAB, a living school rather than a book: three measures instead of eight, one scale
  // instead of two, and a SIDEBODY where the Tailor and Cutter coats put an under-arm
  // dart. Its drawing is a photograph of a paper draft, so no plate can be laid under it.
  LAB_LOUNGE_JACKET_MODULE,
  LAB_SLEEVE_MODULE,
  LAB_FRONT_SLEEVE_MODULE,
  SRJM_JACKET_MODULE,
  SRJM_SLEEVE_MODULE,
  // MTOC's second volume, the ladies' chapter: four body pieces a side — a panel seam
  // from the shoulder over the bust point to the hem — drafted NET, on Vol. I's working
  // scale.
  MTOC2_SB_PANEL_JACKET_MODULE,
  // ...and the two-piece sleeve on the lower half of the same page, drafted off that
  // coat's armhole. Its plate draws a notch at UT, so it carries a ¼in seam on every edge
  // although the jacket reads net.
  MTOC2_PANEL_JACKET_SLEEVE_MODULE,
  // ...and its officers' uniforms chapter: the No. 1 Dress Jacket, a patrol back — cut on
  // the fold and seamed to a side body on a curve from the scye — on Vol. I's scales.
  MTOC2_NO1_DRESS_JACKET_MODULE,
  NAVAL_CAPE_MODULE,
  BASIC_SKIRT_MODULE,
  // Vincent and Iley's beginners' course, CPG's house a generation earlier: a direct-measure
  // vest, its neck and shoulder points swept by the front-shoulder and over-shoulder measures.
  VINCENT_WAISTCOAT_MODULE,
  // Szabószaklap, the Hungarian trade monthly: a frogged jacket with a stand collar, on the
  // Müller and Rundschau system.
  MAGYAROS_ZAKO_MODULE,
  // ...and the two-piece sleeve of its July number, drafted off that coat's armhole.
  ZAKO_SLEEVE_MODULE,
];

// The one-offs saved from the viewer's ask box — `src/draft/oneOff/saved/<slug>.json`,
// each a document over one of the drafts above, registered under `oneoff:<slug>` so that
// the picker, `draft:table --list` and the generic suites see them. A saved document
// that no longer validates is a loud failure here rather than a missing draft.
const SAVED = import.meta.glob<Variation>('./oneOff/saved/*.json', { eager: true, import: 'default' });
for (const m of DRAFT_MODULES) registerBaseModule(m);
for (const [path, doc] of Object.entries(SAVED)) {
  const slug = path.split('/').pop()!.replace(/\.json$/, '');
  const { module, problems } = oneOffModule(doc, `oneoff:${slug}`);
  if (module === undefined) throw new Error(`${path}: ${problems.join('; ')}`);
  (DRAFT_MODULES as DraftModule<any>[]).push(module);
}

export function getDraftModule(key: string): DraftModule<any> {
  const found = DRAFT_MODULES.find((m) => m.key === key);
  if (found === undefined) throw new Error(`no draft module named '${key}'`);
  return found;
}

