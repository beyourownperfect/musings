import { describe, expect, it } from 'vitest';
import { HINGLISH_DICTIONARY, RHYME_FAMILIES } from '../../src/domain/hinglish/dictionary.ts';
import {
  filterDictionary,
  generateSchemeBlock,
  getWordsInFamily,
} from '../../src/domain/hinglish/engine.ts';
import { DEFAULT_FREESTYLE_SETTINGS } from '../../src/domain/hinglish/schema.ts';

function familyOf(word: string): string | undefined {
  return HINGLISH_DICTIONARY.find((w) => w.word.toLowerCase() === word.toLowerCase())?.rhymeKey;
}

describe('strict phonetic Hinglish / DHH dictionary', () => {
  it('ships 35+ strictly separated phonetic families', () => {
    expect(RHYME_FAMILIES.length).toBeGreaterThanOrEqual(35);
    expect(HINGLISH_DICTIONARY.length).toBeGreaterThanOrEqual(450);
  });

  it('never mixes misaal/kamaal with dangal/all', () => {
    expect(familyOf('misaal')).toBe('AAL');
    expect(familyOf('kamaal')).toBe('AAL');
    expect(familyOf('bawaal')).toBe('AAL');
    expect(familyOf('dangal')).toBe('AL');
    expect(familyOf('jangal')).toBe('AL');
    expect(familyOf('all')).toBe('ALL');
    expect(familyOf('call')).toBe('ALL');
    expect(familyOf('misaal')).not.toBe(familyOf('dangal'));
    expect(familyOf('kamaal')).not.toBe(familyOf('all'));
  });

  it('keeps kaam, scene, vibe, club, and cash/flash/smash strictly phonetic', () => {
    expect(familyOf('kaam')).toBe('AAM');
    expect(familyOf('jaan')).toBe('AAN');
    expect(familyOf('scene')).toBe('EEN');
    expect(familyOf('zameen')).toBe('EEN');
    expect(familyOf('vibe')).toBe('IBE');
    expect(familyOf('club')).toBeUndefined(); // removed mismatched entry from AAB
    expect(familyOf('cash')).toBe('ASH');
    expect(familyOf('flash')).toBe('ASH');
    expect(familyOf('smash')).toBe('ASH');
    expect(familyOf('talaash')).toBe('AASH');
  });

  it('excludes half rhymes when includeHalfRhymes is false', () => {
    const exactOnly = filterDictionary({
      ...DEFAULT_FREESTYLE_SETTINGS,
      includeHalfRhymes: false,
    });
    expect(exactOnly.every((w) => w.rhymeTier !== 'half')).toBe(true);

    const withHalf = filterDictionary({
      ...DEFAULT_FREESTYLE_SETTINGS,
      includeHalfRhymes: true,
    });
    expect(withHalf.some((w) => w.rhymeTier === 'half')).toBe(true);
  });

  it('generates valid AAAA, AABB, and ABAB schemes and honors uploaded word lists', () => {
    const aaaa = generateSchemeBlock({ ...DEFAULT_FREESTYLE_SETTINGS, scheme: 'AAAA' });
    expect(aaaa).toHaveLength(4);
    expect(new Set(aaaa.map((s) => s.familyKey)).size).toBe(1);

    const aabb = generateSchemeBlock({ ...DEFAULT_FREESTYLE_SETTINGS, scheme: 'AABB' });
    expect(aabb[0]?.familyKey).toBe(aabb[1]?.familyKey);
    expect(aabb[2]?.familyKey).toBe(aabb[3]?.familyKey);

    const abab = generateSchemeBlock({ ...DEFAULT_FREESTYLE_SETTINGS, scheme: 'ABAB' });
    expect(abab[0]?.familyKey).toBe(abab[2]?.familyKey);
    expect(abab[1]?.familyKey).toBe(abab[3]?.familyKey);

    const uploaded = [
      {
        id: 'u1',
        word: 'kalam',
        syllables: 2,
        lang: 'hi' as const,
        rhymeKey: 'A',
        vowelSound: 'a' as const,
        rhymeTier: 'exact' as const,
        themes: ['street' as const],
        clean: true,
        isCustom: true,
      },
    ];
    const onlyList = getWordsInFamily(
      'A',
      { ...DEFAULT_FREESTYLE_SETTINGS, wordSource: 'uploaded' },
      uploaded
    );
    expect(onlyList).toHaveLength(1);
    expect(onlyList[0]?.word).toBe('kalam');
  });
});
