import { CM_PER_IN } from '../units';
import type { Form } from './body';
import { rgb, type Surface } from './glView';
import { crown, crownSteps, last, soleThickness } from './shoeLast';

export const shoeFinishes = { brown: 'Brown cap toe', black: 'Black', patent: 'Patent' } as const;
export type ShoeFinish = keyof typeof shoeFinishes;
const sock = rgb('#353339');

/** Replace the visible feet only. Keep the cached surface intact. */
export function withShoes(body: Surface, { stretch }: Form, finish: ShoeFinish = 'brown'): Surface {
  const brown = finish === 'brown';
  const leather = rgb(brown ? '#503025' : finish === 'patent' ? '#0e0f12' : '#242427');
  const welt = rgb(brown ? '#684532' : '#272729');
  const sole = rgb(brown ? '#271e1c' : '#141416');
  const lace = rgb(brown ? '#211817' : '#0c0c0e');
  const shine = finish === 'patent' ? .9 : finish === 'black' ? .5 : 0;
  const highlights: number[] = [];
  const across = CM_PER_IN * stretch.scale[0]!;
  const up = CM_PER_IN * stretch.form[1]! / stretch.his[1]!;
  const points: number[] = [], colours: number[] = [], faces: number[] = [];
  const offset = body.positions.length / 3;
  const yAt = (v: number) => body.positions[3 * v + 1]! / up;
  for (let i = 0; i < body.faces.length; i += 3) {
    const a = body.faces[i]!, b = body.faces[i + 1]!, c = body.faces[i + 2]!;
    if (Math.max(yAt(a), yAt(b), yAt(c)) > 2.65) faces.push(a, b, c);
  }

  for (const side of [-1, 1]) {
    function vertex(x: number, y: number, z: number, centre: number, colour: number[]) {
      points.push((side * centre + x) * across, y * up, z * across);
      colours.push(...colour);
      highlights.push(colour === leather ? shine : 0);
    }
    // Join clockwise sections, closing both ends with fans.
    function loft(start: number, size: number) {
      const end = offset + points.length / 3 - size;
      for (let i = start; i < end; i += size) {
        for (let j = 0; j < size; j++) {
          const a = i + j, b = i + (j + 1) % size;
          faces.push(a, a + size, b, b, a + size, b + size);
        }
      }
      for (let j = 1; j < size - 1; j++) {
        faces.push(start, start + j, start + j + 1, end, end + j + 1, end + j);
      }
    }
    const next = () => offset + points.length / 3;
    const upper = next();
    for (const [z, w, base, top, centre] of last) {
      // Omit the recessed seam and its raised lip so the vamp flows into the toe.
      if (!brown && (z === 5.92 || z === 5.98)) continue;
      const rim = base + soleThickness;
      const hide = z === 5.92 ? sole : leather;
      for (let i = 0; i <= crownSteps; i++) {
        const t = i * Math.PI / crownSteps;
        vertex(-w * Math.cos(t), rim + (top - rim) * crown(-side * Math.cos(t), z), z, centre, hide);
      }
      for (const sign of [1, -1]) {
        const edge = w + .055;
        const row = [[w, rim, sole], [edge, rim - .03, welt],
          [edge, base + .035, sole], [w, base, sole]] as const;
        for (const [x, y, colour] of sign > 0 ? row : [...row].reverse()) vertex(sign * x, y, z, centre, colour);
      }
    }
    loft(upper, crownSteps + 1 + 8);

    const heel = next();
    for (const [z, w, , , centre] of last) {
      if (z > 1.3) break;
      vertex(-w, .63, z, centre, sole);
      vertex(w, .63, z, centre, sole);
      vertex(w * .97, 0, z, centre, sole);
      vertex(-w * .97, 0, z, centre, sole);
    }
    loft(heel, 4);

    // Five straight bars follow the curved instep, dipping into the leather at each end.
    for (const [z, w, base, top, centre] of last) {
      if (z < 2.4 || z > 4) continue;
      const bar = next();
      for (let i = -6; i <= 6; i++) {
        const x = i * .1;
        const rim = base + soleThickness;
        const y = rim + (top - rim) * crown(side * x / w, z) - .09 * (i / 6) ** 8;
        for (let j = 0; j < 8; j++) {
          const t = j * Math.PI / 4;
          vertex(x, y + .05 * Math.cos(t), z + .05 * Math.sin(t), centre, lace);
        }
      }
      loft(bar, 8);
    }
  }
  const positions = new Float32Array(body.positions.length + points.length);
  positions.set(body.positions);
  positions.set(points, body.positions.length);
  const tint = new Float32Array(positions.length);
  tint.set(body.colours);
  for (let v = 0; v < offset; v++) if (!body.sockTop && yAt(v) < 9) tint.set(sock, v * 3);
  tint.set(colours, body.positions.length);
  const gloss = new Float32Array(positions.length / 3);
  gloss.set(highlights, offset);
  const surface = { positions, faces: Uint32Array.from(faces), colours: tint, gloss };
  if (!body.sockTop || !body.flat) return surface;
  // The shoes have no knit coordinates. Keep the hose on the visible leg.
  const flat = new Float32Array(positions.length / 3 * 2);
  flat.set(body.flat);
  return { ...surface, flat, sockTop: body.sockTop };
}
