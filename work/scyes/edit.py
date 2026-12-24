from pathlib import Path
def edit(path):
 global p,s
 p=Path(path);s=p.read_text()
def rep(a,b):
 global s
 assert a in s,a
 s=s.replace(a,b)
def save():p.write_text(s)
edit('src/draft/cpg18/sbJacketSeams.ts')
rep("import { along }", """import { crossingY } from '../../geom/split';
import { applyToPath, fromRotate } from '../../geom/mat';
import { pointAt, reverseRun } from '../../geom/path';
import { along }""")
rep("""  const a = p['28'];
  const b = p['29'];""","""  return jacketFrontScye(p['28'], p['29'], p['37'], scyeEnd(p), t);
}

/** Diagram 15 transfers this same round to the sleeve. Keep each style's own stations. */
export function jacketFrontScye(a: Point, b: Point, base: Point, foot: Point, t?: SeamTuning): Path {""")
rep("fairThrough([a, m, b, p['37'], scyeEnd(p)]","fairThrough([a, m, b, base, foot]")
i=s.index('/**',s.index('fairThrough([a, m, b, base'))
s=s[:i]+"""export function jacketPitch(scye: Path, station: Point): Point {
  // Walk from the side seam so the shoulder cannot supply the first crossing.
  const lower = reverseRun(scye);
  const loc = crossingY(applyToPath(fromRotate(Math.PI / 2), lower), station.x - 0.625);
  if (!loc) throw Error('Front pitch falls outside the scye');
  return pointAt(lower, loc);
}

/** A single cubic for 26–22 in the panel drafts. Leave the shoulder flat
 * (collinear controls), covering half the inset per third, and arrive plumb. */
export function jacketBackHead(a: Point, b: Point) {
  return {
    kind: 'cubic' as const,
    c1: { x: (a.x + b.x) / 2, y: a.y + (b.y - a.y) / 3 },
    c2: { x: b.x, y: b.y + (a.y - b.y) / 3 },
    to: b,
  };
}

"""+s[i:];save()
edit('src/draft/cpg18/sbJacket.ts')
s=''.join(l for l in s.splitlines(True) if not l.startswith(('import { crossingY','import { applyToPath','import { pointAt')))
rep('frontScye, hemDir','frontScye, hemDir, jacketPitch')
i=s.index('    resolve:',s.index("id: 'P',"));j=s.index('\n  },',i)
s=s[:i]+"""    resolve: (c) => jacketPitch(frontScye({
      '28': c.p('28'), '29': c.p('29'), '37': c.p('37'), '30': c.p('30'),
    }, c.t), c.p('13')),"""+s[j:];save()
edit('src/draft/cpg/jackets/construction.ts')
s="import { jacketBackHead, jacketFrontScye, jacketPitch, STEP } from '../../cpg18/sbJacketSeams';\n"+s
rep('Raise the front pitch on the scye line.', 'Raise the turning point on the front scye line.')
rep('  const arm = curve', '  let armEnd = 3;\n  const arm = curve')
rep('curve(left(down(shoulder, 1), 0.6), up(backArm, 1), backArm)','jacketBackHead(shoulder, backArm)')
rep('''    const b = right(side, 0.25),
      f = left(side, 0.25);''','''    // The half-inch flat is divided between the two pieces at the side seam.
    const b = right(side, STEP), f = b;
    const cut = left(scye, 2);
    const round = jacketFrontScye(tip, pitch, cut, right(f, STEP));
    armEnd = 1 + round.segments.length;
    front('P', jacketPitch(round, pitch), 'Diagram 15, pitch P.', '⅝in. behind the upright on the lower armhole.');''')
rep('''      arm,
      curve(down(pitch, 2.6), right(down(f, 2.5), 1.5), f),''','''      ...round.segments,
      line(f),''')
rep('      const cut = left(scye, 2);\n','')
rep('    chestY: chest.y,','    chestY: chest.y,\n    armEnd,\n    pitchMark: points.P,')
save()
edit('src/drape/cpgJackets.ts')
rep('frontX, backArm, collarRoll','frontX, backArm, pitch, pitchMark, armEnd, collarRoll')
rep('f(3, n === 24 ? 5 : 6)','f(armEnd + 1, armEnd + (n === 24 ? 3 : 4))')
rep('const armFront = f(1, 3);','const armFront = f(1, armEnd);')
rep('const toShoulder = len(f(1, 2).run);','const toShoulder = h.lengthTo(armFront.run, pitch);')
rep('toPitch: toShoulder + len(f(2, 3).run) * 0.29,','toPitch: pitchMark ? h.lengthTo(armFront.run, pitchMark) : toShoulder + len(f(2, 3).run) * 0.29,')
rep('front.segments[5]!.to.y','front.segments[armEnd + 3]!.to.y')
rep('const hem = n === 24 ? 8 : 6;', 'const hem = armEnd + (n === 24 ? 6 : 4);')
save()
