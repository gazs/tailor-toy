// Damped least squares with finite differences. Columns and increments
// use the caller's normalised units, e.g. one inch or ten degrees.
function dot(a: number[], b: number[]) {
  return a.reduce((v, x, i) => v + x * b[i]!, 0);
}
function step(columns: number[][], error: number[], lambda: number) {
  const matrix = columns.map((v, i) => [
    ...columns.map((u, j) => dot(u, v) + (i === j ? lambda : 0)),
    -dot(v, error),
  ]);
  // Positive damping makes this symmetric system positive definite.
  for (let i = 0; i < matrix.length; i++) {
    const pivot = matrix[i]!,
      divisor = pivot[i]!;
    for (let j = i; j < pivot.length; j++) pivot[j] = pivot[j]! / divisor;
    for (const row of matrix) {
      if (row === pivot) continue;
      const factor = row[i]!;
      for (let j = i; j < row.length; j++) row[j] = row[j]! - factor * pivot[j]!;
    }
  }
  return matrix.map((row) => row.at(-1)!);
}

export function solve<T extends { error: number[] }>(
  initial: number[],
  sample: (x: number[]) => T | undefined,
) {
  let x = initial,
    best = sample(initial);
  if (!best) throw Error('Cannot align torso. Check photo framing.');
  let damping = 40;
  for (let iter = 0; iter < 9; iter++) {
    const error = best.error;
    const columns = x.map((_, j) => {
      for (const delta of [0.07, -0.07]) {
        const test = sample(x.map((v, i) => (i === j ? v + delta : v)));
        if (test) return test.error.map((v, i) => (v - error[i]!) / delta);
      }
      return error.map(() => 0);
    });
    let improved = false;
    for (let attempt = 0; attempt < 4; attempt++) {
      const dx = step(columns, error, damping);
      const next = x.map((v, i) => v + dx[i]!);
      const trial = sample(next);
      if (trial && dot(trial.error, trial.error) < dot(error, error)) {
        best = trial;
        x = next;
        damping = Math.max(1, damping * 0.4);
        improved = true;
        break;
      }
      damping *= 6;
    }
    if (!improved) break;
  }
  return best;
}
