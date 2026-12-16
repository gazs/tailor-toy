/// <reference types="vite/client" />
/**
 * The solver's cloth on Cusick's drape meter: a 30cm circle laid flat on an 18cm disc and
 * left to fall, clamped over the disc as the meter clamps it. The drape coefficient is the shadow's area outside the disc over the
 * specimen's — 100% for a sheet that stays flat, 0% for one that hangs straight down.
 * Worsted suiting is reported at about 30–40%. This tests the cloth on its own, with no
 * seams and no form, before a crumpled garment is blamed on the pattern.
 *
 * The figures come from the query: `?stiffness=100&mu=…&lm=…&bend=0.000016&density=0.3&spacing=0.75`
 * (stiffness × a base membrane of 20 and 60 N/m; spacing in inches; `per`, steps a second, 50 unless given).
 */

import { triangulateInside } from '../geom/triangulate';
import { formatLength } from '../units';
import { hexGrid, MESH_SPACING } from './mesh';
import { createNewtonDrape } from './newton';
import type { Drape } from './solver';
import { IN } from './dress';

/** BS 5058: a 30cm specimen on an 18cm support. */
const SPECIMEN = 0.15;
const DISC = 0.09;
/** The disc's top, metres off the floor. */
const TOP = 0.5;
/** The clamp, N/m per vertex: the Drape page's band pin. */
const CLAMP = 300;

const query = new URLSearchParams(location.search);
const num = (k: string, d: number): number => Number(query.get(k) ?? d);
const stiffness = num('stiffness', 100);
const bend = num('bend', 0.000016);
const density = num('density', 0.3);
const spacing = num('spacing', MESH_SPACING) * IN;
const timestep = 1 / num('per', 50);
/** Shear and bulk, N/m; the stiffness multiple of 20 and 60 when absent. */
const mu = num('mu', 20 * stiffness);
const lm = num('lm', 60 * stiffness);
const threads = num('threads', 0);

const root = document.getElementById('drape')!;
root.innerHTML = `
  <div class="drape-side">
    <div class="drape-buttons"><button id="run">Run</button></div>
    <pre id="readout">loading…</pre>
  </div>
  <canvas id="view"></canvas>`;
const readout = document.getElementById('readout')!;
const canvas = document.getElementById('view') as HTMLCanvasElement;
const runButton = document.getElementById('run') as HTMLButtonElement;

// A circle, its outline at the mesh spacing, a hex grid inside.
const steps = Math.round((2 * Math.PI * SPECIMEN) / spacing);
const outline = Array.from({ length: steps }, (_, k) => ({ x: SPECIMEN * Math.cos((2 * Math.PI * k) / steps), y: SPECIMEN * Math.sin((2 * Math.PI * k) / steps) }));
const interior = hexGrid(outline, spacing).filter((p) => Math.hypot(p.x, p.y) < SPECIMEN - 0.45 * spacing);
const { vertices, triangles } = triangulateInside(outline, interior);
const n = vertices.length;
const start = new Float32Array(3 * n);
vertices.forEach((p, v) => start.set([p.x, TOP + 0.002, p.y], 3 * v));

const BINS = 360;
const edges = triangles.flatMap(([a, b, c]) => [[a, b], [b, c], [c, a]] as const);
/** Shadow radius per degree, metres; the drape coefficient and node count from it. */
function shadow(P: Float32Array): { r: number[]; dc: number; nodes: number } {
  const r = new Array<number>(BINS).fill(DISC);
  // Along every edge, so the shadow is the cloth's and not its vertices'.
  for (const [a, b] of edges) {
    for (let k = 0; k <= 8; k += 1) {
      const x = P[3 * a]! + ((P[3 * b]! - P[3 * a]!) * k) / 8;
      const z = P[3 * a + 2]! + ((P[3 * b + 2]! - P[3 * a + 2]!) * k) / 8;
      const bin = Math.floor(((Math.atan2(z, x) + Math.PI) / (2 * Math.PI)) * BINS) % BINS;
      r[bin] = Math.max(r[bin]!, Math.hypot(x, z));
    }
  }
  const filled = r;
  const area = filled.reduce((s, x) => s + 0.5 * x * x * ((2 * Math.PI) / BINS), 0);
  const dc = (area - Math.PI * DISC * DISC) / (Math.PI * (SPECIMEN * SPECIMEN - DISC * DISC));
  // A node: the furthest point within 15° either side, standing 5mm past the nearest hollow.
  const W = 15;
  let nodes = 0;
  for (let b = 0; b < BINS; b += 1) {
    const around = Array.from({ length: 2 * W + 1 }, (_, k) => filled[(b - W + k + BINS) % BINS]!);
    if (filled[b] === Math.max(...around) && filled[b]! - Math.min(...around) > 0.005 && filled[(b + BINS - 1) % BINS]! < filled[b]!) nodes += 1;
  }
  return { r: filled, dc, nodes };
}

let drape: Drape | null = null;
let running = false;
let positions = start;

function draw(): void {
  const w = (canvas.width = canvas.clientWidth * devicePixelRatio);
  const h = (canvas.height = canvas.clientHeight * devicePixelRatio);
  const g = canvas.getContext('2d')!;
  const s = (Math.min(w, h) * 0.45) / SPECIMEN;
  g.translate(w / 2, h / 2);
  const ring = (r: number, colour: string): void => {
    g.beginPath();
    g.arc(0, 0, r * s, 0, 2 * Math.PI);
    g.strokeStyle = colour;
    g.stroke();
  };
  const { r } = shadow(positions);
  g.beginPath();
  r.forEach((x, b) => {
    const a = ((b + 0.5) / BINS) * 2 * Math.PI - Math.PI;
    g.lineTo(x * Math.cos(a) * s, x * Math.sin(a) * s);
  });
  g.closePath();
  g.fillStyle = '#5b7fa655';
  g.fill();
  ring(SPECIMEN, '#999');
  ring(DISC, '#33312c');
  g.fillStyle = '#33312c';
  for (let v = 0; v < n; v += 1) g.fillRect(positions[3 * v]! * s - 1, positions[3 * v + 2]! * s - 1, 2, 2);
}

/** Each edge's length over its flat length: how far the cloth has stretched. */
function stretch(): string {
  const s = edges.map(([a, b]) => {
    const d = Math.hypot(positions[3 * a]! - positions[3 * b]!, positions[3 * a + 1]! - positions[3 * b + 1]!, positions[3 * a + 2]! - positions[3 * b + 2]!);
    return d / Math.hypot(vertices[a]!.x - vertices[b]!.x, vertices[a]!.y - vertices[b]!.y) - 1;
  });
  return `edges stretched: mean ${(100 * s.reduce((x, y) => x + y, 0) / s.length).toFixed(1)}%, most ${(100 * Math.max(...s)).toFixed(1)}%`;
}

function report(t: number): string {
  const { dc, nodes } = shadow(positions);
  let lowest = Infinity;
  for (let v = 0; v < n; v += 1) lowest = Math.min(lowest, positions[3 * v + 1]!);
  return [
    `t ${t.toFixed(2)} s   ${n} vertices, spacing ${formatLength(spacing / IN, 'in')}`,
    `Newton: shear ${mu} N/m, bulk ${lm} N/m, threads ${threads} N/m, bending rigidity ${bend} N·m, ${density} kg/m², 1/${Math.round(1 / timestep)} s steps`,
    stretch(),
    `drape coefficient ${(100 * dc).toFixed(0)}%   (worsted suiting about 30–40%)`,
    `nodes ${nodes}`,
    `edge hangs ${((TOP - lowest) * 100).toFixed(1)} cm below the disc`,
    `fastest vertex ${(drape?.diagnostics().maxSpeed ?? 0).toFixed(3)} m/s`,
  ].join('\n');
}

/** The disc, a cylinder under the cloth, metres. */
function discDistance(x: number, y: number, z: number): number {
  const dx = Math.hypot(x, z) - DISC;
  const dy = Math.abs(y - (TOP - 0.1)) - 0.1;
  return Math.min(Math.max(dx, dy), 0) + Math.hypot(Math.max(dx, 0), Math.max(dy, 0));
}

async function main(): Promise<void> {
  const rest = Float64Array.from(vertices.flatMap((p) => [p.x, p.y]));
  const setup = { rest, start, faces: Uint32Array.from(triangles.flat()), panelOf: new Uint16Array(n), stitches: [], pins: [], creaseEdges: [], distance: discDistance };
  drape = createNewtonDrape(setup, { density, mu, lm, threads, bend, creaseStiffness: 1, stitch: 0 }, { sew: 0.1, release: 0.3 }, timestep);
  clamp(drape);
}

/** The meter clamps the specimen between two discs: everything over the disc is pinned. */
function clamp(d: Drape): void {
  const clamped = vertices.flatMap((p, v) => (Math.hypot(p.x, p.y) < DISC - 0.005 ? [v] : []));
  d.pin(clamped, Float32Array.from(clamped.flatMap((v) => [start[3 * v]!, start[3 * v + 1]!, start[3 * v + 2]!])), CLAMP);
  readout.textContent = report(0);
  draw();
}

runButton.onclick = async () => {
  running = !running;
  runButton.textContent = running ? 'Pause' : 'Run';
  while (running && drape !== null) {
    for (let k = 0; k < 4; k += 1) drape.step();
    positions = await drape.positions();
    readout.textContent = report(drape.time);
    draw();
  }
};

main().catch((e: unknown) => (readout.textContent = String(e)));
