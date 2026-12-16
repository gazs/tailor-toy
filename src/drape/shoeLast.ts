// Oxford sections in inches on the unstretched figure. Each row gives the
// forward position, half width, sole height, crown height and lateral centre.
// The centre follows the heel, the ball and finally the big toe. Use the same
// sections for the visible upper and the cloth collision envelope.
export const last = [
  [-1.91, .08, .58, 2.7, 4.09], [-1.82, .43, .58, 3, 4.09],
  [-1.55, .78, .58, 3.15, 4.10], [-1.18, 1.01, .58, 3.24, 4.13],
  [-.79, 1.17, .58, 3.3, 4.19], [-.39, 1.31, .58, 3.35, 4.28],
  [0, 1.41, .58, 3.4, 4.36], [.55, 1.45, .58, 3.5, 4.39],
  [1.3, 1.46, .58, 3.64, 4.41], [2, 1.47, .48, 3.8, 4.43],
  [2.4, 1.51, .34, 3.79, 4.45], [2.8, 1.56, .21, 3.48, 4.47],
  [3.2, 1.61, .1, 3.18, 4.48], [3.6, 1.68, .03, 2.92, 4.48],
  [4, 1.76, 0, 2.67, 4.45], [4.35, 1.83, 0, 2.47, 4.41],
  [4.7, 1.87, 0, 2.32, 4.36], [5.4, 1.9, 0, 2.04, 4.28],
  [5.87, 1.88, 0, 1.94, 4.24], [5.92, 1.87, 0, 1.92, 4.24],
  [5.98, 1.88, 0, 1.93, 4.24], [6.5, 1.81, .01, 1.74, 4.24],
  [6.7, 1.76, .02, 1.66, 4.23], [7.05, 1.57, .04, 1.53, 4.07],
  [7.45, 1.36, .07, 1.38, 3.87], [7.85, 1.16, .12, 1.25, 3.74],
  [8, 1.07, .14, 1.2, 3.7], [8.3, .86, .19, 1.1, 3.63],
  [8.55, .64, .24, 1, 3.59], [8.74, .43, .28, .88, 3.57],
  [8.84, .24, .31, .75, 3.56], [8.88, .04, .33, .64, 3.56],
] as const;

export const soleThickness = .21;
export const crownSteps = 24;

// Shift the high point of each section towards the instep and big toe.
// u runs from the inside (-1) to the outside (+1) of either shoe.
export function crown(u: number, z: number) {
  const tip = Math.max(0, Math.min(1, (z - 6.6) / 2.1));
  const bias = Math.min(.6, Math.max(0, (z - 1.5) * .16)) * (1 - tip * tip * (3 - 2 * tip));
  const v = (u + bias) / (1 + bias * u);
  return Math.max(0, 1 - v * v) ** .25;
}

// A rounded collision envelope through the same sections. Allow for interpolation
// on the 1 cm grid and for cloth triangles spanning the curve between contacts.
export function shoeSection(z: number) {
  const back = last[0][0], front = last[last.length - 1]![0];
  const at = Math.max(back, Math.min(front, z));
  let i = 1;
  while (last[i]![0] < at) i++;
  const [z0, w0, b0, h0, c0] = last[i - 1]!;
  const [z1, w1, b1, h1, c1] = last[i]!;
  const t = (at - z0) / (z1 - z0);
  const w = w0 + t * (w1 - w0);
  const h = h0 + t * (h1 - h0);
  const centre = c0 + t * (c1 - c0);
  const rim = b0 + t * (b1 - b0) + soleThickness;

  // Use perpendicular distances to the sides of an inscribed polygon. Vertical
  // clearance alone changes too quickly at the steep edges for cloth contact.
  const edges: { nx: number; ny: number; offset: number }[] = [];
  let left = -w, low = rim;
  for (let j = 1; j <= crownSteps; j++) {
    const u = -Math.cos(j * Math.PI / crownSteps);
    const right = w * u, high = rim + (h - rim) * crown(u, at);
    const length = Math.hypot(high - low, right - left);
    const nx = (low - high) / length, ny = (right - left) / length;
    edges.push({ nx, ny, offset: nx * left + ny * low });
    left = right;
    low = high;
  }
  return (x: number, y: number) => {
    const local = Math.abs(x) - centre;
    let distance = Math.max(back - z, z - front, Math.abs(local) - w);
    for (const edge of edges) distance = Math.max(distance, edge.nx * local + edge.ny * y - edge.offset);
    return distance - .16;
  };
}
