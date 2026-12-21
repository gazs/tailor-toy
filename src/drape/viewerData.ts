// The standalone build serializes this table for both the viewer and worker.
// Development reads the live registry so edits are reflected immediately.
import { DRAPE_KEYS, defaultVent, drapeBook, drapeDraft, drapeName, drapeOrder, formSettings, ventLength } from './garments';

export const viewerData = Object.fromEntries(DRAPE_KEYS.map(key => [key, {
  draft: drapeDraft(key),
  name: drapeName(key),
  book: drapeBook(key),
  order: drapeOrder.indexOf(drapeDraft(key)),
  form: formSettings(key),
  vent: defaultVent(key),
  length: ventLength(key),
}] as const));
