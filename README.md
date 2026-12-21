# vector-editor-toy

Parametric pattern drafter — proof of concept for a tailoring CAD application.

Enter measurements; the app drafts pattern pieces by the rules of a tailoring system: a
few measures off the body, the rest derived from a *scale* — half the seat for trousers,
half the chest above the waist. Construction lines and every numbered point from the
book can be shown over the pattern.

It drafts trousers, breeches and plus-fours, waistcoats, coats (lounges and their
variations, a body-coat, an overcoat, a ladies' panel jacket) and sleeves, from English
tailoring books and the trade weekly, two living English schools' course notes, and one
German system.
`npm run draft:table -- --list` names every draft; CLAUDE.md has the table of sources and
the layout; `docs/sources/` has each source and what it supplies.

The [17th-edition Pocket CPG](src/draft/cpg/README.md) has 56 entries in Drafts
and Drape. Filter by `cpg-` for that edition. Entries marked **working draft** need a
review of shaping and seams before cutting.

## Running it

```sh
npm install
npm run dev        # http://localhost:5173
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server with hot reload, serving the pages below |
| `npm run build` | Typecheck, then production build to `dist/` |
| `npm run build:drape` | Precompute the default cuts and starting positions and build the standalone static site in `dist/drape/`. |
| `node_modules/.bin/vite-node scripts/drape-menu.ts` | Refresh the Drape menu after changing its drafts, names, book titles or order. This lets the viewer skip loading the full draft registry. |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Unit tests (geometry, model, view maths, tools, drafting) |
| `npm run draft:table -- <key>` | Print any registered draft's interpretation table (see below). `--list` names the keys; `--grep "<phrase>"` searches every book's instructions |
| `npm run draft:anatomy` | Every trouser draft's finished girths, crotch seam and rise, against Müller's stated ease figures; the coats off `coatCatalog.ts` |
| `npm run render:pieces -- <key> [out.svg]` | Any draft's pieces, marks and labelled points as one SVG, no dev server. `--view x,y,w,h` crops, `--png` rasterises |
| `npm run print:pieces -- <key> [out.pdf]` | The draft full size as a PDF: cover with a 2in and 5cm test square and a tile map, then overlapping A4 tiles. `--paper letter\|a0\|sheet`, `--m chest=40,...` |
| `npm run smoke` | End-to-end browser test — **requires `npm run dev` running** |

To publish Drape, run `npm install` and `npm run build:drape`, then deploy the
contents of `dist/drape/` to a static host, including GitHub Pages. The site has
an `index.html` and uses relative asset paths, so it can live under a repository
subpath. Serve it over HTTP rather than opening the file directly. Hosts that
honour `_headers` can enable cross-origin isolation for the parallel solver;
GitHub Pages does not apply that file, so Drape uses its non-isolated fallback.
The included GitHub Actions workflow builds and deploys Drape on pushes to
`main`. In the repository's **Settings → Pages**, select **GitHub Actions** as
the source; the workflow can also be run manually from the Actions tab.

## Development diary

[Write an entry](diary/README.md) in Markdown with local screenshots or photos.
Preview it at `/diary/` with the dev server running. Both builds include the
diary. Run `node scripts/smoke-diary.mjs` to test it with temporary entries in
Playwright Chromium.

## Reviewing fittings in Drape

In **Garments**, each pattern starts as **Draft**. Choose **Mark reviewed** to
record your review, or **Return to draft** to clear it. Each fitting has its
own status, shared across outfits and tabs on the same browser and origin.
Simulation progress and changes of fabric do not change it.

The menu includes unfinished fittings. These use the same temporary sewing
plans as the audit photos. Some have no sleeves or use borrowed collars.
The Müller basic jacket has check alignment issues.
The Vincent lounge, SRJM jacket and panel jacket have gaps in the mesh.
The Vincent vest stretches at startup, and the Vincent lounge
starts with less than 2 mm between some panels.

## Custom figures in Drape

Open **Custom figure** in `drape.html`. Enter bare body measurements in inches or
centimetres, choose **Apply figure**, then **Run**. Applying a figure restarts the
outfit with the current pattern and fabric. **Figure only** hides the cloth for
inspection. **Landmarks and tapes** draws the measurements. **Standard** restores
the draft's usual mannequin. Named figures are saved only in this browser and
site's local storage. Load a saved figure after reloading the page.

- Chest defaults to 36 inches. Blank measurements use the Revised Table at the
  selected chest (30–50 inches), with a proportional estimate for thigh girth.
  Stature scales missing lengths. Explicit lengths take precedence. Both leg
  lengths end one inch above the floor.
- Half back and half chest run from the midline over the blade or chest to the
  cut armhole at half scye depth. Front and over shoulder lengths guide balance
  by their differences from the chart. These are estimates on a headless,
  armless form. Neck forward moves the neck stub.
- The back waist gap follows Müller's plumb line from the blades (p. 124).
  It defaults to 5 cm. Other shape controls take signed offsets in the selected
  units. The body generator adjusts width as depth changes to hold the girths.
- Custom figures reuse the pattern mesh. The viewer computes fresh starting
  positions and display surfaces, and the worker reconstructs the same body
  from the measurements for collision detection.

## Pages

One Vite app, several pages, a strip at the top of each linking the others
(`src/pages.ts`). The draft is in the URL hash — `/#mtoc-morning-coat`,
`/shaper.html#mtoc-morning-coat` — and the strip carries it across. A hash naming nothing
opens the first draft.

| page | what it is for |
| --- | --- |
| **Drafts** `/drafts.html` | Every draft grouped by book, filtered by words and garment; a row opens it in the Viewer, Shaper or Plate |
| **Viewer** `/` | The drafted pieces, the plate under them, and what each point was read from |
| **Shaper** `/shaper.html` | Click along a drawn seam on a plate; lay a tailor's shaper against the draft by hand |
| **Plate** `/plate.html` | Landmark picker: say which engraved dot is which point; the fit and residuals answer as you click |
| **Compare** `/compare.html` | Every trouser's joined-up seat seam — back waist, fork, fly waist as one run — on one body, overlaid or in a grid |

### Viewer

| | |
| --- | --- |
| `M` | Measure — drag to measure a distance; changes nothing |
| `I` | Inspect — click a drafted point, read the book's own instruction for it |
| `F` | Fit every piece |
| `R` | Turn the view a quarter (shift: the other way) |
| `Escape` | Cancel the gesture in progress |

Pinch zooms, two fingers pan; middle-drag or space-drag also pans.

Toolbar checkboxes: **Construction** (lines and numbered points), **Comb** (curvature
comb on every curved seam), **Seam allowance**, **Spread** (pieces side by side, the
construction left where it was drafted), **Grain** (each piece turned until its marked
grainline runs plumb; only drafts whose book marks a grain move), **Plate** (the book's
plate in a side panel). In the plate panel, **Overlay** lays the engraving under the
draft through its `<image>-frame.json`; alt-drag nudges it and alt-wheel scales it. No
Overlay box means no frame file. A greyed-out box means the plate can never be framed
(`source.plateUnframed`), and says why. `Join: <seam>` checkboxes lay the other piece
open flat against this one, lapped, with the sewing line drawn down the lap.

At the head of the sidebar, the **customer**: name, the day measured, notes. **Save
sheet** downloads them with the draft, the measures and the figures moved as one JSON
file (`src/draft/measureSheet.ts`); **Open sheet** brings it all back. The name is
printed on every sheet of the Print… PDF. Nothing about a customer goes into the URL or
the browser's storage.

The sidebar holds the measures, the Inspect readout, and **what this draft decided**: a
slider per declared figure, judged against the plate underneath. Above it, **Alter from
this pattern**: Hold keeps the pattern on screen, and after a change of measures or
figures the held outline stays dashed underneath and every drafted point that moved is
listed with its move (`30 1" right`), furthest first, as marked on a paper pattern
already in hand. A row rings its point. At the bottom, on
drafts with a base in `src/draft/oneOff/bases.ts`, the **One-off** panel: ask in words
and a variation document comes back into the textarea (via the `claude` CLI, which must
be logged in); Apply puts it on screen and in the URL; Save writes it under
`src/draft/oneOff/saved/`.

**Seam allowance** draws the line each piece is sewn on, inside the cut line. The gap
between the two is the allowance; where an edge is cut net they coincide. What each edge
carries is the draft's to say — see **Seams** below.

### Shaper

Two modes, a button each at the top of the panel.

**Draw a line.** Click along a run on the plate; backspace takes a click back, enter
saves it beside the plate as `clicked-<what>.json`, in the draft's own units, y up. The
page offers it straight back as a line to lay a shaper against.

**Lay a shaper.** The drawer is a toolbar of every shaper, each shown by its outline.
Underneath are the plate (through its committed frame), the draft's construction lines,
its pieces and its points. Drafts that declare `plateUnframed` open on a plain sheet.
The page fits nothing; the placement is the tailor's.

- **Drag the shaper** to carry it, held wherever the press lands: that point is the pen
  it swings about. A drag off the shaper pans; a click on the paper carries the shaper
  there.
- **Drag from a drafted point the shaper lies on** puts a finger on it: the shaper seats
  on the point, and the drag has two dials — turning swings it about the point, pulling
  or pushing threads a different stretch through it. While the finger is down, a drag
  anywhere on the outline works the same dials. It comes off by pressing the point again
  without moving, `Esc`, or a click on the paper.
- **Alt-click or right-click** a drafted point to pin it. With two or more pinned, the
  portion is the stretch between the outermost two; a pin the shaper is not on yet is
  drawn as a ring, with its distance on the readout. Nothing is drawn until the shaper is
  within ¼in of every pin. Unticking "lay to the pinned points" switches to the older
  gesture: `w`/`s` walk the far cut along the shaper.
- The span stops at the shaper's own end caps (`touching.ts#reachOf`); a stretch that
  would run over a cap is refused.

| key | |
| --- | --- |
| ← → | swing |
| ↑ ↓ | size |
| `q` / `e` | a quarter turn |
| `a` / `d` | slide the pen along the edge |
| `w` / `s` | move the far cut (with pinning off) |
| `f` | turn the shaper over |
| `1`–`8` | take a curve stick (the toolbar takes any, lapels included) |
| shift / alt | five times / an eighth of the step |
| space | lock the portion in |
| `o` | grow the chain from its other end |
| `t` | take the pins off |
| `Esc` | lift the finger |
| enter | save |
| ⌘Z / ⇧⌘Z | undo / redo (a whole drag, or a held key, is one step) |

A shape is built from several locked lays. The **fillet** slider trims each side of a
join and runs a clothoid through the gap (`src/draft/shaperChain.ts`), drawn in its own
colour; the trim is a guess and a draft that pastes it declares it. The **against** box
lays a `clicked-*.json` under the shaper and the readout says how far the portion strays
from it (mean, worst, and how much of the line was covered). The panel prints the
`placeStick`/`placeRulerPortion` line to paste — ends within ¼in of a drafted point take
that point — plus each portion's realised scale, the corners between lays, and how far
the pasted call pulls the drawn stretch onto the named points. Lays are saved beside the
plate as `shaper-portions.json` and read back when the draft is opened.

Calibrate on `mtoc-morning-coat`: 15 → N is portion 1.70–6.00 turned over, at scale
0.822.

### Plate and Compare

**Plate**: say which engraved dot is which point; the fit, the residuals and the "is that
A's dot?" warning answer back as you click. A frame built from the
engraving's own construction lines comes from `scripts/plate.py frame --construction`
instead (CLAUDE.md, Commands).

**Compare**: the seams registered on the crotch line, in inches. The
curvature comb and its worst step per draft, a slider for every figure a draft declared
(`SeamFigure` in `seatSeam.ts`; a book's own printed figure never gets one), and the
Müller p. 19 seat seam as a ruler laid over any draft by hand, scaled and swung about the
fork, never fitted.

## Drafting

The measurements panel shows the draft's own measures. **Book** shows the worked example
its page is written for; **Custom** makes them inputs. Any format works — `32`,
`32 1/2`, `32-1/2`, `32.5` — and the field normalises back to fractions. An unreadable
measure is flagged, not applied; the last good pattern stays on screen. Custom mode adds
a unit switch (a Müller draft still computes in centimetres), a **Suggest** select over
the size charts (CPG's Revised Table, MTOC p. 33, Müller p. 11), a chest anchor for
drafts with no chest measure, and **Apply all**. A suggestion is a chip under its field,
taken only when clicked.

On a trouser, **scale** is half the seat and **bodyrise** is sideseam minus leg.

**Picking up another draft?** Read
[docs/reading-tailoring-drafts.md](docs/reading-tailoring-drafts.md) first: system
conventions, glossary of instruction verbs (several do not mean what they look like),
style features, method for catching a misreading. Then
[docs/mistakes.md](docs/mistakes.md): every misreading made here, grouped by kind and by
what caught it.

### The interpretation table

The book gives each point as a distance from an existing point and leaves the
*direction* to a diagram. Each draft's point table writes the directions down — e.g.
`src/draft/cpg/normalTrousers.ts` — every numbered point carrying the instruction
verbatim, a plain-English reading, and the construction.

```sh
npm run draft:table -- mtoc-lounge-jacket
npm run draft:table -- --grep "1/6"      # the same fraction in every book, glyphs folded
```

prints id / book text / reading / resulting coordinate for the book's own worked
example, then the declared figures, the joins and what is open for the tailor. A
misreading shows up as a number disagreeing with the diagram, not a shape that merely
looks a bit wrong. To correct a reading, edit its `reading` and `resolve` together.

To check point positions against the diagram, turn **Spread** on: pieces move aside and
the construction stands alone where it was drafted.

### The seat seam, and joins in general

Trousers are assembled in fixed order: topside and underside are sewn along the
**inseam** and **side seam**, one tube per leg; the two tubes are sewn along the
**rise** — fly seam at front, seat seam at back. Every edge arriving at one of those
seams from one piece continues, across the stitching, as an edge of the other — one line
on the finished garment, drafted as two:

| joined at | joining | the edge crossing the join |
| --- | --- | --- |
| the inseam | topside to underside | the **crotch line** |
| the side seam | topside to underside | the **waistline** |
| the fly seam | topside to the *other leg's* topside | the **waistline** again |
| the seat seam | underside to the other leg's underside | the **waistline**, at the back |

The last two join a piece to its own **mirror image**: a direction carries onto its
reflection only when square to the seam, so the crossing edge must meet a mirror join at
a right angle. Diagrams 1 and 3 get the fly for nothing — vertical front edge under a
level top edge — and Diagram 2's raised front is why its top edge is a curve.

A mirror join can also **stop short of the waist**. On a fishtail back the seat seam is
sewn only up to 22 and the tails fork above it, so nothing crosses there; the 67.7°
(Diagram 1) or 39.3° (Diagram 2) the check reports is the fork itself —
`test/draft/waistline.test.ts` pins both. Diagram 3, sewn right up to 21, is the one
draft where the waistline crosses at the back, and comes out square to within 1.3°.

After drafting, a tailor butts the pieces together along the seam, looks at the crossing
edge, and blends if it does not run smoothly. `src/draft/joins.ts` is that check in
code: `sewnFlat` sews the pieces together — an orientation-reversing transform, since
laying a sewn seam flat reflects one piece like opening a book — and `breakAcross`
measures the corner left, in degrees.

Rather than blend a corner out afterwards, every draft builds seat seam and waistline to
a **shared direction at the crossing**. The draft table works out the side-seam corner
itself and prints 0.00° on every trouser; it says "corner not worked out" on the other
three joins. `test/draft/waistline.test.ts` checks the waistline square across the fly
and seat seams.

Three things the code says at more length:

- Pieces are **lapped, not butted**: a drafted edge is not the sewing line. A lap is a
  translation — moves every point, no tangent; cannot change a corner by one degree,
  only where the finished line starts and stops.
- The two sides are aligned over the first **`JOIN_ALIGNMENT_CHORD`** of seam — two
  inches — not by tangents at the corner, because two seams sewn together matter most at
  the corner they start from.
- The seat seam is **one curve across the fork**, split there, both halves pinned square
  to the inseam — which makes the fork the crotch, the extremity of both pieces.
  `seatSeam.ts` holds the argument; each draft's own `…SeatSeam.ts` file holds its run,
  and every English one draws the span either side of the fork with `seatRuler.ts`,
  Müller p. 19's drawn crotch seam reduced to a curvature profile, via
  `seatSeam.ts#ruledAtTheFork`.

Full argument: [docs/reading-tailoring-drafts.md](docs/reading-tailoring-drafts.md) §4.

**What each diagram actually draws.** Run the underside's waist dead straight from its
back corner to the side seam — the line each engraving draws — and see how far out of
true it meets the topside's top edge:

| | straight, as drawn | after blending |
| --- | --- | --- |
| Diagram 1 | **0.7°** | 0.0° |
| Diagram 2 | **11.5°** | 0.0° |
| Diagram 3 | **22.8°**; 17.78° against its top edge as built | 0.0° |
| MTOC's plain-top | **3.4°** | 0.0° |

(`test/draft/waistline.test.ts` pins the figure for every trouser, up to the FC
plus-fours' 26.1°.)

Diagram 1's three quarters of a degree is the strongest evidence that this reading is
the book's intent: the blend direction is derived purely from "continue the topside's
top edge across the stitching", and lands on a line the book already draws. The blend
redistributes *where along the run* the shape sits, not where the edge sets off.

Diagram 2's 11.5° decomposes: its top edge arrives at 11 falling **10.47°**; a *level*
edge there leaves the same underside **0.99°** out — Diagram 1's figure, near enough.
The two add up. So the corpulent draft's underside is laid out exactly as the
proportional one's; the whole corpulency lives in the topside.

The correction goes into the underside, because the fishtail's curve is cosmetic
(confirmed) while the waist widths and back rise are not. Diagram 3 is the one exception:
its corner is too big for the underside alone, so the topside's last stretch, 18 to 5,
swings 5° toward it (`PLEATED_TOPSIDE_WAIST_GIVE_DEG`, about 0.04in) — past the pleat
folds, which stay on the straight — and the underside spreads the remaining 17.78° over
its whole run.

### The hem

A and B are marked on Diagram 1 and never mentioned in the text: topside rises 1in at
the centre of its bottom, underside drops ½in. Together they slant the hem — the
**military hem**, cut so the trouser sits over the shoe with minimal break.

Diagrams 2 and 3 have no military hem. They finish with a **permanent turn-up**, 4½in
of cloth folded back below a straight bottom line — see `draft/foldBack.ts`; its sides
zig-zag rather than squaring down, because folded cloth mirrors.

In Drape the first 1¾in turns up, the next 1¾in returns to the hem and the last
inch forms the inlay. The pressed layers follow the leg mesh. Each contributes
mass, membrane stiffness and bending in proportion to its area on each triangle.
The model assumes the cuff stays secured. It does not simulate loose folds or
stitches sliding apart. The view follows the cloth grain through all three folds.

### Seams

The CPG trousers work to **¼in seams throughout**, but *which* edge carries the seam
differs seam by seam, with no general rule — `allowances.ts`'s `TROUSER_ALLOWANCES`
records it edge by edge for that reason:

| seam | carries ¼in on |
| --- | --- |
| inseam | **both** pieces |
| side seam | **both** pieces |
| seat seam | **both** pieces |
| hem | neither by default — but each book states a figure, so each carries one |
| waist | **both** pieces |

The tailor's rule of thumb, where a new draft starts: *"usually for
trousers you would have a seam allowance on the long seams (inside leg, outside leg).
Sometimes on the seat/crotch seam. Hem is usually net unless stated otherwise. Waist
usually does have a seam."* `draft/allowances.ts` holds it; each draft states its own
exceptions.

The seat seam's is settled by arithmetic, not the drawing — Diagram 3 itemises its own
waist total as "plus 2ins. for seams and waist dart", and 2in less 1in of dart leaves
four ¼in seams, exactly the number of cut ends the waist edge of a half has.

The inch at 17/18 is the book's "1in. for seams": width, not allowance. All four ¼in
seams are drafted onto the underside, because this system's side seam sits a seam off
the true half (`test/draft/inseams.test.ts`).

## Conventions

- World units are **inches** (centimetres on a Müller draft, whose module says
  `units: 'cm'`).
- **y-axis points down**, matching SVG and canvas — the view layer never flips
  coordinates; world to screen is a scale and a translate, nothing more.
- Because y is down, **positive signed area means clockwise on screen**, and `winding()`
  reports `'cw'` for positive. Mirroring negates it.
- Angles are radians except in user-facing readouts.
- The **drafter** works y-**up**, so its rules read the same way round as the book
  ("2½ins. up from the top"). The flip happens once, at the boundary: `FLIP` in
  `draft/pieces.ts`, applied to the pieces there and to the marks by
  `draft/annotations.ts#toWorld`.

## Architecture

```
src/units.ts  fractional-inch parsing and formatting
src/geom/     pure geometry — points, matrices, paths, Béziers, curve fitting
src/model/    Scene, Piece, annotations, join preview
src/view/     viewport, SVG renderer, hit-testing
src/tools/    measure, inspect
src/draft/    the measures types, one folder of drafts per source (cpg/, cpg19/, mtoc/,
              firstCourse/, muller/, …), and what they share — seams, joins, the
              waistline, allowances, folded cloth, the shapers; CLAUDE.md maps it
src/ui/       the Viewer: app shell, toolbar, measurements and plate panels, event wiring
src/shaper/   the Shaper page: drawing a line, laying a shaper, its undo trail
src/plate/    the Plate page, and the frame and draft staging the Shaper shares
src/compare/  the Compare page: seat seams on one body, the Müller p. 19 ruler
src/pages.ts  the pages and the strip that links them
```

Load-bearing decision: **a piece is not a bag of points**. It is an id, a shared
immutable `Path` in local coordinates, and its own affine `transform` placing that path
in the world:

```ts
interface Piece {
  readonly id: PieceId;
  readonly path: Path;      // local coordinates, may be shared between pieces
  readonly transform: Mat;  // local -> world
  readonly label?: string;  // 'topside'; how sewing lines and joins find it
}
```

That split makes layout cheap and correct: the drafted overlay and Spread's
side-by-side view differ only in each piece's transform, never in its geometry. A
`Scene` is immutable; redrafting builds a new one.

`src/geom/` is pure — no DOM, no app state, no imports from other layers. Runs headless;
the part intended to graduate into the real CAD application.

## Known limitations

Proof of concept. Deliberate omissions, not oversights.

- **The readings are interpretations.** Directions come from a diagram, not the text;
  several were corrected after first being got wrong. Recorded per point so they can be
  checked and fixed — but a reading that looks plausible and is wrong produces a pattern
  that looks plausible and is wrong. Check `npm run draft:table` against the diagram
  before trusting a draft.
- **Curve shape is a judgement.** Where a book states only points, the shape between
  them is the code's opinion — a trace off the plate, a placed shaper, a clothoid, or on
  the crotch runs the Müller p. 19 profile (`src/draft/seatRuler.ts`). Every named point
  is hit exactly; what is settled and what is free is declared per draft as figures, and
  the Viewer and the Compare page put a slider on each.
- **The waistband has no sewing line.** The band is drafted where a book drafts one — a
  curved strip of one depth, shape settled by two tailor rulings, pinned by
  `test/draft/waistbands.test.ts` — but unlike the trouser pieces it does not draw the
  line it is sewn on.
- **The renderer is barely unit-tested.** Vitest runs headless with no DOM, so only the
  pure decisions in `view/render.ts` — which annotations to show — have unit tests.
  Everything that emits DOM is covered by `npm run smoke` alone, which drives a real
  browser.
- View preferences — the toggles, tool, turn and plate overlay — are remembered per tab
  (`sessionStorage`); the draft is in the URL hash; measures are kept only in a measure sheet the
  tailor saves (below). No grading
  beyond size-chart suggestions. Notches are drawn where a draft marks them
  (`annotations.ts#notches`), grainlines where its book marks one. Export is `npm run render:pieces` to SVG, and full size to PDF through the Viewer's
  **Print…** menu or `npm run print:pieces` (tiles with a test square, or one sheet).
