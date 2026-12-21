import { unmirrored } from '../draft/sewingPlan';

type Run = {
  readonly join: string;
  readonly a: string;
  readonly b: string;
  readonly pairs: readonly (readonly [number, number])[];
};

export function isCoatFront(label: string) {
  const piece = unmirrored(label);
  return piece === 'forepart' || piece === 'front' || piece === 'front panel' || piece === 'side forepart';
}

export function coatArmhole(s: Run) {
  const piece = unmirrored(s.b);
  return s.join === 'armhole' && (piece === 'topsleeve' || piece === 'undersleeve');
}

// Both drafts walk the upper front into the shoulder and the back away
// from it. Müller's short continuation below FAN also belongs to the
// topsleeve, but is below the front pitch and must not restart the roll.
export function crownRuns<T extends Run>(seams: readonly T[]) {
  const top = seams.filter(s => s.join === 'armhole' && unmirrored(s.b) === 'topsleeve');
  return top.filter(s => unmirrored(s.a) === 'back' || (isCoatFront(s.a) &&
    top.some(back => back.b === s.b && unmirrored(back.a) === 'back' &&
      back.pairs[0]?.[1] === s.pairs.at(-1)?.[1])));
}
