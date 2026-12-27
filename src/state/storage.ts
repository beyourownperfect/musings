import { z } from 'zod';
import { RhymeWordSchema, WordSourceModeSchema, WordThemeSchema, type RhymeWord } from '../domain/hinglish/schema.ts';
import { BeatSchema } from '../music/beat.ts';
import type { Library } from './library.ts';

const LIBRARY_KEY = 'musings.studio.v1';
const FREESTYLE_KEY = 'musings.freestyle.v1';
const WORDS_KEY = 'musings.customWords.v2';

const LibrarySchema = z.object({
  mine: z.array(BeatSchema),
  edits: z.record(z.string(), BeatSchema),
  currentId: z.string(),
  bpm: z.number().min(60).max(100),
});

export const PRACTICES = ['setup', 'move', 'words', 'hype'] as const;
export type Practice = (typeof PRACTICES)[number];

const FreestylePrefsSchema = z.object({
  practice: z.enum(PRACTICES).default('setup'),
  types: z.array(z.enum(['full', 'slant', 'half'])).min(1).default(['full', 'slant', 'half']),
  /** Fewest syllables that must rhyme. */
  length: z.union([z.literal(1), z.literal(2), z.literal(3)]).default(1),
  /** Bars to think before line 1. */
  think: z.union([z.literal(0), z.literal(2)]).default(2),
  showMeaning: z.boolean().default(false),
  showHindi: z.boolean().default(false),
  /** 0 is all Hindi and Urdu, 100 is all English. */
  mixRatio: z.number().min(0).max(100).default(50),
  theme: z.union([WordThemeSchema, z.literal('all')]).default('all'),
  wordSource: WordSourceModeSchema.default('dictionary'),
  cleanOnly: z.boolean().default(true),
  players: z.array(z.string().min(1).max(24)).min(1).max(8).default(['You']),
  threeWords: z.array(z.string().max(16)).length(3).default(['chai', 'metro', 'cricket']),
});
export type FreestylePrefs = z.infer<typeof FreestylePrefsSchema>;

function load<T>(key: string, schema: z.ZodType<T, z.ZodTypeDef, unknown>): T | null {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return null;
    const parsed = schema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null; // Storage can be blocked, for example in private windows.
  }
}

/** Returns false when the browser would not keep it. */
function save(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export const loadLibrary = () => load(LIBRARY_KEY, LibrarySchema);
export const saveLibrary = ({ mine, edits, currentId, bpm }: Library): boolean =>
  save(LIBRARY_KEY, { mine, edits, currentId, bpm });

export const loadFreestylePrefs = (): FreestylePrefs =>
  load(FREESTYLE_KEY, FreestylePrefsSchema) ?? FreestylePrefsSchema.parse({});
export const saveFreestylePrefs = (prefs: FreestylePrefs): boolean => save(FREESTYLE_KEY, prefs);

export const loadCustomWords = (): RhymeWord[] => load(WORDS_KEY, z.array(RhymeWordSchema)) ?? [];
export const saveCustomWords = (words: RhymeWord[]): boolean => save(WORDS_KEY, words);
