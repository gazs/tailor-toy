import type { Fabric } from './glView';

/**
 * What the cloth is shown as: each panel its own colour, to tell the seams apart, or a colour and
 * stripe. Stripes run up the draft. Looks only: the cloth hangs as `controls` say.
 */
export const FABRICS: Record<string, { readonly name: string; readonly fabric?: Fabric }> = {
  draft: { name: 'Draft · points and guides', fabric: { colour: '#fff5da', finish: 'draft' } },
  panels: { name: 'Each panel its own colour' },
  poplin: { name: 'Pale blue poplin', fabric: { colour: '#b4cee4' } },
  navy: { name: 'Navy', fabric: { colour: '#2b3550' } },
  flannel: { name: 'Mid-grey', fabric: { colour: '#8a8984', finish: 'flannel' } },
  dinner: { name: 'Dinner suit', fabric: { colour: '#222328', finish: 'barathea' } },
  chalk: { name: 'Navy, chalk stripe ¾in', fabric: { colour: '#2b3550', lines: { colour: '#bdb9b0', every: 0.75, width: 1 / 16 } } },
  pinstripe: { name: 'Charcoal, pinstripe ½in', fabric: { colour: '#3c3d41', lines: { colour: '#d4d4d4', every: 0.5, width: 1 / 32 } } },
  windowpane: { name: 'Grey, windowpane 3in', fabric: { colour: '#7e7d79', lines: { colour: '#34466b', every: 3, width: 1 / 8, across: true } } },
};

// USD variant names are identifiers. Quick Look uses them as picker labels.
export const clothChoices = [
  ['Poplin', FABRICS.poplin!.fabric!],
  ['Navy', FABRICS.navy!.fabric!],
  ['Flannel', FABRICS.flannel!.fabric!],
  ['Barathea', FABRICS.dinner!.fabric!],
  ['ChalkStripe', FABRICS.chalk!.fabric!],
  ['Pinstripe', FABRICS.pinstripe!.fabric!],
  ['Windowpane', FABRICS.windowpane!.fabric!],
] as const;
