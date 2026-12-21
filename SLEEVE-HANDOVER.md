# Sleeve fitting handover

The objective is to eliminate the fold between points 2 and 5 of the topsleeve crown, using the actual sewn drape and fitting tools and Sytner's book. The user wants pictures in the chat rather than multiple separate pages. They suggested that better ease distribution might preserve the ¼″ of ease removed, but most recently asked to work with the current cut. Do not remove more crown material without checking with them.

## Current drape model

The main single, unvented MTOC lounge jacket opens at B with **Original** and **Fine crown · build then taper**. Keep the book draft unchanged. Work on easing, pressing and support only. The lowered crown is a historical comparison and must not be the default. The armhole stay, roll, sleeve-side press and crown smoothing apply automatically to all 12 tailored MTOC and Müller jackets and coats in Drape. Shirts retain their own construction. The user wants these always on. The roll peaks at ⅛″ of added form clearance and compresses at the stitching. The stand is armless.

The simulation models making up the head via a directional change in the relaxed cloth along the topsleeve seam. Each interval takes up its own excess, fading out over 1.25″. A wider bending band tapers over 2.25″ from a theoretical maximum of 55 times the cloth bending rigidity. These values were chosen from simulation trials. They are uncalibrated and should not be used as cutting or pressing instructions. See `src/drape/interlining.ts`, `src/drape/main.ts`, `src/drape/newton.ts` and `src/drape/mesh.ts`.

The default making-up profile is applied in `src/drape/garmentCache.ts` to both live and standalone meshes. Each book supplies its own paper, pitch marks, shoulder match and available ease. Explicit fitting comparisons can request their own distribution. Müller has an additional topsleeve run below FAN. Keep the roll and tapered distribution above that notch. See `src/drape/coatSleeves.ts` and `test/drape/coatSleeves.test.ts`.

With Fast preview on and Quick preview off, the default fitted jacket now uses the original ½″ body and collar spacing and ⅜″ topsleeve spacing with local refinement. The solver smooths differences in curvature over four consecutive sleeve stitches, including across the shoulder match. The collar pattern was unchanged. Mesh spacing affects how it folds.

The earlier ¼″ lowered-crown preview settled after 65 steps. The sharpest upper crown turn fell from 40.4° to 9.6°. Projection 2″ down from the shoulder junction increased from 1.17″ to 1.23″. Maximum depth within ½″ of the original front spot increased from 0.012″ to 0.069″ on the 45° projection with a 1½″ vertical chord. No sampled non-stitch underarm crossings. See `sleevehead-compare.png` and `sleevehead-3d.html`.

## Earlier trial (superseded)

In the Drape view choose **Sleeve crown → Lower crown ¼″ · trial** and **Front crown ease → More toward shoulder · trial**. Use pitch B, rear ease **More toward B**, crown press **Toward sleeve**, and turn off both Fast preview and Quick preview. The option changes the actual draft before cutting and sewing: point 6 moves down ¼″ with a smooth taper to unchanged endpoints 2 and 7. The ease setting redistributes existing front ease toward the shoulder; it does not add length. Roughly ⅛″ of existing ease moves from the lower to upper half of that front run. The original remains the default.

Key implementation: `src/draft/mtoc/sleeveHead.ts`, `src/draft/mtoc/sleevePieces.ts`, `src/drape/garments.ts`, `src/drape/mesh.ts`, `src/draft/sewingPlan.ts`, and `src/drape/interlining.ts`. `docs/sources/sytner/README.md` records Sytner's discussion, trials, numerical methods, and limitations under **Front sleeve fold: crown release and ease distribution (16 December)** and follow-ups. The worktree contains many unrelated existing changes; do not revert them.

## Evidence and unresolved problem

The ½″ full-solver original and trial both settled, and the trial's front hollow was substantially smaller. The ⅜″ full-solver trial settled and again showed a smaller hollow, but a residual hollow persists at essentially the original location. The fine original did not meet the solver's whole-jacket settled condition after 140 seconds of simulated time, though its front hollow and local sleeve positions were essentially unchanged across later frames. Thus the modification improves the simulated issue but **has not been shown to eliminate it**. The stand has no arms. Five fine-mesh topsleeve triangle samples slightly penetrate the padded form near the outer shoulder; the deepest hollow is farther down, although contact could still affect the drape. The trial concentrates ease locally, so physical basting/fitting remains important.

Pictures: `sleeve-fit-result.png` (matched ½″ sewn comparison), `sleeve-fine-comparison.png` (fine comparison labels original as still moving), and `sleeve-crown-pattern.png` (pattern overlay). Use inline images in chat. `npm run typecheck` passed; prior targeted draft and drape tests passed (37 tests; see the study notes for details).

## Earlier handoff

The user stopped work and requested handover to a 6.3 Astra session. A temporary front-only unpick diagnostic on a copy of the current sewn trial was interrupted before it settled; no outcome should be inferred. Its script is `/private/tmp/current-front-release.mjs` and any partial captures under `/private/tmp` are not results. No changes from that diagnostic were applied to the pattern. The dev server on port 5173 belongs to the existing workspace and was left running. Continue only in the new session as instructed by the user.
