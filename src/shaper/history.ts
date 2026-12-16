/**
 * **What the hand did, in the order it did it, so it can be walked back and forward.**
 *
 * One trail, not one per kind of thing: on the Shaper page a swing, a drag, a point dropped out
 * of the span and a locked portion are all things the tailor did to the same board, and an undo
 * that skipped over some of them would take the hand somewhere it never was.
 *
 * **A step is a settled gesture, not a keypress.** Holding an arrow to swing thirty degrees is
 * one thing done and should be one thing taken back, so a run of the same `kind` inside `RUN_MS`
 * extends the step already remembered rather than pushing another. A different kind, or a pause,
 * starts a new one; `kind: null` ends the run outright, which is what a pointer coming off the
 * paper does.
 *
 * Nothing here knows what a snapshot is. The page decides what fully determines its drawing and
 * hands one over; this only says when a new one is worth keeping.
 */

/** How long a run of the same gesture goes on being the same step, in milliseconds. */
export const RUN_MS = 500;

/** How many steps back the trail goes before the oldest is let go. */
const DEPTH = 200;

export interface Trail<T> {
  past: T[];
  future: T[];
  /** The gesture the last step was remembered for, or null where the run has been ended. */
  kind: string | null;
  /** When that step was last added to, on whatever clock the caller passes in. */
  at: number;
}

export function newTrail<T>(): Trail<T> {
  return { past: [], future: [], kind: null, at: 0 };
}

/**
 * Remember where things were before this gesture — unless it is more of the one already
 * remembered, in which case the step already on the trail is the one to come back to.
 *
 * Doing anything at all throws the redo branch away: the hand has taken the board somewhere
 * else, and the steps that were ahead of it are no longer ahead of anything.
 */
export function remember<T>(t: Trail<T>, before: T, kind: string, now: number): void {
  if (t.kind === kind && now - t.at < RUN_MS && t.past.length > 0) {
    t.at = now;
    return;
  }
  t.past.push(before);
  if (t.past.length > DEPTH) t.past.shift();
  t.future = [];
  t.kind = kind;
  t.at = now;
}

/** The step before this one, or null where there is none. `now` is what redo will come back to. */
export function undo<T>(t: Trail<T>, now: T): T | null {
  const back = t.past.pop();
  if (back === undefined) return null;
  t.future.push(now);
  // Whatever the hand does next is its own step: it must not merge into the run that was
  // interrupted to walk back.
  t.kind = null;
  return back;
}

/** The step after this one, or null where there is none. */
export function redo<T>(t: Trail<T>, now: T): T | null {
  const on = t.future.pop();
  if (on === undefined) return null;
  t.past.push(now);
  t.kind = null;
  return on;
}

/** End the run, so the next gesture is a step of its own however soon it comes. */
export function settle<T>(t: Trail<T>): void {
  t.kind = null;
}

/** A different shaper, a different edge, a different draft: nothing to walk back into. */
export function forget<T>(t: Trail<T>): void {
  t.past = [];
  t.future = [];
  t.kind = null;
}
