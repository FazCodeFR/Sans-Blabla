// Sentence-level filtering of French greetings and filler phrases.
// A sentence made only of such phrases is removed entirely,
// otherwise only the leading phrases followed by punctuation are removed.

export interface PhraseFilterResult {
  text: string;
  hiddenWords: number;
}

const PHRASES = [
  'bonjour',
  'bnojour',
  'bjr',
  'bonsoir',
  'bsr',
  'salut',
  'slt',
  'coucou',
  'hello',
  "j'espère que vous allez bien",
  "j'espère que tu vas bien",
  'comment allez-vous',
  'comment vas-tu',
  'comment ça va',
  'ça va',
  'je me permets de vous contacter',
  "n'hésitez pas à revenir vers moi",
  'bonne journée',
  'bonne soirée',
  'bon week-end',
  'bonne réception',
  'à bientôt',
  'à plus',
  "merci d'avance",
  'bien cordialement',
  'cordialement',
  'bien à vous',
  'cdlt',
];

const ACCENT_VARIANTS: Record<string, string> = { é: '[éeÉE]', è: '[èeÈE]', à: '[àaÀA]', ç: '[çcÇC]', "'": "['’]" };

function toPattern(phrase: string): string {
  return [...phrase]
    .map((c) => {
      if (ACCENT_VARIANTS[c]) return ACCENT_VARIANTS[c];
      if (c === ' ') return '\\s+';
      if (c === '-') return '[-\\s]';
      return c.toUpperCase() !== c ? `[${c}${c.toUpperCase()}]` : c;
    })
    .join('');
}

const PHRASE_LIST = [...PHRASES]
  .sort((a, b) => b.length - a.length)
  .map(toPattern)
  .join('|');
const PHRASE = `(?<![\\p{L}\\p{N}])(?:${PHRASE_LIST})(?![\\p{L}\\p{N}])`;
// Optional addressee: "à tous", "Marie", "M. Dupont"
const NAME = '(?:(?:M\\.|Mme|Monsieur|Madame)\\s+)?\\p{Lu}[\\p{L}-]+';
const ADDRESSEE = `(?:\\s+(?:à\\s+tou(?:s|tes)|tout\\s+le\\s+monde|${NAME}))?`;

// In a sentence made only of phrases, a name may follow a comma
const ANY_PHRASE = new RegExp(`${PHRASE}(?:,?\\s+(?:à\\s+tou(?:s|tes)|tout\\s+le\\s+monde|${NAME}))?`, 'gu');
const LEADING_PHRASES = new RegExp(`^\\s*(?:${PHRASE}${ADDRESSEE}\\s*[,:!]\\s*)+`, 'u');
const HAS_PHRASE = new RegExp(PHRASE, 'u');

const segmenter = new Intl.Segmenter('fr', { granularity: 'sentence' });

function countWords(text: string): number {
  return (text.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu) || []).length;
}

export default class PhraseFilter {
  // Ranges [start, end[ to remove.
  // keepLineBreaks: true when line breaks are visible (white-space: pre*)
  static ranges(text: string, keepLineBreaks = true): [number, number][] {
    if (!HAS_PHRASE.test(text)) return [];

    // Same length as the original so that positions remain valid
    let analyzed = keepLineBreaks ? text : text.replace(/[\r\n\t]/g, ' ');
    analyzed = analyzed.replace(/(?<!\p{L})M\.(?=\s)/gu, 'M_'); // "M. Dupont" does not end a sentence

    const ranges: [number, number][] = [];
    for (const { segment, index } of segmenter.segment(analyzed)) {
      const sentence = segment.replace(/M_/g, 'M.');
      const remainder = sentence.replace(ANY_PHRASE, '').replace(/[\s\p{P}]/gu, '');

      if (HAS_PHRASE.test(sentence) && remainder === '') {
        // Keep the trailing line break so that lines are not joined
        const lineBreak = text.slice(index, index + segment.length).match(/[\r\n]+$/);
        ranges.push([index, index + segment.length - (lineBreak ? lineBreak[0].length : 0)]);
      } else {
        const leading = sentence.match(LEADING_PHRASES);
        if (leading) ranges.push([index, index + leading[0].length]);
      }
    }
    return ranges;
  }

  static filter(text: string, keepLineBreaks = true): PhraseFilterResult {
    let result = '';
    let position = 0;
    for (const [start, end] of this.ranges(text, keepLineBreaks)) {
      result += text.slice(position, start);
      position = end;
    }
    result += text.slice(position);
    return { text: result, hiddenWords: countWords(text) - countWords(result) };
  }
}
