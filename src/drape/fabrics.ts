import type { Fabric } from './glView';

/**
 * What the cloth is shown as: each panel its own colour, to tell the seams apart, or a colour and
 * stripe. Stripes run up the draft. Looks only: the cloth hangs as `controls` say.
 */
export const LINING_RGB = [0.23, 0.21, 0.23] as const;

export function liningBack(key: string, panel: string): boolean {
  return key.includes('-waistcoat') && (panel === 'back' || panel === 'back mirrored');
}

// The exposed upright stands use the jacket cloth on both halves.
export function feltUndercollar(key: string, panel: string): boolean {
  return key !== 'mtoc2-no1-dress-jacket' && key !== 'cpg-army-no1-jacket' && key !== 'cpg-patrol-jacket' && key !== 'szaboszaklap-magyaros-zako' && key !== 'cpg-clerical-frock-coat' && panel.includes('collar');
}

export const WINDOWPANE_REPEAT = 3;

export const FABRICS: Record<string, { readonly name: string; readonly fabric?: Fabric }> = {
  draft: { name: 'Draft · points and guides', fabric: { colour: '#fff5da', finish: 'draft' } },
  panels: { name: 'Each panel its own colour' },
  poplin: { name: 'Pale blue poplin', fabric: { colour: '#b4cee4', finish: 'poplin' } },
  linen: { name: 'Natural linen', fabric: { colour: '#c6b69e', finish: 'linen' } },
  velvet: { name: 'Bottle green velvet', fabric: { colour: '#23453a', finish: 'velvet' } },
  blackWool: { name: 'Black wool', fabric: { colour: '#27272b' } },
  navy: { name: 'Navy', fabric: { colour: '#2b3550' } },
  tweed: { name: 'Olive herringbone tweed', fabric: { colour: '#817653', finish: 'tweed' } },
  camel: { name: 'Camel coating', fabric: { colour: '#aa8769', finish: 'flannel' } },
  khaki: { name: 'Army khaki coating', fabric: { colour: '#706749', finish: 'flannel' } },
  rafBlue: { name: 'RAF blue-grey coating', fabric: { colour: '#56647b', finish: 'flannel' } },
  flannel: { name: 'Mid-grey flannel', fabric: { colour: '#8a8984', finish: 'flannel' } },
  scarletWool: { name: 'Hunt scarlet · wool lapels', fabric: { colour: '#ae3429' } },
  scarlet: { name: 'Hunt scarlet · satin lapels', fabric: { colour: '#ae3429', finish: 'barathea' } },
  dinner: { name: 'Dinner suit', fabric: { colour: '#222328', finish: 'barathea' } },
  boating: { name: 'Boating stripe · navy, claret & cream', fabric: {
    colour: '#192c49',
    lines: { colour: '#f4e6c8', every: 1.5, width: 0.75, centre: { colour: '#96263e', width: 0.5 } },
  } },
  chalk: { name: 'Navy, chalk stripe ¾in', fabric: { colour: '#2b3550', lines: { colour: '#bdb9b0', every: 0.75, width: 1 / 16 } } },
  pinstripe: { name: 'Charcoal, pinstripe ½in', fabric: { colour: '#3c3d41', lines: { colour: '#d4d4d4', every: 0.5, width: 1 / 32 } } },
  windowpane: { name: 'Grey, windowpane 3in', fabric: { colour: '#7e7d79', lines: { colour: '#34466b', every: WINDOWPANE_REPEAT, width: 1 / 8, across: true } } },
};

// USD variant names are identifiers. Quick Look uses them as picker labels.
export const clothChoices = [
  ['Poplin', FABRICS.poplin!.fabric!],
  ['Linen', FABRICS.linen!.fabric!],
  ['Velvet', FABRICS.velvet!.fabric!],
  ['Navy', FABRICS.navy!.fabric!],
  ['Tweed', FABRICS.tweed!.fabric!],
  ['Camel', FABRICS.camel!.fabric!],
  ['Flannel', FABRICS.flannel!.fabric!],
  ['Barathea', FABRICS.dinner!.fabric!],
  ['BoatingStripe', FABRICS.boating!.fabric!],
  ['ChalkStripe', FABRICS.chalk!.fabric!],
  ['Pinstripe', FABRICS.pinstripe!.fabric!],
  ['Windowpane', FABRICS.windowpane!.fabric!],
] as const;
