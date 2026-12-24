/**
 * End-to-end smoke test: drives the viewer in a real browser and asserts on
 * the resulting DOM.
 *
 * This exists because the unit tests cannot cover `view/render.ts` — Vitest
 * runs in a node environment with no DOM, so without this script the entire
 * rendering layer would ship having never executed.
 *
 * Usage:  npm run dev   (in another terminal)
 *         npm run smoke
 *
 * Set BASE_URL to point somewhere other than http://localhost:5173.
 */

import { chromium } from 'playwright';

const BASE_URL = process.env.BASE_URL ?? 'http://localhost:5173/';

const results = [];
function check(label, ok, detail = '') {
  results.push({ label, ok });
  console.log(`${ok ? '  ok  ' : ' FAIL '} ${label}${detail ? ` — ${detail}` : ''}`);
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });

const errors = [];
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('pageerror', (e) => errors.push(`PAGEERROR: ${e.message}`));

/** Map a point in a piece's local path space to client px, via the live SVG CTM. */
const toClient = (id, x, y) =>
  page.evaluate(
    ([id, x, y]) => {
      const el = document.querySelector(`[data-piece-id="${id}"] path`);
      const p = new DOMPoint(x, y).matrixTransform(el.getScreenCTM());
      return { x: p.x, y: p.y };
    },
    [id, x, y],
  );

const pieces = () =>
  page.evaluate(() =>
    [...document.querySelectorAll('[data-piece-id]')].map((g) => ({
      id: g.dataset.pieceId,
      transform: g.getAttribute('transform'),
      d: g.querySelector('path').getAttribute('d'),
    })),
  );

const status = () => page.evaluate(() => document.querySelector('.ve-status__message')?.textContent ?? '');

const reload = async () => {
  await page.goto(BASE_URL, { waitUntil: 'networkidle' });
  await page.waitForTimeout(400);
};

/**
 * Switch the measures panel to Custom. The panel opens on the book's example
 * with its inputs read-only, and every draft switch resets it — so any section
 * that types into a measure enters Custom first.
 */
const customMode = async () => {
  await page.check('input[name="ve-measures-mode"][value="custom"]');
  await page.waitForTimeout(300);
};

// ------------------------------------------ 2. the quarter-turned viewport
//
// The marks are drawn in the world layer, so a mark's own screen box is the
// browser's forward transform of the turned view; the app's inspect hit-test
// goes through its own worldToScreen. Clicking one and getting its point name
// back means the two agree. If they disagree by so much as a sign, the click
// lands on empty paper and this fails.
await reload();
// Inspect first: opening its panel resizes the canvas, and the four-turns
// comparison below needs the frame captured at the size it will end at.
await page.keyboard.press('i');
await page.waitForTimeout(300);
const squareTransform = await page.evaluate(() =>
  document.querySelector('.ve-root').getAttribute('transform'),
);
await page.click('text=Turn');
await page.waitForTimeout(200);
{
  const mark = await page.evaluate(() => {
    const dot = document.querySelector('.ve-annotations circle');
    const label = document.querySelector('.ve-annotations text');
    const r = dot.getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2, label: label.textContent };
  });
  await page.mouse.click(mark.x, mark.y);
  await page.waitForTimeout(150);
  check(
    '2. an inspect click lands where clicked with the view turned',
    ((await status()) ?? '').includes(mark.label),
    `clicked the '${mark.label}' dot, status "${await status()}"`,
  );
}
// Three more turns, back to where it started. Turning about the canvas centre
// is only reversible if the maths is exact, which is the point of restricting
// this to quarter turns — an arbitrary angle would drift.
for (let i = 0; i < 3; i++) {
  await page.click('text=Turn');
  await page.waitForTimeout(120);
}
{
  const back = await page.evaluate(() =>
    document.querySelector('.ve-root').getAttribute('transform'),
  );
  check('2e. four turns come back to exactly square', back === squareTransform, back);
}

// -------------------------------------------- 7. the parametric trouser draft
await reload();
{
  await page.selectOption('select', 'cpg-normal-trousers');
  await page.waitForTimeout(600);
  await customMode();

  const p = await pieces();
  check('7a. the draft produces a topside and an underside', p.length === 2);
  check(
    '7b. the seams are curved, not chorded',
    p.every((x) => x.d.includes('C')),
  );

  // Changing a measure must rebuild the pattern.
  const before = (await pieces())[0].d;
  await page.fill('#ve-m-seat', '44');
  await page.press('#ve-m-seat', 'Enter');
  await page.waitForTimeout(600);
  check('7c. changing a measure redrafts', (await pieces())[0].d !== before);

  // Fractions are the working notation, so they must round-trip.
  await page.fill('#ve-m-waist', '33 1/2');
  await page.press('#ve-m-waist', 'Enter');
  await page.waitForTimeout(400);
  check('7d. fractional inches round-trip', (await page.inputValue('#ve-m-waist')) === '33 1/2');

  // An unreadable measure must not replace a good pattern with a broken one.
  await page.fill('#ve-m-knee', 'abc');
  await page.press('#ve-m-knee', 'Enter');
  await page.waitForTimeout(400);
  const flagged = await page.evaluate(() =>
    document.querySelector('#ve-m-knee').classList.contains('is-invalid'),
  );
  check('7e. an unreadable measure is flagged and not applied', flagged && (await pieces()).length === 2);
  await page.fill('#ve-m-knee', '23');
  await page.press('#ve-m-knee', 'Enter');
  await page.waitForTimeout(400);

  // Construction lines are the whole debugging story, so they must draw.
  const annotated = await page.evaluate(() => ({
    guides: document.querySelectorAll('.ve-annotations line').length,
    marks: document.querySelectorAll('.ve-annotations circle').length,
  }));
  check(
    '7f. construction lines and numbered points draw',
    annotated.guides > 0 && annotated.marks > 0,
    `${annotated.guides} guides, ${annotated.marks} marks`,
  );

  await page.click('text=Construction');
  await page.waitForTimeout(300);
  check(
    '7g. the construction toggle hides them',
    (await page.evaluate(() => document.querySelectorAll('.ve-annotations line').length)) === 0,
  );

  // The curvature comb: off by default, and drawing quills plus one spine per
  // piece when switched on. Its whole job is to make lumpy curvature visible,
  // so "it renders at all" is the check worth having in a smoke test.
  check(
    '7i. the comb is off until asked for',
    (await page.evaluate(() => document.querySelectorAll('.ve-comb line').length)) === 0,
  );
  await page.click('text=Comb');
  await page.waitForTimeout(300);
  const comb = await page.evaluate(() => {
    const spines = [...document.querySelectorAll('.ve-comb polyline')];
    return {
      quills: document.querySelectorAll('.ve-comb line').length,
      spines: spines.length,
      // Every spine must join at least two tips; an empty one would mean a run
      // was opened and never filled.
      shortest: Math.min(...spines.map((s) => s.getAttribute('points').split(' ').length)),
    };
  });
  check(
    // More than two, because a spine covers one unbroken run of curve rather
    // than a whole piece — bridging the ruled stretches between them would
    // draw a line across open paper and read as a fault.
    '7j. the comb draws quills and a spine per curved run',
    comb.quills > 50 && comb.spines > 2 && comb.shortest >= 2,
    `${comb.quills} quills, ${comb.spines} spines`,
  );
  await page.click('text=Comb');
  await page.waitForTimeout(300);
  check(
    '7k. switching the comb off clears it',
    (await page.evaluate(() => document.querySelectorAll('.ve-comb line').length)) === 0,
  );

  // And a drafted piece must still respond to the pointer — curves included.
  await page.click('text=Construction');
  await page.waitForTimeout(300);
  const id = (await pieces())[0].id;
  const inside = await toClient(id, 4, 10);
  await page.mouse.move(inside.x, inside.y);
  await page.waitForTimeout(200);
  check('7h. hovering a curved drafted piece does not throw', errors.length === 0);

  // Spread: the pieces are drafted over one another, and the toggle lays them
  // side by side — their screen boxes must separate, and come back together.
  const spans = () =>
    page.evaluate(() =>
      [...document.querySelectorAll('[data-piece-id] path')]
        .map((el) => {
          const r = el.getBoundingClientRect();
          return { left: r.left, right: r.right };
        })
        .sort((a, b) => a.left - b.left),
    );
  const stacked = await spans();
  await page.click('text=Spread');
  await page.waitForTimeout(400);
  const apart = await spans();
  check(
    '7l. Spread lays the two pieces side by side',
    stacked[0].right > stacked[1].left && apart[0].right < apart[1].left,
    `stacked gap ${(stacked[1].left - stacked[0].right).toFixed(0)}px, spread gap ${(apart[1].left - apart[0].right).toFixed(0)}px`,
  );
  await page.click('text=Spread');
  await page.waitForTimeout(400);
  const back = await spans();
  check('7m. and off puts them back in the drafted overlay', back[0].right > back[1].left);
}

// ------------------------------------------- 8. the pleated draft's pleats
{
  await page.selectOption('select', 'cpg-pleated-trousers');
  await page.waitForTimeout(400);

  /** Every annotation line, with what tells a fold from a working line: no dash. */
  const annotationLines = () =>
    page.evaluate(() =>
      [...document.querySelectorAll('.ve-annotations line')].map((l) => ({
        dash: l.getAttribute('stroke-dasharray'),
        x1: +l.getAttribute('x1'),
        y1: +l.getAttribute('y1'),
        x2: +l.getAttribute('x2'),
        y2: +l.getAttribute('y2'),
      })),
    );

  const folds = (await annotationLines()).filter((l) => l.dash === 'none');
  // Twenty, not fourteen: the two pleats give three vertical lines and four
  // chevron arms each (the project's pleat notation), and the turn-ups three
  // horizontal creases each. Counted apart so a failure says which kind went
  // missing — they arrive by different routes, the pleats from named points and
  // the turn-up's from the finished outline.
  const pleats = folds.filter((f) => f.x1 === f.x2 && f.y1 !== f.y2);
  check(
    '8a. the two pleats draw as three lines and two chevrons each, hung from the top edge',
    folds.length === 20 && pleats.length === 6 && pleats.every((f) => f.y2 > f.y1),
    `${folds.length} fold lines, ${pleats.length} of them pleat verticals`,
  );

  // A pleat is part of the pattern, not part of how it was drafted, so the
  // Construction toggle must leave it alone — see `render.ts#shownAnnotations`.
  await page.click('text=Construction');
  await page.waitForTimeout(300);
  const left = await page.evaluate(() => ({
    lines: document.querySelectorAll('.ve-annotations line').length,
    marks: document.querySelectorAll('.ve-annotations circle').length,
  }));
  check(
    '8b. the construction toggle hides the working lines but keeps the folds',
    left.lines === 20 && left.marks === 0,
    `${left.lines} lines, ${left.marks} marks`,
  );
  await page.click('text=Construction');
  await page.waitForTimeout(300);
}

// --------------------------------- 9. a join, shown lapped at the allowance
//
// The unit tests pin the geometry (`test/model/joinPreview.test.ts`); what only
// a browser can say is that the ghost and the line it is sewn on reach the DOM
// at all, and that turning the join off takes them away again.
{
  const ghosts = () =>
    page.evaluate(() =>
      [...document.querySelectorAll('[data-ghost-key]')].map((g) => {
        const l = g.querySelector('line');
        return {
          key: g.dataset.ghostKey,
          outline: g.querySelector('path')?.getAttribute('d')?.length ?? 0,
          stitch:
            l === null || l.getAttribute('visibility') === 'hidden'
              ? null
              : { x1: +l.getAttribute('x1'), y1: +l.getAttribute('y1'), x2: +l.getAttribute('x2'), y2: +l.getAttribute('y2') },
        };
      }),
    );

  check('9a. no ghost until a join is asked for', (await ghosts()).length === 0);

  // The checkboxes are the current draft's own joins, not a fixed list: a
  // trouser offers exactly its four, and none of the coat's or the sleeve's.
  const offered = await page.evaluate(() =>
    [...document.querySelectorAll('[id^="ve-join-"]')].map((b) => b.id.slice('ve-join-'.length)).sort(),
  );
  check(
    '9e. only this draft\'s joins are offered',
    offered.join(',') === 'flySeam,inseam,seatSeam,sideSeam',
    offered.join(','),
  );

  await page.click('#ve-join-sideSeam');
  await page.waitForTimeout(300);
  const [ghost] = await ghosts();
  check('9b. the join draws a ghost of the underside', ghost?.key === 'sideSeam' && ghost.outline > 0);
  check(
    '9c. and the line the pieces are sewn on, down the lap',
    ghost?.stitch != null && Math.hypot(ghost.stitch.x2 - ghost.stitch.x1, ghost.stitch.y2 - ghost.stitch.y1) > 1,
    ghost?.stitch ? `${ghost.stitch.x1.toFixed(2)},${ghost.stitch.y1.toFixed(2)} -> ${ghost.stitch.x2.toFixed(2)},${ghost.stitch.y2.toFixed(2)}` : 'none',
  );

  await page.click('#ve-join-sideSeam');
  await page.waitForTimeout(300);
  check('9d. turning the join off clears both', (await ghosts()).length === 0);
}

// --------------------------- 10. the sewing line, and its checkbox
//
// `view/render.ts` has no unit tests, so this is the only place that runs the
// sewing-line layer at all.
{
  await page.selectOption('select', 'cpg-normal-trousers');
  await page.waitForTimeout(400);

  const sewing = () =>
    page.evaluate(() =>
      [...document.querySelectorAll('.ve-sewing path')].map((p) => ({
        d: p.getAttribute('d')?.length ?? 0,
        transform: p.getAttribute('transform'),
      })),
    );

  const on = await sewing();
  check('10a. every drafted piece is drawn with the line it is sewn on', on.length === 2 && on.every((p) => p.d > 0), `${on.length} sewing lines`);
  check(
    '10b. and it carries its own piece\'s transform, so it moves with it',
    on.every((p) => p.transform !== null),
  );

  await page.click('text=Seam allowance');
  await page.waitForTimeout(300);
  check('10c. the Seam allowance checkbox clears them', (await sewing()).length === 0);
  await page.click('text=Seam allowance');
  await page.waitForTimeout(300);
  check('10d. and brings them back', (await sewing()).length === 2);
}

// ------------------------------------------- 11. the corpulent draft loads
//
// The unit tests pin its geometry; what only a browser can say is that a third
// registered draft reaches the picker at all and draws without throwing. It is
// the one draft with `chartSuggestions: false`, so it is the draft most likely
// to break the shell rather than itself.
{
  const picker = page.locator('.ve-select');
  const original = await picker.inputValue();
  const search = page.locator('.pattern-search:popover-open input');
  await picker.click();
  await search.fill('muller');
  check('Search ignores accents', await page.locator('.pattern-search:popover-open [role=option]').count() > 0);
  await search.fill('zzznomatch');
  check('Empty search results show a message', await page.getByText('No matching patterns').isVisible());
  await search.press('Escape');
  check('Escape preserves the current pattern', await picker.inputValue() === original);
  await picker.press('t');
  await search.fill('trousers corpulent cpg');
  await search.press('Enter');
  check('Enter loads the matching pattern', await picker.inputValue() === 'cpg-corpulent-trousers');
  await page.waitForTimeout(400);

  const drawn = await page.evaluate(() => ({
    pieces: document.querySelectorAll('[data-piece-id]').length,
    marks: document.querySelectorAll('.ve-annotations circle').length,
    sewing: document.querySelectorAll('.ve-sewing path').length,
  }));
  check(
    '11a. the corpulent draft draws two pieces, its 36 points and both sewing lines',
    drawn.pieces === 2 && drawn.marks === 36 && drawn.sewing === 2,
    `${drawn.pieces} pieces, ${drawn.marks} marks, ${drawn.sewing} sewing lines`,
  );

}

// ------------------------------- 12. the measurements panel follows the draft
//
// The bug this pins: a panel wired to Normal Trousers whatever was on screen, so
// editing a measure while looking at another draft silently redrafts it as a Normal
// one — and the Corpulent draft's own example, whose whole point is a
// waist that has caught up with the seat, is rejected by Normal's validator before
// it can be drawn. Nothing in the unit tests can see this: it is entirely in the
// wiring between the picker and the panel.
{
  await page.selectOption('select', 'cpg-corpulent-trousers');
  await page.waitForTimeout(400);

  const panel = await page.evaluate(() => ({
    waist: document.querySelector('#ve-m-waist')?.textContent ?? '',
    seat: document.querySelector('#ve-m-seat')?.textContent ?? '',
    problem: document.querySelector('.ve-draftbar__problem')?.textContent ?? '',
    inputs: document.querySelectorAll('.ve-measures__fields input').length,
  }));
  check(
    "12a. loading a draft resets the panel to that draft's own example measures, with nothing to type into",
    panel.waist === '48' && panel.seat === '48' && panel.problem === '' && panel.inputs === 0,
    `waist ${panel.waist}, seat ${panel.seat}, problem "${panel.problem}", ${panel.inputs} inputs`,
  );

  await customMode();
  const chartHidden = await page.evaluate(() => document.querySelector('#ve-m-chart').parentElement.hidden);
  check(
    '12b. and the corpulent draft offers no chart suggestions — a chart has no disproportion in it',
    chartHidden === true,
    `chart select hidden: ${chartHidden}`,
  );

  // The real test: change a measure and see which draft comes back. Corpulent has 36
  // numbered points, Normal 34, so the mark count says which one was redrafted.
  await page.fill('#ve-m-knee', '25');
  await page.press('#ve-m-knee', 'Enter');
  await page.waitForTimeout(400);

  const after = await page.evaluate(() => ({
    pieces: document.querySelectorAll('[data-piece-id]').length,
    marks: document.querySelectorAll('.ve-annotations circle').length,
    problem: document.querySelector('.ve-draftbar__problem')?.textContent ?? '',
  }));
  check(
    '12c. and editing a measure redrafts THAT draft, not Normal Trousers',
    after.pieces === 2 && after.marks === 36 && after.problem === '',
    `${after.pieces} pieces, ${after.marks} marks, problem "${after.problem}"`,
  );

  // And back: the panel opens on the book's example again, and Normal takes
  // chart suggestions, so entering Custom brings the Suggest select back.
  await page.selectOption('select', 'cpg-normal-trousers');
  await page.waitForTimeout(400);
  const back = await page.evaluate(() => ({
    marks: document.querySelectorAll('.ve-annotations circle').length,
    waist: document.querySelector('#ve-m-waist')?.textContent ?? '',
  }));
  await customMode();
  const chartBack = await page.evaluate(() => document.querySelector('#ve-m-chart').parentElement.hidden);
  check(
    '12d. switching back restores Normal Trousers, its example and the chart picker',
    back.marks === 34 && back.waist === '32' && chartBack === false,
    `${back.marks} marks, waist ${back.waist}, chart hidden ${chartBack}`,
  );

  // The suggestions themselves: anchor on a 34 waist, read MTOC p. 33 — the
  // 38-chest column — and the seat chip must offer 40 until clicked.
  await page.selectOption('#ve-m-chart', 'mtoc');
  await page.fill('#ve-m-waist', '34');
  await page.press('#ve-m-waist', 'Enter');
  await page.waitForTimeout(400);
  const chip = await page.evaluate(() => {
    const seat = document.querySelector('#ve-m-seat');
    const el = seat?.closest('.ve-measures__field')?.querySelector('.ve-suggest');
    return { text: el?.textContent ?? '', hidden: el?.hidden ?? null, seat: seat?.value ?? '' };
  });
  check(
    '12e. an MTOC suggestion chip offers the seat for a 34 waist, without applying it',
    chip.text === '≈ 40' && chip.hidden === false && chip.seat !== '40',
    `chip "${chip.text}", hidden ${chip.hidden}, seat still ${chip.seat}`,
  );
  await page.click('.ve-measures__field:has(#ve-m-seat) .ve-suggest');
  await page.waitForTimeout(400);
  const applied = await page.evaluate(() => document.querySelector('#ve-m-seat')?.value ?? '');
  check('12f. clicking the chip takes the value', applied === '40', `seat ${applied}`);

  // The display unit converts at the panel's edge: the same 34in waist reads
  // 86.4 cm, and the draft underneath is untouched inches.
  await page.selectOption('#ve-m-unit', 'cm');
  await page.waitForTimeout(300);
  const inCm = await page.evaluate(() => document.querySelector('#ve-m-waist')?.value ?? '');
  check('12g. the unit switch shows the same waist in centimeters', inCm === '86.4', `waist ${inCm}`);
  await page.selectOption('#ve-m-unit', 'in');
  await page.waitForTimeout(300);
  const backIn = await page.evaluate(() => document.querySelector('#ve-m-waist')?.value ?? '');
  check('12h. and back to inches losslessly', backIn === '34', `waist ${backIn}`);
}

// ------------------------- 13. a draft from a book other than CPG
//
// What only a browser can say about it: that a draft whose `source.book` is not
// `cpg` reaches the picker under its own book's heading, draws, and carries a
// sewing line. The picker groups by `bookTitle`, and this is the check that the
// grouping groups.
{
  await page.selectOption('select', 'mtoc-plain-top-trousers');
  await page.waitForTimeout(400);

  const drawn = await page.evaluate(() => ({
    pieces: document.querySelectorAll('[data-piece-id]').length,
    marks: document.querySelectorAll('.ve-annotations circle').length,
    sewing: document.querySelectorAll('.ve-sewing path').length,
    // Both books' names should be on the picker, each over its own drafts.
    groups: [...document.querySelectorAll('select optgroup')].map((g) => g.label),
  }));
  check(
    '13a. the plain-top draft draws two pieces, its 40 points and both sewing lines',
    drawn.pieces === 2 && drawn.marks === 40 && drawn.sewing === 2,
    `${drawn.pieces} pieces, ${drawn.marks} marks, ${drawn.sewing} sewing lines`,
  );
  check(
    '13b. and the picker now groups the drafts under two different books',
    drawn.groups.length >= 2 && drawn.groups.some((g) => g.includes('Modern Tailor')),
    drawn.groups.join(' | '),
  );

  // Its example measures are the book's own, and not CPG Diagram 1's — the bug this
  // pins is a panel that keeps the previous draft's figures when the draft changes.
  const panel = await page.evaluate(() => ({
    seat: document.querySelector('#ve-m-seat')?.textContent ?? '',
    sideseam: document.querySelector('#ve-m-sideseam')?.textContent ?? '',
    problem: document.querySelector('.ve-draftbar__problem')?.textContent ?? '',
  }));
  check(
    "13c. the panel takes MTOC's own worked example, 42in sideseam on a 38in seat",
    panel.seat === '38' && panel.sideseam === '42' && panel.problem === '',
    `seat ${panel.seat}, sideseam ${panel.sideseam}, problem "${panel.problem}"`,
  );

}

// ------------------------- 14. the pleated-top, MTOC's pleated trouser
//
// What only a browser can say about it: that a **three-piece** draft draws all
// three (the waistband is drafted pointwise here, unlike CPG Diagram 3's strip),
// with its 41 labelled points and both legs' sewing lines.
{
  await page.selectOption('select', 'mtoc-pleated-top-trousers');
  await page.waitForTimeout(400);

  const drawn = await page.evaluate(() => ({
    pieces: document.querySelectorAll('[data-piece-id]').length,
    marks: document.querySelectorAll('.ve-annotations circle').length,
    sewing: document.querySelectorAll('.ve-sewing path').length,
  }));
  check(
    '14a. the pleated-top draft draws three pieces, its 41 points and both sewing lines',
    drawn.pieces === 3 && drawn.marks === 41 && drawn.sewing === 2,
    `${drawn.pieces} pieces, ${drawn.marks} marks, ${drawn.sewing} sewing lines`,
  );

}

// ------------------------- 14b. the West End trousers, the same book's back half
//
// What only a browser can say about it: that the five-measure draft (no knee)
// reaches the picker, draws its two pieces with the 18 lettered points, both
// sewing lines, and the two pleats' fold marks.
{
  await page.selectOption('select', 'mtoc-west-end-trousers');
  await page.waitForTimeout(400);

  const drawn = await page.evaluate(() => ({
    pieces: document.querySelectorAll('[data-piece-id]').length,
    marks: document.querySelectorAll('.ve-annotations circle').length,
    sewing: document.querySelectorAll('.ve-sewing path').length,
  }));
  check(
    '14b. the West End trousers draw two pieces, the 18 lettered points and both sewing lines',
    drawn.pieces === 2 && drawn.marks === 18 && drawn.sewing === 2,
    `${drawn.pieces} pieces, ${drawn.marks} marks, ${drawn.sewing} sewing lines`,
  );
}

// ------------------------- 15. the Müller one-pleat, a draft in cm
//
// What only a browser can say about it: that a metric draft reaches the picker
// under its own book's heading, draws, and that the measures panel actually
// speaks centimeters — a decimal entry must stay decimal instead of being
// re-formatted into sixteenths of an inch.
{
  await page.selectOption('select', 'muller-one-pleat-trousers');
  await page.waitForTimeout(400);

  const drawn = await page.evaluate(() => ({
    pieces: document.querySelectorAll('[data-piece-id]').length,
    marks: document.querySelectorAll('.ve-annotations circle').length,
    sewing: document.querySelectorAll('.ve-sewing path').length,
    groups: [...document.querySelectorAll('select optgroup')].map((g) => g.label),
  }));
  check(
    '15a. the one-pleat draft draws two pieces, its 32 points and both sewing lines',
    drawn.pieces === 2 && drawn.marks === 32 && drawn.sewing === 2,
    `${drawn.pieces} pieces, ${drawn.marks} marks, ${drawn.sewing} sewing lines`,
  );
  check(
    '15b. and the picker groups the drafts by book',
    drawn.groups.length >= 3 && drawn.groups.some((g) => g.includes('Müller')),
    drawn.groups.join(' | '),
  );

  const panel = await page.evaluate(() => ({
    hip: document.querySelector('#ve-m-hip')?.textContent ?? '',
    sideLength: document.querySelector('#ve-m-sideLength')?.textContent ?? '',
    problem: document.querySelector('.ve-draftbar__problem')?.textContent ?? '',
  }));
  check(
    "15c. the panel takes the size-50 chart's own figures",
    panel.hip === '102' && panel.sideLength === '103' && panel.problem === '',
    `hip ${panel.hip}, side length ${panel.sideLength}, problem "${panel.problem}"`,
  );

  // The unit wiring, observably: type the German decimal comma and it must
  // come back as a decimal, not as `102 1/2` — an inch panel would re-format it
  // into sixteenths.
  await customMode();
  await page.fill('#ve-m-hip', '102,5');
  await page.press('#ve-m-hip', 'Enter');
  await page.waitForTimeout(400);
  const metric = await page.evaluate(() => ({
    hip: document.querySelector('#ve-m-hip')?.value ?? '',
    marks: document.querySelectorAll('.ve-annotations circle').length,
  }));
  check(
    '15d. a decimal-comma entry stays decimal, and redrafts',
    metric.hip === '102.5' && metric.marks === 32,
    `hip "${metric.hip}", ${metric.marks} marks`,
  );

}

// ------------------------- 16. the Müller two-pleat
//
// The metric-panel behavior is 15's; what only this can say is that the two-pleat
// registers and draws its two pieces with both pleats' markings.
{
  await page.selectOption('select', 'muller-two-pleat-trousers');
  await page.waitForTimeout(400);

  const drawn = await page.evaluate(() => ({
    pieces: document.querySelectorAll('[data-piece-id]').length,
    marks: document.querySelectorAll('.ve-annotations circle').length,
    sewing: document.querySelectorAll('.ve-sewing path').length,
  }));
  check(
    '16a. the two-pleat draft draws two pieces, its 35 points and both sewing lines',
    drawn.pieces === 2 && drawn.marks === 35 && drawn.sewing === 2,
    `${drawn.pieces} pieces, ${drawn.marks} marks, ${drawn.sewing} sewing lines`,
  );

}

// ------------------------- 17. the Müller dart trousers
//
// What only this can say: the slim variation registers and draws its two
// pieces with the front dart cut into the topside's waist edge.
{
  await page.selectOption('select', 'muller-dart-trousers');
  await page.waitForTimeout(400);

  const drawn = await page.evaluate(() => ({
    pieces: document.querySelectorAll('[data-piece-id]').length,
    marks: document.querySelectorAll('.ve-annotations circle').length,
    sewing: document.querySelectorAll('.ve-sewing path').length,
  }));
  check(
    '17a. the dart draft draws two pieces, its 32 points and both sewing lines',
    drawn.pieces === 2 && drawn.marks === 32 && drawn.sewing === 2,
    `${drawn.pieces} pieces, ${drawn.marks} marks, ${drawn.sewing} sewing lines`,
  );

}

// ------------------------- 18. the Müller no-dart trousers
//
// What only this can say: the suppression-free variation registers and draws
// its two pieces with an unbroken topside waist edge.
{
  await page.selectOption('select', 'muller-no-dart-trousers');
  await page.waitForTimeout(400);

  const drawn = await page.evaluate(() => ({
    pieces: document.querySelectorAll('[data-piece-id]').length,
    marks: document.querySelectorAll('.ve-annotations circle').length,
    sewing: document.querySelectorAll('.ve-sewing path').length,
  }));
  check(
    '18a. the no-dart draft draws two pieces, its 31 points and both sewing lines',
    drawn.pieces === 2 && drawn.marks === 31 && drawn.sewing === 2,
    `${drawn.pieces} pieces, ${drawn.marks} marks, ${drawn.sewing} sewing lines`,
  );

}


// ------------------------- 19. MTOC's plus fours, leg-wear that is not a trouser
//
// What only a browser can say about it: that a **four-piece** draft draws all
// four — topside, underside, waistband and garter — and that the measures panel
// follows the draft's own five fields rather than the trousers' six. The panel is
// generic over the measures type, and a panel that quietly kept `knee` and `bottom`
// around would pass every trouser with the same six.
{
  await page.selectOption('select', 'mtoc-plus-fours-trousers');
  await page.waitForTimeout(400);

  const drawn = await page.evaluate(() => ({
    pieces: document.querySelectorAll('[data-piece-id]').length,
    marks: document.querySelectorAll('.ve-annotations circle').length,
    sewing: document.querySelectorAll('.ve-sewing path').length,
  }));
  check(
    '19a. the plus-fours draft draws four pieces, its 52 points and both legs\' sewing lines',
    drawn.pieces === 4 && drawn.marks === 52 && drawn.sewing === 2,
    `${drawn.pieces} pieces, ${drawn.marks} marks, ${drawn.sewing} sewing lines`,
  );

  const panel = await page.evaluate(() => ({
    small: document.querySelector('#ve-m-small')?.textContent ?? '',
    leg: document.querySelector('#ve-m-leg')?.textContent ?? '',
    knee: document.querySelector('#ve-m-knee'),
    problem: document.querySelector('.ve-draftbar__problem')?.textContent ?? '',
  }));
  check(
    "19b. the panel takes the small — and drops the knee, which this draft never asks for",
    panel.small === '12 1/2' && panel.leg === '30 1/2' && panel.knee === null && panel.problem === '',
    `small ${panel.small}, leg ${panel.leg}, knee field ${panel.knee === null ? 'absent' : 'PRESENT'}, problem "${panel.problem}"`,
  );

}

// ------------------------- 20. A First Course in Gentlemen's Garment Cutting
//
// What only a browser can say about its drafts: that the picker
// carries them at all, that each draws the number of pieces its chapter drafts,
// and that the plus-fours' five-field panel does not leak the trousers' six back
// in when you switch between drafts of the same book. That last one is the check
// worth having — the panel is rebuilt per draft, and two drafts from one book with
// different measures types is the case that would catch a stale field.
{
  await page.selectOption('select', 'first-course-plain-top-trousers');
  await page.waitForTimeout(400);
  const plain = await page.evaluate(() => ({
    pieces: document.querySelectorAll('[data-piece-id]').length,
    marks: document.querySelectorAll('.ve-annotations circle').length,
    sewing: document.querySelectorAll('.ve-sewing path').length,
  }));
  check(
    '20a. the First Course plain top draws two pieces, its 37 points and both sewing lines',
    plain.pieces === 2 && plain.marks === 37 && plain.sewing === 2,
    `${plain.pieces} pieces, ${plain.marks} marks, ${plain.sewing} sewing lines`,
  );

  await page.selectOption('select', 'first-course-pleated-trousers');
  await page.waitForTimeout(400);
  const pleated = await page.evaluate(() => ({
    pieces: document.querySelectorAll('[data-piece-id]').length,
    marks: document.querySelectorAll('.ve-annotations circle').length,
    folds: document.querySelectorAll('.ve-annotations [data-role="fold"]').length,
  }));
  check(
    '20b. its pleated variation draws three pieces — topside, underside and the drafted waistband',
    pleated.pieces === 3 && pleated.marks === 41,
    `${pleated.pieces} pieces, ${pleated.marks} marks`,
  );

  await page.selectOption('select', 'first-course-plus-fours-trousers');
  await page.waitForTimeout(400);
  const plusFours = await page.evaluate(() => ({
    pieces: document.querySelectorAll('[data-piece-id]').length,
    marks: document.querySelectorAll('.ve-annotations circle').length,
    small: document.querySelector('#ve-m-small')?.textContent ?? '',
    knee: document.querySelector('#ve-m-knee'),
    problem: document.querySelector('.ve-draftbar__problem')?.textContent ?? '',
  }));
  check(
    '20c. and its plus-fours draws four — the two shaped pieces, the waistband and the garter',
    plusFours.pieces === 4 && plusFours.marks === 53,
    `${plusFours.pieces} pieces, ${plusFours.marks} marks`,
  );
  check(
    '20d. switching within one book swaps the panel to five fields and drops the knee',
    plusFours.small === '12 1/2' && plusFours.knee === null && plusFours.problem === '',
    `small ${plusFours.small}, knee field ${plusFours.knee === null ? 'absent' : 'PRESENT'}, problem "${plusFours.problem}"`,
  );

  // Vincent and Iley's trouser, back on the six-field panel after the plus-fours' five.
  await page.selectOption('select', 'vincent-fly-front-trousers');
  await page.waitForTimeout(400);
  const vincent = await page.evaluate(() => ({
    pieces: document.querySelectorAll('[data-piece-id]').length,
    marks: document.querySelectorAll('.ve-annotations circle').length,
    sewing: document.querySelectorAll('.ve-sewing path').length,
    knee: document.querySelector('#ve-m-knee')?.textContent ?? null,
  }));
  check(
    '20e. Vincent\'s fly-front trousers draw two pieces, their 37 points and both sewing lines, with the knee field back',
    vincent.pieces === 2 && vincent.marks === 37 && vincent.sewing === 2 && vincent.knee === '18',
    `${vincent.pieces} pieces, ${vincent.marks} marks, ${vincent.sewing} sewing lines, knee ${vincent.knee}`,
  );

}

// ------------------------- 21. the Müller waistcoat, a metric non-trouser
//
// What only a browser can say: that a draft which is **both** a new garment and a
// new measures type reaches the picker with the right panel: `DraftModule.units` and
// a three-field measures type arriving together. A panel that fell back to the
// trousers' fields, or formatted a centimetre as a fraction of an inch, fails here.
{
  await page.selectOption('select', 'muller-basic-waistcoat');
  await page.waitForTimeout(400);

  const drawn = await page.evaluate(() => ({
    pieces: document.querySelectorAll('[data-piece-id]').length,
    marks: document.querySelectorAll('.ve-annotations circle').length,
    sewing: document.querySelectorAll('.ve-sewing path').length,
    chest: document.querySelector('#ve-m-chest')?.textContent ?? '',
    height: document.querySelector('#ve-m-bodyHeight')?.textContent ?? '',
    seat: document.querySelector('#ve-m-seat'),
    problem: document.querySelector('.ve-draftbar__problem')?.textContent ?? '',
  }));
  check(
    '21a. the Müller waistcoat draws its back and front, its points and both sewing lines',
    drawn.pieces === 2 && drawn.marks > 0 && drawn.sewing === 2,
    `${drawn.pieces} pieces, ${drawn.marks} marks, ${drawn.sewing} sewing lines`,
  );
  check(
    '21b. and the panel takes its three metric fields — no seat, and centimetres not sixteenths',
    drawn.chest === '100' && drawn.height === '177' && drawn.seat === null && drawn.problem === '',
    `chest "${drawn.chest}", height "${drawn.height}", seat field ${drawn.seat === null ? 'absent' : 'PRESENT'}, problem "${drawn.problem}"`,
  );

}

// 21b. The Müller suit jacket, THREE body pieces a side.
//
// What only a browser can say: that a five-field metric measures type and a draft
// whose `draft()` hands back three pieces both arrive intact. The waistcoat above
// covers `units: 'cm'` with three fields; this covers the picker not truncating a
// piece list at two, and the hip and sleeve fields — which the waistcoat does not
// have — appearing beside the other three.
{
  await page.selectOption('select', 'muller-basic-jacket');
  await page.waitForTimeout(400);

  const drawn = await page.evaluate(() => ({
    pieces: document.querySelectorAll('[data-piece-id]').length,
    sewing: document.querySelectorAll('.ve-sewing path').length,
    chest: document.querySelector('#ve-m-chest')?.textContent ?? '',
    hip: document.querySelector('#ve-m-hip')?.textContent ?? '',
    sleeve: document.querySelector('#ve-m-sleeveLength')?.textContent ?? '',
    problem: document.querySelector('.ve-draftbar__problem')?.textContent ?? '',
  }));
  check(
    '21c. the Müller jacket draws all three of its pieces, with a sewing line each',
    drawn.pieces === 3 && drawn.sewing === 3,
    `${drawn.pieces} pieces, ${drawn.sewing} sewing lines`,
  );
  check(
    '21d. and the panel takes its five metric fields, hip and sleeve length included',
    drawn.chest === '100' && drawn.hip === '102' && drawn.sleeve === '64' && drawn.problem === '',
    `chest "${drawn.chest}", hip "${drawn.hip}", sleeve "${drawn.sleeve}", problem "${drawn.problem}"`,
  );
}

// 21e. ...and that block cut as a two-button lounge, pp. 101-102 — a front CUT AWAY
//      and a collar of its own.
//
// What only a browser can say: that a FOURTH piece arrives, that the collar's
// overlapping layout does not swallow the front, and that a draft whose front edge comes off a committed trace file still
// renders when the app is served rather than tested.
{
  await page.selectOption('select', 'muller-two-button-jacket');
  await page.waitForTimeout(400);

  const cut = await page.evaluate(() => ({
    pieces: document.querySelectorAll('[data-piece-id]').length,
    sewing: document.querySelectorAll('.ve-sewing path').length,
    problem: document.querySelector('.ve-draftbar__problem')?.textContent ?? '',
  }));
  check(
    '21e. the two-button jacket draws all four of its pieces, the collar included',
    cut.pieces === 4 && cut.sewing === 4 && cut.problem === '',
    `${cut.pieces} pieces, ${cut.sewing} sewing lines, problem "${cut.problem}"`,
  );
}

// 21f. MTOC's morning coat, Diagram 27 — a BODY-COAT, cut across at the
//      waist.
//
// What only a browser can say: that four pieces on ONE measures type still all
// arrive (the Müller two-button's four are on a metric type and a different panel),
// and that a draft whose skirt is drawn only from three points and two guide lines
// renders through the served app rather than only in a test.
{
  await page.selectOption("select", "mtoc2-naval-cape");
  await page.waitForTimeout(400);
  const pieces = await page.locator("[data-piece-id]").count();
  check("Diagram 66 draws back, combined fronts and Prussian collar", pieces === 3, String(pieces));
}
{
  await page.selectOption('select', 'mtoc-morning-coat');
  await page.waitForTimeout(400);

  const body = await page.evaluate(() => ({
    pieces: document.querySelectorAll('[data-piece-id]').length,
    sewing: document.querySelectorAll('.ve-sewing path').length,
    length: document.querySelector('#ve-m-fullLength')?.textContent ?? '',
    problem: document.querySelector('.ve-draftbar__problem')?.textContent ?? '',
  }));
  check(
    '21f. the morning coat draws back, sidebody, forepart and skirt, with a sewing line each',
    body.pieces === 4 && body.sewing === 4 && body.problem === '',
    `${body.pieces} pieces, ${body.sewing} sewing lines, problem "${body.problem}"`,
  );
  check(
    "21g. and the panel takes its own 40in length, not the lounge's 29in",
    body.length === '40',
    `full length "${body.length}"`,
  );
}

// 21h. MTOC's overcoat, Diagram 29 — Ch XI's block, whose SCALES come off a body
//      two sizes bigger than the one entered.
//
// What only a browser can say: that the same eight fields the lounges take still
// drive a coat that finishes nine inches over the chest entered, and that a 46in draft
// with a vent marked outside its own centre back seam still renders through the served
// app with two pieces and two sewing lines.
{
  await page.selectOption('select', 'mtoc-db-overcoat');
  await page.waitForTimeout(400);

  const body = await page.evaluate(() => ({
    pieces: document.querySelectorAll('[data-piece-id]').length,
    sewing: document.querySelectorAll('.ve-sewing path').length,
    length: document.querySelector('#ve-m-fullLength')?.textContent ?? '',
    problem: document.querySelector('.ve-draftbar__problem')?.textContent ?? '',
  }));
  check(
    '21h. the overcoat draws a back and a forepart, with a sewing line each',
    body.pieces === 2 && body.sewing === 2 && body.problem === '',
    `${body.pieces} pieces, ${body.sewing} sewing lines, problem "${body.problem}"`,
  );
  check(
    "21i. and it takes its own 45.5in length, not the lounge's 29in",
    body.length === '45 1/2',
    `full length "${body.length}"`,
  );
}

// 21j. Vincent and Iley's lounge — a DIRECT-MEASURE coat, its own eleven measures.
//
// What only a browser can say: that a measures type with the front-shoulder and
// over-shoulder sweeps in it draws through the served app with both pieces and a sewing
// line each, and its fields arrive with the book's own figures.
{
  await page.selectOption('select', 'vincent-lounge-jacket');
  await page.waitForTimeout(400);

  const body = await page.evaluate(() => ({
    pieces: document.querySelectorAll('[data-piece-id]').length,
    sewing: document.querySelectorAll('.ve-sewing path').length,
    overShoulder: document.querySelector('#ve-m-overShoulder')?.textContent ?? '',
    problem: document.querySelector('.ve-draftbar__problem')?.textContent ?? '',
  }));
  check(
    '21j. the Vincent lounge draws a back and a forepart, with a sewing line each',
    body.pieces === 2 && body.sewing === 2 && body.problem === '',
    `${body.pieces} pieces, ${body.sewing} sewing lines, problem "${body.problem}"`,
  );
  check(
    '21k. and takes its over-shoulder measure, 17in',
    body.overShoulder === '17',
    `over-shoulder "${body.overShoulder}"`,
  );
}

// 21l. ...and its sleeve, drafted off that coat's armhole by four measures of the scye.
{
  await page.selectOption('select', 'vincent-sleeve');
  await page.waitForTimeout(400);

  const body = await page.evaluate(() => ({
    pieces: document.querySelectorAll('[data-piece-id]').length,
    sewing: document.querySelectorAll('.ve-sewing path').length,
    problem: document.querySelector('.ve-draftbar__problem')?.textContent ?? '',
  }));
  check(
    '21l. the Vincent sleeve draws a topsleeve and an undersleeve, with a sewing line each',
    body.pieces === 2 && body.sewing === 2 && body.problem === '',
    `${body.pieces} pieces, ${body.sewing} sewing lines, problem "${body.problem}"`,
  );
}

// 22. A reload comes back to the view that was on screen — the sample, the tool
//     and the toggles. This is what a Vite hot reload is, so getting it wrong
//     means every edit to a draft file yanks the tailor back to Normal Trousers
//     in measure mode mid-check.
{
  await page.selectOption('select', 'muller-basic-waistcoat');
  await page.waitForTimeout(400);
  await page.keyboard.press('i');
  await page.click('text=Comb');
  await page.waitForTimeout(300);
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(400);
  const back = await page.inputValue('select');
  check('22a. a reload comes back to the sample that was showing', back === 'muller-basic-waistcoat', back);

  const view = await page.evaluate(() => ({
    tool: document.querySelector('.ve-toolbar button[aria-pressed="true"]')?.textContent ?? '',
    inspectorOpen: !document.querySelector('.ve-inspector')?.hidden,
    comb: document.querySelector('#ve-show-comb')?.checked ?? false,
  }));
  check(
    '22c. and so do the tool, its panel and the toggles',
    view.tool.startsWith('Inspect') && view.inspectorOpen && view.comb,
    `tool "${view.tool}", inspector open ${view.inspectorOpen}, comb ${view.comb}`,
  );
  // Put the view back the way the later sections expect it.
  await page.click('text=Measure');
  await page.click('text=Comb');
  await page.waitForTimeout(300);

  // Per tab, so it is where you were looking rather than a saved preference.
  const fresh = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await fresh.goto(BASE_URL, { waitUntil: 'networkidle' });
  await fresh.waitForTimeout(400);
  const started = await fresh.inputValue('select');
  check('22b. and a new tab still opens on the default draft', started === 'cpg-normal-trousers', started);
  await fresh.close();
}

// ------------------------- 23. the plate panel
//
// What only a browser can say: that the committed plate image actually loads
// at its dev-server URL for the draft on screen, and that the toggle opens and
// closes the column.
{
  await page.selectOption('select', 'cpg-normal-trousers');
  await page.waitForTimeout(400);

  check(
    '23a. the plate column is closed until asked for',
    await page.evaluate(() => document.querySelector('.ve-plate').hidden),
  );

  await page.click('text=Plate');
  await page.waitForTimeout(600);
  const plate = await page.evaluate(() => {
    const img = document.querySelector('.ve-plate__img');
    return {
      hidden: document.querySelector('.ve-plate').hidden,
      loaded: img.complete && img.naturalWidth > 0,
      caption: document.querySelector('.ve-plate__caption')?.textContent ?? '',
    };
  });
  check(
    "23b. the toggle opens it and Diagram 1's engraving loads",
    !plate.hidden && plate.loaded && plate.caption === 'Diagram 1',
    `hidden ${plate.hidden}, loaded ${plate.loaded}, caption "${plate.caption}"`,
  );

  // Switching draft swaps the plate with the sample.
  await page.selectOption('select', 'muller-one-pleat-trousers');
  await page.waitForTimeout(600);
  const swapped = await page.evaluate(() => {
    const img = document.querySelector('.ve-plate__img');
    return { loaded: img.complete && img.naturalWidth > 0, src: img.getAttribute('src') };
  });
  check(
    "23c. switching draft loads that draft's own figure page",
    swapped.loaded && swapped.src === '/docs/sources/muller/one-pleat-trousers/figure-p18.png',
    `loaded ${swapped.loaded}, src ${swapped.src}`,
  );

  await page.click('text=Plate');
  await page.waitForTimeout(300);
  check(
    '23d. and the toggle closes the column',
    await page.evaluate(() => document.querySelector('.ve-plate').hidden),
  );
}

// ------------------------- 24. the plate overlay, through its frame
//
// What only a browser can say: that a committed frame file is found beside the
// plate, that switching the overlay on puts the <image> under the pieces with
// the frame's transform, and that Spread hides it — an overlay under scattered
// pieces would be a lie.
{
  await page.selectOption('select', 'first-course-plain-top-trousers');
  await page.waitForTimeout(400);
  await page.click('text=Plate');
  await page.waitForTimeout(800);

  const offered = await page.evaluate(() => ({
    rowHidden: document.querySelector('.ve-plate__overlay-row')?.hidden ?? null,
    provenance: document.querySelector('.ve-plate__provenance')?.textContent ?? '',
    drawn: !!document.querySelector('.ve-plate-layer image[href]'),
  }));
  check(
    "24a. a framed plate offers the overlay, grid-proven, and draws nothing until asked",
    offered.rowHidden === false && offered.provenance === 'grid-proven' && !offered.drawn,
    `row hidden ${offered.rowHidden}, provenance "${offered.provenance}", drawn ${offered.drawn}`,
  );

  await page.check('#ve-plate-overlay');
  await page.waitForTimeout(400);
  const on = await page.evaluate(() => {
    const image = document.querySelector('.ve-plate-layer image');
    return {
      href: image?.getAttribute('href') ?? '',
      transform: image?.getAttribute('transform') ?? '',
      display: document.querySelector('.ve-plate-layer')?.getAttribute('display') ?? '',
    };
  });
  check(
    '24b. switching it on lays the plate under the draft through the frame matrix',
    on.href.endsWith('/docs/sources/first-course/plain-top-trousers/plate-p13.png') &&
      on.transform.includes('matrix(') &&
      on.display !== 'none',
    `href ${on.href}, transform ${on.transform.slice(0, 30)}..., display "${on.display}"`,
  );

  await page.click('text=Spread');
  await page.waitForTimeout(400);
  const spread = await page.evaluate(
    () => document.querySelector('.ve-plate-layer')?.getAttribute('display') ?? '',
  );
  check('24c. Spread hides the overlay', spread === 'none', `display "${spread}"`);
  await page.click('text=Spread');
  await page.waitForTimeout(300);

  await page.uncheck('#ve-plate-overlay');
  await page.waitForTimeout(300);
  const off = await page.evaluate(
    () => document.querySelector('.ve-plate-layer')?.getAttribute('display') ?? '',
  );
  check('24d. and unchecking clears it', off === 'none', `display "${off}"`);

  // Hand placement: Alt-drag lays the plate off its frame, Alt-double-click
  // puts it back — the sleeve's Section B is a different sleeve, and where
  // the plate sits there is the tailor's judgment.
  await page.check('#ve-plate-overlay');
  await page.waitForTimeout(300);
  const before = await page.evaluate(
    () => document.querySelector('.ve-plate-layer image')?.getAttribute('transform') ?? '',
  );
  const svg = await page.locator('.ve-canvas svg').first().boundingBox();
  await page.keyboard.down('Alt');
  await page.mouse.move(svg.x + 400, svg.y + 300);
  await page.mouse.down();
  await page.mouse.move(svg.x + 470, svg.y + 340, { steps: 3 });
  await page.mouse.up();
  await page.keyboard.up('Alt');
  await page.waitForTimeout(300);
  const laid = await page.evaluate(() => ({
    transform: document.querySelector('.ve-plate-layer image')?.getAttribute('transform') ?? '',
    status: document.querySelector('.ve-status__message')?.textContent ?? '',
  }));
  check(
    '24e. Alt-drag lays the plate by hand and reports the offset',
    laid.transform !== before && laid.status.includes('off its frame'),
    `status "${laid.status}"`,
  );
  await page.keyboard.down('Alt');
  await page.mouse.dblclick(svg.x + 400, svg.y + 300);
  await page.keyboard.up('Alt');
  await page.waitForTimeout(300);
  const back = await page.evaluate(
    () => document.querySelector('.ve-plate-layer image')?.getAttribute('transform') ?? '',
  );
  check('24f. Alt-double-click puts it back on its frame', back === before);
  await page.uncheck('#ve-plate-overlay');

  await page.click('text=Plate');
  await page.waitForTimeout(200);
}

// ------------------------- 25. a plate that cannot carry a frame
//
// The LAB lounge's only drawing is a photograph taken at an angle of a paper
// draft, so no frame will rectify it and the module says so with
// `source.plateUnframed`. The panel has to say the true thing rather than go
// quiet: the photograph on screen, the Overlay box THERE but disabled, and the
// reason on it. A hidden row would read as "this draft has no plate".
{
  await page.selectOption('select', 'lab-lounge-jacket');
  await page.waitForTimeout(400);
  await page.click('text=Plate');
  await page.waitForTimeout(800);

  const unframed = await page.evaluate(() => {
    const img = document.querySelector('.ve-plate__img');
    const box = document.querySelector('#ve-plate-overlay');
    return {
      loaded: img.complete && img.naturalWidth > 0,
      src: img.getAttribute('src'),
      rowHidden: document.querySelector('.ve-plate__overlay-row')?.hidden ?? null,
      disabled: box?.disabled ?? null,
      checked: box?.checked ?? null,
      provenance: document.querySelector('.ve-plate__provenance')?.textContent ?? '',
      why: box?.closest('label')?.title ?? '',
      drawn: !!document.querySelector('.ve-plate-layer image[href]'),
    };
  });
  check(
    '25a. the photograph loads even though it can never be laid under the draft',
    unframed.loaded && unframed.src === '/docs/sources/lab/lounge-jacket/diagram.jpg',
    `loaded ${unframed.loaded}, src ${unframed.src}`,
  );
  check(
    '25b. the Overlay box is shown DISABLED, unchecked, with the reason on it',
    unframed.rowHidden === false &&
      unframed.disabled === true &&
      unframed.checked === false &&
      unframed.provenance === 'no frame' &&
      unframed.why.includes('perspective') &&
      !unframed.drawn,
    `row hidden ${unframed.rowHidden}, disabled ${unframed.disabled}, checked ${unframed.checked}, ` +
      `provenance "${unframed.provenance}", drawn ${unframed.drawn}`,
  );

  // ...and going back to a framed plate re-arms it, which is what a shared
  // control that is disabled per draft is easy to get wrong.
  await page.selectOption('select', 'first-course-plain-top-trousers');
  await page.waitForTimeout(800);
  const rearmed = await page.evaluate(() => {
    const box = document.querySelector('#ve-plate-overlay');
    return {
      disabled: box?.disabled ?? null,
      provenance: document.querySelector('.ve-plate__provenance')?.textContent ?? '',
    };
  });
  check(
    '25c. and switching back to a framed plate re-arms the box',
    rearmed.disabled === false && rearmed.provenance === 'grid-proven',
    `disabled ${rearmed.disabled}, provenance "${rearmed.provenance}"`,
  );

  await page.click('text=Plate');
  await page.waitForTimeout(200);
}

// ------------------------- 26. the Pocket CPG's 19th edition
//
// Two editions of one book are registered side by side: two drafts of the same
// garment, from the same author, differing in figures rather than in
// construction. What only a browser can say is that the 19th reaches the list
// under its own name and draws — and that its plate, which is a forum scan
// rather than a PDF render, loads and lays under the draft through its committed frame.
{
  await page.selectOption('select', 'cpg19-normal-trousers');
  await page.waitForTimeout(400);

  const drawn = await page.evaluate(() => ({
    pieces: document.querySelectorAll('[data-piece-id]').length,
    marks: document.querySelectorAll('.ve-annotations circle').length,
    sewing: document.querySelectorAll('.ve-sewing path').length,
  }));
  check(
    '26a. the 19th edition\'s Diagram 1 draws two pieces, its 35 points and both sewing lines',
    drawn.pieces === 2 && drawn.marks === 35 && drawn.sewing === 2,
    `${drawn.pieces} pieces, ${drawn.marks} marks, ${drawn.sewing} sewing lines`,
  );

  await page.click('text=Plate');
  await page.waitForTimeout(800);
  const plate = await page.evaluate(() => {
    const img = document.querySelector('.ve-plate__img');
    const box = document.querySelector('#ve-plate-overlay');
    return {
      src: img?.getAttribute('src') ?? '',
      loaded: !!img && img.complete && img.naturalWidth > 0,
      disabled: box?.disabled ?? null,
      provenance: document.querySelector('.ve-plate__provenance')?.textContent ?? '',
    };
  });
  check(
    '26b. its scan loads and the Overlay box is armed by the grid-proven frame',
    plate.loaded &&
      plate.src === '/docs/sources/cpg19/diagram-1-normal/diagram-1.png' &&
      plate.disabled === false &&
      plate.provenance === 'grid-proven',
    `src ${plate.src}, loaded ${plate.loaded}, disabled ${plate.disabled}, provenance "${plate.provenance}"`,
  );

  await page.click('text=Plate');
  await page.waitForTimeout(200);

  // The sliders: every CPG trouser draft now declares the figures its crotch run is
  // shaped by, and the point of declaring them is that they are moved in front of the
  // plate. So: a row per figure, and moving one has to redraw the pieces.
  const figures = await page.evaluate(() => ({
    rows: document.querySelectorAll('.ve-figures__row').length,
    open: document.querySelectorAll('.ve-figures__open li').length,
  }));
  check(
    '26d. it declares its crotch-run figures, each with a slider, and its open list',
    figures.rows > 0 && figures.open > 0,
    `${figures.rows} sliders, ${figures.open} open questions`,
  );
  {
    // Both pieces, joined: the first slider is the SEAT hump, which shapes the
    // underside's half of the crotch run and leaves the topside alone.
    const outlines = async () => (await pieces()).map((x) => x.d).join('|');
    const before = await outlines();
    await page.evaluate(() => {
      const input = document.querySelector('.ve-figures__row input[type=range]');
      input.value = String(Number(input.value) + Number(input.step) * 6);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await page.waitForTimeout(400);
    check('26e. moving the seat-hump slider redraws the underside', (await outlines()) !== before);
  }

  // And its pleated draft, which is the one with a third piece.
  await page.selectOption('select', 'cpg19-pleated-trousers');
  await page.waitForTimeout(400);
  const pleated19 = await page.evaluate(() => ({
    pieces: document.querySelectorAll('[data-piece-id]').length,
    marks: document.querySelectorAll('.ve-annotations circle').length,
  }));
  check(
    '26c. its pleated draft draws topside, underside, the waistband and its 30 marks',
    pleated19.pieces === 3 && pleated19.marks === 30,
    `${pleated19.pieces} pieces, ${pleated19.marks} marks`,
  );
}

// ------------------------- 27. the Pocket CPG's 18th edition
//
// The 17th's tables with a few records replaced, drawn by the 17th's builders, and
// laid on the 17th's plate: the 18th prints the same engraving block. So what a
// browser can say is that it reaches the list under its own key, draws, and that the
// 17th's plate arms the Overlay under it.
{
  await page.selectOption('select', 'cpg18-pleated-trousers');
  await page.waitForTimeout(400);
  const pleated18 = await page.evaluate(() => ({
    pieces: document.querySelectorAll('[data-piece-id]').length,
    marks: document.querySelectorAll('.ve-annotations circle').length,
  }));
  check(
    '27a. the 18th edition\'s pleated draft draws topside, underside and the waistband',
    pleated18.pieces === 3 && pleated18.marks > 0,
    `${pleated18.pieces} pieces, ${pleated18.marks} marks`,
  );

  await page.click('text=Plate');
  await page.waitForTimeout(800);
  const plate = await page.evaluate(() => {
    const img = document.querySelector('.ve-plate__img');
    const box = document.querySelector('#ve-plate-overlay');
    return {
      src: img?.getAttribute('src') ?? '',
      loaded: !!img && img.complete && img.naturalWidth > 0,
      disabled: box?.disabled ?? null,
    };
  });
  check(
    '27b. the 17th\'s scan of the same block loads under it and arms the Overlay box',
    plate.loaded && plate.src === '/docs/sources/cpg/diagram-3-pleated/diagram-3.png' && plate.disabled === false,
    `src ${plate.src}, loaded ${plate.loaded}, disabled ${plate.disabled}`,
  );
  await page.click('text=Plate');
  await page.waitForTimeout(200);
}

// ------------------------- 28. Vincent and Iley's vest
//
// A measures type of eight fields with primed point ids, and a plate holding two diagrams
// under one frame: the forepart's O′ is laid where the engraver put Diagram 2.
{
  await page.selectOption('select', 'vincent-single-breasted-waistcoat');
  await page.waitForTimeout(400);
  const vest = await page.evaluate(() => ({
    pieces: document.querySelectorAll('[data-piece-id]').length,
    marks: document.querySelectorAll('.ve-annotations circle').length,
    scye: document.querySelector('#ve-m-scyeDepth')?.textContent ?? '',
    over: document.querySelector('#ve-m-overShoulder')?.textContent ?? '',
    problem: document.querySelector('.ve-draftbar__problem')?.textContent ?? '',
  }));
  check(
    '28a. the Vincent vest draws back and forepart, with depth of scye and over-shoulder in the panel',
    vest.pieces === 2 && vest.marks > 0 && vest.scye === '9' && vest.over === '17' && vest.problem === '',
    `${vest.pieces} pieces, ${vest.marks} marks, scye "${vest.scye}", over-shoulder "${vest.over}", problem "${vest.problem}"`,
  );

  await page.click('text=Plate');
  await page.waitForTimeout(800);
  const plate = await page.evaluate(() => {
    const img = document.querySelector('.ve-plate__img');
    const box = document.querySelector('#ve-plate-overlay');
    return { loaded: !!img && img.complete && img.naturalWidth > 0, disabled: box?.disabled ?? null };
  });
  check(
    '28b. its plate loads and arms the Overlay box',
    plate.loaded && plate.disabled === false,
    `loaded ${plate.loaded}, disabled ${plate.disabled}`,
  );
  await page.click('text=Plate');
  await page.waitForTimeout(200);
}

// ------------------------------------------ 29. altering from a held pattern
//
// Hold the lounge at its example, take the chest up two inches: the held outline is
// dashed underneath, and the centre line squared down from 22 ("½ chest measure plus
// 2¾"") is listed as moving an inch.
{
  await page.selectOption('select', 'mtoc-lounge-jacket');
  await page.waitForTimeout(400);
  await page.click('.ve-held button');
  await customMode();
  await page.fill('#ve-m-chest', '38');
  await page.press('#ve-m-chest', 'Enter');
  await page.waitForTimeout(600);
  const held = await page.evaluate(() => ({
    ghosts: document.querySelectorAll('[data-ghost-key^="held:"]').length,
    pieces: document.querySelectorAll('[data-piece-id]').length,
    row30: [...document.querySelectorAll('.ve-held__move')].map((li) => li.textContent).find((t) => t?.startsWith('30 ')) ?? '',
  }));
  check(
    '29a. a held lounge taken up two inches of chest lists 30 an inch right, over the held outline',
    held.ghosts === held.pieces && held.row30 === '30 1" right',
    `${held.ghosts} ghosts for ${held.pieces} pieces, row "${held.row30}"`,
  );
  await page.selectOption('select', 'mtoc-plain-top-trousers');
  await page.waitForTimeout(400);
  const after = await page.evaluate(() => ({
    ghosts: document.querySelectorAll('[data-ghost-key^="held:"]').length,
    button: document.querySelector('.ve-held button')?.textContent ?? '',
  }));
  check('29b. loading another draft lets go of the held pattern', after.ghosts === 0 && after.button === 'Hold', JSON.stringify(after));
}

// ------------------------------------------ 30. a customer's measure sheet
//
// Save a lounge at chest 41 for a named customer, load another draft, open the sheet:
// the lounge comes back at 41 under the same name, and the status says whose it is.
{
  await page.selectOption('select', 'mtoc-lounge-jacket');
  await page.waitForTimeout(400);
  await customMode();
  await page.fill('#ve-m-chest', '41');
  await page.press('#ve-m-chest', 'Enter');
  await page.fill('#ve-sheet-customer', 'A. Test');
  await page.waitForTimeout(300);
  const [saved] = await Promise.all([page.waitForEvent('download'), page.click('text=Save sheet')]);
  const name = saved.suggestedFilename();
  const path = await saved.path();
  await page.selectOption('select', 'mtoc-plain-top-trousers');
  await page.fill('#ve-sheet-customer', '');
  await page.waitForTimeout(400);
  await page.setInputFiles('.ve-sheet input[type=file]', path);
  await page.waitForTimeout(800);
  const opened = await page.evaluate(() => ({
    draft: document.querySelector('select')?.value ?? '',
    chest: document.querySelector('#ve-m-chest')?.value ?? '',
    customer: document.querySelector('#ve-sheet-customer')?.value ?? '',
    status: document.querySelector('.ve-status__message')?.textContent ?? '',
  }));
  check(
    '30a. a saved measure sheet opens back to its draft, measures and customer',
    /^a-test-mtoc-lounge-jacket-\d{4}-\d\d-\d\d\.json$/.test(name) &&
      opened.draft === 'mtoc-lounge-jacket' &&
      opened.chest === '41' &&
      opened.customer === 'A. Test' &&
      opened.status.startsWith('Opened A. Test'),
    `${name}; ${JSON.stringify(opened)}`,
  );
}

check('no console errors at any point', errors.length === 0, errors.join(' / '));

await browser.close();

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
process.exit(failed.length === 0 ? 0 : 1);
