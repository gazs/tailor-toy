import { rgb, type Fabric } from './glView';

// Repeat a whole number of stripes and four-yarn twill ribs. Coordinates
// come from the cutting layout in inches, so the grain moves with the cloth.
export function fabricTile(fabric: Fabric, inches = fabric.lines?.every ?? 2) {
  const { lines, finish } = fabric;
  const size = inches >= 2 ? 512 : 128;
  const pixels = new Uint8ClampedArray(size * size * 4);
  const wool = rgb(fabric.colour);
  const stripe = lines ? rgb(lines.colour) : wool;
  const centre = lines?.centre ? rgb(lines.centre.colour) : stripe;
  const centreWidth = lines?.centre ? 0.5 * size * lines.centre.width / inches : 0;
  const yarns = finish === 'tweed' ? 24 : finish === 'flannel' ? 42 : 56;
  const ribs = Math.round(inches * yarns / 4);
  const contrast = finish === 'tweed' ? 1.65 : finish === 'flannel' ? 0.48 : 1;
  const tau = 2 * Math.PI;
  const width = lines ? 0.5 * size * lines.width / inches : 0;
  const repeats = lines ? inches / lines.every : 1;
  const coverage = (i: number, halfWidth = width) => {
    const phase = (i + 0.5) * repeats / size;
    const distance = Math.abs(phase - Math.round(phase)) * size / repeats;
    return Math.max(0, Math.min(1, halfWidth + 0.5 - distance));
  };
  // Periodic wool flecks, smoothly interpolated between groups of yarns.
  function fleck(x: number, y: number) {
    const h = Math.sin((x % ribs) * 127.1 + (y % ribs) * 311.7) * 43758.5453;
    return h - Math.floor(h) - 0.5;
  }
  for (let y = 0; y < size; y++) {
    const v = (y + 0.5) / size;
    const b = Math.floor(v * ribs), t = v * ribs - b;
    const weft = Math.cos(tau * 4 * ribs * v);
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) / size;
      const a = Math.floor(u * ribs), s = u * ribs - a;
      const tone = (1-t) * ((1-s)*fleck(a,b) + s*fleck(a+1,b))
        + t * ((1-s)*fleck(a,b+1) + s*fleck(a+1,b+1));
      const across = finish === 'tweed' ? Math.abs((u * inches * yarns) % 24 - 12) / 4 : ribs * u;
      const ridge = Math.sin(tau * (across - ribs * v));
      const warp = Math.cos(tau * 4 * ribs * u);
      const relief = finish === 'barathea'
        ? 0.11 * Math.sin(tau * 24 * inches * v + 1.6 * Math.sin(tau * 32 * inches * u))
        : contrast * 0.065 * (ridge + (1-ridge)*weft + (1+ridge)*warp) + (finish === 'tweed' ? 0.22 : 0.13 - 0.08*contrast)*tone;
      const line = Math.max(coverage(x), lines?.across ? coverage(y) : 0);
      const core = centreWidth ? coverage(x, centreWidth) : 0;
      // PNG starts at the top, USD's st origin is bottom left.
      const i = 4 * ((size - 1 - y) * size + x);
      for (let c = 0; c < 3; c++) {
        pixels[i+c] = 255 * (1 + relief) * (wool[c]! * (1-line) + stripe[c]! * (line-core) + centre[c]! * core);
      }
      pixels[i+3] = 255;
    }
  }
  return { pixels, size, inches };
}

// Synchronous encoding keeps the Quick Look launch within Safari's tap event.
// A three-inch square fits one check, four chalk stripes or six pinstripes.
// Swapping material bindings then leaves all mesh coordinates unchanged.
export const SWATCH_INCHES = 3;
const cache = new WeakMap<Fabric, Uint8Array>();
export function fabricPNG(fabric: Fabric) {
  const existing = cache.get(fabric);
  if (existing) return existing;
  const { pixels, size } = fabricTile(fabric, SWATCH_INCHES);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  canvas.getContext('2d')!.putImageData(new ImageData(pixels, size), 0, 0);
  const data = atob(canvas.toDataURL('image/png').split(',')[1]!);
  const bytes = Uint8Array.from(data, c => c.charCodeAt(0));
  cache.set(fabric, bytes);
  return bytes;
}
