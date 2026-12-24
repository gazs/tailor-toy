from pathlib import Path
def edit(path):
 global p,s
 p=Path(path);s=p.read_text()
def rep(a,b):
 global s
 assert a in s,a
 s=s.replace(a,b)
def save():p.write_text(s)
edit('src/draft/cpg/overcoats/body.ts')
s="""import { overcoatFront } from './scye';
import { jacketBackHead } from '../../cpg18/sbJacketSeams';
import { jacketPitch } from '../../cpg18/sbJacketSeams';
"""+s
rep('const baseY = chest -','const baseY = j ? j[\'13\'].y - 0.75 : chest -')
rep('''  // Diagram 33 shows two quarter-inch turnings adjoining the side seam.
  const sideBack = at(centreX + (db ? 0.375 : 0.25), sideY),
    sideFront = at(centreX + (db ? 0.875 : -0.25), sideY);
  const step = db ? [lerp(sideBack, sideFront, 0.5)] : [];''','''  // The two quarter-inch flats straddle the seam. Diagram 32 instead
  // shifts the two jacket edges separately, using points 5 and 13.
  const stepped = !sac && !j;
  const seamX = centreX + (db ? 0.625 : guards ? 0.5 : ulster ? 0 : seam);
  const sideBack = at(stepped ? seamX - seam : centreX + seam, sideY),
    sideFront = at(stepped ? seamX + seam : centreX - seam, sideY);
  const step = stepped ? [at(seamX, sideY)] : [];''')
rep('''        db ? curve(shift(shoulderEnd, -0.45, -1), shift(scyeBack, 0, 1.15), scyeBack)
          : bow(shoulderEnd, scyeBack, -0.2, 0),''','''        split ? bow(shoulderEnd, scyeBack, -0.2, 0) : jacketBackHead(shoulderEnd, scyeBack),''')
i=s.index('  const low = dartHead');j=s.index('  // The edge bows',i)
s=s[:i]+'''  const low = dartHead ?? (sac ? at((actualFront.x + pitch.x) / 2, baseY)
    : at(pitch.x - (stout ? 3 : guards ? 2.5 : 2), baseY));
  const fixedPitch = db ? at(pitch.x - 0.625, chest) : undefined;
  const round = sac ? undefined : overcoatFront(frontEnd, pitch, low, actualFront, fixedPitch);
  if (round) {
    const P = p('P', fixedPitch ?? jacketPitch({ start: frontEnd, segments: round }, pitch), 'Diagram 34A, p. 78.',
      db ? 'Front pitch on the breast line, ⅝ inch behind 14.' : 'Estimate P on the lower round ⅝ inch behind the front scye line.');
    d.mark(P, along(P, scye, 0.1875));
    d.mark(scyeBack, shift(scyeBack, -0.1875, 0));
    if (db) d.guides.push(['30', '32'], ['25', '21'], ['26', '27']);
  }
'''+s[j:]
rep('''        db ? curve(shift(frontEnd, 1.2, -1.75), shift(pitch, 0, 1.6), pitch)
          : bow(frontEnd, pitch, 0.35, 0),''','''        round?.[0] ?? bow(frontEnd, pitch, 0.35, 0),''')
rep('''    : [
        lowerArc,
        curve(shift(low, db ? -1.5 : -0.9, 0), shift(actualFront, db ? 0.75 : 0.3, db ? -1.25 : -0.6), actualFront),
      ];''','''    : round?.slice(1) ?? [
        curve(shift(pitch, 0, -1.4), shift(low, 0.85, 0), low),
        curve(shift(low, -0.9, 0), shift(actualFront, 0.3, -0.6), actualFront),
      ];''')
rep("import { jacketBackHead } from '../../cpg18/sbJacketSeams';\nimport { jacketPitch }","import { jacketBackHead, jacketPitch }")
save()
edit('src/drape/cpgOvercoats.ts')
rep('edge(forepart, frontStart, frontSide)', 'edge(forepart, frontStart, frontSide - step)')
rep('edge(back, rearStart, backSide)', 'edge(back, rearStart, backSide - step)')
rep('forepart.segments.slice(frontSide)', 'forepart.segments.slice(frontSide - step)')
save()
edit('src/draft/cpg/overcoats/sleeves.ts')
rep('start + 3 + block.sideStep','start + 3')
rep('slice(2, 4 + block.sideStep)','slice(2, 4)')
save()
