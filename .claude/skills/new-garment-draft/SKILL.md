---
name: new-garment-draft
description: Implement, review, correct or extend tailoring drafts from this project's source books, including pattern geometry, garment construction, seam relationships and mannequin fitting. Use for existing draft and drape defects as well as new garments.
---

# Drafting and correcting garments

Start with the book, edition, diagram and draft key. Use the book's worked
example for comparison. Preserve the tailor's chosen measures for a reported
fitting problem. Paths below start at the repository root unless stated otherwise.

- **New draft** — find its family, read the source and inventory the plate before
  drawing. Check the skeleton before the pieces and the pieces before fitting.
- **Correction or review** — start with [Correct an existing draft](#correct-an-existing-draft).
  Read only the relevant construction sections. For a review, report findings.
- **Mannequin or sewing problem** — read [Draping a draft](references/drape.md).
  A request for a paper pattern alone does not require a new drape.

## Correct an existing draft

1. Reproduce the issue at the reported size, figure settings and viewing mode.
   Compare the diagram, the current paper pattern and, where relevant, the
   settled fitting. Keep a before view or measurement for the disputed feature.
2. State what should be true and what evidence would disprove it. For example,
   a skirt joined to 44 should end at that landmark on the intended piece.
   A coincident point on the sidebody can conceal a wrong attachment.
3. Follow the feature from the instruction through its points, curve, allowance,
   sewing run, mesh and rendering. Fix the first layer that diverges. Check the
   measuring instrument first if a reported angle or length seems impossible.
4. Keep a fitting adjustment local to the fitting when the paper is correct.
   Preserve the printed instruction even when correcting a suspected misprint.
   Distinguish a diagram-specific choice from an error in a shared helper.
5. Check the other end, opposite side and neighbouring features of the same kind.
   If a run was split, merged or reversed, inspect every consumer of its indices,
   landmarks, balance marks and direction. Check siblings using changed shared code.
6. Where practical, reproduce the fault in a focused test before fixing it.
   Assert the relationship that matters, such as a waistband sewn to the hem,
   rather than just the number of seams. Repeat the original comparison.

## Find the construction family

Run `npm run draft:table -- --list`. Compare the catalogue with the book index
and existing readings. Prefer the same system, edition and method. Match the
construction as well as the name. A sidebody changes the joins. A different
button stance may need only a variation.

Read `CLAUDE.md` for project conventions, `docs/reading-tailoring-drafts.md`
for trade vocabulary, and relevant entries in `docs/mistakes.md` and `ROADMAP.md`.
Check `docs/sources/<book>/README.md` and the family README under `src/draft/`.
Some source files exist only in the local checkout.

Choose the smallest representation that carries the evidence.

- For a personal variation of a supported base, check `src/draft/oneOff/bases.ts`
  and the One-off panel. Keep invented points distinct from quoted book points.
- For a variation with its own printed instructions, compare the two texts.
  Reuse matching constructions via family builders or `variantDefs`. Verify
  each changed point's owner and every carried measurement against this plate.
- For a new family, define its measures, construction, pieces, joins, annotations
  and module. Follow the closest implementation's organisation. These concerns
  can share files. Promote common geometry when a second construction confirms it.

Useful starting points under `src/draft/`

| Construction | Read first |
| --- | --- |
| CPG 17th edition | `cpg/README.md` for diagram numbers, status and overlay commands |
| CPG jackets | `cpg/jackets/README.md`, `construction.ts`, `components.ts` and `index.ts` in that directory |
| Uniforms and skirts attached at the waist | `cpg/uniforms/README.md`, `uniform.ts` and `index.ts` there |
| Underarm dart or sidebody | `mtoc/loungeJacket*` or `lab/loungeJacket*` respectively |
| Waistcoats | `cpg/waistcoats.ts` and the MTOC waistcoat family |
| Trousers | `trouserPieces.ts`, `seatSeam.ts`, `trouserModule.ts` and the book's builders |
| New two-panel family | `mtoc2/basicSkirt.ts` and `mtoc2/basicSkirtModule.ts` |

## Reuse the drafting mechanisms

Keep the diagram's choices in the draft. Before adding a local helper, check
the following operations under `src/draft/`.

- Use `positiveMeasureProblems` for standard errors or `invalidMeasureKeys`
  from `measures.ts` for custom labels and units. Pass the required keys when
  a missing field should fail. Use `validateCommon` for positive measures
  and bodyrise, or `bodyriseProblems` when collecting multiple fit errors.
- Use `normalize` or `unitDirection` from `src/geom/vec.ts`. Check the length
  first if a coincident landmark makes the construction impossible.
- In `bookGeometry.ts`, use `tapeMeetsArc` with a point on the arc or
  `circleCrossingToward` with two radii and a landmark. For a crossing
  selected by height or side, use `circleChord` and check reachability.
- Use `asPath(run, start)` from `seams.ts` for a fresh segment array.
  Use `pathView` only when the original array should be retained.
- For a pair of crossing edges use `DraftJoin`, `cornerOf` and `sewnAlong`
  from `joins.ts`. Pass an outgoing path or tangent and both allowances.
  Use `joinToWorld` from `pieces.ts` for the viewer. Pass `'omit'` only
  when the draft intentionally withholds the break angle.

Check the contracts in `test/draft/sharedDrafting.test.ts`. If the diagram
needs a different convention, document the difference and test it.

## Read the source

Check `sources/` and the project source notes first. If the book is missing,
ask for it before searching personal folders. Respect `git check-ignore -v` on
scans, plates and derived files. Keep ignored source material local.

- Use the printed page number and the volume's offset map. Check the page heading
  because offsets drift. A new volume needs its own map in `scripts/page.py`.
- Start with an existing transcription. Reopen disputed passages when the
  arithmetic, plate or tailor contradicts it. Compare blurred fractions with a
  known glyph on the same page. Keep greyscale where available.
- Read a basis diagram for terms. Identify the corresponding point by its
  function and implied distances. Numbering can change even within one book.
- Resolve directions along the named line. Distinguish walking a curve, measuring
  a chord, squaring from a sloping line and taking a horizontal distance.
- Separate construction from making up. An inlay added when cutting cloth
  does not move a block point. Check whether a length is net or includes seams.
- Try the draft's own arithmetic before borrowing a figure. For a suspected
  misprint, record the literal result, proposed reading and independent evidence.
  Keep an unresolved alternative visible to the tailor.

Use the existing tools. Repeat `--crop` for a contact sheet. The optional fifth
field is magnification. Use a small montage for glyph comparisons.

```sh
python3 scripts/page.py first-course 69 --crop 280,660,2120,160 --zoom 3
python3 scripts/page.py mtoc 112 --crop 620,395,140,90,20 --crop 400,600,160,95,20
python3 scripts/glyphs.py <page.png> out.png 512,1080,known-6 1502,988,doubtful
npm run draft:table -- --grep "1/6"
```

## Inventory the diagram

Walk the plate piece by piece, including dashed alternatives and the finished
illustration. Use this as a working check. No separate report is required.

- Account for numbered points, repeated labels and unnumbered construction lines.
  Identify each point's piece and purpose. A guide, centre or sweep origin may
  lie clear of the cut edge. “Hollow about N at P” can put P on the guide.
- Walk each outline in order. Mark where the line changes direction, leaves a
  guide, crosses another line or turns into a step. Distinguish a deliberate
  corner from a smooth inflection. Identify which piece owns each allowance.
- Locate darts, pleats, pocket openings, buttons, buttonholes, fold lines,
  vents, facings, straps and balance marks. Include details shown only in ink.
  Check which features belong to a separate diagram or style option.
- Decide what is drawn, what actually closes or joins, and what remains open.
  A separate lapel drawn on a forepart may require another piece in the fitting.
  State any intentional omission or unresolved feature and its evidence.

## Calibrate and compare

English reduced plates usually establish direction, sequence, curvature and
ratios on one line. Prefer printed lengths over apparent distances. For a
scale drawing such as a T&C Reduced Model, verify known spans first. Never
register the plate using the disputed point and then use that fit to validate it.

1. Record the expected spans in the landmark file's `expects` before measuring.
   Use `scripts/plate.py` with `init`, the picker in `plate.html`, then
   `calibrate` and `measure`. A registered module key works as the landmark
   `draft`. `scripts/dumpPoints.ts` also supports legacy aliases.
2. Check rotation and horizontal and vertical scales separately. Prefer two
   independent construction spans. Record the basis in `from` and residuals
   or distortion in `note`. A frame fitted to drafted points is useful for
   comparison but offers no independent proof of those points.
3. Write the adjacent `<image>-frame.json`. For additional CPG 17th-edition
   extracts see `scripts/cpg17-frames.json` and `scripts/cpg17-plates.py`.
   That script preserves existing local frames. Check the one actually loaded.
4. Compare the point skeleton, then the first assembled outlines. In the viewer
   select Plate and Overlay. If Overlay is absent check the frame and image.
   Predict which lines should coincide and which the plate never draws.

```sh
python3 scripts/plate.py frame <landmarks.json>
python3 scripts/plate-follow.py <plate>/landmarks.json --through O,9 --out traced-fall.json
npx vite-node scripts/dump-runs.ts <key> runs.json
npx vite-node scripts/render-pieces.ts <key> draft.svg
python3 scripts/curve-match.py <image>-frame.json runs.json --crop overlay.png
```

For Müller read the PDF text and recover vector paths with `scripts/muller-vector.py`.
Prove the origin and points per cm for **each figure** with its own construction
lines. The stated 1:6 varies within chapters. Check for reused artwork.
`scripts/muller-figure.py` provides `calibrate`, `vtick`, `htick` and `dart`.
Use the fitted dart legs to locate the tip where the drawn strokes stop short.

## Construct the points and figures

Keep one record per source point with `book` verbatim, `reading` in plain
English and `resolve` implementing that reading. Name estimates and explain
their basis. Keep each book's terminology and units. Müller uses `units: 'cm'`
and net patterns. The English systems have different allowances and scales.

Use the family's measures type or define one using `waistcoatMeasures.ts` as
a guide. Validate positive measures without excluding corpulent figures.
Check a second size where two formulas diverge. At 36″ MTOC's Chest Scale
(½ chest) and Working Scale (⅓ chest + 6″) both give 18″. At 42″ they give
21″ and 20″ respectively.

For an undimensioned shape decision use `SeamFigure` in `src/draft/figures.ts`.

- Give the first defensible value, range, `basis` of `read` or `guessed` and
  a short `why`. Keep stated dimensions fixed. Mark unverified borrowed values
  as estimates. Record measured plate spans in `drawn`.
- Put unresolved choices in `open`. Use the exact slider label and reference
  each figure key in its `why` or `open`. Ask the tailor where evidence runs out.
- Use `npm run draft:table -- <key> --sweep` to find buildable bounds.
  Keep the slider inside them and check the ends. The sweep tests construction
  limits. Leave aesthetic judgement to the tailor.

## Draw and true the edges

Read the space between points. Rule a stretch when the instruction calls for
it or the ink supports it. Where uncertain, sample offsets from the ink's own
chord at half-inch intervals with `plate.py ink row`. Compare the bow with the
stroke width and calibration error. Record significant offsets in the recipe.

- For an undescribed shape, trace the run while the frame is available.
  Register the drawn stretch on its own two ends, then map it to the drafted
  ends. Compare against the straight chord before accepting a shaper fit.
- Use `plateTrace.ts` or choose a few meaningful knots for `fairThrough`.
  Capture the bow, entry to the round, tightest part and exit. Following every
  ink sample reproduces noise. Check free tangents for unwanted reversals.
- Use a clothoid for a fair monotone turn with compatible end conditions.
  A true extremum fixes the tangent. A nearby construction guide does not.
  Take the tangent from the curve at the intended end. `flat` fixes curvature
  and leaves the bearing free.
- Carry the shape through seams in the sewn position. Preserve hollows and
  fullness when truing. A numerically smooth crossing can still spoil the shape.

## Derive joins from the assembly

Establish assembly order before finalising outlines. For each seam identify
the two sewn intervals, their direction, crossings, balance marks, allowance
and expected ease. Locate the end of stitching before a slit or free extension.
Where a new family's assembly is ambiguous, check the making-up instructions
and ask the tailor about the remaining choice.

- Name a `body` landmark on each side. `sewnFlat` uses where the bodies lie
  to decide reflection. Carry directions through the sewn transform as in
  `waistline.ts`. Hand-added angles fail for reflected pieces.
- Use `JoinSide.inset` for the sewing corners. Supply zero explicitly for
  net joins and rings. Check which edges already include a turning.
- Walk paired seams with `edgeLength` on the intended line. Explain differences
  with the book's ease or construction. Inspect an unexplained gap before
  updating catalog allowances or tolerances.
- At a smooth crossing, aim for 0° break by sharing a sewn direction. A mirror
  crossing must meet the seam square. Inspect both ends. A fork or vent beyond
  the last stitch is an opening and can have a deliberate angle.

## Coats and waistcoats

Use these checks for the features present. A basis block may legitimately
stop before the styled front. Record the source for that boundary.

**Body and skirts**

- Identify half or whole back, sidebody, panel, forepart and separate skirt.
  Check centre back, shoulder, side and waist joins. Follow each skirt point
  on the skirt itself. Check which side owns a step and whether pieces overlap.
- Back shoulder ease belongs to the method. Compare the sewn pair with the
  prescribed amount, for example ¼″ on the MTOC lounge. Check side ease separately.
- Read the side seam from the chest through suppression at the waist and
  spring over the seat to the hem. The two edges can bow in opposite directions.
  Check the inflection and hem tangent. See `mtoc2/panelJacketSeams.ts`.
- For each vent locate the tack, slit, fold, extension and facing. Distinguish
  a centre vent from paired side vents. Follow any hook or slope at the top.

**Neck and front**

- Identify the neckline, break point, roll line, gorge and collar together.
  Distinguish open notch, peak, continuous shawl, stand and separate lapel.
  A depth mark below the shoulder can locate the neckline's guide.
- Check the belly and tip against the plate. Use `lapel.ts` and applicable
  family helpers. Keep `NOTCH_FROM_LAPEL_EDGE` for single-breasted fronts.
  On a double-breasted front read the actual corner and crossover.
- Follow the front edge below the break into the quarter and hem. Check the
  sweep between numbered points, especially where a cutaway approaches 90°.
- On a waistcoat check neck deduction, opening, length, overlap, lapel attachment
  and waist suppression. Follow separate straps on a backless style.
  Fronts lap and fasten. They are not sewn together along centre front.

**Darts, pockets and fastening**

- For every dart check the origin, direction, mouth, intake and termination.
  Distinguish waist, chest, underarm, lapel and gorge cuts. Verify whether
  the dart ends on the pocket mouth, stops above it or transfers elsewhere.
- Check breast and hip pockets separately. Locate both ends, opening direction,
  slope, finished depth, flap or patch outline and corners. Default a breast
  welt to 1″ finished height unless specified. Keep a patch's own dimensions.
- Locate each row relative to waist, centre front, overlap and break. Rows can
  differ in width. Separate buttonholes, show buttons and working fastenings.
  Check the inside fastening of double-breasted fronts.

**Armholes and sleeves**

- Check the complete joined scye at shoulder, underarm and panel crossings.
  Compare the shoulder approach, front hollow, bottom round and back sweep
  against the system's own plate. Check `breakAcross` and curvature together.
- Use portions of the tailor's shaper where applicable. Check interval, face
  and realised scale with `armholeRuler.ts`. If the shaper cannot reach the
  prescribed ends, use the family's fair construction and record the compromise.
  The front guide need not be the frontmost point of the curve.
- Draft the sleeve from the measured armhole. For CPG 17th-edition jackets
  and uniforms default to Diagram 15. Use the dedicated sleeve where supplied,
  including pivot sleeves and the paired overcoat diagrams. Respect the edition.
  See [Draping a draft](references/drape.md) for measuring and sewing the pair.

## Trousers

- Use `trouserPieces.ts` and `trouserJoinGeometry` for shared accessors.
  For Müller start with `muller/block.ts` and `muller/blockPieces.ts`, supplying
  the chapter's point table, intakes, annotations and top edge.
- Check the crotch across the inseam and the waist across side, fly and seat.
  Fly and seat join opposite legs by reflection. A fishtail seam ends below
  the fork of the tails. An off-square inseam crossing can still be smooth
  when both sides share the sewn bearing, as in `muller/onePleatSeatSeam.ts`.
- For fork and fall, use the printed depth if given. Otherwise compare the
  plate's own bisector crossing via `scripts/diagonal-ink.py` with the CROTCH
  DIAGONAL in `draft:table`. Identify the correct seam in the crop. Use a
  bisector waypoint where depth needs controlling. If no plate exists, mark
  a sibling-based estimate as guessed. Check the resulting shape for reversals.
- For knee-to-fork seams use `curveStick.ts` and the Long Curve sticks.
  Compare the lay with the registered ink via `scripts/trace-side-seam.py`
  and `scripts/side-seam-sweep.ts`. Keep the stick's cubics for lap corners.
- Never bow inward at the knee. Check the built run an inch above the knee
  against the continued lower-leg rule. Try the gentle end at the knee.
  If no lay meets the rule, retain a smooth `inseamRun` and flag the compromise.
  Recheck the sewn fork corner and allowances.
- Mark pleats using `FoldSpec` kind `pleat` with mouth IDs and depth.
  Check waistband, waist after suppression, hem and any brace or strap points.

## Register and verify

Use unique book-specific keys in `src/draft/modules.ts`, directly or through
the family's list. For a new family check `src/drafts/main.ts` filters,
size chart, suffix and `coatCatalog.ts` classification. Check the picker,
Inspect, tuning and `scripts/smoke.mjs` coverage.

- **Coats** — check the appropriate entry in `src/draft/coatCatalog.ts`.
  Follow its family's coverage. For full entries include armhole edges, pairs,
  ease evidence, crossings and lapel type. Check `test/draft/coatAnatomy.test.ts`.
- **Trousers** — check `src/draft/trouserCatalog.ts` including the corner and
  diagonal landmarks. Check fixture coverage in `test/draft/inseams.test.ts`
  and `test/draft/waistline.test.ts`.
- **All** — compare the first outline and final result with the inventory.
  Check winding, area, self-intersections, joins and allowances. Recheck
  at a second size and after changing any figure that moves a seam.
  Use the generic table unless genuinely new arithmetic needs a separate tool.

Run focused checks first. Substitute the actual key and select relevant suites.

```sh
npm run draft:table -- <key>
npm run draft:anatomy
npx vitest run test/draft/{outlines,allowances,figures}.test.ts test/plate/overlayReady.test.ts
npm run typecheck
npm test
```

For viewer changes start `npx vite --port 5199 --strictPort` on a free port.
Confirm the server shows this checkout's change before running
`BASE_URL=http://localhost:5199/ npm run smoke`. Use the actual port throughout.

Keep diagram readings in the family or diagram README and book conventions
in the book README. Put reproducible defects in tests. Reserve shared skill
guidance for reusable drafting or fitting decisions. In the handoff identify
what changed, what was checked, which readings remain estimates and any
limits of the fitting. Distinguish observed failures from confirmed baseline
failures. Passing geometry tests alone cannot establish fit.
