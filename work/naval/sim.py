from pathlib import Path
def edit(path):
 global p,s
 p=Path(path);s=p.read_text()
def rep(a,b):
 global s
 assert a in s,a
 s=s.replace(a,b)
def save():p.write_text(s)
edit('src/draft/sewingPlan.ts')
rep('export interface SewingPlan {','''export interface BackPleat {
  /** Depths below O and widths of the cut extension on one half, in inches. */
  readonly start: number;
  readonly top: number;
  readonly hem: number;
  readonly length: number;
  readonly waist: number;
  readonly waistPleat: number;
  readonly waistLength: number;
  readonly intake: number;
}

export interface SewingPlan {
  readonly backPleat?: BackPleat;''')
save()
edit('src/drape/cpgUniforms.ts')
s="import { navalPleat } from '../draft/cpg/uniforms/backPleat';\n"+s
rep('''  // Use the pressed centre line for the solver. The naval and RAF fold returns
  // and belt follow the sewn back as separate surface geometry.''','''  // Keep the entire tapered extension on 51. The Army and RAF cuts
  // still use their pressed centre lines for the solver.''')
rep('  if (great) {\n    const foot = point(back, backHem);','  if (great && !naval) {\n    const foot = point(back, backHem);')
rep("...(key.startsWith('cpg-naval') ? [] : [line({ x: 0.5, y: waist })]),","line({ x: 0.5, y: waist }),")
rep("  mirrors.push({ join: 'centreBackSeam', edge: on(B, reverseRun(slice(back, centre))) });","""  if (naval) {
    // Sew 50–49 and 48–O down the centre. The short horizontal edge
    // folds back onto itself, independently on each half of the coat.
    mirrors.push({ join: 'centreBackSeam', edge: on(B, slice(back, centre + 1, centre)) });
    mirrors.push({ join: 'centreBackSeam', edge: on(B, slice(back, centre + 3, centre + 2)) });
    const head = slice(back, centre + 1, centre + 2);
    const half = edgeLength(head) / 2;
    pair('centreFold', on(B, h.head(head, half)), on(B, reverseRun(h.tail(head, half))));
  } else mirrors.push({ join: 'centreBackSeam', edge: on(B, reverseRun(slice(back, centre))) });""")
rep('        ...shell,\n        ties:', '''        ...shell,
        ...(naval && { mirrorGrid: true, backPleat: {
          start: -at('48').y, top: -at('49').x, hem: -at('50').x, length: -at('50').y,
          waist: -waist, waistPleat: at('37').x, waistLength: navalPleat.waistLength, intake: at('B').x,
        } }),
        ties:''')
rep("(['cpg-raf-greatcoat', 'cpg-naval-greatcoat'].includes(mod.key) ? ' Pressed pleats and half-belt follow the back.' : ' Hidden pleat cloth and separate belts omitted.')", """(mod.key === 'cpg-naval-greatcoat' ? ' Folded back with waist tacks and a surface-mounted half-belt.'
            : mod.key === 'cpg-raf-greatcoat' ? ' Pressed pleats and half-belt follow the back.' : ' Hidden pleat cloth and separate belts omitted.')""")
save()
edit('src/drape/mesh.ts')
rep('export interface DrapeMesh {',"""export interface DrapeMesh {
  readonly backPleat?: SewingPlan['backPleat'];""")
rep('  const flatPleats: Record', '''  const waistTacks: MeshSeam[] = [];
  const flatPleats: Record''')
rep('''    const fixed: Point[] = [...lines.flat(),''','''    // Internal pleats need no slit to the hem. Match the rows on the
    // two hinges and keep the tacks on those same mesh vertices.
    const pleat = unmirrored(panel.label) === 'back' ? plan.backPleat : undefined;
    const firstPleatLine = lines.length;
    let beltRow = 0, smallRow = 0;
    if (pleat) {
      const sign = panel.label === 'back' ? 1 : -1;
      const { start, length, waist, waistLength, waistPleat, intake } = pleat;
      const levels = (a: number, b: number) => {
        const n = Math.ceil((b - a) / Math.min(foldSpacing, 0.5));
        return Array.from({ length: n }, (_, i) => a + (b - a) * i / n);
      };
      const upper = levels(start + 0.35, waist);
      const ys = [...upper, ...levels(waist, length - 0.35), length - 0.35];
      beltRow = upper.length;
      lines.push(ys.map(y => ({ x: 0, y: -y })), ys.map(y => ({
        x: -sign * (pleat.top + (pleat.hem - pleat.top) * (y - start) / (length - start)) / 2, y: -y,
      })));
      const half = waistLength / 2;
      const up = levels(waist - half, waist);
      smallRow = up.length;
      const short = [...up, ...levels(waist, waist + half), waist + half];
      for (const offset of [intake / 2, intake])
        lines.push(short.map(y => ({ x: sign * (waistPleat + offset), y: -y })));
      supports.push({ x: sign * waistPleat, y: -waist });
    }
    const fixed: Point[] = [...lines.flat(),''')
rep('    for (const [li, line] of lines.entries()) {','''    const foldStarts: number[] = [];
    for (const [li, line] of lines.entries()) {
      if (li >= firstPleatLine) foldStarts.push(at);''')
rep('if (li < pressedLines.length) creaseEdges.push','if (li < pressedLines.length || li >= firstPleatLine) creaseEdges.push')
rep('''    for (const anchor of anchors) anchor.vertex = at++;
''','''    for (const anchor of anchors) anchor.vertex = at++;
    if (pleat) {
      const edge = outline.reduce((best, q, i) =>
        Math.hypot(Math.abs(q.x) - pleat.top, q.y + pleat.waist) <
        Math.hypot(Math.abs(outline[best]!.x) - pleat.top, outline[best]!.y + pleat.waist) ? i : best, 0);
      const label = panel.label;
      for (const [a, b] of [[foldStarts[0]! + beltRow, base + outlineVertex[edge]!],
        [foldStarts[3]! + smallRow, at + supports.length - 1]] as const) {
        waistTacks.push({ join: 'centreFold', a: label, b: label, pairs: [[a, b]], lengthA: 0, lengthB: 0 });
      }
    }
''')
rep('  for (const { ia, ib, stitches } of ventHeads)', '  seams.push(...waistTacks);\n  for (const { ia, ib, stitches } of ventHeads)')
rep('    ...(plan.panels.some(p => p.underlap)',"    ...(plan.backPleat && { backPleat: plan.backPleat }),\n    ...(plan.panels.some(p => p.underlap)")
save()
edit('src/drape/dress.ts')
rep('''        const distance = (across - uCentre(v)) * toward;
        const [x, z] = ring(distance);
        const offset = ventLift(pi, v) / Math.hypot(x, z);''','''        let distance = (across - uCentre(v)) * toward;
        let pleatLift = 0;
        const box = base === 'back' && mesh.backPleat;
        if (box) {
          // Wrap the centre seam under the back. Open the two folds a
          // little to give contact a consistent order before sewing.
          const raw = (left ? -1 : 1) * mesh.rest[2*v]!;
          const y = -w(v);
          const width = box.top + (box.hem - box.top) * (y - box.start) / (box.length - box.start);
          distance = raw;
          if (raw < 0) {
            distance = Math.min(-raw, width + raw);
            pleatLift = 0.32 * raw / width;
          } else if (raw > box.waistPleat) {
            const release = Math.min(1, 2 * Math.abs(y - box.waist) / box.waistLength);
            const turn = (1 - release) * 2.78;
            const lap = Math.min(box.intake / 2, raw - box.waistPleat);
            distance -= lap * (1 - Math.cos(turn));
            pleatLift = lap * Math.sin(turn);
          }
        }
        const [x, z] = ring(distance);
        const offset = (ventLift(pi, v) + pleatLift) / Math.hypot(x, z);''')
save()
edit('src/drape/greatcoatBackDetails.ts')
rep('const naval = beltSpec === navalPleat;', 'const naval = beltSpec === navalPleat;')
rep('    const i = centre.findIndex', '    if (naval) return 0;\n    const i = centre.findIndex')
i=s.index('    // The naval box');j=s.index('    // The lined half',i)
s=s[:i]+'''    // The naval returns are part of the simulated back panel.
    if (!naval) {
'''+''.join('  '+l+'\n' for l in Path('work/naval/raf.txt').read_text().splitlines())+'''    }
'''+s[j:]
rep('on each side of the belt','on each side of the belt')
save()
