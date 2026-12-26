# Draft reuse audit

The tables and source locations below describe the original revision. See [implementation and follow-up](#implementation-and-follow-up) for the current helpers.

At `50602e8`, **10 of 115 drafts** exercise a single-draft implementation of logic already present in a shared mechanism. They account for 12 local implementations. Counting family implementations too brings the reach to **47 drafts across 19 sites**. These are candidates for reuse, with some API changes needed.

A separate **39 drafts** repeat glue around shared primitives. Twelve overlap the first group, giving **74 distinct drafts** across both groups. Of those 74, **26** reach at least one implementation used by only one draft. The remaining 48 reach only family implementations in this audit.

## What to consolidate

| Behaviour | Drafts | Sites | Drafts with a single-draft site | Recommendation |
|---|---:|---:|---:|---|
| Positive finite measurements | 30 | 6 | 3 | Extract a key-returning check from [positiveMeasureProblems](src/draft/measures.ts#L93). Accept required keys explicitly so missing values still fail. Keep labels, units, grouped errors and fit checks local. |
| Bodyrise | 4 | 2 | 1 | Narrow [validateCommon](src/draft/measures.ts#L116) to require only sideseam and leg for the comparison. Keep positivity checks over the full input and preserve the breeches validator’s additional seat error. |
| Unit vectors | 9 | 7 | 5 | Use [normalize](src/geom/vec.ts#L75) with subtraction for point pairs. Decide how to reject coincident points first. The shared helper returns zero below its tolerance, while local division can yield NaN. |
| Two-circle intersections | 8 | 4 | 2 | Extract the two-radius calculation from [tapeMeetsArc](src/draft/bookGeometry.ts#L110). Keep the local choice of crossing by landmark, sign or height and preserve unreachable-sweep errors. |
| Join corners | 35 | 21 | 15 | Share the code attaching [insetCorner](src/draft/joins.ts#L94) to a side. Pass the crossing tangent, seam widths and body landmark through. |
| Join conversion | 29 | 17 | 13 | Extract the repeated conversion to world coordinates around [flipJoinSide](src/draft/pieces.ts#L84). Keep optional break angles, overlap directions and special crossings explicit. |
| Seam run to path | 37 | 24 | 13 | Add a helper in [seams.ts](src/draft/seams.ts). Check array ownership first. Some adapters reuse the segment array and others shallow-copy it. |

Start with bodyrise and measurement validation. West End repeats the common validator body despite its smaller measure type. Two CPG implementations alone cover 25 drafts for positivity. Test missing, zero, negative and nonfinite fields, plus simultaneous bodyrise and seat errors. For geometry changes, compare points, outlines and join breaks on example measures and exercise degenerate inputs separately.

## Scope and counting

I compared TypeScript function bodies and inspected call sites, then instrumented a temporary source copy. For every [registered module](src/draft/modules.ts) I called `validate`, `draft`, `points`, `skeleton` and each available `joins`, `grainlines` and `lapel` with its example measures. All 115 completed. A site is one local function, counted once per distinct draft key reaching it, including through a parent block. A single-draft site had one observed caller in this run. Counts across rows overlap.

The checks cover the local positivity loops and bodyrise comparisons, manual unit-vector helpers, two-radius sweeps, inset wrappers on join sides, join conversion functions including the inline No. 1 variant, and named `asPath` / `asPathOf` adapters. I excluded the shared trouser join implementation, book-specific point tables and outline recipes, simple aliases, and code already delegating to the shared operation without added logic. For example, CPG overcoats already use shared positivity validation and separately check computed coordinates.

This is a lower bound for these seven behaviours. It excludes Drape and viewer overrides, unregistered helpers, alternative tunings and branches missed by example measures. The other 41 drafts had no observed match. The counts measure maintenance opportunities, not garment defects.

## Evidence by implementation

Each link points to the implementation. The keys show which registered drafts exercised it.

### Positive measurements

- [cpg/jackets/index.ts:111](src/draft/cpg/jackets/index.ts#L111) — `cpg-basis-jacket`, `cpg-direct-sb-jacket`, `cpg-corpulent-sb-jacket`, `cpg-db-jacket`, `cpg-sb-dinner-jacket`, `cpg-db-tuxedo`, `cpg-db-roll-collar-tuxedo`, `cpg-sb-blazer`, `cpg-hacking-jacket`, `cpg-semi-fitting-hacking-jacket`, `cpg-casual-sports-jacket`, `cpg-blouse-jacket`, `cpg-dress-coat`, `cpg-corpulent-dress-coat`, `cpg-morning-coat`, `cpg-corpulent-morning-coat`, `cpg-draped-sb-jacket`
- [cpg/sports.ts:200](src/draft/cpg/sports.ts#L200) — `cpg-breeches-trousers`, `cpg-jodhpurs-trousers`, `cpg-ski-trousers`, `cpg-sb-waistcoat`, `cpg-db-waistcoat`, `cpg-corpulent-waistcoat`, `cpg-dress-waistcoat`, `cpg-backless-dress-waistcoat`
- [mtoc2/basicSkirt.ts:59](src/draft/mtoc2/basicSkirt.ts#L59) — `mtoc2-basic-skirt`
- [mtoc2/navalCapeModule.ts:270](src/draft/mtoc2/navalCapeModule.ts#L270) — `mtoc2-naval-cape`
- [muller/shirt.ts:516](src/draft/muller/shirt.ts#L516) — `muller-basic-shirt`
- [szaboszaklap/measures.ts:33](src/draft/szaboszaklap/measures.ts#L33) — `szaboszaklap-magyaros-zako`, `szaboszaklap-zako-sleeve`

### Bodyrise

- [breechesMeasures.ts:60](src/draft/breechesMeasures.ts#L60) — `cpg-plus-fours-trousers`, `mtoc-plus-fours-trousers`, `first-course-plus-fours-trousers`
- [mtoc/westEndTrousers.ts:504](src/draft/mtoc/westEndTrousers.ts#L504) — `mtoc-west-end-trousers`

### Unit vectors

- [cpg18/sbJacketSeams.ts:107](src/draft/cpg18/sbJacketSeams.ts#L107) — `cpg-sb-jacket`, `cpg-jacket-sleeve`, `cpg-full-chested-jacket`, `cpg18-sb-jacket`
- [mtoc/blazerSeams.ts:286](src/draft/mtoc/blazerSeams.ts#L286) — `mtoc-single-breasted-blazer`
- [mtoc/sleeve.ts:145](src/draft/mtoc/sleeve.ts#L145) — `mtoc-sleeve`
- [mtoc2/no1DressJacketSeams.ts:137](src/draft/mtoc2/no1DressJacketSeams.ts#L137) — `mtoc2-no1-dress-jacket`
- [mtoc2/sleeve.ts:180](src/draft/mtoc2/sleeve.ts#L180) — `mtoc2-panel-jacket-sleeve`
- [mtoc2/sleeveSeams.ts:186](src/draft/mtoc2/sleeveSeams.ts#L186) — `mtoc2-panel-jacket-sleeve`
- [muller/rollLapelCollar.ts:147](src/draft/muller/rollLapelCollar.ts#L147) — `muller-roll-collar-jacket`

### Circle intersections

- [cpg/jackets/construction.ts:31](src/draft/cpg/jackets/construction.ts#L31) — `cpg-direct-sb-jacket`, `cpg-hacking-jacket`, `cpg-blouse-jacket`
- [cpg/overcoats/sleeves.ts:21](src/draft/cpg/overcoats/sleeves.ts#L21) — `cpg-three-piece-raglan-sleeve`, `cpg-two-piece-raglan-sleeve`, `cpg-pivot-raglan-sleeve`
- [mtoc/sleeve.ts:172](src/draft/mtoc/sleeve.ts#L172) — `mtoc-sleeve`
- [vincent/sleeve.ts:296](src/draft/vincent/sleeve.ts#L296) — `vincent-sleeve`

### Join corners

- [cpg18/sbJacketJoins.ts:59](src/draft/cpg18/sbJacketJoins.ts#L59) — `cpg-sb-jacket`, `cpg18-sb-jacket`
- [firstCourse/loungeJacketJoins.ts:96](src/draft/firstCourse/loungeJacketJoins.ts#L96) — `first-course-lounge-jacket`
- [firstCourse/waistcoatJoins.ts:106](src/draft/firstCourse/waistcoatJoins.ts#L106) — `first-course-single-breasted-waistcoat`
- [lab/loungeJacketJoins.ts:114](src/draft/lab/loungeJacketJoins.ts#L114) — `lab-lounge-jacket`
- [lab/sleevePieces.ts:189](src/draft/lab/sleevePieces.ts#L189) — `lab-sleeve`
- [mtoc/loungeJacketJoins.ts:91](src/draft/mtoc/loungeJacketJoins.ts#L91) — `mtoc-lounge-jacket`, `mtoc-reefer-jacket`, `mtoc-hacking-jacket`, `mtoc-dinner-jacket`, `mtoc-db-dinner-jacket`, `mtoc-shawl-dinner-jacket`, `mtoc-single-breasted-blazer`, `mtoc-sleeve`
- [mtoc/morningCoatJoins.ts:104](src/draft/mtoc/morningCoatJoins.ts#L104) — `mtoc-morning-coat`, `mtoc-evening-dress-coat`
- [mtoc/overcoatJoins.ts:101](src/draft/mtoc/overcoatJoins.ts#L101) — `mtoc-db-overcoat`
- [mtoc/waistcoatJoins.ts:147](src/draft/mtoc/waistcoatJoins.ts#L147) — `mtoc-single-breasted-waistcoat`
- [mtoc/westEndLoungeJoins.ts:107](src/draft/mtoc/westEndLoungeJoins.ts#L107) — `mtoc-west-end-sb-lounge`
- [mtoc2/no1DressJacketJoins.ts:59](src/draft/mtoc2/no1DressJacketJoins.ts#L59) — `mtoc2-no1-dress-jacket`
- [mtoc2/panelJacketJoins.ts:81](src/draft/mtoc2/panelJacketJoins.ts#L81) — `mtoc2-sb-panel-jacket`
- [muller/jacketJoins.ts:107](src/draft/muller/jacketJoins.ts#L107) — `muller-basic-jacket`, `muller-two-button-jacket`, `muller-roll-collar-jacket`, `muller-three-button-jacket`
- [muller/twoPieceSleeveJoins.ts:86](src/draft/muller/twoPieceSleeveJoins.ts#L86) — `muller-two-piece-sleeve`
- [muller/waistcoatJoins.ts:106](src/draft/muller/waistcoatJoins.ts#L106) — `muller-basic-waistcoat`
- [srjm/jacketJoins.ts:66](src/draft/srjm/jacketJoins.ts#L66) — `srjm-jacket`
- [srjm/sleevePieces.ts:355](src/draft/srjm/sleevePieces.ts#L355) — `srjm-sleeve`
- [szaboszaklap/magyarosZakoPieces.ts:147](src/draft/szaboszaklap/magyarosZakoPieces.ts#L147) — `szaboszaklap-magyaros-zako`, `szaboszaklap-zako-sleeve`
- [tailorAndCutter/reeferJoins.ts:65](src/draft/tailorAndCutter/reeferJoins.ts#L65) — `tc-db-reefer-jacket`
- [vincent/loungeJacketJoins.ts:51](src/draft/vincent/loungeJacketJoins.ts#L51) — `vincent-lounge-jacket`, `vincent-sleeve`
- [vincent/waistcoatJoins.ts:61](src/draft/vincent/waistcoatJoins.ts#L61) — `vincent-single-breasted-waistcoat`

### Join conversion

- [cpg18/sbJacketJoins.ts:146](src/draft/cpg18/sbJacketJoins.ts#L146) — `cpg-sb-jacket`, `cpg18-sb-jacket`
- [firstCourse/loungeJacketJoins.ts:229](src/draft/firstCourse/loungeJacketJoins.ts#L229) — `first-course-lounge-jacket`
- [firstCourse/waistcoatJoins.ts:227](src/draft/firstCourse/waistcoatJoins.ts#L227) — `first-course-single-breasted-waistcoat`
- [lab/loungeJacketJoins.ts:263](src/draft/lab/loungeJacketJoins.ts#L263) — `lab-lounge-jacket`
- [mtoc/loungeJacketJoins.ts:239](src/draft/mtoc/loungeJacketJoins.ts#L239) — `mtoc-lounge-jacket`, `mtoc-reefer-jacket`, `mtoc-hacking-jacket`, `mtoc-dinner-jacket`, `mtoc-db-dinner-jacket`, `mtoc-shawl-dinner-jacket`, `mtoc-single-breasted-blazer`, `mtoc-sleeve`
- [mtoc/morningCoatJoins.ts:268](src/draft/mtoc/morningCoatJoins.ts#L268) — `mtoc-morning-coat`, `mtoc-evening-dress-coat`
- [mtoc/overcoatJoins.ts:210](src/draft/mtoc/overcoatJoins.ts#L210) — `mtoc-db-overcoat`
- [mtoc/waistcoatJoins.ts:304](src/draft/mtoc/waistcoatJoins.ts#L304) — `mtoc-single-breasted-waistcoat`
- [mtoc/westEndLoungeJoins.ts:217](src/draft/mtoc/westEndLoungeJoins.ts#L217) — `mtoc-west-end-sb-lounge`
- [mtoc2/no1DressJacketJoins.ts:151](src/draft/mtoc2/no1DressJacketJoins.ts#L151) — `mtoc2-no1-dress-jacket`
- [mtoc2/panelJacketJoins.ts:196](src/draft/mtoc2/panelJacketJoins.ts#L196) — `mtoc2-sb-panel-jacket`
- [muller/jacketJoins.ts:269](src/draft/muller/jacketJoins.ts#L269) — `muller-basic-jacket`, `muller-two-button-jacket`, `muller-roll-collar-jacket`, `muller-three-button-jacket`
- [muller/waistcoatJoins.ts:253](src/draft/muller/waistcoatJoins.ts#L253) — `muller-basic-waistcoat`
- [srjm/jacketJoins.ts:161](src/draft/srjm/jacketJoins.ts#L161) — `srjm-jacket`
- [tailorAndCutter/reeferJoins.ts:159](src/draft/tailorAndCutter/reeferJoins.ts#L159) — `tc-db-reefer-jacket`
- [vincent/loungeJacketJoins.ts:141](src/draft/vincent/loungeJacketJoins.ts#L141) — `vincent-lounge-jacket`
- [vincent/waistcoatJoins.ts:137](src/draft/vincent/waistcoatJoins.ts#L137) — `vincent-single-breasted-waistcoat`

### Seam run to path

- [cpg18/sbJacketPieces.ts:166](src/draft/cpg18/sbJacketPieces.ts#L166) — `cpg-sb-jacket`, `cpg-jacket-sleeve`, `cpg-full-chested-jacket`, `cpg18-sb-jacket`
- [firstCourse/loungeJacketSeams.ts:684](src/draft/firstCourse/loungeJacketSeams.ts#L684) — `first-course-lounge-jacket`
- [firstCourse/waistcoatSeams.ts:594](src/draft/firstCourse/waistcoatSeams.ts#L594) — `first-course-single-breasted-waistcoat`
- [lab/loungeJacketSeams.ts:687](src/draft/lab/loungeJacketSeams.ts#L687) — `lab-lounge-jacket`, `lab-sleeve`
- [mtoc/loungeJacketBase.ts:67](src/draft/mtoc/loungeJacketBase.ts#L67) — `mtoc-lounge-jacket`, `mtoc-sleeve`
- [mtoc/loungeJacketPieces.ts:236](src/draft/mtoc/loungeJacketPieces.ts#L236) — `mtoc-reefer-jacket`, `mtoc-hacking-jacket`, `mtoc-dinner-jacket`, `mtoc-db-dinner-jacket`, `mtoc-shawl-dinner-jacket`, `mtoc-single-breasted-blazer`
- [mtoc/morningCoatSeams.ts:284](src/draft/mtoc/morningCoatSeams.ts#L284) — `mtoc-morning-coat`, `mtoc-evening-dress-coat`
- [mtoc/overcoatPieces.ts:117](src/draft/mtoc/overcoatPieces.ts#L117) — `mtoc-db-overcoat`
- [mtoc/waistcoatPieces.ts:331](src/draft/mtoc/waistcoatPieces.ts#L331) — `mtoc-single-breasted-waistcoat`
- [mtoc/westEndLoungePieces.ts:297](src/draft/mtoc/westEndLoungePieces.ts#L297) — `mtoc-west-end-sb-lounge`
- [mtoc2/no1DressJacketSeams.ts:556](src/draft/mtoc2/no1DressJacketSeams.ts#L556) — `mtoc2-no1-dress-jacket`
- [mtoc2/panelJacketSeams.ts:514](src/draft/mtoc2/panelJacketSeams.ts#L514) — `mtoc2-sb-panel-jacket`, `mtoc2-panel-jacket-sleeve`
- [mtoc2/sleeveSeams.ts:195](src/draft/mtoc2/sleeveSeams.ts#L195) — `mtoc2-panel-jacket-sleeve`
- [mtoc2/sleeveSeams.ts:311](src/draft/mtoc2/sleeveSeams.ts#L311) — `mtoc2-panel-jacket-sleeve`
- [muller/jacketSeams.ts:589](src/draft/muller/jacketSeams.ts#L589) — `muller-basic-jacket`, `muller-two-button-jacket`, `muller-roll-collar-jacket`, `muller-three-button-jacket`, `muller-two-piece-sleeve`
- [muller/twoPieceSleevePieces.ts:228](src/draft/muller/twoPieceSleevePieces.ts#L228) — `muller-two-piece-sleeve`
- [muller/waistcoatSeams.ts:539](src/draft/muller/waistcoatSeams.ts#L539) — `muller-basic-waistcoat`
- [srjm/jacketSeams.ts:396](src/draft/srjm/jacketSeams.ts#L396) — `srjm-jacket`, `srjm-sleeve`
- [srjm/sleevePieces.ts:118](src/draft/srjm/sleevePieces.ts#L118) — `srjm-sleeve`
- [tailorAndCutter/reeferSeams.ts:389](src/draft/tailorAndCutter/reeferSeams.ts#L389) — `tc-db-reefer-jacket`, `tc-db-reefer-sleeve`
- [tailorAndCutter/sleeveSeams.ts:301](src/draft/tailorAndCutter/sleeveSeams.ts#L301) — `tc-db-reefer-sleeve`
- [vincent/loungeJacketSeams.ts:466](src/draft/vincent/loungeJacketSeams.ts#L466) — `vincent-lounge-jacket`, `vincent-sleeve`
- [vincent/sleeveSeams.ts:182](src/draft/vincent/sleeveSeams.ts#L182) — `vincent-sleeve`
- [vincent/waistcoatSeams.ts:104](src/draft/vincent/waistcoatSeams.ts#L104) — `vincent-single-breasted-waistcoat`

## Implementation and follow-up

The four refactors cover the seven behaviours above. The evidence links identify files, with line numbers from `50602e8`.

- [Measurement checks](src/draft/measures.ts) return invalid keys so each draft can retain its field labels, units and required inputs. Breeches still report both proportion errors together.
- [Vector operations](src/geom/vec.ts) use a zero direction below the geometry tolerance. [Sweep helpers](src/draft/bookGeometry.ts) separate landmark selection from the chord calculation used when the diagram specifies a particular side or height.
- [Seam paths](src/draft/seams.ts) keep the distinction between a copied array and a view. Existing family exports remain available.
- [Draft joins](src/draft/joins.ts) share the corner and flat alignment. [Viewer conversion](src/draft/pieces.ts) keeps the distinction between a measured zero and an omitted break. The Magyaros jacket had the same conversion under `joinDefs` and now uses this helper too.

### Drape and viewer audit

Static review of the garment builders, key checks and viewer panels found three follow-up opportunities in Drape. These are source locations, so the counts do not add to the draft totals above. No Drape or viewer behaviour was changed.

1. **Edge lookup by landmark** in [CPG riding](src/drape/cpgSports.ts#L217) and [CPG waistcoats](src/drape/cpgWaistcoats.ts#L102) repeats the same lookup and reversal. Both convert a failed start search to index zero by adding one to the result of `findIndex`. A missing start can silently select the first edge. Share the lookup and test missing starts, valid starts at zero, reversed runs and repeated endpoints before changing rejection behaviour.
2. **Endpoint tolerance** appears in 12 local `on` helpers. Seven use 0.5 and five use 0.35. See [garments](src/drape/garments.ts#L1419), [jackets](src/drape/cpgJackets.ts#L43), [jacket sleeves](src/drape/cpgJacketSleeve.ts#L12), [set-in sleeves](src/drape/cpgSetIn.ts#L37) and [uniforms](src/drape/cpgUniforms.ts#L41). A common constructor for [PieceRun](src/draft/sewingPlan.ts#L231) should take the tolerance explicitly. [Overcoats](src/drape/cpgOvercoats.ts#L32) include seam allowance in that distance.
3. **Slicing at segment boundaries** differs across [jackets](src/drape/cpgJackets.ts#L44), [uniforms](src/drape/cpgUniforms.ts#L35) and [overcoats](src/drape/cpgOvercoats.ts#L28). Share the forward slice and test negative indices and reversal independently. The jacket helper currently produces an empty slice for a descending range.

The [viewer](src/ui/app.ts#L321) selects registered or patched modules. The [measure panel](src/ui/draftPanel.ts#L356) branches on chart and field availability. I found no duplicated geometry in those paths. The [fabric preferences](src/drape/main.ts#L438) and [button choices](src/drape/buttons.ts#L26) contain garment-specific defaults. Keep those values separate from geometry and preserve saved preference keys in any future catalogue change.
