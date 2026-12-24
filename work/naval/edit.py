from pathlib import Path
def edit(path):
 global p,s
 p=Path(path);s=p.read_text()
def rep(a,b):
 global s
 assert a in s,a
 s=s.replace(a,b)
def save():p.write_text(s)
edit('src/draft/cpg/uniforms/uniform.ts')
s="import { navalPleat } from './backPleat';\n"+s
rep("    mark(48, p(0, 1.5), '48 from O equals 1½ins.', 'Position for the pleat at the neck.');\n",'')
rep('''  if (naval) {
    const low = mark(
      50,
      p(-6, length),''','''  if (naval) {
    const start = mark(48, p(0, navalPleat.start), '48 from O equals 1½ins.', 'Position for the pleat at the neck.');
    const low = mark(
      50,
      p(-navalPleat.hem, length),''')
rep('p(-3.5, depth / 4),','move(start, -navalPleat.top),')
rep('''    rear.push(low, highPleat, p(0, depth / 4));
    draw(O, bottom);''','''    rear.push(low, highPleat, start);
    // Bring the sloping centre-back seam to the straight crease at 48–4.
    // The return lies halfway across the extension at every height.
    fold(start, bottom);
    fold(lerp(start, highPleat, 0.5), lerp(bottom, low, 0.5));
    const { beltHalf, beltWidth, button, waistPleat, waistLength } = navalPleat;
    const at37 = mark(37, p(waistPleat, waist),
      'Mark the quantity 2 to B from the dart pleat at 37.',
      'Small pleat beneath the belt, estimated four inches from centre back.');
    dart(at37, 1, waistLength / 2, waistLength / 2, 'back');
    fold(move(at37, 0.5, -waistLength / 2), move(at37, 0.5, waistLength / 2));
    for (const dy of [-beltWidth / 2, beltWidth / 2]) draw(p(0, waist + dy), p(beltHalf, waist + dy));
    draw(p(beltHalf, waist - beltWidth / 2), p(beltHalf, waist + beltWidth / 2));
    buttons.push(flipPoint(p(button, waist)));''')
i=s.index('    mark(\n      37,\n      p(4, waist)');j=s.index('    mark(\n      38,',i)
s=s[:i]+s[j:]
rep("    dart(p(4, waist), 1, 5, 5, 'back');","""    const { beltHalf, beltWidth, button } = navalPleat;
    const end = p(-8, waist - beltWidth / 2), start = move(end, -2 * beltHalf);
    cut('half-belt', start, end, move(end, 0, beltWidth), move(start, 0, beltWidth));
    const inset = beltHalf - button;
    hole(move(start, inset, beltWidth / 2), 1.125);
    hole(move(end, -inset, beltWidth / 2), -1.125);""")
save()
edit('src/drape/rafBackDetails.ts')
s="import { greatcoatBelt, navalPleat } from '../draft/cpg/uniforms/backPleat';\n"+s
rep('// Diagram 57, section 4.', '// Diagrams 51 and 57, section 4.')
rep('export function rafBackDetails(\n  mesh:', 'export function greatcoatBackDetails(\n  key: string, mesh:')
rep('  const { rest, panelOf, panels } = mesh;', '''  const beltSpec = greatcoatBelt(key);
  if (!beltSpec) return;
  const naval = beltSpec === navalPleat;
  const { beltHalf, beltWidth, button } = beltSpec;
  const { rest, panelOf, panels } = mesh;''')
rep('''    // The upper tack releases 3¾" below the neck. Catch both mouths
    // at the waist and let the lower vent open towards the hem.
    for (const [top, bottom] of [[-3.75, waist], [waist, hem]] as const) {''','''    // The naval box pleat starts at 48 and widens continuously to 50.
    // The RAF coat has a shorter upper opening and a separate vent.
    const release = naval ? -navalPleat.start : -3.75;
    for (const [top, bottom] of [[release, waist], [waist, hem]] as const) {''')
rep('''        const gap = .018 + (lower ? .44 : .16)*free;
        const h = .09 + free*.15;''','''        const extension = navalPleat.top + (navalPleat.hem - navalPleat.top) * (release - y) / (release - hem);
        const width = naval ? extension / 2 : 2;
        const gap = .018 + (naval ? width * (lower ? .42 : .13) : lower ? .44 : .16)*free;
        const h = .09 + free*(naval ? .22 : .15);''')
rep('x + 2*t','x + width*t')
rep('''      const y = waist + 3.5 - 7*v;''','''      const y = waist + (naval ? navalPleat.waistLength : 7) * (.5 - v);''')
rep('const x = 4.625 + .5*f;', 'const x = (naval ? navalPleat.waistPleat : 4.625) + .5*f;')
rep('waist + 1.25 - 2.5 * Math.min(1, Math.max(0, (12*v-1)/10))','waist + beltWidth * (.5 - Math.min(1, Math.max(0, (12*v-1)/10)))')
rep('8.75 - centreAt(y)','beltHalf - centreAt(y)')
rep('6.125 + u*1.125','button - (1-u)*1.125')
p.rename(p.with_name('greatcoatBackDetails.ts'))
p=p.with_name('greatcoatBackDetails.ts')
save()
edit('src/drape/main.ts')
rep('rafBackDetails','greatcoatBackDetails')
rep("garment.key === rafCoat && !hidden.has('back') && !print\n    ? greatcoatBackDetails(mesh,","!hidden.has('back') && !print\n    ? greatcoatBackDetails(garment.key, mesh,")
save()
edit('src/drape/buttons.ts')
s="import { greatcoatBelt } from '../draft/cpg/uniforms/backPleat';\n"+s
rep("  if (g.key === 'cpg-raf-greatcoat') {","  const belt = greatcoatBelt(g.key);\n  if (belt) {")
rep('hand * 7.25','hand * belt.button')
rep("g.key === 'cpg-raf-greatcoat' && m.panels","belt && m.panels")
save()
edit('src/drape/cpgUniforms.ts')
rep('The RAF fold returns','The naval and RAF fold returns')
rep("(mod.key === 'cpg-raf-greatcoat' ? ' Pressed pleats", "(['cpg-raf-greatcoat', 'cpg-naval-greatcoat'].includes(mod.key) ? ' Pressed pleats")
save()
