import { HINGLISH_DICTIONARY } from './dictionary.ts';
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

function rhymesIn(bank: RhymeWord[], word: RhymeWord, opts: RoundOptions): Suggestion[] {
  const { length = 1, types = RHYME_TYPES } = opts;
  const out: Suggestion[] = [];
  for (const w of bank) {
    const rhyme = rhymeBetween(word, w);
    if (rhyme && rhyme.length >= length && types.includes(rhyme.type)) out.push({ word: w, ...rhyme });
  }
  return out;
}

const byCloseness = (p: Suggestion, q: Suggestion): number =>
  RHYME_TYPES.indexOf(p.type) - RHYME_TYPES.indexOf(q.type) || q.length - p.length;

/** Every rhyme for a word, closest first. */
export function findRhymes(word: RhymeWord, opts: RoundOptions): Suggestion[] {
  return rhymesIn(bankFor(opts), word, opts).sort(byCloseness);
}

function langWeight(w: RhymeWord, mixRatio: number): number {
  const en = Math.max(0.08, Math.min(0.92, mixRatio / 100));
  return w.lang === 'en' ? en : w.lang === 'slang' ? 0.5 : 1 - en;
}

function draw<T>(items: T[], weight: (item: T) => number, random: () => number): T {
  let roll = random() * items.reduce((sum, item) => sum + weight(item), 0);
  for (const item of items) {
    roll -= weight(item);
    if (roll <= 0) return item;
  }
  return items[items.length - 1]!;
}

/** Picks up to `count` rhymes: one of every type on offer, and at most a third of them half. */
function pickMix(
  all: Suggestion[],
  count: number,
  weight: (w: RhymeWord) => number,
  random: () => number
): Suggestion[] {
  const left = [...all];
  const picked: Suggestion[] = [];
  const take = (from: Suggestion[]): void => {
    const next = draw(from, (r) => weight(r.word) * r.length, random);
    picked.push(next);
    left.splice(left.indexOf(next), 1);
  };
  for (const type of RHYME_TYPES) {
    const some = left.filter((r) => r.type === type);
    if (some.length > 0 && picked.length < count) take(some);
  }
  const maxHalf = all.every((r) => r.type === 'half') ? count : Math.floor(count / 3);
  while (picked.length < count) {
    const halves = picked.filter((r) => r.type === 'half').length;
    const open = RHYME_TYPES.filter(
      (t) => left.some((r) => r.type === t) && (t !== 'half' || halves < maxHalf)
    );
    if (open.length === 0) break;
    const type = draw(open, (t) => TYPE_WEIGHT[t], random);
    take(left.filter((r) => r.type === type));
  }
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

function pickPrompt(
  opts: RoundOptions,
  usable: Usable
): { prompt: RhymeWord; rhymes: Suggestion[] } | null {
  const { settings, length = 1, types = RHYME_TYPES, recent = new Set<string>(), random = Math.random } = opts;
  const bank = bankFor(opts).filter(usable);
  const own = bank.filter((w) => w.isCustom);
  const source = settings.wordSource === 'uploaded' && own.length > 0 ? own : bank;
  const themed = source.filter(
    (w) => w.isCustom || settings.theme === 'all' || w.themes.includes(settings.theme)
  );
  const fresh = themed.filter((w) => !recent.has(w.id));

  // Try the best pool first, and widen it only if nothing there has enough rhymes.
  for (const pool of [fresh, themed, source, bank]) {
    const left = pool.filter((w) => soundsOf(w).vowels.length >= length);
    while (left.length > 0) {
      const prompt = draw(left, (w) => langWeight(w, settings.mixRatio), random);
      const rhymes = rhymesIn(bank, prompt, opts);
      if (enough(prompt, rhymes, types)) return { prompt, rhymes };
      left.splice(left.indexOf(prompt), 1);
    }
  }
  return null;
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
  const { random = Math.random, settings } = opts;
  const span = MAX_SUGGESTIONS - MIN_SUGGESTIONS + 1;
  const count = MIN_SUGGESTIONS + Math.floor(random() * span);
  const weight = (w: RhymeWord): number => langWeight(w, settings.mixRatio);
  return { punchline: found.prompt, suggestions: pickMix(found.rhymes, count, weight, random) };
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
  const { random = Math.random, settings } = opts;
  const lines = position === 'tail' ? TAILS : OPENERS;
  const partners = pickMix(found.rhymes, 3, (w) => langWeight(w, settings.mixRatio), random);
  return {
    position,
    fixed: lines[Math.floor(random() * lines.length)]!,
    words: [found.prompt, ...partners.map((p) => p.word)],
  };
}
