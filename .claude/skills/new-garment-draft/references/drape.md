# Draping a draft

Use this for mannequin fitting, sewing and rendering corrections. For a
reported defect, reproduce the same garment key, figure, tuning, closures,
mesh resolution and camera before changing anything. Keep the initial wrap
and the settled garment separate when diagnosing it.

## Choose the form and construction

1. Follow the closest family's registration from `src/drape/garments.ts`
   to its `DrapeEntry`. For CPG coats see `src/drape/cpgJackets.ts` and
   `src/drape/cpgUniforms.ts`. Reuse the tuned allowed rings from the draft.
2. Compare the form's actual tapes with the intended example, including waist
   and hip. Check posture and shoulder position before altering a good block.
   The women's form uses MTOC Vol. II p. 145. For MTOC lounge calibration
   keep the p. 95 cut fixed while assessing the figure.
3. Choose cloth, colour, facings, buttons and reinforcement for the garment.
   Check evening facings and service-specific uniform details against the
   evidence. Inspect dark cloth under lighting that reveals the seams.
4. Work in each piece's grain direction. A sideways plate may need different
   rotations per panel. For `garmentSewingPlan` pass world-space rings
   (y down) and drafting-space join runs (y up). Check orientation on both sides.

## From paper to finished seams

- Identify net lines, cut lines and edges with allowances already included.
  Apply the system's allowance once. A common English jacket seam is ¼″.
  SRJM uses ⅜″. Check the diagram for exceptions, steps, folds and free edges.
- Walk the actual stitched intervals after offsets, dart closure and turns.
  Match balance marks and inspect the first and last stitch at each junction.
  Record intended ease by interval. Check that openings remain free.
- Prefer named boundaries. After any outline edit resolve the actual run
  endpoints again, particularly when a helper takes numeric edge indices.
  Check which panels and landmarks meet. A waistband can end up on an armhole
  with the correct total seam count.
- Use `src/drape/pieceRuns.ts` for shared edge selection. `landmarkEdges`
  searches in drawing order, then reverses the chosen interval if requested.
  `forwardSlice` leaves a descending range empty. `directedSlice` walks
  it backwards. Both take vertex indices before winding or sampling.
  Use `pieceRunWithin` for a repeated endpoint tolerance in the draft's units.
  Check the actual landmarks before increasing a tolerance.
- For windowpane matching put the back on the onto side of a back-to-front
  side seam. Reverse paired marks when swapping pieces. See `onTheCloth.ts`.
- A mirrored fold can join halves without allowance as in `mtoc2-basic-skirt`.
  For a true whole back preserve the half-pattern, unfold before triangulation
  and align the grain to the fold. Check that triangles cross centre back
  and there are no centre stitches. See `src/drape/wholeBack.ts` and
  `test/drape/cpgBlazer.test.ts`. A smooth render can conceal two sewn meshes.

## Collar, lapel and facing

Classify the front before selecting a builder. Follow each attachment from
centre back through shoulder and front neck to the gorge or stand end.
Distinguish the neck seam, roll line, outer edge, collar point and free extension.

| Front | Check in the fitting |
| --- | --- |
| Open notch | Close the gorge dart as drafted. Sew to the correct ends and retain the opening. |
| Peak | Follow the actual peak and gorge. Check clearance on both sides as peak height changes. |
| Shawl | Check continuous roll, facing and terminal attachment through the turn. |
| Stand or closed front | Check finished neck length, height, overlap, closure and any free extension. |
| Separate lapel | Verify a distinct attached piece where required. A marking alone cannot turn. |

If the collar curls over the lapel, check the last stitches and seam allowance
at each end first. Check whether a dart mouth was included in the neck walk.
Then compare topcollar and undercollar outer lengths, stretch, pressing and
tip position. A point can need shortening while the neckline and gorge stay
fixed. Avoid transferring an individual correction to every collar.

For asymmetry compare mirrored run directions, attachment pairs and facing
orientation. Inspect both tips, neck contact and the underside after settling.

## Sleeves

- Start with the sleeve belonging to this diagram and edition. For the CPG
  Diagram 15 method see `src/drape/cpgJacketSleeve.ts` and the jacket README.
  Preserve the distinction between paper construction spans and sewn lengths.
- Walk the continuous offset scye, excluding the net side-seam flats. Close
  the underarm step and check for a gap or double count at the notch.
  Measure crown and armhole on their stitching lines at corresponding pitches.
- Check ease distribution between pitches, shoulder position, crown shape,
  forearm and hindarm endpoints and sleeve hang. Check each sleeve separately
  when both share a whole back. Inspect dedicated pivot and greatcoat sleeves
  against their own instructions before applying any shared adjustment.

## Details and support

- Check dart detection, intake and termination on the mesh. A zero-intake
  marking should not remove cloth. Check whether the mouth meets a welt or jet.
- Inspect the opening and visible side of each pocket after mirroring.
  Verify that welts turn the right way and flaps cover the intended edge.
- Compare working buttons and show buttons. On double-breasted fronts check
  the internal jigger engages and releases with its working outer fastening.
  Inspect both open and closed states where the control is available.
- Check vent tacks, folds, facings and free edges. Walk each underlap from
  tack to foot in its own vertex order. Reversed basting can bunch the hem
  even with tiny stitch gaps and no points inside the figure.
  For a rising coat skirt,
  inspect waist attachment and initial back alignment before changing the cut.
- For trousers check waistband support, braces where appropriate, fork clearance
  and the shape of creases and pleats. For skirts wrap both legs together.
  Distinguish a visible belt or strap from one that supports or cinches cloth.

## Register and check

For a new starting shape follow `DrapeFamily` through `dress.ts`, `body.ts`
and `main.ts`. Keep the wrap clear of the body and unsewn panels apart.
Check camera, form fade and controls. Reuse an identical form's loader in
`src/drape/male/surfaces.generated.ts`. For new form geometry run
`node_modules/.bin/vite-node scripts/precompute-forms.ts` and review changes.
Regenerate a changed picker with `node_modules/.bin/vite-node scripts/drape-menu.ts`.

Run the checks that exercise the changed behaviour. Examples from the repo root

```sh
npx vitest run test/drape/{cpgBlazer,cpgJacketSleeve}.test.ts
npx vitest run test/drape/{menu,geometryCache,mesh,dress,onTheCloth}.test.ts -t 'menu|covers the draft list|mtoc2-basic-skirt'
npm run typecheck
node scripts/cpg-fittings.mjs cpg-army-no1-jacket
```

Use the relevant key and verify that the intended tests ran. Inspect
`/drape.html#<key>` on the current checkout. Run the simulation after the
last reload. Ready shows the starting wrap. If the garment collapses, inspect
sewing destinations and initial intersections before changing solver settings.

Read settled stitch gaps and points inside the figure. Inspect front, side,
back and close views of the affected construction. Check the opposite side
and compare with the original at the same settings. When asked to show the
result, leave the settled view open. State which features are markings,
rendered details or physically sewn, and whether the settled fit was verified.
