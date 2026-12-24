from pathlib import Path
def edit(path):
 global p,s
 p=Path(path);s=p.read_text()
def rep(a,b):
 global s
 assert a in s,a
 s=s.replace(a,b)
def save():p.write_text(s)
edit('src/draft/cpg/jackets/construction.ts')
rep("import { runLength, runPointAtLength }", "import { runBetweenY } from '../../../geom/split';\nimport { runLength }")
rep('''    const nine = at(pivot.x, chest.y);''','''    const nine = at(pivot.x, chest.y);
    // D26 shows the ordinary round through 9 above the pivot. Keep that
    // round down to P, then extend the cut to 32 for the pivot sleeve.
    const normalScye = jacketFrontScye(tip, pitch, nine, right(side, 2 * STEP));
    const P = front('P', jacketPitch(normalScye, pitch), 'Start of the underscye.',
      'Use the Diagram 15 pitch on the round through 9, above the pivot.');
    const upperArm = runBetweenY(normalScye, tip.y, P.y);
    armEnd = 2 + upperArm.segments.length;''')
rep('''      arm,
      curve(down(pitch, 2), right(up(pivot, 1.5), 1), pivot),''','''      ...upperArm.segments,
      line(pivot),''')
rep('const frontRun = runLength(tip, [arm]);','const frontRun = runLength(tip, runBetweenY(normalScye, tip.y, pitch.y).segments);')
i=s.index('    // P is unnumbered');j=s.index('    const under = runLength',i)
s=s[:i]+s[j:];save()
edit('src/drape/cpgJackets.ts')
rep('b(4, 5), f(3, 4)','b(4, 5), f(armEnd, armEnd + 1)')
rep('rear = b(2, 5);','rear = b(2, 4);')
save()
edit('src/draft/cpg/uniforms/uniform.ts')
rep("import { jacketBackHead, jacketFrontScye }","import { jacketBackHead, jacketFrontScye, STEP }")
rep('''    // The two short flats at 26 are the seam-head notches on Diagram 48.
    const scyeStart = mess ? move(seamTop, 0.3125) : seamTop;
    const scyeEnd = move(seamTop, -0.3125);''','''    // D48 shows slightly wider flats at 26 than the ordinary jacket step.
    const step = mess ? 0.3125 : frock ? 0 : STEP;
    const scyeStart = move(seamTop, step);
    const scyeEnd = move(seamTop, -step);''')
rep('''        : [curve(move(panelStart, 0, 1), move(seamTop, -0.7, 0.1), seamTop)]),''','''        : frock ? [curve(move(panelStart, 0, 1), move(seamTop, -0.7, 0.1), seamTop)]
          : [curve(move(panelStart, 0, 1), move(scyeEnd, 0, -1), scyeEnd), seamTop]),''')
rep('move(frontJoin, 0, 2), seamTop)] : []),','move(frontJoin, 0, 2), seamTop)] : frock ? [] : [seamTop]),')
rep('''    rear.push(
    curve(move(backJoin, 0, 2), move(waistBack, 0, -2), waistBack),
    hipBack,
    hemBack,
    );''','''    const seamHead = great ? backJoin : move(backJoin, STEP);
    if (!great) rear.push(seamHead);
    rear.push(curve(move(seamHead, 0, 2), move(waistBack, 0, -2), waistBack), hipBack, hemBack);''')
rep('  if (great) fore.push(curve(move(frontJoin,','  const scyeStart = great ? frontJoin : move(frontJoin, 2 * STEP);\n  if (great) fore.push(curve(move(frontJoin,')
rep('jacketRound(frontJoin, move(scye, -2))','jacketRound(scyeStart, move(scye, -2))')
rep("  cut('forepart', frontJoin, ...fore);","  if (!great) fore.push(move(frontJoin, STEP));\n  cut('forepart', scyeStart, ...fore);")
save()
edit('src/drape/cpgUniforms.ts')
rep('const backHem = backEndIndex + sideCount;', '''const jacket = !great && !skirt;
  const backSide = backEndIndex + (jacket && !side ? 1 : 0);
  const backHem = backSide + sideCount;''')
rep('''  // Diagram 48 has a flat on each side of 26. Both belong to the scye.
  const sideHead = mess ? 3 : 2;
  const frontHead = front.segments.length - (mess ? 1 : 0);''','''  // The short flats at the side seam are net steps. Exclude them
  // from both the sleeve measurement and the side seam.
  const sideHead = jacket ? 3 : 2;
  const frontHead = front.segments.length - (jacket ? 1 : 0);''')
rep('slice(back, backEndIndex, backHem)','slice(back, backSide, backHem)')
rep('slice(side, 1, sideHead)','slice(side, 1, 2)')
rep('''  const frontScye = reverseRun({
    start: point(front, frontHead),
    segments: [...front.segments.slice(frontHead), ...front.segments.slice(0, armEnd)],
  });''','''  const frontScye = slice(front, armEnd, 0);''')
save()
