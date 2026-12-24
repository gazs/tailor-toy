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
rep('''    dart(at37, 1, waistLength / 2, waistLength / 2, 'back');
    fold(move(at37, 0.5, -waistLength / 2), move(at37, 0.5, waistLength / 2));''','''    // The belt catches the pleat only at the waist. Both ends release.
    for (const dx of [0, 0.5]) fold(move(at37, dx, -waistLength / 2), move(at37, dx, waistLength / 2));
    draw(at37, move(at37, 1));''')
rep('''    draw(move(top, 1), p(front + (reefer ? 3.5 : naval ? 4.5 : 1), depth + (reefer ? 3 : 0)));
    gorgeDart(move(notch, -0.5, -0.2), service ? move(station, 1.5) : move(notch, -0.5, 2), notch, 0.5);''','''    if (naval) {
      // The forward leg drops on the upright through 42, ending above 12.
      gorgeDart(along(notch, gorgeBase, 0.5), p(notch.x, depth - 1.5), notch, 0.5);
    } else {
      draw(move(top, 1), p(front + (reefer ? 3.5 : 1), depth + (reefer ? 3 : 0)));
      gorgeDart(move(notch, -0.5, -0.2), service ? move(station, 1.5) : move(notch, -0.5, 2), notch, 0.5);
    }''')
rep('''  if (naval || longArmy) {
    // Use the same estimated three rows as the assembled greatcoats.''','''  if (longArmy) {''')
rep('''  if (raf) {
    const at19 =''','''  if (naval) {
    const breast = move(centre, 4.5);
    const upperEdge = curve(move(peak, 0.35, 2), move(breast, 0, -2), breast);
    const lowerEdge = curve(move(breast, 0, 3), move(frontAtWaist, 0, -3), frontAtWaist);
    fore.push(upperEdge, lowerEdge);
    // Six eyes on Diagram 51. The top two turn out with the lapel.
    const end = mark('break', atLevel(breast, lowerEdge, depth + 1.625),
      'Diagram 51, roll line.', 'Estimate the break at the third eye, below 45.');
    fold(move(top, 1), end);
    for (let i = -2; i <= 3; i++) {
      const y = end.y + 3.5 * i;
      const rim = y < depth ? atLevel(peak, upperEdge, y)
        : y <= waist ? atLevel(breast, lowerEdge, y) : lerp(frontAtWaist, edge, (y - waist) / (edge.y - waist));
      const eye = move(rim, -0.75);
      rows.push(flipPoint(eye));
      buttons.push(flipPoint(p(2 * front - eye.x, y)));
      hole(eye, -(OVERCOAT_BUTTON_DIAMETER + 0.125));
    }
  } else if (raf) {
    const at19 =''')
rep('''  } else dart(p(cutX, waist), longArmy''','''  } else if (naval) {
    const mouth = mark('pocket back', p(cutX - 1.375, waist + 5.25),
      'Diagram 51, pocket.', 'Estimate the back of the pocket from the line through 38.');
    mark('pocket front', move(mouth, 7), 'Diagram 51, pocket.', 'Seven-inch horizontal pocket mouth, estimated from the plate.');
    pocket(mouth, 7, 3);
    const foot = move(mouth, 1.875);
    const belly = lerp(floor, foot, (waist - floor.y) / (foot.y - floor.y));
    const width = allowance / 3;
    const [near, far] = dartMouth({ from: foot, to: floor }, belly, width, edge);
    draw(floor, near, foot, far, floor);
    darts.push({ kind: 'underarm', tipUp: flipPoint(floor), tipDown: flipPoint(foot), belly: flipPoint(belly), width });
  } else dart(p(cutX, waist), longArmy''')
rep('    pocket(p(cutX - 2, waist + 5), 7, 3);\n','')
save()
edit('src/drape/cpgUniforms.ts')
rep("  const raf = key === 'cpg-raf-greatcoat';","  const raf = key === 'cpg-raf-greatcoat';\n  const naval = key === 'cpg-naval-greatcoat';")
rep("    const foot = rafFoot ?? (mess", "    const foot = naval ? at('break') : rafFoot ?? (mess")
rep('  const plan = double','  const lapelEyes = naval ? 2 : raf ? 1 : 0;\n  const plan = double')
rep('at: raf ? rows.slice(1)', 'at: lapelEyes ? rows.slice(lapelEyes)')
i=s.index('              // Work the top visible button');j=s.index('              [\n                { x: outer',i)
s=s[:i]+s[j:]
rep('const buttonMarks = raf ? rows.flatMap','const buttonMarks = lapelEyes ? rows.flatMap')
rep('mirrored: i === 0','mirrored: i < lapelEyes')
rep('holeOnly: i === 0','holeOnly: i < lapelEyes')
rep('...(raf && { pockets:', '...((raf || naval) && { pockets:')
rep('{ depth: 2.5, frontRound: 0.125, backKick: 0, sides:', '{ depth: naval ? 3 : 2.5, frontRound: naval ? 0 : 0.125, backKick: 0, sides:')
save()
