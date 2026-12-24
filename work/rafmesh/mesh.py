for file in ['mesh','dress']:
 p='src/drape/'+file+'.ts'
 s=open(p).read().replace('import ',"import { backSection } from './backPleat';\nimport ",1)
 if file=='mesh':
  s=s.replace('const lips: { label: string; vertex: number }[] = [];','const lips: { label: string; vertices: number[] }[] = [];')
  s=s.replace('let beltRow = 0, smallRow = 0;', 'let beltRow = 0, smallRow = 0, releaseRow = -1;')
  a=s.index('      const upper = levels(start +')
  b=s.index('      const half = waistLength',a)
  s=s[:a]+'''      const neck = pleat.vent ? levels(start + 0.35, pleat.vent.release) : [];
      if (pleat.vent) releaseRow = neck.length;
      const upper = [...neck, ...levels(pleat.vent?.release ?? start + 0.35, waist)];
      const lower = [...levels(waist, length - 0.35), length - 0.35];
      const ys = [...upper, ...lower];
      beltRow = upper.length;
      const run = (rows: number[], fraction: number) => rows.map(y => {
        const { centre, width } = backSection(pleat, y);
        return { x: sign * (centre - fraction * width), y: -y };
      });
      lines.push(run(ys, 0));
      if (pleat.vent) {
        // Do not press across the diagonal step between the two returns.
        lines.push(run(upper, 0.5), run(lower, 0.5), run(lower, 1));
      } else lines.push(run(ys, 0.5));
''' +s[b:]
  s=s.replace('lips.push({ label: panel.label, vertex: foldStarts[0]! + beltRow });','''const vertices = foldStarts.slice(0, 1).map(v => v + beltRow);
      if (releaseRow >= 0) vertices.push(foldStarts[0]! + releaseRow);
      lips.push({ label: panel.label, vertices });''').replace('foldStarts[3]! + smallRow','foldStarts.at(-1)! + smallRow').replace('pairs: [[leftLip.vertex, rightLip.vertex]]','pairs: leftLip.vertices.map((v, i) => [v, rightLip.vertices[i]!] as const)')
  s=s.replace('const vertices = foldStarts.slice(0, 1).map(v => v + beltRow);','const vertices = [foldStarts[0]! + beltRow];')
 else:
  s=s.replace('const width = box.top + (box.hem - box.top) * (y - box.start) / (box.length - box.start);','''const { centre, width } = backSection(box, y);
          const acrossFold = raw - centre;
          const releaseAt = box.vent?.release ?? box.start;''')
  a=s.index('            : 0.10 * Math.sin')
  b=s.index('          } else if (raw > box.waistPleat)',a)
  s=s[:a]+'''            : 0.10 * Math.sin(Math.PI * Math.max(0, y - releaseAt) / (box.waist - releaseAt));
          distance = acrossFold + opening * Math.max(0, 1 - raw / box.waistPleat);
          if (acrossFold < 0) {
            const depth = -acrossFold;
            const facing = Math.max(0, depth - width);
            distance = Math.min(depth, Math.abs(width - depth)) + opening * Math.max(0, 1 - depth / width);
            pleatLift = -0.32 * Math.min(1, depth / width) - 0.075 * facing;
''' +s[b:]
 open(p,'w').write(s)
