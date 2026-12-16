/**
 * `scripts/plate.py` against the figures the repo quotes from it.
 *
 * ---------------------------------------------------------------------------
 * WHY THIS TEST EXISTS
 * ---------------------------------------------------------------------------
 * Three places state this plate's calibration: `landmarks.json`'s `fit` block, the
 * table in the waistcoat README, and — since the picker was built — a page that shows
 * the numbers live. Only one of them computes anything. `docs/mistakes.md` §17 is what
 * happens next: **the duplicate goes stale, not the original**, and it had already
 * happened here — the committed `fit` block was fitted from nineteen landmarks and the
 * file has had twenty for some time, so it read 0.119in rms where the fit gives 0.115.
 *
 * So: the block is asserted to be what `plate.py` prints, to the precision it is
 * written at. The picker never re-implements the fit — it shells out to this same
 * script on every click — which leaves this as the only pin needed.
 *
 * The second test is the one that matters most. It replays the actual mistake: the dot
 * given for 3 was A's, a hundred pixels away, and it survived four rounds of looking.
 * It goes through `draftPoints` exactly as the picker does, so the candidates include
 * points that are not landmarks, and it pins the sentence the detector answers with.
 *
 * If `python3` or numpy is missing the suite skips these rather than failing: the
 * plate tools have always been documented as needing both, and a machine without them
 * cannot run the thing under test.
 */

import { describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { draftPoints } from '../../scripts/dumpPoints';

const DOC = 'docs/sources/mtoc/single-breasted-waistcoat/landmarks.json';

type Fit = {
  px: number[];
  py: number[];
  px_per_in_horizontal: number;
  px_per_in_vertical: number;
  rotation_deg: number;
  horizontal_stretch: number;
  axes_apart_deg: number;
  residual_mean_in: number;
  residual_worst_in: number;
};

type Analysis = Omit<Fit, 'rotation_deg' | 'horizontal_stretch'> & {
  horizontal_deg: number;
  vertical_deg: number;
  aspect: number;
  swaps: { id: string; other: string; gap_in: number; own_in: number }[];
};

const havePython = ((): boolean => {
  try {
    execFileSync('python3', ['-c', 'import numpy'], { encoding: 'utf8' });
    return true;
  } catch {
    return false;
  }
})();

function calibrate(docPath: string, pointsPath?: string): Analysis {
  const args = ['scripts/plate.py', 'calibrate', docPath];
  if (pointsPath !== undefined) args.push(pointsPath);
  args.push('--json');
  return JSON.parse(execFileSync('python3', args, { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 }));
}

/** A scratch copy of the landmark file, and the waistcoat's points beside it. */
function scratch(mutate: (doc: { landmarks: Record<string, { px: [number, number] }> }) => void): [string, string] {
  const dir = mkdtempSync(`${tmpdir()}/plate-test-`);
  const doc = JSON.parse(readFileSync(DOC, 'utf8'));
  mutate(doc);
  writeFileSync(`${dir}/landmarks.json`, JSON.stringify(doc));
  writeFileSync(`${dir}/points.json`, JSON.stringify(draftPoints('waistcoat')));
  return [`${dir}/landmarks.json`, `${dir}/points.json`];
}

describe.skipIf(!havePython)('the plate fit, as plate.py computes it', () => {
  it('is what landmarks.json says it is, to the decimal place it says it to', () => {
    const committed: Fit = JSON.parse(readFileSync(DOC, 'utf8')).fit;
    const a = calibrate(DOC);

    // Half of the last written digit each time, which is what "written to 3dp" means.
    const near = (got: number, want: number, dp: number): void =>
      expect(Math.abs(got - want)).toBeLessThanOrEqual(0.5 * 10 ** -dp);

    for (const [i, want] of committed.px.entries()) near(a.px[i]!, want, i === 2 ? 2 : 3);
    for (const [i, want] of committed.py.entries()) near(a.py[i]!, want, i === 2 ? 2 : 3);
    near(a.px_per_in_horizontal, committed.px_per_in_horizontal, 2);
    near(a.px_per_in_vertical, committed.px_per_in_vertical, 2);
    near(a.aspect, committed.horizontal_stretch, 3);
    near(a.axes_apart_deg, committed.axes_apart_deg, 2);
    near(a.residual_mean_in, committed.residual_mean_in, 3);
    near(a.residual_worst_in, committed.residual_worst_in, 3);

    // `rotation_deg` is the one figure the fit does not hand over directly: the plate
    // has two axis rotations and this is its overall turn. Taken as their mean, which
    // is also how `refreshedFit` in scripts/platePicker.mjs writes it back.
    near((-a.horizontal_deg + a.vertical_deg) / 2, committed.rotation_deg, 1);
  });

  it('names A when the dot given for 3 is A’s — the mistake that was actually made', () => {
    // A's dot sits 101px right of 3's along the waist line, and the two were confused
    // by eye four times. Both are landmarks here, but the check is run against every
    // point the draft resolves, which is what catches the pairs where one of them
    // (C, 24) is not in the landmark set at all.
    const [doc, points] = scratch((d) => {
      d.landmarks['3']!.px = [499, 2500];
    });

    const { swaps } = calibrate(doc, points);
    expect(swaps).toHaveLength(1);
    expect(swaps[0]!.id).toBe('3');
    expect(swaps[0]!.other).toBe('A');
    expect(swaps[0]!.gap_in).toBeCloseTo(0.17, 2);
    expect(swaps[0]!.own_in).toBeCloseTo(0.6, 2);
  });

  it('suspects nothing about the landmarks as committed', () => {
    const [doc, points] = scratch(() => {});
    expect(calibrate(doc, points).swaps).toEqual([]);
  });
});
