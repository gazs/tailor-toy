/**
 * Every registered draft's plate can actually be laid under it.
 *
 * The viewer's plate overlay is where a shape figure gets judged — the sliders in
 * `src/ui/figuresPanel.ts` are only worth having with the engraving underneath them, and
 * that is the gate a draft's whole pass now ends at. It needs three things on disk, and
 * a draft missing any of them shows an empty panel and no overlay checkbox, silently:
 *
 *   1. `source.plate` naming a committed image,
 *   2. that image actually being there,
 *   3. an `<image>-frame.json` beside it that parses as a frame.
 *
 * Nothing else notices. The draft compiles, every other suite passes, and the failure
 * shows up as a checkbox that is not there — which reads as "this draft has no plate"
 * rather than as "the frame was never written". `docs/mistakes.md` §25's silent
 * non-coverage, one floor down: the check that would catch a shape fault is the one
 * quietly switched off.
 *
 * The first draft this caught was the First Course lounge jacket: a committed plate, a
 * `drawn` table of seven spans measured off it, and no frame file — so the one draft
 * whose whole workflow was built around judging figures against the plate could not show
 * the plate.
 *
 * **One kind of plate cannot have a frame at all**, and says so: `source.plateUnframed`
 * (see `registry.ts`). A rectifying frame is a scale and an offset, and a photograph
 * taken at an angle of a paper draft is distorted by neither. Those are held to the
 * opposite requirement — the image on disk, a reason given, and **no** frame file beside
 * it — so that writing one later forces the sentence to be withdrawn rather than left
 * standing beside a frame that contradicts it.
 */

import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

import { DRAFT_MODULES } from '../../src/draft/modules';
import { parsePlateFrame } from '../../src/view/plateFrame';

/**
 * Whether a path is readable. `readFileSync` rather than `existsSync` because the repo
 * carries no `@types/node` and only the handful of members its own shim declares are
 * typed; a missing file is the throw either way.
 */
function present(path: string): boolean {
  try {
    readFileSync(path, 'utf8');
    return true;
  } catch {
    return false;
  }
}

/** `docs/…/diagram-15.png` -> `docs/…/diagram-15-frame.json`, the way `platePanel.ts` looks for it. */
function frameFor(plate: string): string {
  return plate.replace(/\.[a-z]+$/i, '-frame.json');
}

const withPlates = DRAFT_MODULES.filter(
  (m) => m.source.plate !== undefined && m.source.plateUnframed === undefined,
);
const unframed = DRAFT_MODULES.filter((m) => m.source.plateUnframed !== undefined);

describe('the plate overlay', () => {
  it('is offered by most drafts at all — a repo of plates nobody can lay down is the failure this guards', () => {
    expect(withPlates.length).toBeGreaterThan(DRAFT_MODULES.length / 2);
  });

  it.each(withPlates.map((m) => ({ name: m.name, module: m })))(
    'lays $name’s plate under it, through a committed frame',
    ({ module }) => {
      const plate = module.source.plate!;
      expect(present(plate), `${plate} is named by the module and not on disk`).toBe(true);

      const framePath = frameFor(plate);
      expect(
        present(framePath),
        `no ${framePath}. Write one with \`python3 scripts/plate.py frame <landmarks.json>\`, ` +
          'or prove it off the plate’s own construction lines — without it the viewer shows the ' +
          'plate beside the draft but cannot lay it under one, and every declared figure is judged blind.',
      ).toBe(true);

      const frame = parsePlateFrame(JSON.parse(readFileSync(framePath, 'utf8')));
      expect(frame, `${framePath} does not parse as a frame — it needs sx, bx, sy, by`).not.toBeNull();
      // `from` is what kind of claim the frame makes: proven off the plate's own
      // construction lines, or fitted to this repo's drafted points. The two are
      // different evidence and the panel prints which, so a frame that says neither is a
      // frame whose worth cannot be read off it.
      expect(frame!.from, `${framePath} does not say where it came from`).toBeTruthy();
    },
  );
});

describe('a plate that cannot carry a frame', () => {
  it.each(unframed.map((m) => ({ name: m.name, module: m })))(
    'shows $name’s plate beside the draft, with the reason it cannot go under it',
    ({ module }) => {
      const plate = module.source.plate;
      expect(plate, `${module.key} says why it has no frame but names no plate`).toBeDefined();
      expect(present(plate!), `${plate} is named by the module and not on disk`).toBe(true);
      // A sentence, not a shrug: the panel prints it, and "TODO" is not a finding.
      expect(module.source.plateUnframed!.length).toBeGreaterThan(40);
      expect(
        present(frameFor(plate!)),
        `${frameFor(plate!)} exists, so ${module.key} can be laid under its draft after all — ` +
          'drop `plateUnframed` rather than leaving a sentence that says it cannot.',
      ).toBe(false);
    },
  );
});
