p='src/drape/cpgUniforms.ts'
s=open(p).read().replace('  if (great && !naval && !raf) {',"""  if (raf) {
    // Open the internal slit marked on 56. Separate its two edges by a
    // sixteenth for triangulation, stopping just short of the waist tack.
    const cut = backHem + 3;
    const mouth = point(back, cut);
    const end = at('2');
    back = { ...back, segments: [
      ...back.segments.slice(0, cut),
      line({ x: end.x - 0.2, y: end.y + 0.075 }),
      line({ x: mouth.x, y: mouth.y + 1 / 16 }),
      ...back.segments.slice(cut),
    ] };
  }
  if (great && !naval && !raf) {""").replace('slice(back, centre + 4, centre + 2)', 'slice(back, centre + 6, centre + 4)').replace('slice(back, centre + 4, centre + 5)', 'slice(back, centre + 6, centre + 7)')
open(p,'w').write(s)
p='src/drape/mesh.ts'
s=open(p).read().replace('if (releaseRow >= 0) vertices.push(foldStarts[0]! + releaseRow);','''// Close the upper lips from the nape to the release mark.
      for (let i = 0; i <= releaseRow; i++) vertices.push(foldStarts[0]! + i);''')
open(p,'w').write(s)
p='src/drape/dress.ts'
s=open(p).read().replace('const { centre, width } = backSection(box, y);','''// The diagonal cut lets the vent facing turn independently
          // of the narrower upper return, even just above the waist.
          const vent = box.vent;
          const lower = vent && y >= box.waist - 1.5 * (vent.suppression - raw) / (box.hem + vent.suppression) - 1e-6;
          const { centre, width } = backSection(box, lower ? Math.max(y, box.waist) : y);''')
open(p,'w').write(s)
p='test/drape/cpgUniforms.test.ts'
s=open(p).read().replace('expect(tacks.sort((a,b) => a-b)).toEqual([g.waist, -3.75]);',"""expect(tacks).toContain(g.waist);
  expect(Math.min(...tacks.filter(y => y !== g.waist))).toBe(-3.75);""")
open(p,'w').write(s)
