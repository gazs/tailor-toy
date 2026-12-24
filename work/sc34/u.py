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
s="import { overcoatFront } from '../overcoats/scye';\n"+s
rep('depth + (longArmy || raf ? 0.625 : 0)','depth + (naval ? 1 : longArmy || raf ? 0.625 : 0)')
rep('const floor = p(b.x + (raf ? 0.75 : 0), armDepth);','const floor = p(naval ? scye.x - 2 : b.x + (raf ? 0.75 : longArmy ? 0.5 : 0), armDepth);')
i=s.index('  if (raf) {\n    // The cubic passes');j=s.index('  function jacketRound',i)
s=s[:i]+s[j:]
rep('naval ? depth + 1 : depth - 2','naval ? depth - 1.5 : depth - 2')
rep("mark(28, backJoin, '27 and 28 are each 1in.', 'Lower end of the side seam overlap.');","mark(28, p(across, armDepth), '27 and 28 are each 1in.', 'Lower the rear scye line one inch below 19.');")
rep('''  if (raf) {
    // Pass through S exactly. Keep one armhole stretch for the sleeve.
    const u = (backScye.y - shoulder.y) / (backJoin.y - shoulder.y);''','''  if (great) {
    // Cross the back pitch and turn plumb at the side seam.
    const u = ((raf ? backScye.y : depth / 2) - shoulder.y) / (backJoin.y - shoulder.y);''')
rep('p(across, lerp(shoulder, backJoin, 2/3).y), backJoin), p(across, depth), balance,','''p(across, lerp(shoulder, backJoin, 2/3).y), backJoin));
  } else rear.push(jacketBackHead(shoulder, p(across, depth / 2)), backJoin);
  backEndIndex = rear.length;
  if (raf) {
    rear.push(p(across, depth), balance,''')
i=s.index('    if (great) rear.push(curve(move(shoulder');j=s.index('    rear.push(curve(move(seamHead',i)
s=s[:i]+'''    const seamHead = move(backJoin, STEP);
    rear.push(seamHead);
'''+s[j:]
rep('move(backJoin, longArmy ? -0.75 : 0, raf ? 0.375 : naval ? -2 : 0)','move(backJoin, 0, raf ? 0.375 : 0)')
rep('''  const scyeStart = great ? frontJoin : move(frontJoin, 2 * STEP);
  if (great) fore.push(curve(move(frontJoin, 0.7, 0.6), move(floor, -1), floor), ...upper);
  else fore.push(...jacketRound(scyeStart, move(scye, -2)), top);''','''  const scyeStart = raf ? frontJoin : move(frontJoin, 2 * STEP);
  if (great) {
    const segments = overcoatFront(flipPoint(tipDown), flipPoint(hollow), flipPoint(floor), flipPoint(scyeStart));
    const round = applyToPath(fromScale(1, -1), reverseRun({ start: flipPoint(tipDown), segments }));
    fore.push(...round.segments, top);
    if (raf) {
      mark('T', lerp(hollow, tipDown, 0.5), 'T is midway C to 22.', 'Hollow the scye half an inch towards the front.');
      guides.push(['C', '22'], ['9', '16'], ['8', 'X']);
      const pitch = atLevel(floor, round.segments[1]!, depth);
      mark('front pitch', pitch, 'Diagram 56, scye notch.', 'At the breast line below C, estimated from the plate.');
      notches.push(['front pitch', move(pitch, 1, 0.7)]);
    }
  } else fore.push(...jacketRound(scyeStart, move(scye, -2)), top);''')
rep("mark(27, frontJoin, '27 and 28 are each 1in.', 'Upper end of the side seam overlap.');","mark(27, p(scye.x, armDepth), '27 and 28 are each 1in.', 'Lower the front scye line one inch below 11.');")
rep("mark(29, move(hollow, -2.5), '29 from 26 equals 2½ins.', 'Back from the front scye station.');","mark(29, backJoin, '29 from 26 equals 2½ins.', 'Read the rise from 28 on the back upright, as drawn.');")
rep('if (!great) fore.push(move(frontJoin, STEP));','if (!raf) fore.push(move(frontJoin, STEP));')
rep('const cutX = longArmy || raf ? b.x + 0.5 : scye.x - (naval ? 1.25 : 2);','const cutX = great ? floor.x : scye.x - 2;')
rep('      move(frontJoin, 2),','      floor,')
rep("'Dart head on the breast line.',\n    );\n    mark(\n      39,", "'Dart head on the lowered scye line.',\n    );\n    mark(\n      39,")
rep('mark(39, p(cutX, depth),','mark(39, floor,')
rep('allowance / 3, waist - depth, 3,','allowance / 3, waist - armDepth, 3,')
save()
edit('src/drape/cpgUniforms.ts')
i=s.index("  if (key === 'cpg-naval-greatcoat') {");j=s.index('  const rings:',i)
s=s[:i]+s[j:]
rep('const backSide = backEndIndex + (jacket && !side ? 1 : 0);','const backSide = backEndIndex + (!raf && !side ? 1 : 0);')
rep('const frontHead = front.segments.length - (jacket ? 1 : 0);','const frontHead = front.segments.length - (!raf && !skirt ? 1 : 0);')
save()
