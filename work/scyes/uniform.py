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
s="""import { jacketBackHead, jacketFrontScye } from '../../cpg18/sbJacketSeams';
import { reverseRun } from '../../../geom/path';
import { applyToPath, fromScale } from '../../../geom/mat';
"""+s
rep('  function finish() {','''  // The overcoats and frocks have three fixed scye stretches. The fair
  // jacket curve subdivides adaptively, so keep its sewing stations.
  let armEnd = 3, turnIndex = 2, backEndIndex = 3;
  function finish() {''')
rep('return { pieces, table, annotations, darts, buttons, rows };','return { pieces, table, annotations, darts, buttons, rows, armEnd, turnIndex, backEndIndex };')
rep('  const springY =', '''  function jacketRound(start: Point, low: Point) {
    // Uniform outlines run upwards from the seam head in page coordinates.
    const run = jacketFrontScye(flipPoint(tipDown), flipPoint(hollow), flipPoint(low), flipPoint(start));
    const { segments } = applyToPath(fromScale(1, -1), reverseRun(run));
    armEnd = segments.length;
    turnIndex = segments.findIndex(seg => dist(seg.to, hollow) < 1e-7) + 1;
    return segments;
  }
  const springY =''')
rep('curve(move(shoulder, -0.45, 1), move(pitch, 0, -1.4), pitch),','frock ? curve(move(shoulder, -0.45, 1), move(pitch, 0, -1.4), pitch) : jacketBackHead(shoulder, pitch),')
rep('''      curve(move(scyeStart, width * 0.4, mess ? 0.72 : 0.05), move(low, -width * 0.4), low),
      curve(move(low, (scye.x - low.x) * 0.65), move(hollow, 0, 0.9), hollow),
      shoulderToScye,''','''      ...(frock ? [
        curve(move(scyeStart, width * 0.4, 0.05), move(low, -width * 0.4), low),
        ...upper.slice(0, 2),
      ] : jacketRound(scyeStart, low)),''')
rep('''  } else rear.push(
    curve(move(shoulder, -0.65, 2), move(backJoin, 0, -2), backJoin),''','''  } else {
    if (great) rear.push(curve(move(shoulder, -0.65, 2), move(backJoin, 0, -2), backJoin));
    else rear.push(jacketBackHead(shoulder, p(across, depth / 2)), backJoin);
    backEndIndex = rear.length;
    rear.push(''')
rep('''    hemBack,
  );
  if (naval)''','''    hemBack,
    );
  }
  if (naval)''')
rep('  fore.push(curve(move(frontJoin, 0.7, 0.6), move(floor, -1), floor), ...upper);','''  if (great) fore.push(curve(move(frontJoin, 0.7, 0.6), move(floor, -1), floor), ...upper);
  else fore.push(...jacketRound(frontJoin, move(scye, -2)), top);''')
save()
edit('src/drape/cpgUniforms.ts')
rep('const { pieces, table, darts, buttons: showButtons, rows } = draft;', 'const { pieces, table, darts, buttons: showButtons, rows, armEnd, turnIndex, backEndIndex } = draft;')
rep('const backHem = 3 + sideCount;', 'const backHem = backEndIndex + sideCount;')
rep('''  // All eleven backs start at O with neck, shoulder and scye. All
  // foreparts start under the arm, with three scye curves then shoulder.''','''  // Each forepart starts under the arm and reaches the neck via the shoulder.
  const neckStart = armEnd + 1;''')
for a,b in [('slice(front, 4, 3)','slice(front, neckStart, armEnd)'),('slice(back, 3, backHem)','slice(back, backEndIndex, backHem)'),('slice(back, 2, 3)','slice(back, 2, backEndIndex)'),('front.segments.slice(0, 3)','front.segments.slice(0, armEnd)'),('slice(front, 3, 2)','slice(front, armEnd, turnIndex)'),('point(front, 2)','point(front, turnIndex)'),('slice(front, 2, 0)','slice(front, turnIndex, 0)'),('point(back, 3).x','point(back, backEndIndex).x'),("slice(front, 4, highNeck || key === 'cpg-army-greatcoat' || raf ? 5 : 6)","slice(front, neckStart, neckStart + (highNeck || key === 'cpg-army-greatcoat' || raf ? 1 : 2))"),('cutWedge(gorge, frontNeck, 4)','cutWedge(gorge, frontNeck, neckStart)'),('slice(front, 4, 5)','slice(front, neckStart, neckStart + 1)'),('frontNeck.segments.length + 4','frontNeck.segments.length + neckStart')]:rep(a,b)
save()
edit('test/draft/cpgUniforms.test.ts')
rep('    const start = fore.segments[3]!.to;', '''    const n = Number(mod.source.at.match(/\\d+/)![0]);
    const { armEnd } = uniform(n, mod.exampleMeasures);
    const start = fore.segments[armEnd]!.to;''')
rep('const neck = fore.segments[4]!', 'const neck = fore.segments[armEnd + 1]!')
rep('    const n = Number(mod.source.at.match(/\\d+/)![0]);\n    if', '    if')
rep('fore.segments[5]', 'fore.segments[armEnd + 2]')
rep('const { table, darts, pieces, buttons } = uniform(48', 'const { table, darts, pieces, buttons, armEnd } = uniform(48')
for k in [3,6,7,8]:rep(f'front.segments[{k}]', 'front.segments[armEnd'+(f' + {k-3}' if k>3 else '')+']')
save()
