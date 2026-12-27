import { HINGLISH_DICTIONARY } from './dictionary.ts';
import { languageOf, type Language } from './language.ts';
import { NEW_WORDS } from './newWords.ts';
import { RHYME_TYPES, rhymeBetween, type Rhyme, type RhymeType } from './rhymes.ts';
import type { FreestyleSettings, RhymeWord } from './schema.ts';
import { soundsOf } from './sounds.ts';

/** How many syllables, counted back from the end, have to rhyme. */
export type RhymeLength = 1 | 2 | 3 | 4;

/** Each punchline comes with a random number of suggestions in this range. */
export const MIN_SUGGESTIONS = 3;
export const MAX_SUGGESTIONS = 8;

/** How often each type is drawn when a round mixes them. */
const TYPE_WEIGHT: Record<RhymeType, number> = { full: 5, slant: 3, half: 2 };

/** Everything the rhyme modes can draw on. A repeated spelling is kept once. */
export const RHYME_BANK: RhymeWord[] = uniqueBySpelling([...HINGLISH_DICTIONARY, ...NEW_WORDS]);

function uniqueBySpelling(words: RhymeWord[]): RhymeWord[] {
  const seen = new Set<string>();
  return words.filter((w) => {
    const key = `${w.word.toLowerCase()}|${w.lang === 'en'}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export type RhymeSettings = Pick<
  FreestyleSettings,
  'mixRatio' | 'includeSlang' | 'cleanOnly' | 'theme' | 'wordSource'
>;

export interface Suggestion extends Rhyme {
  word: RhymeWord;
}

export interface RoundOptions {
  settings: RhymeSettings;
  /** Fewest syllables that must rhyme. Defaults to 1, which allows any length. */
  length?: RhymeLength;
  /** Rhyme types to draw from. Defaults to a mix of all three. */
  types?: readonly RhymeType[];
  custom?: RhymeWord[];
  /** Ids shown lately, so the same word does not come straight back. */
  recent?: ReadonlySet<string>;
  random?: () => number;
}

type Usable = (w: RhymeWord) => boolean;
const anyWord: Usable = () => true;

function bankFor({ settings: s, custom = [] }: RoundOptions): RhymeWord[] {
  return uniqueBySpelling([...custom, ...RHYME_BANK]).filter(
    (w) => (s.includeSlang || w.lang !== 'slang') && (!s.cleanOnly || w.clean)
  );
}

function rhymesAmong(words: RhymeWord[], word: RhymeWord): Suggestion[] {
  return words.flatMap((w) => {
    const rhyme = rhymeBetween(word, w);
    return rhyme ? [{ word: w, ...rhyme }] : [];
  });
}

/** Comparing a word with the whole bank is slow, so each answer is kept. */
const bankRhymes = new WeakMap<RhymeWord, Suggestion[]>();
const inBank = new Set(RHYME_BANK);

/** Rhymes of the chosen types, on any number of syllables. */
function rhymesIn(bank: ReadonlySet<RhymeWord>, word: RhymeWord, { types = RHYME_TYPES }: RoundOptions): Suggestion[] {
  const known = bankRhymes.get(word) ?? rhymesAmong(RHYME_BANK, word);
  bankRhymes.set(word, known);
  return [...rhymesAmong([...bank].filter((w) => !inBank.has(w)), word), ...known.filter((r) => bank.has(r.word))].filter(
    (r) => types.includes(r.type)
  );
}

const byCloseness = (p: Suggestion, q: Suggestion): number =>
  RHYME_TYPES.indexOf(p.type) - RHYME_TYPES.indexOf(q.type) || q.length - p.length;

/** Every rhyme for a word, closest first. */
export function findRhymes(word: RhymeWord, opts: RoundOptions): Suggestion[] {
  const { length = 1 } = opts;
  return rhymesIn(new Set(bankFor(opts)), word, opts)
    .filter((r) => r.length >= length)
    .sort(byCloseness);
}

/** How much of a round is English. Both languages always get a share, whatever the setting. */
const englishShare = (mixRatio: number): number => Math.max(0.25, Math.min(0.75, mixRatio / 100));

/** Makes up for the bank holding more words of one language than the other. */
function languageWeights(bank: RhymeWord[], mixRatio: number): Record<Language, number> {
  const english = bank.filter((w) => languageOf(w) === 'english').length;
  const share = englishShare(mixRatio);
  return { english: share / Math.max(1, english), hindi: (1 - share) / Math.max(1, bank.length - english) };
}

function draw<T>(items: T[], weight: (item: T) => number, random: () => number): T {
  let roll = random() * items.reduce((sum, item) => sum + weight(item), 0);
  for (const item of items) {
    roll -= weight(item);
    if (roll <= 0) return item;
  }
  return items[items.length - 1]!;
}

/**
 * Picks up to `count` rhymes for a prompt. They mix the two languages, hold one
 * of every type on offer, and at most a third of them are half rhymes.
 */
function pickMix({ prompt, rhymes }: Found, count: number, opts: RoundOptions): Suggestion[] {
  const { random = Math.random, settings } = opts;
  const left = [...rhymes];
  const picked: Suggestion[] = [];
  const own = languageOf(prompt);
  const isOther = (r: Suggestion): boolean => languageOf(r.word) !== own;
  const maxHalf = rhymes.every((r) => r.type === 'half') ? count : Math.floor(count / 3);

  const canTake = (r: Suggestion): boolean =>
    r.type !== 'half' || picked.filter((p) => p.type === 'half').length < maxHalf;
  /** Takes one rhyme that fits, if there is one. */
  const take = (fits: (r: Suggestion) => boolean): boolean => {
    const open = left.filter((r) => fits(r) && canTake(r));
    const types = RHYME_TYPES.filter((t) => open.some((r) => r.type === t));
    if (types.length === 0 || picked.length >= count) return false;
    const type = draw(types, (t) => TYPE_WEIGHT[t], random);
    const next = draw(open.filter((r) => r.type === type), (r) => r.length, random);
    picked.push(next);
    left.splice(left.indexOf(next), 1);
    return true;
  };

  // The prompt is one of the words on screen, so it counts towards its own language.
  const share = englishShare(settings.mixRatio);
  const otherShare = own === 'english' ? 1 - share : share;
  const others = Math.max(1, Math.min(count, Math.round((count + 1) * otherShare)));

  take(isOther);
  for (const type of RHYME_TYPES) {
    if (picked.some((r) => r.type === type)) continue;
    const wantOther = picked.filter(isOther).length < others;
    const ofType = (r: Suggestion): boolean => r.type === type;
    if (!take((r) => ofType(r) && isOther(r) === wantOther)) take(ofType);
  }
  while (picked.filter(isOther).length < others && take(isOther));
  while (take((r) => !isOther(r)));
  // Too few in the prompt's own language: fill up from the other one.
  while (take(() => true));
  return picked.sort(byCloseness);
}

/**
 * A good prompt has one full rhyme and doesn't lean on half rhymes, unless the
 * player asked for only the looser kinds. A friend's own word gets more slack.
 */
function enough(prompt: RhymeWord, rhymes: Suggestion[], types: readonly RhymeType[]): boolean {
  const onlyHalf = types.every((t) => t === 'half');
  if (!prompt.isCustom && types.includes('full') && !rhymes.some((r) => r.type === 'full')) return false;
  return rhymes.filter((r) => onlyHalf || r.type !== 'half').length >= MIN_SUGGESTIONS;
}

interface Found {
  prompt: RhymeWord;
  rhymes: Suggestion[];
}

/** Good prompts to look at before settling for one with few rhymes in the other language. */
const MAX_TRIES = 40;

function pickPrompt(opts: RoundOptions, usable: Usable): Found | null {
  const { settings, length = 1, types = RHYME_TYPES, recent = new Set<string>(), random = Math.random } = opts;
  const bank = bankFor(opts).filter(usable);
  const usableWords = new Set(bank);
  const weights = languageWeights(bank, settings.mixRatio);
  const own = bank.filter((w) => w.isCustom);
  const source = settings.wordSource === 'uploaded' && own.length > 0 ? own : bank;
  const themed = source.filter(
    (w) => w.isCustom || settings.theme === 'all' || w.themes.includes(settings.theme)
  );
  const fresh = themed.filter((w) => !recent.has(w.id));

  let oneLanguage: Found | null = null;
  const poor = new Set<RhymeWord>();
  // Try the best pool first, and widen it only if nothing there has enough rhymes.
  for (const pool of [fresh, themed, source, bank]) {
    const left = pool.filter((w) => !poor.has(w) && soundsOf(w).vowels.length >= length);
    let mixed: Found | null = null;
    for (let tries = 0; left.length > 0 && (tries < MAX_TRIES || !mixed); tries++) {
      const prompt = draw(left, (w) => weights[languageOf(w)], random);
      left.splice(left.indexOf(prompt), 1);
      const anyLength = rhymesIn(usableWords, prompt, opts);
      const rhymes = anyLength.filter((r) => r.length >= length);
      if (!enough(prompt, rhymes, types)) {
        poor.add(prompt);
        continue;
      }
      const isOther = (r: Suggestion): boolean => languageOf(r.word) !== languageOf(prompt);
      const others = rhymes.filter(isOther);
      if (others.filter((r) => r.type !== 'half').length >= 2) return { prompt, rhymes };
      if (others.length > 0) {
        mixed ??= { prompt, rhymes };
        continue;
      }
      // Long rhymes rarely cross languages, so the other language may rhyme on fewer syllables.
      const shorter = anyLength.filter(isOther);
      if (shorter.length > 0) mixed ??= { prompt, rhymes: [...rhymes, ...shorter] };
      else oneLanguage ??= { prompt, rhymes };
    }
    if (mixed) return mixed;
  }
  return oneLanguage;
}

export interface Couplet {
  /** Ends line 2. Shown first, so the rapper can aim for it. */
  punchline: RhymeWord;
  /** Three to eight words, any of which can end line 1. Closest rhymes first. */
  suggestions: Suggestion[];
}

export function makeCouplet(opts: RoundOptions): Couplet | null {
  const found = pickPrompt(opts, anyWord);
  if (!found) return null;
  const { random = Math.random } = opts;
  const span = MAX_SUGGESTIONS - MIN_SUGGESTIONS + 1;
  const count = MIN_SUGGESTIONS + Math.floor(random() * span);
  return { punchline: found.prompt, suggestions: pickMix(found, count, opts) };
}

/** The first `count` words of a round, starting with the punchline and changing language each time if possible. */
export function alternateLanguages({ punchline, suggestions }: Couplet, count: number): RhymeWord[] {
  const left = suggestions.map((s) => s.word);
  const words = [punchline];
  while (words.length < count && left.length > 0) {
    const last = languageOf(words[words.length - 1]!);
    const next = Math.max(0, left.findIndex((w) => languageOf(w) !== last));
    words.push(...left.splice(next, 1));
  }
  return words;
}

/**
 * More words that go with a set of rhyming words: those that rhyme with the most
 * of them come first, half Hindi and half English where the bank allows it.
 */
export function moreRhymes(words: readonly RhymeWord[], count: number, opts: RoundOptions): RhymeWord[] {
  const { random = Math.random } = opts;
  const usableWords = new Set(bankFor(opts));
  const matches = new Map<RhymeWord, number>();
  for (const word of words) {
    for (const r of rhymesIn(usableWords, word, opts)) matches.set(r.word, (matches.get(r.word) ?? 0) + 1);
  }
  words.forEach((w) => matches.delete(w));
  const ranked = [...matches]
    .map(([word, hits]) => ({ word, rank: hits + random() * 0.5 }))
    .sort((p, q) => q.rank - p.rank)
    .map((m) => m.word);
  const half = Math.ceil(count / 2);
  const english = ranked.filter((w) => languageOf(w) === 'english');
  const hindi = ranked.filter((w) => languageOf(w) === 'hindi');
  const kept = new Set([...english.slice(0, half), ...hindi.slice(0, half)]);
  for (const w of ranked) if (kept.size < count) kept.add(w);
  return ranked.filter((w) => kept.has(w)).slice(0, count);
}

/** Words that do not sit well in a "___ chahiye" slot. */
const NOT_THINGS = new Set(
  ('ho do so ro kho jo hum agar magar aur chal mil gin bin khil ban dhal jaag bhaag kaash some come ' +
    'one none done know grow will still try fly forgot caught seen assume consume begin within admire ' +
    'heal reveal repeat recall install fall crawl stay away describe applaud kam tamaam aam khaas paas ' +
    'more all tall small far tired broken spoken entire higher numb real mean soon safal asafal chanchal ' +
    'andar khatam taur zyaada thoda aadha dobaara savere ' +
    'barbaad azaad abaad dardnaak khatarnaak bebaak chaalak paak beimaan khushhaal badhaal kangaal ' +
    'vishaal bekaar jawaan be-hisaab kharaab aawaara taaza seedha teekha sasta chhoti jhootha zaroori ' +
    'zaroor free sarkaari udaas puraana anjaana deewaana mastaana bechaara mashhoor salaamat slim ' +
    'ghanere savere haasil kaabil mushkil bindaas jhakaas toxic cosmic fantastic lowkey maasoom ' +
    'tall sweet high low slow so gaur ghum jhoom kabhi pehle').split(' ')
);

const isThing = (w: RhymeWord): boolean =>
  (w.kind ?? 'word') !== 'verb' &&
  w.kind !== 'phrase' &&
  w.kind !== 'echo' &&
  !NOT_THINGS.has(w.word.toLowerCase());

export const TAILS = ['chahiye', 'bhi nahi', 'ke liye', 'ki baat hai', 'wala scene', 'pe charcha'];
export const OPENERS = ['aaj raat bas', 'mere paas hai', 'dekh mera', 'sabko chahiye', 'phir wahi'];

export interface PatternRound {
  /** Fixed words, shown before or after the slot. */
  fixed: string;
  position: 'tail' | 'opener';
  /** One rhyming word per bar. */
  words: RhymeWord[];
}

export function makePatternRound(
  position: 'tail' | 'opener',
  opts: RoundOptions
): PatternRound | null {
  // Every line carries the rhyme here, so half rhymes come in only if asked for alone.
  const wanted = (opts.types ?? RHYME_TYPES).filter((t) => t !== 'half');
  const found = pickPrompt({ ...opts, types: wanted.length > 0 ? wanted : ['half'] }, isThing);
  if (!found) return null;
  const { random = Math.random } = opts;
  const lines = position === 'tail' ? TAILS : OPENERS;
  const partners = pickMix(found, 3, opts);
  return {
    position,
    fixed: lines[Math.floor(random() * lines.length)]!,
    words: [found.prompt, ...partners.map((p) => p.word)],
  };
}
