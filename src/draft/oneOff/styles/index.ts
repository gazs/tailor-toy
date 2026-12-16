/**
 * The style fragments — a variation without a base, written against one family's
 * point vocabulary, offered by name in the ask box and merged in before the document's
 * own patches. `mtoc-dinner-peak` is "mtoc dinner jacket style peak".
 */

import type { Fragment } from '../variation';
import dinnerPeak from './mtoc-dinner-peak.json';
import buttonOne from './mtoc-button-one.json';

export const STYLES: Readonly<Record<string, Fragment>> = {
  'mtoc-dinner-peak': dinnerPeak as unknown as Fragment,
  'mtoc-button-one': buttonOne as unknown as Fragment,
};
