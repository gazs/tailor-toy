# Pocket Cutter’s Practical Guide, 17th edition

Open **Drafts**, filter by `cpg-` and pick a diagram. Change the measurements in the Viewer. Use Inspect to see the construction and Plate to compare it with the engraving. The 18th and 19th editions have separate keys.

There are 56 entries. Each garment has a measured 2D draft. Some entries are components or alterations, and Diagram 12 supplies two waistcoat styles. The **working draft** flag means a pattern still needs a cutter’s review before use. The checks cover construction and geometry. They do not establish fit.

| Diagrams | What the entry draws | What to check |
| --- | --- | --- |
| 1–3 | Normal, corpulent and pleated trousers | See the existing individual readings under local `docs/sources/cpg/`. |
| 4 | Plus fours and strap | The printed fall is 10–12 inches. Use 10 inches by default even though the engraving is shorter. Share 2½ inches across three darts per half to recover the stated small. Review the waist corner and inseams before cutting. Run `node_modules/.bin/vite-node scripts/cpg4-overlay.ts` for the overlay in `dist/diagram-4/`. |
| 5 | Breeches | Match 5–A to 31–B, walk to 41 with ½ inch deducted, and match both gore runs. Optional continuation guides assume F–G equals 34–37. This gives a bottom equal to the small and zero dart intake at C. Run `node_modules/.bin/vite-node scripts/cpg5-overlay.ts` for the overlay in `dist/diagram-5/`. |
| 6 | Jodhpurs with separate lower undersides | Measure around the knee directly. The two gore runs are equal in length. Check the outside balance. Optional continuations, extra gore allowances and turn-ups are omitted. |
| 7 | Ski trousers with ankle catches | Check the waist dart locations. The pocket and fly finishes and band are separate work. |
| 9 | Single-breasted waistcoat | The 12″ opening and estimated 24⅜″ length both include an added 1¼″ before deducting the curved back neck. Apply the opening to 26 on the ¾″ extension and the length to 24 on centre front. The printed 25½″ places the point lower than engraved. The raw back side seam is about ⅜″ longer. Review before cutting. Run `node_modules/.bin/vite-node scripts/cpg9-overlay.ts` for the overlay in `dist/diagram-9/`. |
| 10 | Double-breasted waistcoat | Use Diagram 9’s neck curve and ⅙ scale plus ½″ for O–5. The printed 1″ addition appears to be a misprint. Read 21–24 as 11–24 at the waist. The written 29 lies below 3. A separate front cut follows the engraved 29. Estimated placement for the sewn-on lapel along 17–10–30, both welts and the three button rows. Estimated dart intakes are ⅜″ at the hem and ⅛″ near 10. The fitting closes the waist dart and shows the crossover dart and lapel as draft markings. Run `node_modules/.bin/vite-node scripts/cpg10-overlay.ts` for the overlay in `dist/diagram-10/`. |
| 11 | Corpulent waistcoat | The opening runs tangentially into the stand. The corpulent cut is shown before transfer. |
| 12 | Dress and backless dress waistcoats | Both use the main rounded lapel and the printed 19½″ scale for chest 40, rounding the scale to half inches. For 12–29 deduct O–5 from the full length plus 1¼″. The backless version follows the dashed upper edge of the waist strap and joins at 26–27. Strap and buckle placement, welt, dart ends and four fastenings are estimates. Run `node_modules/.bin/vite-node scripts/cpg12-overlay.ts` for the backless overlay in `dist/diagram-12/`. |
| 13–31, 60 | Jacket block, lounges, evening and body coats, sports styles, jacket sleeve and full-chest alteration | See [jacket readings](jackets/README.md). Diagram 14 shares the checked block with the 18th edition. |
| 32–44 | Overcoats and sleeves | Use 34 with 33, 36 with 35, 38 or 39 with 37, and 41 with 40. Supply the measured armhole to the sleeve draft. Pitch lengths and curves need checking. |
| 45–57 | Hunting and clerical coats, mess and patrol jackets, naval, army and RAF uniforms | 55 and 57 provide belt details in 54 and 56. These are body drafts. Check darts, shoulders and waist seams. Sleeves, collars and linings are separate work. |

Diagram 8 describes trouser fronts and pockets, 58 describes collars and 59 describes posture alterations. These have no standalone garment entries.

## 3D fittings

Open Drape and select the Pocket 17th edition. All 56 Drafts entries have fittings. For example, use `drape.html#cpg-sb-waistcoat` for the single-breasted waistcoat. The 2D example and 3D fitting use a 24⅜″ front length to approximate the shorter point in the engraving. To compare the printed length on the same figure, use `drapeGarment("cpg-sb-waistcoat", { cpgSbFrontLength: 25.5 })`. Sleeve studies show the sleeve on its companion coat. Some plans use the book’s example measurements.

Treat the simulations as previews. The coat plans use temporary stitching along some cut edges. Several sleeves use Diagram 15 with estimated pitch, and collar shapes and fastening positions are provisional. Some darts remain marked, with no intake removed. Separate belts, trim, linings and hidden pleat cloth are incomplete. The riding trousers join the separate lower back leg at the knee. The ski catches remain open.

The riding cuts use the measured waist at 2–6, two inches below the raised top. Only the upper side seam opens for the pocket. Diagram 26 gathers into separate cuffs and a waistband. The uniform fittings close the marked darts on both halves. The hunt frock uses an estimated half-inch gorge intake.

For a settled view, run `node scripts/cpg-fittings.mjs cpg-breeches-trousers cpg-hacking-jacket` with Playwright Chromium installed. Omit the keys to run the complete edition. Open `dist/cpg-fittings/index.html` to inspect the images and reports. The gallery keeps earlier checks when running a subset. Red text highlights any stitch gap over half an inch, any mesh point inside the form, or a hem passing through the floor. Review the cloth visually too, especially sleeve heads, collars and the leg openings.

Mesh checks cover the starting geometry. Check the settled fit, seam allowances and ease against the book before making a toile.

## Review and reproduction

Some point tables cover the main construction only, with abbreviated or shared wording. Use the scan for the full instructions. Treat unmeasured shaping as provisional. Darts and pleats may be marked on the cloth instead of removed from the outline. The sports trouser comparisons use nominal quarter-inch seams and retain the unblended waist angles. The anatomy report lists the 37 coat outlines still awaiting measured seam pairs separately from assembled coats.

Run `python3 scripts/cpg17-plates.py` with Poppler and the local `sources/cpg-pocket-17th.pdf` to restore missing images and frames for the additional diagrams. The original extracts for 1–3 and 14 are separate. The scan and generated plates stay local. Frame readings are approximate where the engraving is distorted.

Run `npm run draft:table -- cpg-breeches-trousers` for a point table or `npm test -- test/draft/cpg17.test.ts` for coverage and worked examples.
