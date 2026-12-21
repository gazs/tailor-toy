---
name: new-garment-draft
description: Add a tailoring draft from the project’s books, including a new garment family, and connect the pattern to the mannequin when a drape is requested. Use for drafting, source interpretation and fitting a newly drafted garment.
---

# Adding a draft

The sources live in `sources/` (gitignored), each described in
`docs/sources/<book>/README.md`. CPG supplies drafts, MTOC supplies theory — but MTOC
has drafts of its own too, and they are a different tailor's method for the same
garment. **Müller is a different system entirely**: German, metric, net (no allowances
in the draft), no seat scale — auxiliary measures are calculated per draft from the
body measures, and `units: 'cm'` on the module keeps every human-facing length honest.
CLAUDE.md holds the precedence rules and the full inventory of implemented drafts (its
Layout section); the rule that bites is that **vocabulary does not transfer across
systems** — Müller's "hip girth" is not CPG's "seat", however similar the role.

The draft to read first is the nearest implemented one — same book, then same garment.
Another draft should be mostly *reading*, not mostly *coding*: the geometry is done,
and what is left is what the book says.

## Choose the draft before extracting pages

Compare `npm run draft:table -- --list` with the book indexes in `docs/sources/` and
the local copies in `sources/`. Check the project sources first. Ask for the source
if the book is missing before searching personal folders. For a new garment, look
for an absent family with its own construction and complete pieces. A different
collar, fastening or figure adjustment belongs to an existing family.

For a new family check `src/drafts/main.ts` (filter and suffix) and
`src/draft/coatCatalog.ts#isCoat` (unknown keys default to coats). Check that the
size chart offered by the viewer actually fits the garment. For a simple two-panel
example see `src/draft/mtoc2/basicSkirt{,Module}.ts` and `test/draft/basicSkirt.test.ts`.
Use the exact slider label in the open question for a guessed figure.

When the user wants a mannequin fitting, read [Draping a draft](references/drape.md).

## Declare the figure, do not sweep it

Measured over this repo's whole history: the first coat draft took 1062 minutes, 819
tool calls and 2.1M tokens. **Only 6 % of that was reading the book** — 65 minutes
elapsed before the first edit under `src/draft/`. The other 94 % was one loop, run over
and over: change a curve constant, render, crop the plate, look, change it again. 210
one-off `Image.open`/`crop` scripts in that session alone.

What that loop was, and what a draft costs without it:

- It is settling judgements **the tailor makes in seconds and an agent cannot make at
  all** — `docs/mistakes.md` §24 is a batch of four the tailor caught in one message, and
  its headline is that not one could have been caught by checking a drafted point.
- The draft derived from that one — the reefer, off `engine.ts#variantDefs` — took **48
  minutes and no correction commits**, because there was no shape left to settle.
- The ladies' panel jacket took **49 minutes** and one correction: seams below the
  waist ruled between stated points, which step 9 now forbids.

So: a shape constant the book does not print is a `SeamFigure`
(`src/draft/figures.ts`) on the module, shipped at its first honest value with its
`basis` and its `why`, and it gets moved in front of the drawing, once, with the
tailor — not in a loop by whoever is drafting. The pass ends at the gate (step 12),
not when a curve looks right.

## Where code goes

Code lives in `src/draft/<book>/`; the machinery and the shared garment files stay at
`src/draft/`. `src/draft/trouserPieces.ts`'s header states the split:

- **shared** — what a tailor knows before opening the book. Getting it wrong would
  spoil all the drafts.
- **this draft's** — what *this* diagram says. Correcting a misreading of one book
  page would change it.

**Generic over every garment, use as-is:** the point engine (`engine.ts`), the shaper
and `buildRun`, the allowance model (`allowances.ts`), the annotation builder, the
registry (generic over the measures type — that is why), the plate tools, and
`pieces.ts` — the y-flip, mirror joins, a dart's mouth. The generic test suites
(`registry`, `allowances`, `outlines`) cover a new draft the moment it registers.

**Per-family shared halves:** the trousers have `trouserPieces.ts`, `seatSeam.ts`,
`trouserModule.ts`, each with per-draft siblings, and the `inseams`/`waistline`
suites; a new family gets its own parallel set (`waistcoatSeams.ts` /
`waistcoatPieces.ts` / `waistcoatJoins.ts` is the precedent). Promote what the second
garment of a family repeats; if you find yourself writing something for the fourth
time, it belongs in a shared half. Two books can also share a *feature*:
`cpg/fishtailBack.ts` is the fishtail construction Diagrams 1 and 2 draw on the same
numerals, with every figure still per-draft.

**The trap between those lists is `docs/mistakes.md` §19**: a shared file that has
only ever seen one garment has not been generalised, it has been *fitted*, and layout
is exactly what a new garment changes (`sewnFlat` assumed every joined pair needs
reflecting, because trousers draft their pieces stacked — the waistcoat drafts its
pieces already open, and the assumption folded the armhole in half). Two rules fell
out and both are load-bearing:

- **name a `body` landmark on every join side** — rotation-against-reflection is decided
  by which side of its seam each piece's body lies, never by a flag;
- **carry a direction across a join through the sewn transform** (`waistline.ts`'s one
  idea), never by hand-rolled angle arithmetic — the hand-rolled version silently
  assumes the transform is a pure rotation, which is §19 by the back door.

## Order of work

Cheapest-correction-first. Each step catches a kind of error the later ones bury —
the kinds are `docs/mistakes.md`'s section headings, cited where a step exists
because of one.

**Before step 0: is it a one-off?** A variation whose base is already handed over in
`src/draft/oneOff/bases.ts` (the MTOC lounge so far) can be tried as a DOCUMENT before it
is five files: a peak lapel, a button stance, a sidebody seam are points, edges, walks and
joins patched over the base, drawn in the viewer's One-off panel and kept in the URL. A
document that earns a name is saved under `src/draft/oneOff/saved/` and is in the picker;
only a draft with its own page in a book needs its own point table, because only that has
`book:` lines to carry. A one-off's patched points have none, and say so.

0. **Check what already exists.** If `docs/sources/<book>/<draft>/README.md` is there and
   says its figures are confirmed, steps 1–3 are done: read it and start at step 4. Do not
   re-derive figures from the scan — but *do* keep checking the reading against the drawing
   (see step 7), because a confirmed transcription has twice been wrong here and the drawing
   caught it both times.
1. **Record the source first.** Keep the printed pages, instructions, disputed
   fractions and plate extraction command in `docs/sources/<book>/<draft>/README.md`.
   Check `git check-ignore -v` on new assets. The public checkout ignores original
   references under `/docs/`. Keep those local and respect the checkout’s tracking
   rules for derived data.

   **Open pages with `scripts/page.py`, not with a fresh crop script.** It takes the
   page number the BOOK prints, caches the render, prints the page's size in inches, and
   labels `--grid` in full-image pixels so the next crop aims itself. It takes an image
   path in place of the book and page, which is how a committed plate is read once it is
   cut out of its page:

   ```sh
   python3 scripts/page.py first-course 69                       # render, report, cache
   python3 scripts/page.py first-course 69 --crop 280,660,2120,160 --zoom 3
   python3 scripts/page.py docs/sources/<book>/<draft>/plate.png --crop x,y,w,h --grid
   python3 scripts/page.py mtoc 112 --crop 620,395,140,90,20 --crop 400,600,160,95,20
                                                                # BATCH: one contact sheet
   python3 scripts/plate.py ink <image> dots [x0 y0 x1 y1]       # every drawn dot in a box
   python3 scripts/glyphs.py <page.png> out.png 512,1080,known-6 1502,988,doubtful
   ```

   **Batch the looks.** A crop is two round trips — render, then open the file — and the
   figures on a page come in tens. Repeat `--crop` (fifth field is that crop's zoom) and
   they arrive as one sheet; the report prints each panel's magnification after a reader's
   2000px cap, so keep it above about x4. The blazer's session spent 27 of its 70 minutes
   looking at the page two round trips at a time.

   A new **volume** of a known book is a new book to `page.py` — its own entry with its
   own offset — and a new `docs/sources/<book>/README.md` (mtoc2 needed both, and the
   inventory tables in CLAUDE.md a row). `glyphs.py` takes at most **four** glyphs a
   montage: an eight-glyph sheet came back 8932px wide, under the reader's cap, and was
   split by hand.

   A hand-written `Image.open(...).crop((...))` is the single most-repeated line in this
   repo's history and every one of them guessed its box blind. Render pages with
   `pdftoppm` only for what `page.py` does not cover; `scripts/index.py` builds the OCR
   index that triages which pages to read. The English scans are image-only and the
   PDF-to-book page offset drifts. For a doubtful fraction, `scripts/glyphs.py` montages
   it beside a glyph of known value at one scale — the comparison that settles a 6
   against an 8. **Müller needs none of that**: its PDF has a text layer (extract it
   directly), and its figures are **true vector** — `scripts/muller-vector.py` recovers
   the exact drawn paths, which is what settled its curve shapes.
2. **Calibrate the scan** with the plate tools, and record the numbers in that README —
   until rotation and px/in are established, every reading low on the page can be half
   an inch out (`docs/mistakes.md` §16). `plate.py init` writes the landmark file,
   the Plate page is the picker (click a dot, name it, watch the residuals move),
   `plate.py calibrate` prints the fit — horizontal and vertical separately, because a
   redrawn plate keeps neither scale nor aspect (MTOC's runs 89.5 px/in across, 77.4
   down). The residuals are what the plate is worth (⅜in there). Wire the new draft
   into `scripts/dumpPoints.ts` first, so the picker can predict every point and name
   the dot you are about to misread. A Müller page calibrates to a two-number frame
   instead — origin plus px-per-cm — **solved per figure, from that figure's own
   construction lines** (crotch→hem = Is, waist→crotch = Br, creaseline = half the
   front width must all close, or the frame is wrong).
   **`scripts/muller-figure.py` is that workflow as a command** — `calibrate` proves
   the frame and flags an off-scale figure, `vtick`/`htick` read the drawn ticks,
   `dart` fits a drawn dart's legs (the strokes alone under-read a dart by ~2.5 cm),
   and its `selftest` holds the dart chapter's readings as the regression. Do
   not assume the book's stated 1:6: the one-pleat pages measure dead-on at 4.7244
   pt/cm, but the two-pleat chapter's figures are placed 4.5–6.5 % oversize, varying
   figure to figure (its README has the numbers), and the dart chapter mixes true
   and 2.9 %-oversize figures — the promise fails per chapter and per figure, and
   only a frame proven from known spans keeps a measurement honest.
   **Finish by writing the frame, and prove the overlay lands.** A committed plate is
   only half of what the viewer needs: it lays the plate *under* the draft through an
   `<image>-frame.json` beside it, and without one the panel shows the engraving in a
   side column with no Overlay checkbox at all — which reads as "this draft has no
   plate" rather than as "nobody wrote the frame". Every declared figure is then judged
   blind, which is the one thing the whole pass is arranged to prevent. A new garment
   is where this gets forgotten, because the plate work happens before there are any
   points to fit a frame to.

   ```sh
   python3 scripts/plate.py frame <landmarks.json>       # from the landmark fit
   npx vitest run test/plate/overlayReady.test.ts        # every draft's plate can be laid down
   npm run dev                                           # tick Plate, then Overlay, and LOOK
   ```

   **While the frame is fresh, trace every curve the book draws but does not describe** —
   the fork and fall runs above all — and commit the trace beside the landmarks:

   ```sh
   python3 scripts/plate-follow.py <plate>/landmarks.json --through O,9 --out traced-fall.json
   ```

   Per the tailor, engraved *distances* are no evidence but **the shapes of those curves
   are, and should be copied**: `plateTrace.ts` scales the traced run between the drafted
   points, so the first render already turns where the drawing turns. A clothoid fair
   between the stated ends has produced a too-shallow crotch on nearly every trouser
   draft (the diagonal table in `draft:table` is the check; see below). Tracing later
   means re-opening the plate work; tracing now is one command.

   **A trace supplies a few figures, never the knots.** Walk it dense (`--knots` inside
   the tightest round, `--fat-in` wide enough that the line's own stroke is not taken for a
   junction — check the walk against `plate.py ink row` before trusting it), then draw
   through a FEW of its knots chosen from what the seam is (`fairThrough`): a belly's bow,
   where a round starts, one knot inside it, the foot where the curvature has run out.
   Splining every knot draws the follower's jitter; so does fairing through every eighth
   (`docs/mistakes.md` §63, §64).

   Two frames are not the same claim and `from` has to say which: one **fitted** to this
   repo's drafted points cannot then be evidence about the engraving, while one **proven
   off the plate's own construction lines** — two spans no reading can move, squared and
   scaled — can. The First Course lounge's is the second kind: 0→1 down the back line is
   ½ working scale and 1→20 along the chest line is ½ chest + 2¾, and nothing about
   either depends on a reading being right. Prefer that kind where the plate offers it —
   it needs no points at all.

   Then look at the overlay and say what it shows *before* reading anything off it. It
   is normal for an English plate to agree along one axis and not the other — that same
   plate is inside a tenth of an inch across the chest and nearly an inch out down the
   page — and that is a fact about the engraver, recorded in the frame's `note`, not a
   fault in the draft.
3. **Inventory the construction lines** and list every one the text does not account
   for. That is where the directions come from — and a construction point mistaken for
   a point on the edge is `docs/mistakes.md` §3.
4. **Diff the instructions against the nearest implemented draft.** If the differences
   are few they will nearly all hang off **one derived quantity** — Diagram 2's whole
   variation is `disproportion = waist − (seat − 6)`. Find it first.
5. **Write the point table** (`<book>/<draft><Garment>.ts`): one record per point,
   `book:` verbatim, `reading:` in plain English, `resolve:` in code. Copy the nearest
   draft and work through it. Where a point plays the same structural role under a
   different number, **say which point it corresponds to** — that is what makes it
   checkable.
6. **Print the table** — `npm run draft:table -- <key>`, generic over every registered
   draft — and check every coordinate against the engraving. Before magnifying a blurred
   fraction, `npm run draft:table -- --grep "1/6"` searches every `book:` field in all
   the books, glyph forms folded together. `docs/mistakes.md` §12h is hours lost to a
   sixth read as an eighth, with that check available and unused.
7. **Render the skeleton** and compare against the scan.
8. **Enumerate the joins from the assembly order before building any outline** — see
   the Joins section. Build shared seams as one curve in sewn space; do not draft each
   piece's half and hope. Leaving a join unexamined is `docs/mistakes.md` §16's oldest
   entry.
9. **Assemble the outlines**, reaching for the shared helpers rather than re-deriving —
   re-deriving one is how two drafts came to disagree about which way "outward" points.

   **No run is ruled between two drafted points unless the book says so (rule, join,
   square) or the ink, measured off its own chord, is straight.** Three points on a seam
   say where it starts, passes and ends; they never say it is straight between them, and
   "nothing to bend it" is not evidence of a line (`docs/mistakes.md` §59 — twice: the
   lounge's forepart shoulder, then every seam below the waist on the panel jacket). On a
   coat everything from the waist down is one shape — in to the waist, out over the hip,
   on to the hem — and **the waist is the inflection, not a corner**; a ruled polyline
   through the waist, hip and hem points puts a corner at each, and the tailor sees them
   at once on the drawn piece. `mtoc2/panelJacketSeams.ts#waistToHip` is the stretch to
   copy: leaves the waist plumb with its curvature run out, bows over the hip, arrives on
   the ruled run below — two tangents and a zero curvature, nothing solved.

   **"The ink is straight" is a measurement, made before the line is written.** Trace the
   run at half-inch rows through the committed frame (`plate.py ink row`, then px→in by
   the frame) and print drawn-minus-chord at each row: a ruled line reads under about
   0.05in everywhere; a quarter inch anywhere is a curve. Put the row figures in the
   recipe's comment, so the next reader can see them — "the plate rules it" with no rows
   beside it is what `docs/mistakes.md` §65 is about: the West End lounge's side seams sat
   as lines for three weeks on that sentence, and the rows read a ¼in spring on the back
   and a ¼in hollow on the forepart. And when the tailor says a curve is wrong, the
   replacement is the DRAWN curve, read off the rows — not the ruled line as the opposite
   of the wrong curve. Below the waist a coat's two side-seam edges curve opposite ways:
   the back springs over the seat and comes back to its bottom, the forepart hollows and
   arrives plumb; where the two cross on the plate is a check on both at once.
10. **Overlay the assembled draft on the corrected scan — at the first render, not before
    the commit.** `plate.py overlay` does the skeleton form (a ring on every predicted
    point); the whole outline is two commands, for any registered draft with a frame:

    ```sh
    npx vite-node scripts/dump-runs.ts <key> runs.json
    python3 scripts/curve-match.py docs/sources/<book>/<draft>/<image>-frame.json runs.json --crop overlay.png
    ```

    Green where the cut line sits on ink, red where it does not, and a per-piece list of
    the stretches that leave it. Say what it should show before opening it (the hem and a
    band top are edges the plate never draws; a line the frame's `note` says is engraved
    low will be red on purpose). The panel jacket's session hand-rolled this three times
    in a `/tmp/ov.ts` and looked at it once, after the tests. And commit the book's stated spans to the
    landmark file's `expects` **before** measuring — `plate.py measure` prints stated
    against drawn with the residuals alongside, which is the predict-then-measure rule
    (`docs/mistakes.md` §12c) as a mechanism.

    **Know what a mismatch proves before you act on one.** Tailor-confirmed: *"the
    illustrations may not be 100% scaled correctly."* So an English overlay is evidence
    for **directions**, for **which points a run passes through**, and for **ratios
    along one construction line** — and not for absolute distances. A point landing
    half an inch off the engraving is the plate talking; a run passing the wrong side
    of a point, or through one it should miss, is the draft talking. MTOC's F cost an
    open question by being read the first way; its ⅙ was caught by a ratio, which is
    the only currency a reduced plate keeps honest. `docs/reading-tailoring-drafts.md`
    §2. **Müller is the exception**: its figures are at an exact, stated 1:6 (verified
    — chart values measure true), so there a drawn span *is* evidence for a distance,
    and twice it has beaten the printed text. But check which cohort a figure belongs
    to — its block-chapter rasters have twice been stale artwork where the vector
    adaptation chapter and the arithmetic agreed against them.

    **And anchor the overlay on something the question does not depend on.** The one
    false correction of the Müller draft came from measuring against an overlay whose
    registration assumed the very reading being tested — circular self-validation,
    `docs/mistakes.md` §21.
11. **State the shape first, then read the curvature.** Before drawing any run, write
    down what it IS — a front edge below the break is one convex line, a belly tightening
    into one round that runs out onto the hem; a front scye is one fair curve with one
    maximum, near-straight at the shoulder point, running out at the underarm step — and
    what its comb should therefore show: signs, peaks, where it runs out. The tailor:
    *"do you not think about what shape you want to achieve?"* Pin only the two END
    directions of such a run; every named point between is a knot to fair through, never
    a tangent to pin (vertical at the front guide, level at the bottom): each pinned
    interior tangent was a curvature step of 0.5–0.9/in on three lounges. Then the comb,
    or the seam report's worst jump, checked AGAINST THE STATED PROFILE — a step where a
    ruled stretch meets a curve does not show on the comb at all. An inflection nobody
    asked for is a *fault* and gets fixed (a tangent left free, `docs/mistakes.md` §5);
    how deep a bow should be is a *judgement* and gets declared, not fixed.
12. **Declare every judgement call, then take it to the gate.** Each one is a
    `SeamFigure` on the module (`src/draft/figures.ts`): its first honest value, its
    range, `basis: 'read' | 'guessed'`, and a one-line `why`. Anything the reading left
    undetermined that has no figure to hang off goes in the module's `open` list. Spans
    the plate draws go in `drawn`. Then the pass is done:

    **A figure's `min` and `max` are not a matter of taste and are not to be probed by
    hand.** The shaper refuses to build a run whose constraints cannot be met, so each
    figure has a buildable window fixed by the construction around it, and one command
    prints it:

    ```sh
    npm run draft:table -- <key> --sweep   # where each figure builds, and where its value sits
    npm run draft:table -- <key>           # points, figures with their basis, drawn spans, open list
    npm run dev                            # sliders, plate underlaid, Inspect on the points
    ```

    Declare the window `--sweep` reports, not a wider one: a slider that throws at its
    end is worse than no slider. A narrow window is a finding worth keeping in the `why`
    — the lounge's back shoulder hollow builds only between 0.07in and 0.13in, which
    says the construction very nearly settles it.

    **Three things the suite will otherwise tell you one failed run at a time** (the
    panel jacket paid three round trips for them): declare each figure's `min`/`max` off
    `--sweep`'s window, not off taste — a gorge declared to 1.0 built only to 0.9; every
    figure key must be named in the module's `open` list or in its `why`
    (`test/draft/figures.test.ts`, "so nothing is tunable in silence"); and a catalog
    pair's `allow` is the measured difference, which `coatAnatomy.test.ts`'s failure
    prints and nothing else does — take it from there once, and again after any shape
    change, because the pairs move with the seams.

    Hand that over. **Do not sweep the figures' VALUES first** — the sweep is the
    tailor's, in front of the drawing, and doing it alone is the loop at the top of this
    file. The corrections that mattered most here were all things the code looked
    perfectly happy doing wrong.

## Joins: ask the assembly order first, then enumerate

The joins come from **how the garment is sewn**, not from the drawing —
`src/draft/joins.ts` has the argument, and for a new family the assembly order is the
first question to the tailor. The waistcoat's answer (two backs, two foreparts; backs
join at the centre back; back joins forepart at shoulder and side; the fronts do not
join, they **lap** and button) is what every one of its joins fell out of. Then, per
join:

- **which edges cross it**, and each must be continuous — including edges the trousers
  never had: the **scye crosses two joins** (shoulder and side seam) and has to be
  checked **joined, not flat** — flat it looked fine, joined its one real fault showed;
- **mirror joins may be crossed at both ends** — the waistcoat's centre back is crossed
  by the neck at 0 *and* the hem at 4, and both must meet it square. The hem was
  unpinned for a while because `flat` fixes curvature, not angle —
  `docs/mistakes.md` §5's pattern;
- **seam pairs sewn to each other get measured** (`edgeLength`), and the book may make
  them unequal *on purpose* — the forepart shoulder is ¼″ less than the back's by its
  own instruction, and the back is longer at the side seam because the seam is only
  sewn to the slit. Ask before "fixing" a mismatch; and be precise about **which
  stretch is the seam** — the run may continue past the seam's end (18→16 is sewn, 16→C
  is the opening);
- **an edge may sit on a body landmark and be net** — the centre back seam carries no
  turning, because 0 is the nape itself; the ease arithmetic is what settled it
  (2″ chest / 1″ waist net). Count what the totals pay for.

The sewing corners land on each other by construction (`JoinSide.inset`,
`docs/mistakes.md` §20), and `test/draft/allowances.test.ts` asserts the generic
invariants over every registered join — sewn-and-opened pieces on opposite sides,
corners coinciding. Those come free. The garment-specific figures (pairs, crossings,
ease) want their own suite; `test/draft/waistcoat.test.ts` is the model.

### The trouser case

| join | joins | crossed by |
| --- | --- | --- |
| inseam | topside to underside | the crotch line |
| side seam | topside to underside | the waistline |
| fly seam | topside to the **other leg's** topside | the waistline |
| seat seam | underside to the other leg's underside | the waistline |

The last two are **mirror joins** — a piece sewn to its own reflection. A direction is
carried onto its reflection only where it is **square to the seam**, so there is no
give to distribute: the crossing edge either meets the seam at a right angle or the
waistline has a corner in it. A vertical front edge under a level top edge gets that
for nothing; CPG Diagram 2's raised front is why its top edge is a
curve.

A mirror join can **stop short of the waist**: on a fishtail back the seam is sewn to
22 and the tails fork above it, so nothing crosses and the 56–68° reported there is
the fork.

Every join should come out **0.0°**. Not by blending a corner out, but by pinning both
edges to a shared direction so there is no corner to blend. The shared direction need
not be square, and need not even be *stated*: the English drafts cross their forks
square because their drawings do, but Müller's crosses off square, and pinning square
there forced an S into the underside. Its crossing is **derived** — the underside's run
into the fork ends `flat` with its bearing free, and whatever bearing the fair curve
arrives on becomes the direction both halves share (`muller/onePleatSeatSeam.ts`).

## Measures: a new garment is a new type

Give a new garment family its own measures interface (`waistcoatMeasures.ts` is the
model — a waistcoat and a trouser share *no* measure but the waist girth). Two traps
inside it:

- **A book may run two scales.** MTOC's coat-and-vest system uses Chest Scale (½ chest)
  and Working Scale (⅓ chest + 6) — **equal at the 36″ chest the book works**, so code
  using one scale agrees with every printed figure and is wrong at every other size.
  Print both scales' divergence at a second size, as the waistcoat table does; a worked
  example cannot tell them apart by construction.
- **Validation is a statement about which figures the draft is for.** There is
  deliberately no chest-must-exceed-waist check: MTOC's own corpulent chapter works a
  48″ chest against a 52″ waist. The trouser validator made that mistake once
  (`docs/mistakes.md` §10); do not make it again. `positiveMeasureProblems` in
  `measures.ts` is shared.

## The basis diagram is a glossary, not a key

MTOC's Diagram 9 defines the vocabulary — front of scye, depth of scye, across-back —
**on its own point numbers, which are not the draft's** (`docs/mistakes.md` §12e: the
waistcoat inserts a point and everything after it shifts by one). Carry a term by what
the draft *does* with a point, never by the numeral; and test a name by the distance it
implies — "across-chest from the front of scye" lands on a body from 13 and on the
entire half-chest from 12, which is how the misreading was caught.

Two more sentence-level traps, both §12b: **making-up and inlay instructions are not
drafting evidence** — "should be given when the garment is being made up", "only added
when cutting the pattern out of the cloth" — the tell is the tense; and **a matching
figure from the other book is not evidence** — reach for the arithmetic, not the
resemblance.

## The crotch curve: shape from the drawing, depth from the tailor

The one run every trouser book draws and none describes, and the repo's most-repeated
correction (a whole sweep of drafts stands 2–2¾in off the corner where the settled
figures are 1⅜–1½). The order that avoids it:

1. the traced run from step 2 is the shape — `plateTrace.ts` between the drafted
   points, not a clothoid fair. Where the construction already determines the run
   (both bearings pinned, a settled waypoint), it may carry the shape itself and
   the drawn curve becomes the check — CPG normal's fall is the precedent: its ⅜
   miss at 3 EMERGES from the bearings and the 1⅜ waypoint, asserted as a drawn
   span with a loose tolerance rather than forced through a knot, which is also
   what kept its curvature from snaking (four knots over-constrained the shaper);
2. `draft:table`'s CROTCH DIAGONAL section states the depth at the gate, and
   `scripts/diagonal-ink.py` measures the same diagonal on the PLATE — every ink
   crossing with a crop to say which is which seam. The standing rule (the tailor,
   2026-08-24) is that the plate's own drawn crossing is the depth target — **unless
   the book prints the depth** (a point on the diagonal, a stated hollow), in which
   case text wins as always;
3. the figure goes in as a bisector **waypoint** the run must pass through.

Where there is no plate to trace (LAB-style sources), seed the waypoint from the
settled siblings' range, `basis: 'guessed'`, and say so in the `why`.

**The leg seams (knee to fork) are drawn with the tailor's long curve sticks** —
`curveStick.ts#placeStick`, a portion of Long Curve 1 or 2 placed between the
drafted knee and fork. Choose shaper, interval and face against the plate's own ink
(CPG normal's `NORMAL_LEG_FIGURES` is the model); the realised scale near 1 is the
check. Never emit a placed portion as a polyline — the lap corner machinery needs
the shaper's own cubics, which `placeStick` returns. Four rulings from the first
shaper-drawn draft, all load-bearing:

- **"It should never bow inwards at the knee"** — a trade style rule that OUTRANKS
  the plate: CPG Diagram 1's own engraved seams leave the knee ~15° inside the
  continued below-knee rule, and the rule wins anyway. Lay the shaper knee-at-its-
  gentle-end, walked backward (`from > to`), so the hollow develops only above the
  knee — and hold the rule with a test on the built run (offset off the continued
  rule an inch above the knee), never on a tangent read from the first control
  point, which on an end-split cubic is noise.
- **A shaper that cannot satisfy both the knee rule and the drawn hollow is a
  finding, not a failure**: sweep exhaustively, and if nothing blends, the style
  rule wins and that seam keeps the plain smooth `inseamRun` — CPG normal's
  topside is the precedent (its fork stands inside its own continued rule, so the
  engraved hollow is unreachable without the forbidden kink). Say so in the open
  list.
- **Expect the sewn pair to pay at the fork.** A shaper-drawn underside arrives steeper
  than a plain topside; the crotch crossing squares to the topside, the underside's
  sewing corner mitres off it, and the allowances corner test needs a bounded
  entry in its `LAID_ON_THE_NOTCH` table with the reasoning — plus an open-list
  line asking whether the gap is the trade's ease or wants the shaper's last inch
  eased onto the shared fork bearing.
- **Verify the whole outline on the ink**: `dump-runs.ts` + `curve-match.py` lay
  every cut edge over the plate through its frame, green/red. Long red runs at
  band tops and hems are often edges the plate never draws — look before filing
  them as mismatches.
- **Never score a lay against the raw ink.** An English plate engraves its points
  off — First Course p. 13 draws 10, 12, 1 and 27 up to ¾in outboard of the text —
  and a portion pinned to the drafted points and scored against ink that starts
  elsewhere minimises its rms by reaching for it: that is how fc-plain-top's side
  seams ballooned a third of an inch (mistakes.md §58). Trace the drawn stretch
  (`trace-side-seam.py`), register it on its OWN two ends by a similarity onto the
  drafted points (`side-seam-sweep.ts` does this), print the straight chord's rms
  first, and draw a shaper only where it beats the chord. Commit the trace and the
  sweep's inputs beside the plate: a `read` figure needs an instrument someone else
  can pick up.

## Shapes the trousers never needed

- **A clothoid is the default for a long fair curve with two constraints** (the back
  scye: straight at the shoulder point, level at the underarm — curvature monotone by
  definition, nothing *can* inflect). A run the book puts **three** things on cannot be
  a clothoid; say so and use the spline (the front scye).
- **`fitThrough` is exempt from none of the checks a drawn curve gets**
  (`docs/mistakes.md` §6): a fitted curve with free tangents is where inflections
  breed. Sweep the free tangent before trusting one, and apply the extremum rule — a
  curve at its own extremum runs parallel to the axis it is the extremum of, which pins
  tangents the book never states (the centre-back waist, the hollow at W, the
  underarm).
- **"hollowing about N at P" puts P on a guide, not on the edge** — W and 21 both sit
  on drawn guide lines the scye passes ⅝″ and ½″ from. A point on a guide mistaken for
  a point on the edge is §3.

## Coats: the parts, the joins, and what draws each one

The trap on every coat drafted here was the
same: the book numbers its own points, so the draft gets built point by point and the
**garment** — the parts every coat has, whatever they are numbered — is never checked as a
whole. The SRJM jacket was drafted, framed, tested and committed with no lapel, because its
text's last front step is "square down front edge to hem" and the photograph, on file and
under the draft the whole time, drew one (`docs/mistakes.md` §56, §57). Before a coat is
called done, walk this list against it.

**What every coat has.** A back and a forepart; or a **sidebody** between them (LAB, SRJM,
Müller's side panel), so the side is two seams; or a **skirt** seamed on across the waist
(the morning coat). The **centre back**, a mirror join or drafted net. The **shoulder
seam**. The **armhole**, crossing two or three of those pieces and reading as one curve
once they are sewn — it goes round an arm, and the arm does not know where the seams are.
The **side seam(s)**. What suppresses the waist: an **under-arm dart** where there is no
sidebody, a **front dart** or waist darts, and the gap the side seams open below the
balance mark. The **front edge**, the **break line**, the **lapel** it folds back into, the
**gorge** above it and the **collar stand** the crease line runs up to. The **hem**, the
**pockets**, the **buttons**. Then the sleeve, drafted off that armhole and not off the body.

**A part the text never names is drafted from the plate if the plate draws it.** *"The
page does not say"* is not *"the plate does not draw"* — §50 (a crease line the page never
mentions, the cleanest line on the plate) and §56 (the lapel). A coat that truly lacks a
part carries **the book's own sentence for it** in `coatCatalog.ts`'s row — Müller's basic
jacket has no lapel because pp. 80–90 stop at the body and the fronts arrive with the two
variations — and that row is the only way `test/draft/coatAnatomy.test.ts` lets a coat off.
An absence in the text is not that sentence, and adding a key to an exception list to make
a generic test pass is §57.

**The coat join table**, the way the trouser one is given above:

| join | joins | crossed by |
| --- | --- | --- |
| shoulder seam | back to forepart | the **armhole** at the shoulder point; the neck at the other end |
| side seam | back to forepart, or back to sidebody | the **armhole** at the underarm, or the step there; the hem |
| side panel seam | sidebody to forepart | the **armhole** a third time; the hem |
| centre back seam | back to its own reflection — a **mirror join**, or not a seam at all | the back neck, and the hem |
| waist seam | skirt to the body, on a body-coat | the cut-away front edge |

The armhole is checked **joined, not flat** — flat it looked fine, joined its one real
fault showed — and `…Joins.ts`'s `breakAcross` at each crossing is the number. Every sewn
pair gets `edgeLength`'d. **The shoulder pair is never equal** — the tailor: *"shoulder
seams must have ease. back shoulder seam needs to be longer"* — and the amount is the
book's: ¼in on the lounge (*"25 from 24 is the same as from 8 to 16, less ¼″"*), ⅝in on
SRJM, *"minus 0.5 cm to 1 cm"* on Müller. Other pairs the book may make unequal **on purpose**: the lounge's
back longer at the side seam by the ⅜in *"eased-in to the forepart"*. Those are the known ones; a pair that differs
with no sentence behind it is an **open** row in the catalog and a question for the tailor
(§29: *"they should have the same length"* — and an unequal pair is invisible to every
other check).

**What draws each shape.** Reach for the instrument the part has, not a clothoid with hand
tangents:

- **the armhole**: portions of the tailor's shaper, `armholeRuler.ts#placeRulerPortion`,
  laid between two drafted points as a `{ kind: 'placed' }` stretch — *"all jacket
  armscyes should be drawn using portions of the curve of the shaper."* The interval is
  the figure (a `SeamFigure` per end, in inches along the shaper); the realised `scale` is
  the check — one garment, one shaper, one size, 0.82 on the morning coat, which is drawn
  this way. The shaper holds **one curvature sign** end to end and so must every armhole
  edge (`reading-tailoring-drafts.md` §6.14; the suite asserts it). Two things the shaper
  does not settle: it **does not reach the shoulder points** (it turns 206.8°, an armhole
  wants more; laying its end at LAB's 13 grew the shoulder corner from 26° to 38°, so that
  draft keeps its clothoids until the tailor has placed the shaper), and **every front scye
  bends tighter than the shaper at the underarm** — the tailor's answer, a circle there with
  shaper either side, is `arcAfterPortion` and is not yet drawn with. Until the tailor has
  placed it, **one `fairThrough` run through the book's own points with only its two end
  directions pinned** — MTOC's lounge and the variations off its table, First Course's
  lounge and the West End lounge are drawn so — plus a
  bow knot ½in off the shoulder-point→front-guide chord where the book prints none (all
  three sources draw it) and one knot inside the bottom-front round. The front guide point
  is NOT the frontmost point (the ink is frontmost ¾–1in above it) and the bottom is a
  flat, so neither gets a tangent. Never a spline through everything (§6).
- **the lapel**: `lapel.ts` says what one is; `mtoc/loungeJacketSeams.ts#lapelEdgeStretches`
  draws the edge with the shared belly rule; the draft answers `DraftModule.lapel` and
  `lapelMeasures` puts its six numbers on one table. `NOTCH_FROM_LAPEL_EDGE` is
  single-breasted only; a D.B. notch is the corner the plate draws.
- **the gorge**: *"a similar oval shape every time in this position, because it is meant to
  be wrapping around a neck"* — `lab/loungeJacketSeams.ts#gorge` is that quarter-oval with
  no figure; the other coats still draw their own, and sharing it is a ROADMAP item.
- **the side seams, sidebody seams and panel seams, and the hem they meet**: no shape
  rule — the tailor: the side seam is not straight anywhere below the waist, and *"it is
  very rare for a shape to have a sharp corner"*. Its shape is the draft's reading of its
  own plate — read stretch by stretch, each registered on its own drawn ends (the bullet
  above) — and step 9's gate is what stops it being ruled. What is shared is §6 (the two
  edges of one seam are one shape) and §29 (the pair closes).
- **the front edge below the break, the cut-away**: `plateTrace` where the book draws and
  does not describe; a clothoid cannot make the ~90° turn into the hem (§55).
- **pockets** `pockets.ts`; **buttons** each draft's own `frontButtons` (e.g. `mtoc/loungeJacket.ts#frontButtons`); **the under-arm dart** hangs from
  the scye's bottom to the pocket mouth (§55).

**Read before writing a coat, in one batch, one file per call** — a multi-file `cat`
over the harness's output cap is spilled to a tool-results file and costs a re-read
each (four of them last time). The nearest family's six files in full (`lab/` for a
sidebody or panel coat, `mtoc/loungeJacket*` for an under-arm-dart one). Then the
answers the second round of grepping went back for: `joins.ts` (`JoinName` — a new seam
is a new name there, with its sentence), `seams.ts` and `geom/shaper.ts` (the
`ShapeConstraint` kinds), `figures.ts`, `pockets.ts`, `lapel.ts` with
`mtoc/loungeJacketSeams.ts#lapelEdgeStretches`, `mtoc/loungeJacket.ts#frontButtons`, `annotations.ts`,
`coatCatalog.ts#ENTRIES` beside `test/draft/coatAnatomy.test.ts`, `modules.ts`,
`scripts/dumpPoints.ts`, `scripts/smoke.mjs`.

**Files a coat needs**: the six of the waistcoat's layout — `<book>/<garment>.ts` (the
point table), `…Seams.ts`, `…Pieces.ts`, `…Joins.ts`, `…Annotations.ts`, `…Module.ts` —
and **one row in `src/draft/coatCatalog.ts#ENTRIES`**: the armhole's edges, the sewn pairs
with their allowances and the sentence for each, the corner at each armhole crossing as
the draft reports it, and what kind of lapel it cuts. That row is the one nothing will
remind you about, exactly as `trouserCatalog.ts`'s is for a trouser: `registry`-derived
tests fail by name without it, and `npm run draft:anatomy`'s coat tables and its list of
what is open are read off it.

## Files a draft needs

For a trouser:

| file | what is in it |
| --- | --- |
| `<book>/<draft>Trousers.ts` | the point table — the real work |
| `<book>/<draft>TrouserPieces.ts` | which runs are straight, the ring order, and the five-entry join spec |
| `<book>/<draft>SeatSeam.ts` | the run through the fork, in points |
| `<book>/<draft>TrouserAnnotations.ts` | labelled points and guide lines |
| `<book>/<draft>TrousersModule.ts` | the four join landmarks, and any hint override |
| `src/draft/trouserCatalog.ts` | **one row in `ENTRIES`** — the draft's key, build function, join accessors, family, band, and its `corner` (the crotch corner + the two points whose bisector is the measuring diagonal, in the draft's own lettering) |

That last row is the one nothing will remind you about. Everything else is a new file
and a new registration, so leaving it out breaks a build or an import; `ENTRIES` is a
hand-kept list, and a draft missing from it compiles, passes `npm test`, and is simply
never measured against the figure — silent non-coverage of exactly the check that found
the two seat-seam hollows (`docs/mistakes.md` §25). The `corner` is what makes
`crotchDiagonals` — the trade's depth check, *"diagonally from 5 it should be 1 3/8"* —
reach the new draft: `draft:table` and `draft:anatomy` both print it, and the tailor
sets the target per draft. Expect the fly around 1⅜–1½in and the seat questioned
anywhere above ~1½ on a close-fitting draft; build the answer in as a **waypoint** on
the corner's bisector (`mtoc/westEndSeatSeam.ts` is the pattern), never as a hump
slider, whose whole range moves the depth a sixth of an inch.

The pieces file does **not** transcribe the ten join accessors — declare the five
things the diagram actually decides (top edge, waist edge, forks, side seams, seat-seam
builder) and `trouserPieces.ts#trouserJoinGeometry` derives the rest. Re-deriving them
per draft is how one draft came to read a tangent at the wrong end of a hip curve.

**A Müller draft needs only the first and a config.** The four Müller chapters
redraw one block, so pieces, annotations, seat seam and module are the shared
`muller/block.ts` + `muller/blockPieces.ts`, and a draft is its point table plus
one `<draft>TrouserPieces.ts` holding a `mullerBlockAssembly` config — the dart
intakes, the annotation extras, a `topEdge` override only if the diagram cuts
into the front waist edge (the dart draft's mouth), and the naming. The table's
shared constructions (`resolveCbTop`, `resolveDartTip`, the transfer chords)
come from `block.ts` with the chapter's figures passed in; the `book:`/
`reading:` records stay the chapter's own, verbatim, always.

**A new garment family maps that layout loosely**: point table, seams, pieces, joins,
annotations, module — the waistcoat's six files are the shape of it. A module with the
garment's own measures type plugs straight into `registry.ts` / `modules.ts` — nothing
shared has to move; that is what the genericity is for.

Keyed `<book>-<draft>-<garment>`, because **both English books have a draft they call
"normal trousers"** and they are different constructions.

Then register it in `src/draft/modules.ts`, wire it into `scripts/dumpPoints.ts` for the
plate tools, and extend `scripts/smoke.mjs`.

**No `scripts/draft-table-<draft>.ts`.** `npm run draft:table -- <key>` prints any
registered draft off the registry alone — points, figures, drawn spans, joins, open list.
Write one of the bespoke scripts only where a draft has arithmetic of its own to show,
the way the lounge's closes its waist. The ones in `scripts/draft-table-*.ts` are what
happened when every draft wrote one anyway.

Two conventions that hold across every draft:

- **A net draft passes its allowance explicitly**: `trouserJoins(specs, 0)` and rings
  built with allowance 0 — the machinery is the same, the seam allowance is the
  book's choice, not the code's.
- **A pleat is marked with `FoldSpec`'s `pleat` kind** (`src/draft/annotations.ts`):
  the mouth's two point ids and a depth in, and the project's notation comes out —
  the beginning, the end, the halfway **fold line**, and two chevrons. That is
  Müller's drawn convention, adopted per the tailor for every draft's pleats; the
  widths and depths stay each book's own.

## Verify

```sh
npm run typecheck
npm test                       # generic suites cover every draft — a new one should pass
                               # them with nothing new said
npm run draft:table -- <key>   # points, figures, drawn spans, joins, what is still open
npm run draft:table -- <key> --sweep   # every figure's buildable window
npm run dev                    # tick Plate then Overlay: the engraving under the draft,
                               # a slider per figure. If the Overlay box is missing, the
                               # frame file is missing — see step 2

# smoke needs a server, and `npm run dev &` will silently attach to one from a
# DIFFERENT checkout if port 5173 is taken — testing code you are not editing.
npx vite --port 5199 &
curl -s localhost:5199/src/draft/modules.ts | grep <your-new-module>   # prove it is yours
BASE_URL=http://localhost:5199/ npm run smoke
```

For a trouser, `test/draft/inseams.test.ts` and `test/draft/waistline.test.ts` are
`describe.each` over the drafts, and **registering the draft turns them red until its
rows are written** — each fixture asserts its rows against the registry by key, so a
draft cannot pass by being absent. Write the rows and they should pass with **nothing
new said**; if not, that is the finding. The outline sweep
(`test/draft/outlines.test.ts` — no self-crossing, positive area, clockwise winding)
comes free with registration for every garment.

## What to expect to get wrong

Mistakes repeat by kind, and the kind follows the kind of draft being done
(`docs/mistakes.md` is the full catalog, grouped the same way).

**A variation of an implemented draft.** The base drafts' three mistakes — a direction
taken as axis-aligned when it was along a named line; a tangent left free at a join
that needed pinning; a figure from a range silently fixed without recording it as a
choice — are mostly avoided by copying the nearest draft. What replaces them is
**variation-specific**: a point read as having moved because a nearby edge moved, when
it belonged to the other piece entirely; and a derived quantity taken from the wrong
table (§10). Both come of the base draft being right, which makes it tempting to look
for consequences of the change rather than to re-read.

**The first draft from a new book or system.** A "correction" that validates itself
through the assumption it is correcting (§21), and a drawn figure trusted over the
book's own arithmetic when two cohorts of figures disagree. On a new system, find out
which of its figures are evidence for what *before* measuring against them — that is
what `docs/sources/muller/README.md` records for Müller. The second draft from that
book mostly had to sort carried values into three kinds, and the sorting was the work:
a stated range the base draft closed can be **drawn differently in the variation's own
artwork** (re-measure every carried drawn-value on the variation's own figures, or
mark it CARRIED-unverified); **stale-cohort artwork repeats across chapters** (the
text still wins on those); and an **unstated figure may close from the draft's own
arithmetic** before any borrowing. When sibling drafts differ only in constants, an
identically-worded construction can be **shared over an id-subset type rather than
copied** — `muller/onePleatSeatSeam.ts#MullerSeatSeamPoints`, reached through
`muller/blockPieces.ts`, is the pattern.

**The first draft of a new garment family.** The waistcoat's list, each with the
mistakes-catalog section that holds the argument: read the basis diagram's numeral
onto the draft's own point (§12e); trusted a shared transform fitted to the old family,
and re-derived a crossing by hand angle arithmetic (§19); slid the lap square to the
seam and lost the sewing corner (§20 — fixed generically, but the lesson is *the bug
hid behind the thing that was right*); fitted the armhole with `fitThrough` and got a
curvature reversal at the shoulder point (§6); used a making-up sentence as drafting
evidence (§12b); and twice mistook the instrument for the seam — a 178° "corner" that
was the measuring, not the seam. **When a figure is absurd, suspect the measuring
before the measured.**

Two rules that keep earning their keep, whatever the draft:

- **Take the tangent from the curve, not the chord — and at the end you mean.** Every
  mismeasured corner in this repo was one of those two, and both make a corner look
  *smaller* than it is (§1).
- **Before fitting a run through a point, ask whether the book puts it on the edge or
  uses it to place something else.** "Join C to O **to locate 7**" is placing 7. It is
  not drawing C (§3).
