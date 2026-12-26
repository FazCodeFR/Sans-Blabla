import Constants from './Constants';
import { type WordOptions } from './Word';

function entry(sub: string, matchMethod = Constants.MATCH_METHODS.EXACT): WordOptions {
  return { lists: [], matchMethod, repeat: Constants.TRUE, separators: Constants.FALSE, sub };
}

// The engine relies on \b, which treats accented letters as word boundaries ("Mâcon" would match "con").
// Words affected by this are written as regular expressions with accent-aware boundaries.
function accentSafe(word: string, sub: string): [string, WordOptions] {
  return [`(?<![A-Za-zÀ-ÿ])${word}(?![A-Za-zÀ-ÿ])`, entry(sub, Constants.MATCH_METHODS.REGEX)];
}

const SUBSTITUTIONS: Record<string, string> = {
  abruti: 'étourdi',
  abrutis: 'étourdis',
  bâtard: 'filou',
  bâtards: 'filous',
  bordel: 'bazar',
  chiant: 'pénible',
  chiante: 'pénible',
  chier: 'râler',
  connard: 'malpoli',
  connards: 'malpolis',
  connasse: 'malpolie',
  connasses: 'malpolies',
  connerie: 'bêtise',
  conneries: 'bêtises',
  couilles: 'noix',
  emmerde: 'embête',
  emmerder: 'embêter',
  enculés: 'malotrus',
  fdp: 'malotru',
  merde: 'mince',
  ntm: 'zut',
  pute: 'peste',
  putes: 'pestes',
  putain: 'punaise',
  salaud: 'goujat',
  salauds: 'goujats',
  salope: 'peste',
  salopes: 'pestes',
};

export const FRENCH_WORDS: Record<string, WordOptions> = Object.fromEntries([
  ...Object.entries(SUBSTITUTIONS).map(([word, sub]): [string, WordOptions] => [word, entry(sub)]),
  accentSafe('con', 'nigaud'),
  accentSafe('cons', 'nigauds'),
  accentSafe('enculé', 'malotru'),
  accentSafe('enfoiré', 'malotru'),
  accentSafe('enfoirés', 'malotrus'),
]);
