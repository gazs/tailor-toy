import { expect, it } from 'vitest';
import { getDraftModule } from '../../src/draft/modules';
import { drapeGarment } from '../../src/drape/garments';
import { dist } from '../../src/geom/vec';

// Every lapel dart a C.P.G. plate draws as one stroke, and Diagram 48's, which the tailor
// has left untaken though its plate draws both legs.
it.each([
  'cpg-sb-jacket', 'cpg18-sb-jacket', 'cpg-direct-sb-jacket', 'cpg-corpulent-sb-jacket', 'cpg-db-jacket',
  'cpg-sb-dinner-jacket', 'cpg-db-tuxedo', 'cpg-db-roll-collar-tuxedo', 'cpg-sb-blazer', 'cpg-hacking-jacket',
  'cpg-semi-fitting-hacking-jacket', 'cpg-full-chested-jacket', 'cpg-corpulent-dress-coat', 'cpg-morning-coat',
  'cpg-corpulent-morning-coat', 'cpg-block-overcoat', 'cpg-db-chesterfield', 'cpg-split-sac-overcoat',
  'cpg-corpulent-chesterfield', 'cpg-hunt-frock-coat', 'cpg-mess-jacket', 'cpg-naval-reefer-jacket',
  'cpg-draped-sb-jacket',
])('%s marks its lapel dart as optional and Drape leaves it unsewn', (key) => {
  const mod = getDraftModule(key);
  const optional = mod.draft(mod.exampleMeasures).annotations.flatMap((a) =>
    a.kind === 'guide' && a.role === 'optional' ? [a] : []);
  expect(optional.length).toBeGreaterThan(0);
  for (const panel of drapeGarment(key).plan.panels) for (const dart of panel.darts) {
    if (dart.apex === undefined) continue;
    const tip = panel.points[dart.apex]!;
    for (const o of optional) expect(Math.min(dist(tip, o.b), dist({ x: tip.x, y: -tip.y }, o.b))).toBeGreaterThan(1);
  }
});
