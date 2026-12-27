import type { RhymeWord } from './schema.ts';
import { soundsOf } from './sounds.ts';

/**
 * full:  everything from the stressed vowel on matches: kamaal / sawaal, pocket / rocket.
 * slant: the vowels match but a consonant differs: raat / baap, tadka / sapna.
 * half:  only a weak ending matches (dosti / khushi), or the vowel is a near
 *        neighbour, long against short (dil / jheel).
 */
export type RhymeType = 'full' | 'slant' | 'half';
export const RHYME_TYPES: RhymeType[] = ['full', 'slant', 'half'];

export interface Rhyme {
  type: RhymeType;
  /** Matching syllables, counted back from the end. */
  length: number;
}

/** The parts of a word that decide what it rhymes with. */
interface Shape {
  letters: string;
  english: boolean;
  vowels: string[];
  coda: string;
  /** Consonants before the last vowel, roughly as heard. */
  medial: string;
  /** Whether the last syllable carries the stress. */
  strong: boolean;
}

const LONG = new Set(['aa', 'ee', 'oo', 'e', 'ai', 'o', 'au', 'aw', 'ae', 'eh']);
/** English words stressed on a short last syllable. */
const ENGLISH_END_STRESS = new Set(['begin', 'within', 'refill', 'uphill', 'away', 'today', 'replay']);

/** Endings that many words share. The rhyme is in what comes before them. */
const SUFFIXES: Array<{ letters: string; syllables: number }> = [
  { letters: 'yega', syllables: 2 },
  { letters: 'iyon', syllables: 2 },
  { letters: 'ke', syllables: 1 },
];

const undouble = (consonants: string): string => consonants.replace(/(.)\1/g, '$1');

function hear(consonants: string): string {
  return consonants
    .replace(/([bdgjkt])h/g, '$1')
    .replace(/chh/g, 'ch')
    .replace(/ck|q|c(?!h)/g, 'k')
    .replace(/w/g, 'v');
}

function findMedial(word: string, devanagari?: string): string {
  const w = word
    .toLowerCase()
    .replace(/[^a-z]/g, '')
    .replace(/[ts]ion$/, 'shan')
    .replace(/cy$/, 'si')
    .replace(/([^aeiou])y$/, '$1i');
  // "bataaun" is ba-taa-oon: nothing sits between the last two vowels.
  if (w.endsWith('aaun')) return '';
  const m = /[aeiou]([^aeiou]*)[aeiou]+[^aeiou]*$/.exec(w);
  const heard = hear(m?.[1] ?? '');
  // Spelling writes both sounds as "d"; Devanagari tells gaadi from shaadi.
  const flap = /[ड़ढ़]|[डढ]़/u.test((devanagari ?? '').slice(-5));
  return flap ? heard.replace('d', 'rd') : heard;
}

/** Small words that close a phrase and never carry its stress. */
const PARTICLES = new Set(['hai', 'se', 'ke', 'pe', 'mein']);

const lastToken = (w: RhymeWord): string => {
  const parts = w.word.toLowerCase().split(/[ -]/);
  return parts.length > 1 ? parts[parts.length - 1]! : '';
};

function isStrong(vowels: string[], coda: string, medial: string, w: RhymeWord): boolean {
  if (vowels.length === 1) return true;
  const last = vowels[vowels.length - 1]!;
  const english = w.lang === 'en';
  if (english && ENGLISH_END_STRESS.has(w.word.toLowerCase())) return true;
  if (coda === '') return last === 'ai' && !PARTICLES.has(lastToken(w));
  if (LONG.has(last)) return true;
  if (english) return false;
  if (last !== 'a') return true;
  // "safar" leans on its last syllable. "chakkar" and "baadal" lean on the first.
  const before = vowels[vowels.length - 2]!;
  return !LONG.has(before) && medial.replace(/sh|ch|rd/, 'x').length < 2;
}

const shapes = new WeakMap<RhymeWord, Shape>();

function shapeOf(w: RhymeWord): Shape {
  const hit = shapes.get(w);
  if (hit) return hit;
  const { vowels, coda } = soundsOf(w);
  const medial = findMedial(w.word, w.devanagari);
  const shape: Shape = {
    letters: w.word.toLowerCase().replace(/[^a-z]/g, ''),
    english: w.lang === 'en',
    vowels,
    coda,
    medial: undouble(medial),
    strong: isStrong(vowels, coda, medial, w),
  };
  shapes.set(w, shape);
  return shape;
}

/** Before the last syllable, the ear forgives long against short. */
const LOOSE: Record<string, string> = { ee: 'i', oo: 'u', ae: 'eh', au: 'aw' };
const loose = (v: string): string => LOOSE[v] ?? v;

const NEAR = new Set(['a aa', 'ee i', 'oo u', 'e eh', 'ae eh', 'aa aw', 'au o', 'aw o', 'au aw']);
const isNear = (x: string, y: string): boolean => NEAR.has([x, y].sort().join(' '));

const CODA_GROUPS = [
  // "rt", "rk" and "rD" are the ends of heart, dark and card. Plain "rd" is the flap in "jugaad".
  ['p', 'b', 't', 'd', 'k', 'g', 'ch', 'rd', 'rt', 'rk', 'rD'],
  ['m', 'n', 'rm'],
  ['r', 'l'],
  ['s', 'z', 'sh', 'f', 'v'],
];
const closeCoda = (x: string, y: string): boolean =>
  CODA_GROUPS.some((g) => g.includes(x) && g.includes(y));

function matchBefore(a: Shape, b: Shape): number {
  const max = Math.min(a.vowels.length, b.vowels.length);
  let n = 1;
  while (n < max && loose(a.vowels[a.vowels.length - 1 - n]!) === loose(b.vowels[b.vowels.length - 1 - n]!)) n++;
  return n;
}

function compare(a: Shape, b: Shape): Rhyme | null {
  const x = a.vowels[a.vowels.length - 1]!;
  const y = b.vowels[b.vowels.length - 1]!;
  const length = matchBefore(a, b);
  const bothStrong = a.strong && b.strong;

  if (x !== y) {
    return isNear(x, y) && a.coda === b.coda && a.coda !== '' && bothStrong
      ? { type: 'half', length }
      : null;
  }
  if (a.coda === b.coda) {
    if (bothStrong) return { type: 'full', length };
    if (a.strong !== b.strong || length < 2) {
      return Math.abs(a.vowels.length - b.vowels.length) <= 1 ? { type: 'half', length } : null;
    }
    const samePenult = a.vowels[a.vowels.length - 2] === b.vowels[b.vowels.length - 2];
    return { type: samePenult && a.medial === b.medial ? 'full' : 'slant', length };
  }
  return closeCoda(a.coda, b.coda) && (bothStrong || length >= 2) ? { type: 'slant', length } : null;
}

function strip(s: Shape, letters: string, syllables: number): Shape | null {
  const vowels = s.vowels.slice(0, -syllables);
  if (vowels.length === 0) return null;
  const rest = s.letters.slice(0, -letters.length);
  const coda = undouble(hear(/[^aeiou]*$/.exec(rest)?.[0] ?? ''));
  return {
    ...s,
    letters: rest,
    vowels,
    coda,
    medial: undouble(findMedial(rest)),
    strong: coda !== '' || vowels.length === 1 || rest.endsWith('aa'),
  };
}

/** How two words rhyme, or null if they don't. */
export function rhymeBetween(a: RhymeWord, b: RhymeWord): Rhyme | null {
  const sa = shapeOf(a);
  const sb = shapeOf(b);
  // "naam" against "badnaam" is the same word again, not a rhyme.
  if (sa.letters.endsWith(sb.letters) || sb.letters.endsWith(sa.letters)) return null;

  const token = lastToken(a);
  if (token && token === lastToken(b)) {
    const syllables = (token.match(/[aeiou]+/g) ?? ['']).length;
    return viaStem(sa, sb, token, syllables);
  }
  for (const { letters, syllables } of SUFFIXES) {
    if (sa.letters.endsWith(letters) && sb.letters.endsWith(letters)) {
      return viaStem(sa, sb, letters, syllables) ?? { type: 'half', length: matchBefore(sa, sb) };
    }
  }
  return compare(sa, sb);
}

function viaStem(a: Shape, b: Shape, letters: string, syllables: number): Rhyme | null {
  const x = strip(a, letters, syllables);
  const y = strip(b, letters, syllables);
  if (!x || !y) return null;
  const stem = compare(x, y);
  if (stem) return { ...stem, length: stem.length + syllables };
  // The shared ending covers for a consonant: kahaaniyon / khilaadiyon.
  const sameVowel = x.vowels[x.vowels.length - 1] === y.vowels[y.vowels.length - 1];
  return sameVowel ? { type: 'slant', length: matchBefore(x, y) + syllables } : null;
}
