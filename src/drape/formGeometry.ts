import { surfaceNets } from '../geom/surfaceNets';
import { barefootDistance, type Form } from './body';

// Keep the display surface 1/16 inch inside the collision form so facets
// don't show through resting cloth. The solver still uses the original SDF.
export function sampleForm(form: Form) {
  return surfaceNets((x, y, z) => (y < 9 ? barefootDistance(form, x, y, z) : form.distance({ x, y, z })) + 1 / 16,
    [-21, 0, -8], [21, form.levels.neckTop.y + 1, 18], 0.4);
}
