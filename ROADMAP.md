# Roadmap

Known gaps and wanted features. Most of them need the tailor, and each entry says so
where it does.

## MTOC's sleeve: cuff buttons and vent

Deferred with the tailor on 2026-08-18.

The MTOC coats carry their front buttons (the overcoat none, as its engraving draws
none), all 32 ligne, set in `mtoc/loungeJacket.ts#BUTTON_DIAMETER`. The sleeve has none.

Diagram 24 cannot settle it. Its three sections draw the head, the two halves and the
inlay. The cuff end at 10-18-12 is plain: no vent line, no button marks, no tick. The
chapter gives only the count, and leaves that to taste:

- *"The cuffs carry one, three or four buttons, according to taste"* (p. 98)
- *"cuffs have three or four buttons"* (p. 113)

Settled already: a cuff button is 24 ligne (15 mm, 0.591in), against 32L on the front.

For comparison only, not as a source: Müller's sleeve dimensions all of it. A 9 cm vent,
the lowest button 3.5 cm up the hindarm seam, buttons 1.5 cm apart and 1.2 cm in from
the seam (`muller/twoPieceSleeve.ts`).

Ask the tailor for the count, the vent length and the spacing. The module's `open` list
carries the same note.

## The waistcoat's armhole

The scye is drawn and its three joins are wired; all cross smoothly. The two halves
were built differently on purpose. Read this section before touching either. The
instrument for all of it is `npm run scye:viewer`: plate under the curves, sliders for
the parameters, the tailor's shaper loose on the table.

### Front half: settled (2026-08-02)

Two clothoids blended at 20. The first carries the join tangent at 18 and the stated
½in hollow off the 18-20 guide, and the tangent at 20 is read off it. The second runs
level into 24.

One departure from the text, on the tailor's word and recorded in point 13's reading:
the run passes ⅛in inside 13, where the book says "passes through 20 and 13".

### Back half: drafted, waiting for a re-read

As drafted: nearly straight from 11 to a ⅝in hollow at W (dead straight leaving 11,
hollowest in line with W), then one clothoid into 24 arriving level.

The plate disagrees below W. The engraved run is shallower everywhere: about 0.50in off
the 9-10 line at W, 0.28in at 6½in down, crossing the line at about 7.4in down. The
draft crosses at 8.0in.

Agreed with the tailor so far:

- 11 to W is a 9⁄16in hollow with a -94° tangent at it. This drops the reading of the
  hollow as an extremum.
- W to 24 is *"a separate shape blended in"*, not the tail of one clothoid. The viewer
  parametrises it by where it crosses the 9-10 line and the tangent there. About 7.4in
  and about -60° looked close. Not settled.

Left as it is on purpose: *"not perfect but it's a great start."* Measurements are in
`docs/sources/shapers/armhole/README.md`.

### Things to know before changing it

**Check it joined, not flat.** `waistcoatJoinSet(p, edges).shoulderSeam` laid open shows
the armhole as one run, 24 to 11=18 to 24′. That is the form the tailor judges it in,
and where its one real fault showed. Flat, it looked fine.

**The shaper is placed, not fitted.** The tailor, on how the ruler is used: *"placed to
the fixed points, eg 11, 24, and moved around and rotated until the shape we are looking
for can be drawn"*. So the viewer gives slide, swing, flip and ghost handles.
Least-squares fits of labelled stretches are the wrong model.

**First Course has an opinion on the back half.** Read it before committing 9⁄16. First
Course pp. 47-49 is the same garment from the same house, drafted at
`src/draft/firstCourse/`. The only quantity the two books state comparably is the back
scye's bow off its own chord:

| | bow |
| --- | --- |
| First Course | 1.96in |
| this draft, at ⅝in | 1.88in |

Two houses within a twelfth of an inch. First Course's stated hollow, *"about 1¼in.
behind the line 7-8"*, against MTOC's ¾in looks like a vote for a smaller figure here.
It is not. That book's shoulder point sits ⅔in behind its own across-back vertical, and
MTOC's sits straight above. Shrinking this hollow further moves the two armholes apart.
`test/draft/fcWaistcoat.test.ts` computes both, so the test will notice.

**Figures carrying the shape:**

- `BACK_SCYE_HOLLOW`: ⅝in in code. 9⁄16 agreed but not committed. The constant's
  comment sets out the whole case.
- `FRONT_SCYE_HOLLOW`: ½in. Determines the front blend.
- `HOLLOW_21_ALONG`: 0.5. The plate measures 0.52. Moving it further down the guide was
  offered, tested, and was worse.
- The tangents at 11 and 18 are outputs, tied together through the shoulder join.

### Open on the waistcoat

- **The back shoulder is hollowed 0.175in and the forepart is drawn dead straight.**
  Past the join's 2in alignment the two fan apart to about a third of an inch at the
  neck. Two seams sewn to each other should be the same shape. The book says *"shape
  front shoulder-seam, as shown"*: shape, not draw. The plate trace refused that seam.
  Straight was inferred from C being collinear with 18 and 16, which only fixes where C
  is.

- **The front edge is the one run still built with wholly free tangents**
  (`waistcoatSeams.ts#frontEdge`, `fitThrough`, no constraints). It inflects twice. One
  reversal is arguably the book's own out-then-in geometry at the point ¾in beyond
  centre. The second is unexamined. Per mistakes.md §6's waistcoat entry, a fitted curve
  is exempt from none of the checks a drawn one gets. The repo's extremum rule would pin
  the tangent vertical where the edge stands furthest beyond the centre line. Wants the
  §4b sweep-the-free-tangent test before any pinning.

## Trousers

- **G2 handovers exist (`shapeBetween`'s `curvature` constraint) and among the
  trousers only First Course's plus-fours uses them.** Every other English trouser meets its ruled-to-faired
  handovers with a curvature step of about 0.2 to 0.3 per inch, which the comb shows.
  Revisit draft by draft, following the chain pattern in
  `firstCourse/plusFoursSeatSeam.ts`. Each one is a shape change to a settled seam, so do
  it with the tailor at the compare view, not in bulk.

- **Plus-fours leg is drawn ruled, then rounded off at the corner.** The code draws the
  one fair curve its constraints determine. The difference reaches 0.84in near the hem.
  Closing it needs a figure the book does not give, so it needs the tailor. See
  `docs/reading-tailoring-drafts.md` §8.

- **Model the underside as derived from the topside.** Müller's back is drafted on a
  traced copy of the front: extend the horizontals, add 2cm parallel below the knee,
  transfer the seam lengths. Per the tailor this is not a German peculiarity. The
  English system works the same way: the topside is drafted, cut out, and used as a
  shaper to draw the underside's long seams on a second sheet. That is what guarantees
  the seams join. MTOC's sweep-around-the-cut-out-topside is the same method on the
  page. Worth checking whether deriving the underside from the topside piece, instead of
  re-resolving it from construction lines, makes the existing trouser drafts simpler.
  Inseam and side-seam length transfers and parallel additions would come free, and the
  join checks would be true by construction rather than verified afterwards.

## Coats

- **One front-neck shaper for every coat that has a lapel.** The tailor, on LAB's:
  *"we are looking for a similar oval shape every time in this position, because it is
  meant to be wrapping around a neck."* `lab/loungeJacketSeams.ts#gorge` draws it as a
  quarter-oval with both tangents taken off the draft, along the gorge line where the
  break crosses it and plumb up the neck point's own vertical, and needs no figure for
  it. Every other coat still draws its own neck its own way, some with a tuned hollow. If
  the shape is one shape it belongs in a shared file, the way `seatRuler.ts` holds the
  one seat shaper for the trousers, placed by hand rather than fitted (see
  `docs/mistakes.md`, the scye). Each move is a shape change to a settled seam: with the
  tailor, draft by draft, not in bulk.

- **Draw every jacket armscye with portions of the tailor's shaper.** The tailor's rule:
  *"all jacket armscyes should be drawn using portions of the curve of the shaper."*
  `src/draft/armholeRuler.ts` is the shaper as an arc-length ruler, and
  `placeRulerPortion` hands back the shaper's own cubics for a `placed` stretch. The
  morning coat's back and sidebody scyes are drawn with it: 0.016in and 0.003in off the
  engraved lines, both portions at one scale of 0.82, the cut at each end a `read` figure
  on a slider; the armhole turns 4.2° at the blade seam. The rest is the tailor's to place, draft by draft, in front of the
  drawing. `npm run armhole:ruler` prints the portions and residuals.
  - **LAB's back and sidebody scyes** were tried at the report's portions (7.30 to 1.80
    and 8.80 to 3.55, scale 0.93) and reverted. The side seam and side panel corners
    halved (10.9° to 6.8°, 12.2° to 6.1°), but the shoulder corner grew from 25.6° to
    38.4°, because the shaper's end laid at 13 bends where the drafted run leaves the
    shoulder point straight. The shaper does not reach the shoulder points (it turns
    206.8°). Where to cut its top end, and what finishes the last inch to 13, is the
    question.
  - **Müller's back and side panel scyes** (0.065in and 0.119in off, scale 1.13) and the
    **lounge's 13 to 17** are untried. The lounge's 16 to 13 is a book-ruled line, so
    the portion has to be matched to the curved stretch alone.
  - **The front scyes bend tighter than the shaper can**, at the underarm. MTOC's lounge
    peaks at 0.564 per inch against the shaper's 0.527 at that scale; First Course's at
    0.816 against 0.545. The tailor's own answer, *"can you draw a circle there and then
    continue with the shaper?"*, is `arcAfterPortion`. Cut at the edge's own tightest
    point, shaper + arc + shaper lies 0.021 and 0.024in off on the lounge, 0.063 and
    0.003in on First Course. The other coats' front scyes are not re-measured since
    they were redrawn. Whether that is the right kind of answer is on §8's list. Nothing
    draws with it yet.
  - Still wanted: the label boundaries off the tailor's PDF (which portion each piece's
    edge is meant to be), and whether the scale is one per garment or scales with the
    chest.

- **What the coat catalog leaves open.** The last table of `npm run draft:anatomy` lists
  every seam-pair allowance, armhole corner and reverse bend in `src/draft/coatCatalog.ts`
  that has no sentence from the book behind it. Among them: the morning coat's sidebody
  rear is 1.53in longer than the blade seam it is sewn to, and its 165° "corner" at the
  sidebody seam is measured across a ½in gap (suspect the instrument, mistakes.md §19);
  the hacking's and SRJM's armhole edges bend back for their first stretch off a seam.
  Each is frozen at its measured value so that a change shows. Each wants the tailor.
- **SRJM's hip finishes smaller than the body.** On 36 / 32 / 38½ (`npm run
  draft:anatomy`, or `scripts/tldraw-shapes.ts … --body 36,32,38.5`) the finished hip is
  38.2 on a 38½ seat; on its own example, 41.2 on a 41 hip. The handout's hip check
  adjusts to *"½ Hip measurement 20 ½"*, half of 41 with none of the stated *"Full Hip
  ease 2"*, and the ⅜in seams come off on top. Either the check means the ease to be
  added, or the seat line's widths are read wrong. The tailor: investigate soon.

## Size range

`test/draft/sizeRange.test.ts` drafts every chest- or seat-anchored draft at each column
of its size chart (MTOC p. 33, or Müller p. 11 for cm), the rest of the row filled in as
the Viewer's suggestion fills it. Where a construction cannot be met the draft throws,
which is right; the Viewer now says so in the status line, where it used to leave the
last pattern on screen unannounced. These sizes do not draft. Grading (`docs/sources/mtoc-1919/`) moves points and keeps each seam's shape; these curves instead re-solve a fixed bearing and hollow, which stop agreeing once the points move:

| draft | does not draft | the stretch that refuses |
| --- | --- | --- |
| `mtoc-single-breasted-waistcoat` | 30–32, 50 | the back scye through W; to 28 |
| `mtoc-db-overcoat` | 30–32 | to BS |
| `mtoc-plus-fours-trousers` | seat 46–50 | to 28, to 13 |
| `first-course-plus-fours-trousers` | seat 50 | to E |
| `first-course-single-breasted-waistcoat` | 30–34, 42–50 | the front edge swing from B |
| `vincent-single-breasted-waistcoat` | 30–32 | the front edge |
| `srjm-sleeve` | 48–50 | to 8 |

Drafted at every size since: the Müller jacket block, both fronts and the sleeve, the back
armhole's bearing at the shoulder point now a multiple of its own chord (2.83, the plate's
9.2° at 100 cm) rather than a fixed angle; the LAB lounge and both its sleeves, the
underarm drawn as one bow between its pinned directions (a quarter ellipse 21 → 39, a
cubic S → 39), 0.03 and 0.05in from the old runs at the book's 36; the MTOC West End
lounge, its hip's bearing at 22 a multiple of its chord (1.70, the plate's 11° at 36) and
its back neck's sag 0.22in, the most the neck draws at 42 and up, against 0.23.

Each is a curve whose tangent and depth were settled at the example's proportions and
are not met at others: a shape question per draft, with the tailor, not a change of
constraint to make the test pass. The table in the test is frozen so that a fix, or a
new failure, shows.

Not swept: drafts with no chest or seat field (Vincent's lounge and sleeve, T&C's
reefer, MTOC II's ladies' coats), and the corpulent, which refuses chart suggestions.
Off its domain the corpulent shows why: below 1½in of disproportion "9 from 8 equals
¼in. less than 1 to C" puts 9 on the far side of 8, and the topside's waist edge doubles
back on itself, 0.08in at seat 33. Whether `validate` should refuse below 1½in is the
tailor's.

## One measure at a time

`test/draft/measureRange.test.ts` drafts every draft at its book example with one measure
moved 5% and 10% either way, the customer who differs from the chart in one place; the
size sweep above moves every measure together and skips the direct-measure drafts. Of
1376 cases 59 cannot be drafted, in these drafts:

| draft | cases that throw |
| --- | --- |
| `vincent-sleeve` | almost any single measure: breast, waist, scye depth, x-back, front shoulder, over-shoulder, x-chest (19) |
| `vincent-lounge-jacket` | scye depth up, front shoulder up, over-shoulder, x-chest down (8) |
| `first-course-single-breasted-waistcoat` | chest, across back, opening (7) |
| `vincent-single-breasted-waistcoat` | waist down, opening, front shoulder up (4) |
| `tc-db-reefer-jacket`, `tc-db-reefer-sleeve` | breast down 10%, up 5% or 10% |
| `mtoc2-sb-panel-jacket`, `mtoc2-panel-jacket-sleeve` | half back |
| `srjm-jacket`, `srjm-sleeve` | scye depth down |
| `mtoc-plain-top-trousers` | side seam down 10%, leg up 10% |
| `mtoc-single-breasted-waistcoat` | chest up 10%, waist down 10% |
| `mtoc-db-overcoat` | chest down 10% |

The drafts fixed for the size range (Müller, LAB, West End) draft every case.

## Everyday work

What working cutters ask each other about most, read off the titles of the Cutter and
Tailor forum's trouser, coat and technical boards (Wayback, `showforum=4`, `18`, `25`),
against what the code does. Altering a held pattern is built (the Viewer's Hold), and so
is a customer's measure sheet saved and opened as a file.

- **Figure variations.** The commonest single subject: erect and stooping, square and
  sloping shoulders, prominent chest with hollow back, dropped shoulder, curvature of the
  spine, bow legs and knock knees, the corpulent (*"Bow-Legged and Knock Kneed"*,
  *"Prominent Chest, Hollow Back and Erect Stance"*, *"Adjusting for the Dropped
  Shoulder"*, *"Treating Curvatuve of Spine in Coat Making"*). Only the CPG corpulent
  trousers, in each edition, draft one. MTOC Vol. I's theory chapters give the books' own
  readings, and Ch. XIV (pp. 204–206, Diagram 48) alters the block for the shoulders, the stooping, the erect and the stocky:
  [transcribed](docs/sources/mtoc/variations/README.md), its questions open.
- **Fitting faults to pattern changes.** *"How Would You Fix This?"* (topic 1155) runs
  Rundschau's *Wir ändern* series: a photographed fault, then its cause and the
  alteration (gaping waistcoat fronts: the back balance too short, the depth of scye
  measured short). With figure variations in the measures, a fault becomes a measure
  change and Hold lists the moves.
- **Grading.** *"Pattern Grading"*, *"The American Gentleman Pattern Grader (1948)"*, and
  Sytner's two grading chapters in the 1919 MTOC Vol. II (`docs/tooling-wanted.md` §3).
  The size-range sweep (above) is the first check any grading would need.
- **Cloth and lay.** *"Drafting Trouser Patterns Directly onto the Cloth"*, *"Lays or
  Economy in Cutting"* (1919 MTOC Vol. II, Ch. V). A lay needs each piece's grain, which
  only the Müller jacket chapter marks; where an English draft's grain runs is a reading
  for the tailor before any lay is drawn.

## Viewer

- Add balance marks at knee, hip and waist on the English trousers; `notches` in
  `annotations.ts` draws them.
- Join mode shows both topside and underside, which is busy. Show only the selected
  piece.
