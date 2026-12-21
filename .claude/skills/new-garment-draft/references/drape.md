# Draping a draft

1. Reuse the draft’s allowed rings, including tuning. Register a `DrapeEntry` in
   `src/drape/garments.ts`. Pick the form whose tapes match the book example.
   The women’s form uses Vol. II p. 145. Check the actual waist and hip before
   changing the pattern to fit.
2. Work in each piece’s grain coordinates. A sideways plate may need a different
   rotation for each panel. In `garmentSewingPlan` pass world-space rings (y down)
   and drafting-space join runs (y up). The plan offsets the cut edges and
   detects darts. Inspect the seam counts. A mirrored fold joins both halves
   without adding allowance. See `mtoc2-basic-skirt`.
3. Put the back on the onto side for a back-to-front side seam. The windowpane
   matching code in `onTheCloth.ts` carries the front’s checks to the back.
   Reverse any paired balance marks when swapping the pieces.
4. If the garment needs a different starting shape, follow `DrapeFamily` through
   `dress.ts`, `body.ts` and `main.ts`. A skirt wraps both legs together.
   Check the camera, form fade and garment-specific controls. Keep the starting
   wrap clear of the body and leave space between unsewn panels.
5. Regenerate the picker with `node_modules/.bin/vite-node scripts/drape-menu.ts`.
   Reuse the existing loader for an identical form in
   `src/drape/male/surfaces.generated.ts`. For new geometry run
   `node_modules/.bin/vite-node scripts/precompute-forms.ts` and review the diff.

Run the focused checks first. Replace the example key with the new key.

```sh
npm run typecheck
npx vitest run test/drape/{menu,geometryCache,mesh,dress,onTheCloth}.test.ts -t 'menu|covers the draft list|mtoc2-basic-skirt'
```

Open `/drape.html#<key>` on the current dev server. Run the cloth simulation after
the last reload. Verify the selected form, side seams, darts, waist position and
hem visually. Read the settled stitch gaps and points inside the figure. A Ready
view shows the initial wrap. Leave the settled view open when asked to show it.
