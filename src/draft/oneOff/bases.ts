/**
 * Every draft that can be built over — the bases a document may name. One entry per
 * `*Base.ts`; a draft not here has not been handed over in `base.ts`'s terms yet.
 */

import { LOUNGE_BASE } from '../mtoc/loungeJacketBase';
import type { AnyBase } from './base';

export const BASES: readonly AnyBase[] = [LOUNGE_BASE as unknown as AnyBase];

export function baseOf(key: string): AnyBase | undefined {
  return BASES.find((b) => b.key === key);
}
