import { describe, expect, it } from 'vitest';
import {
  findRhymes, makeCouplet, makePatternRound, MAX_SUGGESTIONS, MIN_SUGGESTIONS, RHYME_BANK,
  type RhymeLength,
} from '../../src/domain/hinglish/couplets.ts';
import { languageOf } from '../../src/domain/hinglish/language.ts';
import { NEW_WORDS } from '../../src/domain/hinglish/newWords.ts';
import { RHYME_TYPES, rhymeBetween, type RhymeType } from '../../src/domain/hinglish/rhymes.ts';
import { DEFAULT_FREESTYLE_SETTINGS as S, RhymeWordSchema } from '../../src/domain/hinglish/schema.ts';
import { soundsOf } from '../../src/domain/hinglish/sounds.ts';
import { parseWordListText } from '../../src/domain/hinglish/wordListParser.ts';

const w = (word: string) => {
  const hit = RHYME_BANK.find((x) => x.word.toLowerCase() === word.toLowerCase());
  if (!hit) throw new Error(`not in the bank: ${word}`);
  return hit;
};
const LENGTHS: RhymeLength[] = [1, 2, 3, 4];
const VOWELS = new Set(['aa', 'a', 'ee', 'i', 'oo', 'u', 'e', 'eh', 'ai', 'o', 'ae', 'au', 'aw']);

describe('rhyme types', () => {
  it.each([
    ['kamaal', 'sawaal', 'full'], ['safar', 'nazar', 'full'], ['pocket', 'rocket', 'full'],
    ['tadka', 'ladka', 'full'], ['kahaani', 'jawaani', 'full'], ['station', 'nation', 'full'],
    ['dil se', 'skill se', 'full'], ['jaayega', 'banaayega', 'full'], ['chalke', 'badalke', 'full'],
    ['yaari hai', 'baari hai', 'full'], ['parchhaaiyon', 'tanhaaiyon', 'full'],
    ['bataaun', 'sunaaun', 'full'], ['chakkar', 'takkar', 'full'],
    ['raat', 'khwaab', 'slant'], ['himmat', 'izzat', 'slant'], ['zindagi', 'legacy', 'slant'], ['toxic', 'pocket', 'slant'], ['tadka', 'sapna', 'slant'],
    ['gaadi', 'shaadi', 'slant'], ['yaari', 'shaadi', 'slant'], ['jugaad', 'yaad', 'slant'],
    ['adaalat', 'fatafat', 'slant'], ['kahaaniyon', 'khilaadiyon', 'slant'],
    ['dosti', 'khushi', 'half'], ['dil', 'jheel', 'half'], ['kal', 'kamaal', 'half'],
    ['khulke', 'milke', 'half'], ['run', 'station', 'half'], ['shor', 'daur', 'half'],
  ])('%s and %s: %s', (a, b, type) => {
    expect(rhymeBetween(w(a!), w(b!))?.type).toBe(type);
    expect(rhymeBetween(w(b!), w(a!))?.type).toBe(type);
  });

  it.each([
    ['naam', 'badnaam'], ['rap', 'flash'], ['raaz', 'raat'], ['mic check', 'sound check'],
    ['kaam', 'jheel'], ['dil', 'sky'],
  ])('%s and %s do not rhyme', (a, b) => {
    expect(rhymeBetween(w(a), w(b))).toBeNull();
  });

  it('counts matching syllables', () => {
    expect(rhymeBetween(w('saal'), w('kamaal'))?.length).toBe(1);
    expect(rhymeBetween(w('bawaal'), w('sawaal'))?.length).toBe(2);
    expect(rhymeBetween(w('parchhaaiyon'), w('kahaaniyon'))?.length).toBe(4);
  });
});

describe('word bank', () => {
  it('has valid, unique entries with known vowels', () => {
    for (const x of NEW_WORDS) expect(RhymeWordSchema.safeParse(x).success, x.word).toBe(true);
    expect(new Set(RHYME_BANK.map((x) => x.id)).size).toBe(RHYME_BANK.length);
    for (const x of RHYME_BANK) {
      expect(soundsOf(x).vowels.length, x.word).toBe(x.syllables);
      expect(x.devanagari, x.word).toMatch(/[\u0900-\u097f]/);
      for (const v of soundsOf(x).vowels) expect(VOWELS.has(v), `${x.word}: ${v}`).toBe(true);
    }
  });
});

describe('setup and punchline rounds', () => {
  it('gives 3 to 8 different suggestions that rhyme, at every length', () => {
    const counts = new Set<number>();
    for (const length of LENGTHS) {
      for (let i = 0; i < 80; i++) {
        const c = makeCouplet({ settings: S, length })!;
        counts.add(c.suggestions.length);
        expect(c.suggestions.length).toBeGreaterThanOrEqual(MIN_SUGGESTIONS);
        expect(c.suggestions.length).toBeLessThanOrEqual(MAX_SUGGESTIONS);
        expect(new Set(c.suggestions.map((s) => s.word)).size).toBe(c.suggestions.length);
        for (const s of c.suggestions) {
          expect(rhymeBetween(c.punchline, s.word)?.type).toBe(s.type);
          // Only words that bring in the other language may rhyme on fewer syllables.
          if (languageOf(s.word) === languageOf(c.punchline)) expect(s.length).toBeGreaterThanOrEqual(length);
        }
      }
    }
    expect([...counts].sort()).toEqual([3, 4, 5, 6, 7, 8]);
  });

  it('keeps to the chosen rhyme types, and mixes them by default', () => {
    for (const type of RHYME_TYPES) {
      for (let i = 0; i < 30; i++) {
        const c = makeCouplet({ settings: S, types: [type] })!;
        expect(c.suggestions.every((s) => s.type === type)).toBe(true);
      }
    }
    const seen = new Set<string>();
    for (let i = 0; i < 30; i++) {
      const found = makeCouplet({ settings: S })!.suggestions;
      for (const s of found) seen.add(s.type);
      expect(found[0]!.type).toBe('full');
      expect(found.filter((s) => s.type === 'half').length).toBeLessThanOrEqual(2);
    }
    expect([...seen].sort()).toEqual(['full', 'half', 'slant']);
  });

  it('always mixes Hindi and English words, whatever the settings', () => {
    for (const mixRatio of [15, 50, 85]) {
      for (const length of [1, 2, 3] as const) {
        for (const theme of ['all', 'romance', 'deep'] as const) {
          for (const types of [RHYME_TYPES, ['full'], ['slant'], ['half']] as RhymeType[][]) {
            for (let i = 0; i < 8; i++) {
              const c = makeCouplet({ settings: { ...S, mixRatio, theme }, length, types });
              // A few narrow settings, such as only half rhymes on three syllables, have no words at all.
              if (!c) {
                expect(types).toEqual(['half']);
                continue;
              }
              const words = [c.punchline, ...c.suggestions.map((s) => s.word)];
              const label = `${mixRatio} ${length} ${theme} ${types}: ${words.map((x) => x.word)}`;
              expect(new Set(words.map(languageOf)).size, label).toBe(2);
            }
          }
        }
      }
    }
  });

  it('is about half English on the normal setting', () => {
    const words = Array.from({ length: 200 }, () => makeCouplet({ settings: S })!).flatMap((c) => [
      c.punchline,
      ...c.suggestions.map((s) => s.word),
    ]);
    const english = words.filter((x) => languageOf(x) === 'english').length / words.length;
    expect(english).toBeGreaterThan(0.4);
    expect(english).toBeLessThan(0.6);
  });

  it('respects clean-only, slang and theme settings', () => {
    const settings = { ...S, includeSlang: false, theme: 'romance' as const };
    for (let i = 0; i < 60; i++) {
      const c = makeCouplet({ settings })!;
      expect(c.punchline.themes).toContain('romance');
      for (const x of [c.punchline, ...c.suggestions.map((s) => s.word)]) {
        expect(x.lang).not.toBe('slang');
        expect(x.clean).toBe(true);
      }
    }
  });

  it('does not repeat a recent punchline', () => {
    const first = makeCouplet({ settings: S, length: 4 })!.punchline;
    for (let i = 0; i < 40; i++) {
      const next = makeCouplet({ settings: S, length: 4, recent: new Set([first.id]) })!;
      expect(next.punchline.id).not.toBe(first.id);
    }
  });

  it('uses words friends upload, and falls back when they have no partners', () => {
    const settings = { ...S, wordSource: 'uploaded' as const };
    const good = parseWordListText('dhamaka');
    expect(makeCouplet({ settings, custom: good })!.punchline.word).toBe('dhamaka');
    const odd = parseWordListText('xylqwrtz');
    expect(makeCouplet({ settings, length: 2, custom: odd })).not.toBeNull();
  });
});

describe('repeated-line rounds', () => {
  it('builds tail and opener rounds of four rhyming words', () => {
    for (const position of ['tail', 'opener'] as const) {
      for (let i = 0; i < 40; i++) {
        const r = makePatternRound(position, { settings: S })!;
        expect(r.words).toHaveLength(4);
        for (const x of r.words.slice(1)) expect(rhymeBetween(r.words[0]!, x)?.type).not.toBe('half');
        expect(r.words.every((x) => x.kind !== 'verb' && x.kind !== 'phrase')).toBe(true);
      }
    }
  });
});

it('lists the closest rhymes first', () => {
  const list = findRhymes(w('adaalat'), { settings: S }).map((r) => RHYME_TYPES.indexOf(r.type));
  expect(list).toEqual([...list].sort((a, b) => a - b));
});
