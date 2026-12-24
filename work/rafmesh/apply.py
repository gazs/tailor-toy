def read(p):return open(p).read()
def save(p,s):open(p,'w').write(s)
p='src/draft/cpg/uniforms/backPleat.ts'
s=read(p).replace('export function greatcoatBelt',"""export const rafPleat = {
  top: 2.25, hem: 6.5, release: 3.75, waistLength: 7, intake: 1,
  beltHalf: 8.75, beltWidth: 2.5, button: 7.25,
};

export function greatcoatBelt""").replace('return { beltHalf: 8.75, beltWidth: 2.5, button: 7.25 };','return rafPleat;')
save(p,s)
p='src/draft/cpg/uniforms/uniform.ts'
s=read(p).replace('import { navalPleat }','import { navalPleat, rafPleat }')
a=s.index('    const crease = p(-6.5, length);')
b=s.index('    // Section 1',a)
s=s[:a]+'''    const { top, hem, release, waistLength, intake } = rafPleat;
    const crease = p(-hem, length);
    const tack = p(-hem, waist - 1.5);
'''+s[b:]
a=s.index('    // Section 1',a)
b=s.index('  } else if (longArmy)',a)
t=s[a:b].replace('2.25','top').replace('3.75','release')
t=t[:t.index('    // Model')] + t[t.index('    draw(move(base'):]
t=t.replace('[-0.5, 0, 0.5]', '[-intake / 2, 0, intake / 2]').replace('x, -3.5','x, -waistLength / 2').replace('x, 3.5','x, waistLength / 2')
save(p,s[:a]+t+s[b:])
p='src/draft/sewingPlan.ts'
s=read(p).replace('export interface BackPleat {','''export interface BackPleat {
  /** A shaped centre line and a separate lower vent return on Diagram 56. */
  readonly vent?: { chest: number; suppression: number; release: number; returnX: number };''')
save(p,s)
p='src/drape/cpgUniforms.ts'
s=read(p).replace("import { navalPleat }","import { navalPleat, rafPleat }").replace('  // Keep the entire tapered extension on 51. The Army and RAF cuts\n  // still use their pressed centre lines for the solver.','  // Only the Army cut still uses its pressed centre line.').replace('if (great && !naval)', 'if (great && !naval && !raf)').replace("        ...(raf ? [line(at('1'))] : []),\n",'')
s=s.replace("  } else mirrors.push({ join: 'centreBackSeam', edge: on(B, reverseRun(slice(back, centre))) });","""  } else if (raf) {
    // The upper back is cut on the double. Keep the lower vent edges free.
    mirrors.push({ join: 'centreBackSeam', edge: on(B, slice(back, centre + 4, centre + 2)) });
    const head = slice(back, centre + 4, centre + 5);
    const half = edgeLength(head) / 2;
    pair('centreFold', on(B, h.head(head, half)), on(B, reverseRun(h.tail(head, half))));
  } else mirrors.push({ join: 'centreBackSeam', edge: on(B, reverseRun(slice(back, centre))) });""")
s=s.replace('        ...(naval && { mirrorGrid:',"""        ...(raf && { mirrorGrid: true, backPleat: {
          start: 0, top: rafPleat.top, hem: rafPleat.hem, length: -at('4').y,
          waist: -waist, waistPleat: (at('2').x + at('13').x - rafPleat.intake) / 2,
          waistLength: rafPleat.waistLength, intake: rafPleat.intake,
          vent: { chest: -chest, suppression: at('2').x, release: rafPleat.release, returnX: -2 },
        } }),
        ...(naval && { mirrorGrid:""")
s=s.replace("(mod.key === 'cpg-naval-greatcoat' ? ' Folded back with waist tacks and a surface-mounted half-belt.'\n            : mod.key === 'cpg-raf-greatcoat' ? ' Pressed pleats and half-belt follow the back.' :", "(['cpg-naval-greatcoat', 'cpg-raf-greatcoat'].includes(mod.key) ? ' Folded back with waist tacks and a surface-mounted half-belt.' :")
save(p,s)
p='src/drape/greatcoatBackDetails.ts'
s=read(p).replace('// The half-belts and RAF returns follow the shell like pocket flaps.\n// Diagram 51\'s pleats are in the back mesh itself.', '// Only the half-belts follow the shell. Both pleats are in the cloth mesh.').replace('  const naval = !!mesh.backPleat;\n','')
s=s[:s.index('  const seam =')] + s[s.index('  const bridge'):]
s=s[:s.index('    // The naval returns')] + '''    // The lined half-belt bridges the waist folds.
''' + s[s.index('    const belt = strip'):]
s=s.replace('const x = centreAt(y) + u * (beltHalf - centreAt(y));','const centre = mesh.backPleat?.vent?.suppression ?? 0;\n      const x = centre + u * (beltHalf - centre);')
save(p,s)
