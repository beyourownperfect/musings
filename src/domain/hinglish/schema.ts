import { z } from 'zod';

export const WordLangSchema = z.enum(['hi', 'urdu', 'en', 'slang']);
export type WordLang = z.infer<typeof WordLangSchema>;

export const WordThemeSchema = z.enum([
  'street',
  'night',
  'romance',
  'flex',
  'desi',
  'deep',
]);
export type WordTheme = z.infer<typeof WordThemeSchema>;

export const RhymeTierSchema = z.enum(['exact', 'slang', 'half']);
export type RhymeTier = z.infer<typeof RhymeTierSchema>;

export const VowelSoundSchema = z.enum([
  'aa',
  'a',
  'ee',
  'i',
  'oo',
  'u',
  'e',
  'ai',
  'o',
  'ae',
  'au',
]);
export type VowelSound = z.infer<typeof VowelSoundSchema>;

export const WordKindSchema = z.enum(['word', 'phrase', 'verb', 'echo', 'name']);
export type WordKind = z.infer<typeof WordKindSchema>;

export const RhymeWordSchema = z.object({
  id: z.string(),
  word: z.string().min(1).max(36),
  devanagari: z.string().optional(),
  meaning: z.string().max(64).optional(),
  syllables: z.number().int().min(1).max(6),
  stress: z.string().optional(),
  lang: WordLangSchema,
  rhymeKey: z.string().min(1).max(12),
  vowelSound: VowelSoundSchema.optional(),
  rhymeTier: RhymeTierSchema.default('exact'),
  themes: z.array(WordThemeSchema).min(1),
  clean: z.boolean().default(true),
  isCustom: z.boolean().optional(),
  /** Vowels by syllable, then the closing consonant: "a.aa.a-t" for adaalat. */
  sounds: z.string().optional(),
  kind: WordKindSchema.optional(),
});
export type RhymeWord = z.infer<typeof RhymeWordSchema>;

export interface RhymeFamilyMeta {
  key: string;
  label: string;
  ipaHint: string;
  vowelSound: VowelSound;
  endingHint: string;
  slantLinks: string[];
  vibeNote: string;
}

export const SchemeModeSchema = z.enum(['AAAA', 'AABB', 'ABAB', 'FREESTYLE']);
export type SchemeMode = z.infer<typeof SchemeModeSchema>;

export const WordSourceModeSchema = z.enum(['dictionary', 'uploaded', 'mixed']);
export type WordSourceMode = z.infer<typeof WordSourceModeSchema>;

export interface FreestyleSettings {
  scheme: SchemeMode;
  mixRatio: number; // 0 = Hindi/Urdu heavy, 50 = balanced Hinglish, 100 = English heavy
  includeSlang: boolean;
  includeHalfRhymes: boolean;
  cleanOnly: boolean;
  theme: WordTheme | 'all';
  showDevanagari: boolean;
  showMeaning: boolean;
  showSyllables: boolean;
  lockFamily: boolean;
  wordSource: WordSourceMode;
  vowelFilter: VowelSound | 'all';
}

export const DEFAULT_FREESTYLE_SETTINGS: FreestyleSettings = {
  scheme: 'AAAA',
  mixRatio: 50,
  includeSlang: true,
  includeHalfRhymes: false,
  cleanOnly: true,
  theme: 'all',
  showDevanagari: false,
  showMeaning: false,
  showSyllables: true,
  lockFamily: false,
  wordSource: 'dictionary',
  vowelFilter: 'all',
};
