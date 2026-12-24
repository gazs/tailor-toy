/**
 * The measures MTOC Vol. II's Army uniforms are drafted from — Chapter XX, Gerald Yeoman
 * and the Editor.
 *
 * Vol. I's eight (`jacketMeasures.ts`) and one more: the **neck**, *"15″ neck (linen collar
 * size)"*, which a stand collar is cut to and which Vol. I's lapelled coats never take. The
 * scales are Vol. I's two, stated on p. 230 in Vol. I's words: *"Chest Scale is ½ Chest
 * Measure—18″. Working Scale is ⅓ Chest Measure plus 6″—18″."*
 *
 * Everything is in inches.
 */

import { defaultStandHeight } from './standCollar';
import { validateJacket, type JacketMeasures } from '../jacketMeasures';

export interface UniformJacketMeasures extends JacketMeasures {
  /** *"15″ neck (linen collar size)"* — the shirt collar's size, not a girth over the jacket. */
  readonly neck: number;
  readonly standHeight?: number;
}

/**
 * The No. 1 Dress Jacket's worked example, p. 230: *"16½″ natural waist; 29½″ full length;
 * 7¾″ across back; 20″ to elbow; 31″ to cuff; 36″ chest; 32″ waist; 38½″ seat; 15″ neck
 * (linen collar size) Figure 5′ 9″ in height."*
 */
export const NO1_DRESS_EXAMPLE_MEASURES: UniformJacketMeasures = {
  naturalWaist: 16.5,
  // The second digit is blurred on the scan; the tailor reads 29½.
  fullLength: 29.5,
  xBack: 7.75,
  toElbow: 20,
  toCuff: 31,
  chest: 36,
  waist: 32,
  seat: 38.5,
  neck: 15,
  standHeight: defaultStandHeight,
};

/** Section A uses an absolute linen size and a bounded stand height. */
export function validateUniformJacket(m: UniformJacketMeasures): string[] {
  const issues = validateJacket(m);
  if (m.neck <= 0.75) issues.push('Half the linen collar must exceed the ⅜ inch setback.');
  const height = m.standHeight ?? defaultStandHeight;
  if (height < 1.75 || height > 2.25) issues.push('Stand height must be between 1¾ and 2¼ inches.');
  return issues;
}
