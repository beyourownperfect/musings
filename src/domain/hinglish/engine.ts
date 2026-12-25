import { HINGLISH_DICTIONARY, getFamilyMeta } from './dictionary.ts';
import type { FreestyleSettings, RhymeWord } from './schema.ts';

export interface RhymePromptSlot {
  barIndex: number;
  label: string;
  familyKey: string;
  word: RhymeWord;
  isNewFamily: boolean;
}

function pickWeightedByMix(
  pool: RhymeWord[],
  mixRatio: number,
  recentIds: Set<string>
): RhymeWord {
  const candidates = pool.filter((w) => !recentIds.has(w.id));
  const usable = candidates.length > 0 ? candidates : pool;
  if (usable.length === 0) {
    return HINGLISH_DICTIONARY[0]!;
  }

  const enPref = Math.max(0.08, Math.min(0.92, mixRatio / 100));
  const hiPref = 1 - enPref;

  const weighted = usable.map((w) => ({
    word: w,
    weight:
      w.lang === 'en'
        ? enPref
        : w.lang === 'slang'
          ? 0.65 * (0.5 + hiPref * 0.5)
          : hiPref,
  }));

  const total = weighted.reduce((acc, item) => acc + item.weight, 0);
  let roll = Math.random() * total;
  for (const item of weighted) {
    roll -= item.weight;
    if (roll <= 0) return item.word;
  }
  return weighted[weighted.length - 1]!.word;
}

export function filterDictionary(
  settings: FreestyleSettings,
  customWords: RhymeWord[] = []
): RhymeWord[] {
  const base =
    settings.wordSource === 'uploaded'
      ? customWords
      : settings.wordSource === 'mixed'
        ? [...HINGLISH_DICTIONARY, ...customWords]
        : [...HINGLISH_DICTIONARY, ...customWords.filter((w) => !w.isCustom)];

  const filtered = base.filter((w) => {
    if (!settings.includeSlang && w.lang === 'slang') return false;
    if (!settings.includeHalfRhymes && w.rhymeTier === 'half') return false;
    if (settings.cleanOnly && !w.clean) return false;
    if (settings.theme !== 'all' && !w.themes.includes(settings.theme) && !w.isCustom) {
      return false;
    }
    if (settings.vowelFilter !== 'all' && w.vowelSound && w.vowelSound !== settings.vowelFilter) {
      return false;
    }
    return true;
  });

  if (filtered.length > 0) return filtered;
  // Safe fallback if user selected 'uploaded' with 0 words yet
  return settings.wordSource === 'uploaded' && customWords.length > 0
    ? customWords
    : HINGLISH_DICTIONARY;
}

export function getAvailableFamilies(
  settings: FreestyleSettings,
  customWords: RhymeWord[] = []
): string[] {
  const filtered = filterDictionary(settings, customWords);
  const counts = new Map<string, number>();
  for (const w of filtered) {
    counts.set(w.rhymeKey, (counts.get(w.rhymeKey) ?? 0) + 1);
  }
  const strong = [...counts.entries()].filter(([, c]) => c >= 4).map(([k]) => k);
  if (strong.length >= 2) return strong;
  const any = [...counts.entries()].filter(([, c]) => c >= 1).map(([k]) => k);
  return any.length > 0 ? any : ['AAL', 'AAR', 'AAT', 'IL'];
}

export function pickNextFamily(
  settings: FreestyleSettings,
  currentFamily: string | null,
  customWords: RhymeWord[] = [],
  preferSlant = false
): string {
  const families = getAvailableFamilies(settings, customWords);
  if (families.length === 0) return 'AAL';
  if (settings.lockFamily && currentFamily && families.includes(currentFamily)) {
    return currentFamily;
  }

  if (preferSlant && currentFamily && settings.includeHalfRhymes) {
    const meta = getFamilyMeta(currentFamily);
    const slantMatches = (meta?.slantLinks ?? []).filter(
      (k) => families.includes(k) && k !== currentFamily
    );
    if (slantMatches.length > 0) {
      return slantMatches[Math.floor(Math.random() * slantMatches.length)]!;
    }
  }

  const others = families.filter((k) => k !== currentFamily);
  const pool = others.length > 0 ? others : families;
  return pool[Math.floor(Math.random() * pool.length)]!;
}

export function generateSchemeBlock(
  settings: FreestyleSettings,
  customWords: RhymeWord[] = [],
  forcedFamilyA?: string | null,
  recentIds: Set<string> = new Set()
): RhymePromptSlot[] {
  const pool = filterDictionary(settings, customWords);

  // Uploaded-only pure randomizer mode
  if (settings.wordSource === 'uploaded' && customWords.length > 0) {
    const used = new Set(recentIds);
    return [0, 1, 2, 3].map((barIndex) => {
      const word = pickWeightedByMix(pool, 50, used);
      used.add(word.id);
      return {
        barIndex,
        label: 'LIST',
        familyKey: word.vowelSound?.toUpperCase() ?? word.rhymeKey,
        word,
        isNewFamily: false,
      };
    });
  }

  const byFamily = (key: string): RhymeWord[] => {
    const strict = pool.filter((w) => w.rhymeKey === key);
    if (strict.length > 0) return strict;
    const relaxed = HINGLISH_DICTIONARY.filter(
      (w) =>
        w.rhymeKey === key &&
        (settings.includeSlang || w.lang !== 'slang') &&
        (settings.includeHalfRhymes || w.rhymeTier !== 'half')
    );
    return relaxed.length > 0 ? relaxed : HINGLISH_DICTIONARY.slice(0, 12);
  };

  const familyA =
    forcedFamilyA && getAvailableFamilies(settings, customWords).includes(forcedFamilyA)
      ? forcedFamilyA
      : pickNextFamily(settings, null, customWords);

  const familyB =
    settings.scheme === 'AAAA' || settings.lockFamily
      ? familyA
      : pickNextFamily(settings, familyA, customWords, settings.scheme === 'ABAB');

  const schemePattern: Array<{ label: string; fam: string }> =
    settings.scheme === 'AABB'
      ? [
          { label: 'A', fam: familyA },
          { label: 'A', fam: familyA },
          { label: 'B', fam: familyB },
          { label: 'B', fam: familyB },
        ]
      : settings.scheme === 'ABAB'
        ? [
            { label: 'A', fam: familyA },
            { label: 'B', fam: familyB },
            { label: 'A', fam: familyA },
            { label: 'B', fam: familyB },
          ]
        : settings.scheme === 'FREESTYLE'
          ? [0, 1, 2, 3].map(() => ({
              label: 'FREE',
              fam: pickNextFamily(settings, null, customWords),
            }))
          : [
              { label: 'A', fam: familyA },
              { label: 'A', fam: familyA },
              { label: 'A', fam: familyA },
              { label: 'A', fam: familyA },
            ];

  const used = new Set(recentIds);
  let prevFam = '';

  return schemePattern.map((slot, barIndex) => {
    const word = pickWeightedByMix(byFamily(slot.fam), settings.mixRatio, used);
    used.add(word.id);
    const isNewFamily = barIndex > 0 && slot.fam !== prevFam;
    prevFam = slot.fam;
    return {
      barIndex,
      label: slot.label,
      familyKey: slot.fam,
      word,
      isNewFamily,
    };
  });
}

export function getWordsInFamily(
  familyKey: string,
  settings: FreestyleSettings,
  customWords: RhymeWord[] = []
): RhymeWord[] {
  const pool = filterDictionary(settings, customWords);
  if (settings.wordSource === 'uploaded') {
    return pool.slice(0, 16);
  }
  return pool.filter((w) => w.rhymeKey === familyKey);
}
