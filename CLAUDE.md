# vector-editor-toy

Parametric pattern drafter for **English tailoring** (Savile Row lineage), plus a viewer
for checking the drafted pieces.

**Goal:** **block patterns** from the source books, drafted from an understanding of the
trade rather than by transcribing one diagram at a time. The viewer is for the tailor to
*verify* the work: a checking instrument, not the product.

The user is a working tailor. Assume the domain knowledge is on their side, not yours.

---

## Sources

| key | source | what it is for |
| --- | --- | --- |
| **CPG** | Cutter's Practical Guide, Pocket Ed., 17th (F. R. Morris) | the English **drafts**: three trouser diagrams |
| **CPG19** | the same book, **19th** edition | the **same three diagrams redrafted**: narrower leg, closer seat, and three things the 17th leaves to the trade — where each fork curve leaves the front edge (its A), the topside hem's hollow, and the ¾in back to D on the corpulent. Two editions are two garments: `cpg19-*` beside `cpg-*`, separate point tables, and neither votes on the other's figures. Ten photographed pages, `docs/sources/cpg19/` |
| **CPG18** | the same book, **18th** edition | the **17th's text and engraving blocks with a few figures moved**, some already the 19th's and one its own. `cpg18-*` are the 17th's tables with those records replaced (`variantDefs`), drawn by the 17th's builders on the 17th's plates, and the S.B. jacket (Diagram 14). Also the jacket basis, sleeve and uniform pages, not drafted. Phone photographs, `docs/sources/cpg18/` |
| **Vincent** | A Beginner's First Course in Cutting, Part I (W. D. F. Vincent and J. T. Iley) | **CPG's house by CPG's author**, the T&C Elementary Class as dialogue: a centre-line trouser, and a vest and lounge drafted off **direct measures** (front-shoulder and over-shoulder sweeps), each given twice — a lesson and a "system in brief". 1-bit scan, `docs/sources/vincent/` |
| **MTOC** | The Modern Tailor Outfitter and Clothier, Vol. I | the **theory** — anatomy, figure types, how measures are taken, what words mean — plus its own drafts, most of the coats here among them |
| **MTOC II** | the same work, Vol. II, 4th ed.: Ch. XV, *Ladies' Garments* (F. Whitworth Green); Ch. XX, *Army Uniforms* (Gerald Yeoman and the Editor) | **ladies' coats** on Vol. I's working scale, **net** by their own statement, the panel jacket four body pieces a side; and **officers' uniforms** on Vol. I's scales and measures — the No. 1 Dress Jacket's **patrol back** |
| **First Course** | A First Course in Gentlemen's Garment Cutting (A. A. Whife), Tailor and Cutter, 1968 | **MTOC's house twenty years on**, for beginners. Corresponds to MTOC point for point, and states what the older books leave to the trade |
| **T&C** | The Tailor & Cutter and Outfitting News, the trade weekly | "Reduced Model" pages: **no prose**, every figure written on the drawing, and **drawn to scale** — so a drawn span is evidence |
| **Müller** | M. Müller & Sohn, Fundamentals Menswear (2016) | the **German system** — metric, net, calculation-driven, contemporary. A different method, to triangulate what a trouser or a coat is beyond one lineage |
| **Szabószaklap** | the Hungarian trade monthly, 1941 volume, bound | the **Budapest–Müller system**: centimetres, half chest and half belly. The jacket is **net**; the sleeve has its seams in. The stand-collar *magyaros zakó*, its plate true to scale, and a two-piece sleeve. `docs/sources/szaboszaklap/` |
| **LAB** | The London Academy of Bespoke, course notes | a **living English school**. One scale where the T&C books run two; scye depth, across-back, waist length and full length are formulas off chest and height. Photographs and a spreadsheet, `docs/sources/lab/` |
| **SRJM** | Savile Row Jacket Masterclass, Lee Marsh's handout | a **second living school**. Nine measures, no scale, a **⅜in seam in the block** where every other English draft runs ¼in. `docs/sources/srjm/` |
| **Sytner** | The Art of Fitting Gentlemen’s Garments | [First fitting and back checklist](docs/sources/sytner/README.md), Ch. III, especially p. 17, photo 22. During MTOC mannequin calibration keep the p. 95 lounge cut fixed and check the figure first. |

Book PDFs live in `sources/` (gitignored); everything photographed or transcribed is
committed under `docs/sources/<book>/`. Each book's README has its page-offset map, what
its plates are worth and how to read it — for LAB, the precedence between handwriting and
the spreadsheet typed from it.

What each kind of scan allows:

- **CPG, MTOC, MTOC II, Vincent** — image-only, 1-bit; stacked fractions blur badly.
- **First Course** — image-only but greyscale: every fraction reads at 150 dpi. The
  lesson is not more dpi but *do not threshold*.
- **Müller** — text layer, and the figures are **vector** at a stated 1:6.
  `scripts/muller-vector.py` pulls the stroked paths out, so a drawn point is a
  coordinate. The 1:6 holds per chapter, not per book (one-pleat true, two-pleat
  4.5–6.5% over, waistcoat −1.2% and +2.0%, suit jacket +0.8%, sleeve and front
  variations true).
- **CPG19** — phone photographs, about 200 px/in. Each diagram's README says what its
  plate is worth; they differ.
- **LAB, and SRJM's sleeve** — photographs of paper drafts taken at an angle. Perspective
  is not a scale and an offset, so there is no honest frame: the draft declares
  `plateUnframed`, the plate is shown *beside* the draft, and the Overlay box is disabled
  with the reason on it. A frame fitted to the drafted points would make the checking
  instrument a mirror.

Whatever the source, **prove a plate's frame from its own construction lines** before
measuring in it (`scripts/plate.py frame --construction`, or `muller-vector.py frame`).

**Precedence, in order:**

1. For a draft from book X, **X's own figures win**. Other books vote on what a word
   means, never on what a diagram says. Vocabulary does not transfer across systems
   (Müller's "hip girth" is not CPG's "seat", however similar the role).
2. Text vs diagram, same book: **text** wins on a *figure*; the **diagram** wins on a
   *direction*, and on which points a run passes through.
3. **English engravings are not evidence for absolute distances.** Per the tailor:
   *"illustrations may not be 100% scaled correctly."* They are good for directions,
   for which points a run touches, and for **ratios along one construction line**.
   Exceptions, each proved figure by figure: Müller's 1:6 vectors, T&C's reduced models,
   and the MTOC plates whose headers show a frame proved true. Even there, a ratio plus
   arithmetic has caught more misprints than a measured distance.

---

## Non-negotiables

What the project is *for*. Breaking them produces a pattern that looks plausible and is
wrong — worse than nothing.

- **Every point carries the instruction verbatim.** One record per point: `book:` exactly
  as printed (never edited), `reading:` in plain English, `resolve:` in code. `npm run
  draft:table…` prints them for checking against the engraving.
- **Guesses are labelled as guesses.** Anything the source does not determine goes in a
  named constant with the reasoning, says so in its `reading:`, gets listed for the
  tailor. A figure filed as "read" does not get re-checked; one filed as "guessed" does.
- **English drafts include their seams.** One seam round each piece in the usual places; the
  back seam, neck curve, hem and front are on the line. Only a statement in the book overrides
  this.
- **Ask rather than infer.** The tailor has caught most substantive errors here; every
  one was something the code looked happy doing wrong. When a reading is undetermined,
  say so and ask — never pick the plausible one quietly.
- **State what a check should show before running it.** *"The fork line should be the widest
  span"* can fail. *"11⅓ and 11½, consistent"* cannot. A check run and misread is worse
  than one skipped. See `docs/mistakes.md` §12c and §12d — both are this.
- **A transcription is not the source.** Even one marked confirmed. Twice, arguing from
  drawing and arithmetic has beaten a figure read off the page.

---

## Layout

```
src/geom/      pure geometry: paths, Béziers, offsets, intersections, arc length,
               curvature comb, the shaper outlines. No DOM, no app state, no imports
               from model/view/draft; every op returns new data
src/model/     Scene, Piece, join preview
src/view/      viewport, SVG renderer, hit-testing, plate frames
src/tools/     measure, inspect
src/ui/        the Viewer's shell, panels, inspector, one-off panel
src/plate/     the Plate page (landmark picker) and draftStage.ts, the frame-and-draft
               drawing the Plate and Shaper pages share
src/shaper/    the Shaper page: draw a line on a plate, lay a shaper by hand
src/compare/   the Compare page: every trouser's seat seam on one body
src/drape/     the Drape page: a draft sewn up and hung on MakeHuman's man, solved exactly on
               the CPU (`newton.ts`); and the drape test that calibrates its cloth
src/draft/     the drafts and what they share (below)
scripts/       table printers, renderers, and the Python plate readers
docs/sources/  per book: README, transcriptions, committed plates, frames, traces
```

### src/draft — shared machinery

Generic over a draft's own point ids.

| file | what it is |
| --- | --- |
| `engine` | resolves a point table; `variantDefs` builds a variation's table off its base's |
| `bookGeometry` | the book's instruction verbs as `Point → Point` primitives |
| `seams` | a seam as a walk of stretches — ruled, curved, or a placed shaper portion |
| `pieces`, `annotations` | what every garment's pieces and construction marks share |
| `englishSeams` | which edges of an English draft carry a seam. A draft names its edges in drawing order; the Viewer and the Drape page read the result, and Drape keeps no seam rules of its own |
| `joins`, `allowances`, `waistline`, `waistband`, `foldBack` | sewing pieces flat and checking the crossing edge; the lap at each join; the smoothed trouser waist; the band; turn-ups and folded hems |
| `pockets`, `lapel`, `slashRotate` | a pocket drawn once its mouth is placed; a lapel described in the crease's frame (`lapelMeasures`, `lapelFoldedOver`); cut-and-close pattern manipulation |
| `curveStick` | the tailor's shapers (`docs/sources/shapers/`) as placed portions: two drafted points, an arc interval, one similarity, no solve |
| `shaperChain` | several lays faired at their joins with a clothoid |
| `armholeRuler` | the armhole shaper as every jacket scye's instrument |
| `seatRuler`, `seatStick`, `seatSeam` | Müller p. 19's drawn crotch seam as a curvature profile (every English trouser's fork) and as an arc-length stick |
| `plateTrace` | a run the book draws but does not describe, followed off the plate and scaled between drafted points |
| `figures` | `SeamFigure`: a shape figure the draft decided, `read` off the plate or `guessed`, swept by a slider |
| `lang/`, `dataTable` | the drafting language (`"scale / 6 up from O"`) parsed to `PointDef`s. Used by one-offs; the committed tables stay closures |
| `oneOff/` | a base draft patched by a JSON document — the books' "exactly the same as … with the exception of …". `bases.ts` lists the bases (the MTOC lounge so far), `styles/` are fragments per family, `saved/` what the viewer's Save writes |
| `trouserPieces`, `trouserModule` | what every trouser shares |
| `trouserCatalog`, `coatCatalog` | the trousers and coats as lists: what `draft:anatomy`, Compare and `test/draft/coatAnatomy.test.ts` read |
| `sewingPlan` | which point is sewn to which |
| `alteration` | how far each point moves between two drafts of one pattern: the Viewer's Hold |
| `measureSheet` | a customer's measure sheet as a file: who, when, draft, measures, figures, notes |
| `registry`, `modules` | the `DraftModule` interface and the registered list |
| `proportions`, `sizeCharts` | the books' size tables, for filling missing measures |
| `*Measures` | measures types — see below |

**Where code goes:** if correcting a misreading of one book page would change it, it
belongs in that draft's file. If getting it wrong would spoil every draft, it belongs in
the shared half.

### src/draft/<book> — the drafts

A draft is `<name>.ts` (the point table, with a header saying what the page settles and
what its plate is worth), `<name>Seams.ts`, `<name>Pieces.ts`, `<name>Annotations.ts`, and
`<name>Module.ts` (the `DraftModule`, with the declared figures and the tailor's open
list). **Read the draft's own header before its code**; that is where its findings live.

| folder | drafts |
| --- | --- |
| `cpg/` | Diagrams 1, 2, 3: normal, corpulent, pleated trousers. `fishtailBack.ts` is shared with `cpg19/` |
| `cpg18/` | the same three, 18th edition: the 17th's tables with the moved records replaced. S.B. jacket, button three (Diagram 14), on the 17th's plate of the same block |
| `cpg19/` | the same three, 19th edition, own tables |
| `mtoc/` | trousers: plain top (D2), pleated top (D3), plus fours (D8), West End (D69). Waistcoat (D10). Coats: lounge (D15) and its variations reefer (D16), hacking (D19), blazer (D20), dinner (D21) and, off the dinner's table, D.B. dinner and shawl (D22); morning coat (D27, own table, cut across at the waist); D.B. overcoat (D29, Ch XI's block); West End lounge (D71, D15 cut fuller). Sleeve (D24). Collar (D25, `collar.ts`): drafted on each coat's own front, step or shawl. `figureVariations.ts`: Ch XIV's block altered for the figure, on the lounge |
| `mtoc2/` | S.B. panel jacket and its sleeve (Diagram 39); No. 1 Dress Jacket (Ch. XX, Diagram 71), a patrol back cut on the fold and seamed to a side body from the scye |
| `firstCourse/` | plain top, pleated, plus fours, waistcoat, lounge (MTOC D15 twenty years on, over two chapters). `bookRules.ts`: two figures its other chapters settle |
| `tailorAndCutter/` | the 1938 D.B. reefer and its two-piece sleeve, drafted in the coat's frame |
| `lab/` | lounge with a sidebody; its sleeve on two sheets (`sleeve`, `frontSleeve`) |
| `srjm/` | jacket with a sidebody, and its two-piece sleeve |
| `vincent/` | fly-front trousers (Lessons 2–3), with Lesson 5's cloth version settling two of its silences. S.B. no-collar vest, direct measures ("The S.B. Vest System in Brief", Diagrams 1–2; Lesson 8 the cross-check). S.B. lounge, button two (Lessons 12–14, in the brief's lettering on p. 31's plate): an underarm cut, the neck and shoulder points found by the front-shoulder and over-shoulder sweeps. Its two-piece sleeve, off four measures of the coat's scye |
| `szaboszaklap/` | stand-collar magyaros zakó: a side piece, and a waist seam that stops at the front dart so the skirt is one with the forepart. Its two-piece sleeve, off the magazine's table armhole in the Viewer and the coat's own on the Drape page |
| `muller/` | trouser block (`block.ts`) and the trousers over it; waistcoat (with `waistcoatShaping.ts`, cut-and-close); jacket block, its front variations (siblings off the block, not off each other), two-piece sleeve |

Keys are `<book>-<draft>-<garment>` (`cpg19-normal-trousers`, `mtoc-db-overcoat`); the
book part carries the edition. `npm run draft:table -- --list` names them all.

Families worth knowing:

- **Variations** reuse their base's table through `engine.ts#variantDefs`: the MTOC lounge
  is the base of Ch X's variations, and the dinner jacket in turn of Diagram 22's two. The
  blazer is the one drafted on a different body (38in chest), and its plate is Diagram 15's
  body redrawn only at the front.
- **Sleeves** are drafted off their own coat's drafted armhole, not off the body. A
  sleeve has a measures type of its own only where its coat's type lacks a length.
- **One page, one frame:** T&C's reefer and sleeve, and MTOC II's jacket and sleeve,
  share a plate and are drafted in one frame.

### Measures types

Units are inches except Müller's and Szabószaklap's (cm, `units: 'cm'`, which every readout formats through).

| file | drafts |
| --- | --- |
| `measures.ts` | trousers (seat scale) |
| `mtoc/westEndTrousers.ts` | West End trousers — the same less the knee |
| `breechesMeasures.ts` | both plus fours — the *small* in place of knee and bottom |
| `waistcoatMeasures.ts` | English waistcoats (chest scales) |
| `jacketMeasures.ts` | MTOC and First Course coats and MTOC's sleeve. The overcoat increases the girths two sizes before taking its scales (p. 141) |
| `mullerMeasures.ts` | Müller's trousers, waistcoat and jacket (and its sleeve) — three shapes, cm |
| `lab/labMeasures.ts`, `lab/sleeveMeasures.ts` | LAB: chest, waist, **height**; the sleeve adds a length |
| `srjm/srjmMeasures.ts` | SRJM's nine |
| `vincent/loungeMeasures.ts` | Vincent's lounge: eleven direct measures — depth of scye, across back and chest, front shoulder and over-shoulder among them, no seat |
| `tailorAndCutter/reeferMeasures.ts`, `…/sleeveMeasures.ts` | T&C: three measures, every width a formula; the sleeve adds its length |
| `szaboszaklap/measures.ts` | the magyaros zakó and its sleeve: ten, cm, chest and belly girths halved by the draft |
| `mtoc2/ladiesMeasures.ts`, `mtoc2/sleeveMeasures.ts` | MTOC II's ladies' coats: four; the sleeve adds elbow and cuff lengths |
| `mtoc2/uniformMeasures.ts` | MTOC II's uniforms: `jacketMeasures.ts`'s eight and the linen-collar neck |
| `vincent/singleBreastedWaistcoat.ts` | the Vincent vest: eight direct measures, the two shoulder measures as taken over the coat |

---

## Commands

```sh
npm run typecheck
npm test                      # the generic suites cover every draft; a new one should
                              # pass them with nothing new said
npm run draft:table -- <key>  # the interpretation table: each point's book words, reading
                              # and coordinate; the spans the plate draws; the declared
                              # figures (read / guessed); the joins; the open list.
                              # --list names the keys. --grep "1/6" searches every book:
                              # field, fraction glyphs folded together, plus the OCR index
                              # once scripts/index.py has built it (those hits are pages
                              # to open, never figures to take)
npm run draft:anatomy         # every draft's finished girths, crotch seam and rise, a
                              # family through one set of measures, Müller's ease figures
npm run render:pieces -- <key> [out.svg] [--view x,y,w,h] [--png]
                              # any draft's pieces as one SVG, no dev server. The quick
                              # look that catches what numeric tests cannot
npm run print:pieces -- <key> [out.pdf] [--paper a4|letter|a0|sheet] [--m chest=40,...]
                              # the draft full size as a PDF: a cover with a 2in and a 5cm
                              # test square and the tile map, then overlapping tiles; or
                              # one sheet for a copyshop. The Viewer's Print… menu is the
                              # same file at the measures and figures on screen
npm run sleeve:underarm       # the sleeve's under-half scye swept, as an SVG
npm run dev                   # the app: its pages, one Vite server
npm run smoke                 # end-to-end in a browser; needs a dev server (trap below)
```

A few drafts keep a bespoke `draft:table:<name>` script for arithmetic of their own.

**The pages** (`npm run dev`; `src/pages.ts` links them, and the draft is in the URL hash,
`/shaper.html#mtoc-morning-coat`). Controls are in README.md.

- **Drafts** `/drafts.html` — every draft, grouped by book, with a filter and garment
  chips; a row opens it on the Viewer, Shaper or Plate.
- **Viewer** `/` — the pieces. The **Plate** box shows the engraving; **Overlay** lays it
  under the draft through its `<image>-frame.json` (`test/plate/overlayReady.test.ts`
  wants one per draft unless `plateUnframed`). **I** inspects a point's book words; a
  slider per declared figure; **Grain** lays pieces on the cloth; the **one-off** panel
  asks for a document in words through `scripts/oneOff.mjs` (the `claude` CLI on the
  tailor's own login, no API key).
- **Shaper** `/shaper.html` — *Draw a line*: the tailor clicks along a run and it is saved
  as `clicked-<what>.json` beside the plate, in draft units, y up. *Place the shaper by
  hand*: pin the drafted points, lay a shaper against them, lock portions, fair the joins;
  it prints the `placeOnStick`/`fairChain` line to paste and saves `shaper-portions.json`.
  It fits nothing; the placement is the tailor's. Calibrate on `mtoc-morning-coat`: 15 → N
  is portion 1.70–6.00 turned over, at scale 0.822.
- **Plate** `/plate.html` — say which engraved dot is which point; fit and residuals
  answer back.
- **Compare** `/compare.html` — every trouser's whole seat seam on one body, curvature
  comb, a slider per declared figure, and Müller p. 19's drawn seam laid by hand.
- **Drape** `/drape.html` — a draft sewn up and hung under its own weight.
  The MTOC lounge uses the fixed p. 95 example on the p. 33 standard figure.
  See [Sytner’s inspection order](docs/sources/sytner/README.md). Compare each seam on the form against the pattern. The form is MakeHuman's man.
  Compare the same cut at a different girth on a second form. Newton defaults to a ½in mesh
  for one figure. The quick comparison preview uses a coarser mesh, solved as closely.
- **Drape test** `/cusick.html` — the solver's cloth on Cusick's meter, a 30cm circle
  clamped on an 18cm disc; worsted suiting reads 30–40%. Figures from the query
  (`?mu=30&lm=6000&threads=2000&bend=0.000002&per=600&spacing=0.375&iterations=90`).
  A cloth setting is trusted only when two mesh spacings read alike here.

**Plate and page readers** (Python, never threshold):

```sh
python3 scripts/page.py <book> <page> [--crop x,y,w,h[,zoom]]... [--grid] [--strips]
        # a page by its PRINTED number. Repeat --crop for one contact sheet;
        # --strips cuts the whole page into reader-sized strips. --list for books
python3 scripts/glyphs.py <page.png> <out.png> X,Y[,label] ...
        # a doubtful fraction beside a glyph of known value, same size and zoom
python3 scripts/index.py [--book <key>]
        # OCR every page for draft:table --grep. Prose reads; every stacked fraction is wrong
python3 scripts/plate.py ink <image> row|dot|dots [box]
        # raw ink before any landmark file: start a fresh plate with `dots`
python3 scripts/plate.py frame <image> --construction --x in:px,... --y in:px,...
        # a frame off the plate's own construction lines
python3 scripts/plate-follow.py <plate>/landmarks.json --through 41,M --out <run>.json
        # follow a drawn line off the plate between named points
python3 scripts/muller-vector.py frame|run ...
        # Müller only: frames and runs straight off the PDF's vector paths
python3 scripts/shaper-vector.py list|write <pdf> [out.json]
        # a shaper's outline off its vector PDF
```

**Smoke trap — has bitten twice.** `npm run dev &` attaches to whatever already holds
port 5173 — including a server from a *different checkout*. Smoke then passes or fails
against code you are not editing, with an error that says nothing about why. Start the
server explicitly from the directory you mean, verify it serves your tree
(`curl -s localhost:PORT/src/draft/modules.ts | grep <something-you-just-added>`), only
then run smoke.

`exactOptionalPropertyTypes` is **on**: `{ x: maybeUndefined }` does not satisfy
`{ x?: T }` — spread the key in conditionally.

**Dependencies are Vite, TypeScript, Vitest and Playwright** (for smoke). Anything beyond
that says why in the commit that adds it.

**Writing docs and comments.** Terse, plain English, present tense: state what holds now;
the story of a change belongs in git or `docs/mistakes.md`. Say the two numbers rather
than an invented word ("drafted 3.32, drawn 4.34", not "does not close"). **Never count
the repo's own contents** — drafts, books, sources, coats, sleeves, measures types — and
no ordinals like "the first coat here to…": every new draft falsifies them. Say "every
coat", "each source", or name the list (`npm run draft:table -- --list`,
`trouserCatalog.ts`, `coatCatalog.ts`). Counts of what a page or plate holds are facts
about the book and stay. Never paraphrase a verbatim quote.

Commit **straight to `main`**; no working branch by default. Plain-English subject saying
what changed and why, body explaining the reasoning, not listing files.

---

## Read these before drafting

| | |
| --- | --- |
| **`new-garment-draft` skill** | invoke first for any new draft; it is the order of work |
| `docs/reading-tailoring-drafts.md` | system conventions, the verb glossary (several verbs do not mean what they look like), the method |
| `docs/mistakes.md` | every misreading made here, grouped by *kind*, with what caught it. The kinds repeat |
| `docs/sources/<book>/README.md` | the book, its scan, the transcriptions |
| `ROADMAP.md` | known bugs and wanted features |
