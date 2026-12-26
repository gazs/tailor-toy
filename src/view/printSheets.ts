/**
 * A draft printed **full size**, as a PDF: tiled over A4 or Letter with a cover sheet,
 * or on one sheet for a copyshop or plotter.
 *
 * Full size is the check the screen cannot give: the tailor lays their own paper block
 * on the print, or a rule across it. So the conventions are the PDF-pattern trade's
 * (FreeSewing, the pattern sellers), because they are what a home printer and a
 * copyshop expect:
 *
 * - A **test square**, 2in and 5cm, on the cover. Printed at anything but 100% the
 *   whole print is wrong, and the square is the one thing that says so.
 * - Tiles **overlap**; they are not trimmed and butted. Each join is one line drawn at
 *   the same place on the pattern on both sheets: trim one sheet along it, lay that
 *   edge on the line on its neighbour, and the crosses in the overlap fall on each
 *   other. Mixing the two methods is where tiled prints go wrong, so there is one.
 * - Tiles with nothing on them are **not printed**, and the cover's map says which.
 *
 * Everything on the pattern is drawn in the draft's own units under one matrix per
 * sheet, so a point lands on every sheet that shows it at exactly the same place. The
 * join lines and crosses are drawn in that space too, which is what makes them agree.
 *
 * Hand-written PDF 1.4: base-14 Helvetica, uncompressed streams, no dependency. Pure,
 * no DOM, so the viewer can offer the same file as `scripts/print-pieces.ts`.
 */

import { applyToPath } from '../geom/mat';
import { bbox } from '../geom/path';
import type { Path, Point } from '../geom/types';
import type { Annotation, Piece } from '../model/types';
import type { SeamTuning } from '../draft/figures';
import type { DraftModule } from '../draft/registry';

export type Paper = 'a4' | 'letter' | 'a0' | 'sheet';

/** Paper sizes, portrait, inches. */
const PAPER: Record<Exclude<Paper, 'sheet'>, { w: number; h: number }> = {
  a4: { w: 210 / 25.4, h: 297 / 25.4 },
  letter: { w: 8.5, h: 11 },
  a0: { w: 841 / 25.4, h: 1189 / 25.4 },
};

/** Unprinted border on every sheet, inches. Most printers cannot print the outer ¼in. */
const MARGIN = 0.5;
/** How far neighbouring tiles share the pattern, inches. */
const OVERLAP = 0.75;
/** Room above the pattern on a sheet for the title and test square, inches. */
const SHEET_HEADER = 3;

const PT_PER_IN = 72;

export interface PrintInput {
  readonly title: string;
  /** Lines under the title on the cover: key, source, measures. */
  readonly lines: readonly string[];
  readonly units: 'in' | 'cm';
  readonly pieces: readonly Piece[];
  readonly annotations: readonly Annotation[];
  /** Labelled points in world space, y down, as the pieces are. */
  readonly points: readonly { readonly id: string; readonly at: Point }[];
}

/**
 * A draft's print, at measures `m` and the figures as `tuning` moves them. A moved figure
 * is said on the cover: that print is not the committed draft.
 */
export function draftPrintInput<M>(mod: DraftModule<M>, m: M, tuning: SeamTuning = {}): PrintInput {
  const { pieces, annotations } = mod.draft(m, tuning);
  const units = mod.units === 'cm' ? 'cm' : 'in';
  const values = m as Record<string, unknown>;
  const moved = (mod.figures ?? []).filter((f) => tuning[f.key] !== undefined && tuning[f.key] !== f.value);
  return {
    title: mod.name,
    lines: [
      `${mod.key}   (${mod.source.at})`,
      `Measures, ${units}: ${mod.fields.map((f) => `${f.key} ${String(values[f.key])}`).join('  ')}`,
      ...(moved.length > 0
        ? [`Figures moved off the draft: ${moved.map((f) => `${f.key} ${tuning[f.key]} (drafted ${f.value})`).join(', ')}`]
        : []),
      'Full size. Print at 100% / actual size, never fit to page.',
    ],
    units,
    pieces,
    annotations,
    // module.points are in drafting space (y up); the pieces are y down.
    points: mod.points(m).map((p) => ({ id: p.id, at: { x: p.at.x, y: -p.at.y } })),
  };
}

export interface PrintResult {
  readonly pdf: Uint8Array;
  readonly rows: number;
  readonly cols: number;
  /** Sheets in the file, cover included. */
  readonly sheets: number;
  /** Tile names left out because nothing is drawn on them. */
  readonly skipped: readonly string[];
  /** Every tile's share of the pattern, in the draft's units, y down. */
  readonly tiles: readonly { readonly name: string; readonly box: Box; readonly printed: boolean }[];
}

export interface Box {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export function printSheets(input: PrintInput, paper: Paper): PrintResult {
  const perIn = input.units === 'cm' ? 2.54 : 1;
  const k = PT_PER_IN / perIn; // points per world unit
  const paths = input.pieces.map((p) => applyToPath(p.transform, p.path));
  const ink = inkBoxes(paths, input);
  const all = union(ink);
  const pad = 0.5 * perIn;
  const bounds = { x: all.x - pad, y: all.y - pad, w: all.w + 2 * pad, h: all.h + 2 * pad };
  const art = artwork(paths, input, k);

  if (paper === 'sheet') {
    const w = bounds.w * k + 2 * MARGIN * PT_PER_IN;
    const h = bounds.h * k + (2 * MARGIN + SHEET_HEADER) * PT_PER_IN;
    let s = header(input, MARGIN * PT_PER_IN, h - MARGIN * PT_PER_IN);
    s += testSquares(w - MARGIN * PT_PER_IN - 4.6 * PT_PER_IN, h - (MARGIN + 2.6) * PT_PER_IN);
    s += placed(bounds, k, MARGIN * PT_PER_IN, MARGIN * PT_PER_IN + bounds.h * k, art);
    return { pdf: pdfFile([{ w, h, content: s }]), rows: 1, cols: 1, sheets: 1, skipped: [], tiles: [{ name: 'A1', box: bounds, printed: true }] };
  }

  const tileOf = (pw: number, ph: number) => {
    const tw = (pw - 2 * MARGIN) * perIn;
    const th = (ph - 2 * MARGIN) * perIn;
    const ov = OVERLAP * perIn;
    const cols = Math.max(1, Math.ceil((bounds.w - ov) / (tw - ov)));
    const rows = Math.max(1, Math.ceil((bounds.h - ov) / (th - ov)));
    // The grid centred over the pattern, so the spare paper is shared on both sides.
    const x0 = bounds.x - (cols * (tw - ov) + ov - bounds.w) / 2;
    const y0 = bounds.y - (rows * (th - ov) + ov - bounds.h) / 2;
    const tiles: { r: number; c: number; box: Box; used: boolean }[] = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const box = { x: x0 + c * (tw - ov), y: y0 + r * (th - ov), w: tw, h: th };
        tiles.push({ r, c, box, used: ink.some((b) => overlaps(b, box)) });
      }
    }
    return { pw, ph, rows, cols, tiles, ov };
  };
  const { w: pw, h: ph } = PAPER[paper];
  const portrait = tileOf(pw, ph);
  const landscape = tileOf(ph, pw);
  const count = (g: typeof portrait) => g.tiles.filter((t) => t.used).length;
  const grid = count(landscape) < count(portrait) ? landscape : portrait;

  const W = grid.pw * PT_PER_IN;
  const H = grid.ph * PT_PER_IN;
  const used = (r: number, c: number) => grid.tiles.some((t) => t.r === r && t.c === c && t.used);

  const sheets: Sheet[] = [{ w: W, h: H, content: cover(input, grid, art, W, H) }];
  for (const t of grid.tiles) {
    if (!t.used) continue;
    const { box } = t;
    // Joins and crosses, in the pattern's own space so both sheets draw them alike.
    let joins = '0 0 0 RG ';
    const seams: { a: Point; b: Point }[] = [];
    if (t.c > 0 && used(t.r, t.c - 1)) seams.push({ a: { x: box.x, y: box.y }, b: { x: box.x, y: box.y + box.h } });
    if (t.c < grid.cols - 1 && used(t.r, t.c + 1)) {
      const x = box.x + box.w - grid.ov;
      seams.push({ a: { x, y: box.y }, b: { x, y: box.y + box.h } });
    }
    if (t.r > 0 && used(t.r - 1, t.c)) seams.push({ a: { x: box.x, y: box.y }, b: { x: box.x + box.w, y: box.y } });
    if (t.r < grid.rows - 1 && used(t.r + 1, t.c)) {
      const y = box.y + box.h - grid.ov;
      seams.push({ a: { x: box.x, y }, b: { x: box.x + box.w, y } });
    }
    for (const { a, b } of seams) {
      joins += `${n(0.5 / k)} w [] 0 d ${n(a.x)} ${n(a.y)} m ${n(b.x)} ${n(b.y)} l S `;
      // Two crosses on each join, halfway into the overlap, at a third and two thirds along.
      const vertical = a.x === b.x;
      const inward = (vertical ? (a.x === box.x ? 1 : -1) : a.y === box.y ? 1 : -1) * (grid.ov / 2);
      for (const f of [1 / 3, 2 / 3]) {
        const p = { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
        const q = vertical ? { x: p.x + inward, y: p.y } : { x: p.x, y: p.y + inward };
        joins += cross(q, 0.4 * perIn, k);
      }
    }
    const name = tileName(t.r, t.c);
    const ox = MARGIN * PT_PER_IN;
    const oy = H - MARGIN * PT_PER_IN;
    let s = placed(box, k, ox, oy, art + joins);
    s += `BT /F1 9 Tf ${n(ox)} ${n(oy + 0.2 * PT_PER_IN)} Td (${text(`${name}   ${input.title}`)}) Tj ET `;
    s += `BT /F1 7 Tf ${n(ox)} ${n(MARGIN * PT_PER_IN - 0.3 * PT_PER_IN)} Td (${text(
      `Sheet ${name} of ${tileName(grid.rows - 1, grid.cols - 1)}. Print at 100% / actual size. Check the test square on the cover first.`,
    )}) Tj ET `;
    // The tile's name large and faint in its corner, so a sheet on the floor is found.
    s += `0.85 g BT /F1 36 Tf ${n(ox + 6)} ${n(oy - 40)} Td (${name}) Tj ET 0 g `;
    sheets.push({ w: W, h: H, content: s });
  }
  return {
    pdf: pdfFile(sheets),
    rows: grid.rows,
    cols: grid.cols,
    sheets: sheets.length,
    skipped: grid.tiles.filter((t) => !t.used).map((t) => tileName(t.r, t.c)),
    tiles: grid.tiles.map((t) => ({ name: tileName(t.r, t.c), box: t.box, printed: t.used })),
  };
}

/** Row letter, column number: A1 is top left. */
export function tileName(r: number, c: number): string {
  return `${String.fromCharCode(65 + r)}${c + 1}`;
}

/** The pattern's drawing ops in world units, y down, for use under `placed`. */
function artwork(paths: readonly Path[], input: PrintInput, k: number): string {
  const pt = (v: number) => n(v / k); // a width given in points, in world units
  let s = '';
  const optional: Point[] = [];
  for (const a of input.annotations) {
    if (a.kind === 'guide') {
      const marking = a.role === 'fold' || a.role === 'marking';
      s += marking ? `0.8 0.2 0.2 RG ${pt(0.6)} w [] 0 d ` : `0.55 G ${pt(0.3)} w [${pt(4)} ${pt(3)}] 0 d `;
      if (a.role === 'optional') {
        s += `0.8 0.2 0.2 RG ${pt(0.6)} w `; // dashed like a guide, in the markings' ink
        optional.push(a.b);
      }
      s += `${n(a.a.x)} ${n(a.a.y)} m ${n(a.b.x)} ${n(a.b.y)} l S `;
    } else if (a.kind === 'button') {
      s += `0.8 0.2 0.2 RG ${pt(0.6)} w [] 0 d ${circle(a.at, a.diameter / 2)} S `;
      s += cross(a.at, a.diameter, k);
    }
  }
  s += `0 G ${pt(1)} w [] 0 d `;
  for (const p of paths) s += pathOps(p) + ' s ';
  s += '0.75 0 0 rg ';
  const label = 8 / k;
  for (const p of input.points) {
    s += `${circle(p.at, 1.6 / k)} f `;
    s += `BT /F1 1 Tf ${n(label)} 0 0 ${n(-label)} ${n(p.at.x + 3 / k)} ${n(p.at.y - 3 / k)} Tm (${text(p.id)}) Tj ET `;
  }
  for (const at of optional) {
    s += `BT /F1 1 Tf ${n(label)} 0 0 ${n(-label)} ${n(at.x + 3 / k)} ${n(at.y - 3 / k)} Tm (optional) Tj ET `;
  }
  s += '0 g ';
  for (let i = 0; i < input.pieces.length; i++) {
    const name = input.pieces[i]!.label;
    if (name === undefined) continue;
    const b = bbox(paths[i]!);
    const size = 14 / k;
    s += `0.4 g BT /F1 1 Tf ${n(size)} 0 0 ${n(-size)} ${n((b.min.x + b.max.x) / 2)} ${n((b.min.y + b.max.y) / 2)} Tm (${text(name)}) Tj ET 0 g `;
  }
  return s;
}

/** `ops` in world units drawn with `box`'s top-left at page point (ox, oy), clipped to it. */
function placed(box: Box, k: number, ox: number, oy: number, ops: string): string {
  return (
    `q ${n(ox)} ${n(oy - box.h * k)} ${n(box.w * k)} ${n(box.h * k)} re W n ` +
    `${n(k)} 0 0 ${n(-k)} ${n(ox - box.x * k)} ${n(oy + box.y * k)} cm ${ops} Q `
  );
}

function cover(
  input: PrintInput,
  grid: { rows: number; cols: number; tiles: readonly { r: number; c: number; box: Box; used: boolean }[] },
  art: string,
  W: number,
  H: number,
): string {
  const m = MARGIN * PT_PER_IN;
  const column = 5 * PT_PER_IN;
  const lines = [...input.lines.flatMap((l) => wrap(l, 90)), ''];
  let s = header({ ...input, lines }, m, H - m);
  const below = H - m - 40 - 13 * lines.length;
  s += testSquares(m, below - 2 * PT_PER_IN);
  const how = [
    `Tiles overlap ${OVERLAP}in. Each join is one line printed on both sheets it joins:`,
    'trim one sheet along it, lay that edge on the same line on its neighbour,',
    'and the crosses in the overlap fall on each other. Join a row at a time.',
    'Greyed tiles on the map are blank and not printed.',
  ];
  how.forEach((line, i) => {
    s += `BT /F1 8 Tf ${n(m)} ${n(below - 2 * PT_PER_IN - 30 - 11 * i)} Td (${text(line)}) Tj ET `;
  });
  const textBottom = below - 2 * PT_PER_IN - 30 - 11 * how.length;
  // The map goes beside the column or under it, whichever lets it be drawn bigger.
  const first = grid.tiles[0]!.box;
  const last = grid.tiles[grid.tiles.length - 1]!.box;
  const span = { x: first.x, y: first.y, w: last.x + last.w - first.x, h: last.y + last.h - first.y };
  const beside = { x: m + column, top: H - m, w: W - 2 * m - column, h: H - 2 * m };
  const under = { x: m, top: textBottom - 12, w: W - 2 * m, h: textBottom - 12 - m };
  const fitIn = (r: typeof beside) => Math.min(r.w / span.w, r.h / span.h);
  const area = fitIn(beside) > fitIn(under) ? beside : under;
  const fit = fitIn(area);
  let map = '';
  for (const t of grid.tiles) {
    const { box } = t;
    map += t.used ? '0 G ' : '0.8 G ';
    map += `${n(0.5 / fit)} w [] 0 d ${n(box.x)} ${n(box.y)} ${n(box.w)} ${n(box.h)} re S `;
    const size = 9 / fit;
    map += `${t.used ? '0.3' : '0.75'} g BT /F1 1 Tf ${n(size)} 0 0 ${n(-size)} ${n(box.x + size / 3)} ${n(box.y + size * 1.2)} Tm (${tileName(t.r, t.c)}) Tj ET 0 g `;
  }
  // The artwork's widths were set for full size; at map scale they would vanish, so
  // the outlines are redrawn here at a width that reads.
  const outlines = art.replace(/[\d.]+ w/g, `${n(0.4 / fit)} w`).replace(/BT .*? ET/g, '');
  s += placed(span, fit, area.x, area.top, outlines + map);
  return s;
}

/** Breaks a line at spaces so no piece is longer than `width` characters. */
function wrap(line: string, width: number): string[] {
  const out: string[] = [];
  let cur = '';
  for (const word of line.split(' ')) {
    if (cur !== '' && cur.length + 1 + word.length > width) {
      out.push(cur);
      cur = word;
    } else cur = cur === '' ? word : `${cur} ${word}`;
  }
  return [...out, cur];
}

function header(input: Pick<PrintInput, 'title' | 'lines'>, x: number, y: number): string {
  let s = `0 g BT /F1 16 Tf ${n(x)} ${n(y - 16)} Td (${text(input.title)}) Tj ET `;
  input.lines.forEach((line, i) => {
    s += `BT /F1 9 Tf ${n(x)} ${n(y - 36 - 13 * i)} Td (${text(line)}) Tj ET `;
  });
  return s;
}

/** A 2in and a 5cm square, side by side, bottom-left corner at (x, y) in points. */
function testSquares(x: number, y: number): string {
  const two = 2 * PT_PER_IN;
  const five = (5 / 2.54) * PT_PER_IN;
  let s = `0 G 0.75 w [] 0 d ${n(x)} ${n(y)} ${n(two)} ${n(two)} re S `;
  s += `${n(x + two + 18)} ${n(y)} ${n(five)} ${n(five)} re S `;
  s += `BT /F1 10 Tf ${n(x + 6)} ${n(y + two / 2)} Td (2 in) Tj ET `;
  s += `BT /F1 10 Tf ${n(x + two + 24)} ${n(y + five / 2)} Td (5 cm) Tj ET `;
  s += `BT /F1 8 Tf ${n(x)} ${n(y - 12)} Td (Measure before printing the rest: printed at 100%, these are exactly 2in and 5cm.) Tj ET `;
  return s;
}

function cross(at: Point, size: number, k: number): string {
  const r = size / 2;
  return (
    `0 G ${n(0.4 / k)} w [] 0 d ${n(at.x - r)} ${n(at.y)} m ${n(at.x + r)} ${n(at.y)} l ` +
    `${n(at.x)} ${n(at.y - r)} m ${n(at.x)} ${n(at.y + r)} l S `
  );
}

function circle(c: Point, r: number): string {
  const q = 0.5523 * r; // the cubic that best fits a quarter circle
  const { x, y } = c;
  return (
    `${n(x + r)} ${n(y)} m ` +
    `${n(x + r)} ${n(y + q)} ${n(x + q)} ${n(y + r)} ${n(x)} ${n(y + r)} c ` +
    `${n(x - q)} ${n(y + r)} ${n(x - r)} ${n(y + q)} ${n(x - r)} ${n(y)} c ` +
    `${n(x - r)} ${n(y - q)} ${n(x - q)} ${n(y - r)} ${n(x)} ${n(y - r)} c ` +
    `${n(x + q)} ${n(y - r)} ${n(x + r)} ${n(y - q)} ${n(x + r)} ${n(y)} c h`
  );
}

function pathOps(p: Path): string {
  let s = `${n(p.start.x)} ${n(p.start.y)} m`;
  for (const seg of p.segments) {
    s +=
      seg.kind === 'line'
        ? ` ${n(seg.to.x)} ${n(seg.to.y)} l`
        : ` ${n(seg.c1.x)} ${n(seg.c1.y)} ${n(seg.c2.x)} ${n(seg.c2.y)} ${n(seg.to.x)} ${n(seg.to.y)} c`;
  }
  return s;
}

/** What is drawn, one box per thing, for deciding which tiles carry ink. */
function inkBoxes(paths: readonly Path[], input: PrintInput): Box[] {
  const out: Box[] = paths.map((p) => {
    const b = bbox(p);
    return { x: b.min.x, y: b.min.y, w: b.max.x - b.min.x, h: b.max.y - b.min.y };
  });
  for (const a of input.annotations) {
    if (a.kind === 'guide') out.push(boxOf([a.a, a.b]));
    else out.push(boxOf([a.at]));
  }
  for (const p of input.points) out.push(boxOf([p.at]));
  return out;
}

function boxOf(ps: readonly Point[]): Box {
  const xs = ps.map((p) => p.x);
  const ys = ps.map((p) => p.y);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}

function union(bs: readonly Box[]): Box {
  return boxOf(bs.flatMap((b) => [{ x: b.x, y: b.y }, { x: b.x + b.w, y: b.y + b.h }]));
}

// ponytail: a tile is "used" when any bounding box reaches it, so a tile inside a
// piece's box but off its outline still prints. Test the outline itself if that wastes paper.
function overlaps(a: Box, b: Box): boolean {
  return a.x <= b.x + b.w && b.x <= a.x + a.w && a.y <= b.y + b.h && b.y <= a.y + a.h;
}

function n(v: number): string {
  return Number.isInteger(v) ? String(v) : v.toFixed(4).replace(/0+$/, '').replace(/\.$/, '');
}

/** A PDF string body in WinAnsi: Latin-1 passes, the few marks the drafts use are mapped. */
function text(s: string): string {
  const map: Record<string, string> = { '—': '\x97', '–': '\x96', '′': "'", '″': '"', '’': '\x92' };
  let out = '';
  for (const ch of s) {
    const c = map[ch] ?? (ch.charCodeAt(0) <= 0xff ? ch : '?');
    out += c === '(' || c === ')' || c === '\\' ? `\\${c}` : c;
  }
  return out;
}

interface Sheet {
  readonly w: number;
  readonly h: number;
  readonly content: string;
}

function pdfFile(sheets: readonly Sheet[]): Uint8Array {
  const objs: string[] = [];
  const add = (body: string) => objs.push(body);
  add('<< /Type /Catalog /Pages 2 0 R >>');
  const kids = sheets.map((_, i) => `${4 + 2 * i} 0 R`).join(' ');
  add(`<< /Type /Pages /Kids [${kids}] /Count ${sheets.length} >>`);
  add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  sheets.forEach((sh, i) => {
    add(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${n(sh.w)} ${n(sh.h)}] ` +
        `/Resources << /Font << /F1 3 0 R >> >> /Contents ${5 + 2 * i} 0 R >>`,
    );
    add(`<< /Length ${sh.content.length} >>\nstream\n${sh.content}\nendstream`);
  });
  let file = '%PDF-1.4\n%\xe2\xe3\xcf\xd3\n';
  const offsets: number[] = [];
  objs.forEach((body, i) => {
    offsets.push(file.length);
    file += `${i + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xref = file.length;
  file += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
  for (const o of offsets) file += `${String(o).padStart(10, '0')} 00000 n \n`;
  file += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  const bytes = new Uint8Array(file.length);
  for (let i = 0; i < file.length; i++) bytes[i] = file.charCodeAt(i) & 0xff;
  return bytes;
}
