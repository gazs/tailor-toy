/**
 * The picker's side of the four dev-server endpoints, and the shapes they carry.
 *
 * Every number in `Analysis` comes out of `scripts/plate.py --json`. Nothing here
 * computes a fit; `scripts/platePicker.mjs`'s header says why, and the short version is
 * that a second least squares in TypeScript is the duplicate that goes stale while the
 * committed one stays right (`docs/mistakes.md` §17).
 */

/** A point of the draft, in the draft's own space — y is **UP** from the top line. */
export type DraftPoint = { x: number; y: number };
export type DraftPoints = Record<string, DraftPoint>;

/** One landmark: where the dot is on the plate, and which drafted place it is. */
export type Landmark = {
  /** Centre of the drawn dot, in the plate image's own pixels. */
  px: [number, number];
  /** The draft coordinate, in inches, y **DOWN** from 0 — as the fit is stated. */
  in: [number, number];
  note?: string;
};

export type LandmarkDoc = {
  _comment?: string[];
  image: string;
  note?: string;
  /**
   * Which draft this plate belongs to — the key `scripts/dumpPoints.ts` knows it by.
   *
   * Optional only so an older landmark file still opens. When it is absent the picker
   * falls back to a remembered dropdown, and that is the state worth being wary of: a
   * plate checked against the wrong draft's points would make **every** landmark look
   * misplaced and the swap detector useless, and nothing on screen would say why. The
   * file knowing its own draft is one less thing to get silently wrong, which is the
   * same reason the landmark set is a file rather than a literal in a script.
   */
  draft?: string;
  landmarks: Record<string, Landmark>;
  fit?: Record<string, unknown>;
};

export type Analysis = {
  image: string | null;
  count: number;
  /** px = px[0]·x + px[1]·y + px[2], inches in, y DOWN. */
  px: [number, number, number];
  py: [number, number, number];
  px_per_in_horizontal: number;
  px_per_in_vertical: number;
  horizontal_deg: number;
  vertical_deg: number;
  aspect: number;
  axes_apart_deg: number;
  residual_mean_in: number;
  residual_worst_in: number;
  /** Worst first, which is the order plate.py prints and the order to read them in. */
  residuals: { id: string; in: number; px: [number, number]; note: string }[];
  /** Where the fit puts every point the draft resolves, in plate pixels. */
  predicted: Record<string, [number, number]>;
  swaps: { id: string; other: string; gap_in: number; own_in: number }[];
};

export type DocResponse = {
  file: string;
  doc: LandmarkDoc;
  /** Landmark ids in the order the *file* lists them; see `landmarkOrder` in the plugin. */
  order: string[];
  imageUrl: string;
};

async function json<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const payload: unknown = await res.json().catch(() => ({ error: `${res.status} ${res.statusText}` }));
  if (!res.ok) {
    const message = (payload as { error?: string }).error ?? `${res.status}`;
    throw new Error(message);
  }
  return payload as T;
}

const post = (url: string, obj: unknown): RequestInit => ({
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(obj),
});

export const listDocs = (): Promise<{ files: string[]; drafts: string[] }> => json('/__plate/docs');

export const loadDoc = (file: string): Promise<DocResponse> =>
  json(`/__plate/doc?file=${encodeURIComponent(file)}`);

export const loadPoints = (draft: string): Promise<DraftPoints> =>
  json(`/__plate/points?draft=${encodeURIComponent(draft)}`);

export const calibrate = (doc: LandmarkDoc, draft: string): Promise<Analysis> =>
  json('/__plate/calibrate', post('/__plate/calibrate', { doc, draft }));

export const save = (
  file: string,
  doc: LandmarkDoc,
  draft: string,
  order: string[],
): Promise<{ written: string; bytes: number }> =>
  json('/__plate/save', post('/__plate/save', { file, doc, draft, order }));

/** Apply a fit — not derive one. The coefficients are `plate.py`'s. */
export function toPlatePx(fit: Analysis, xIn: number, yDownIn: number): [number, number] {
  return [
    fit.px[0] * xIn + fit.px[1] * yDownIn + fit.px[2],
    fit.py[0] * xIn + fit.py[1] * yDownIn + fit.py[2],
  ];
}

/** Plate pixels to inches along the fitted horizontal — the unit every residual is quoted in. */
export const pxToIn = (fit: Analysis, px: number): number => px / fit.px_per_in_horizontal;
