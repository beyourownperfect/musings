import { z } from 'zod';
import { PatternStateSchema, type PatternState } from '../domain/beat.ts';
import {
  DEFAULT_FREESTYLE_SETTINGS,
  RhymeWordSchema,
  SchemeModeSchema,
  VowelSoundSchema,
  WordSourceModeSchema,
  WordThemeSchema,
  type FreestyleSettings,
  type RhymeWord,
} from '../domain/hinglish/schema.ts';

const CRATE_KEY = 'musings.crate.v1';
const CUSTOM_WORDS_KEY = 'musings.customWords.v2';
const SESSION_KEY = 'musings.session.v2';
const PREFS_KEY = 'musings.prefs.v2';

export const UiModeSchema = z.enum(['simple', 'studio']);
export type UiMode = z.infer<typeof UiModeSchema>;

export const SavedBeatSchema = z.object({
  id: z.string(),
  name: z.string(),
  savedAt: z.number(),
  pattern: PatternStateSchema,
});
export type SavedBeat = z.infer<typeof SavedBeatSchema>;

const FreestyleSettingsSchema = z.object({
  scheme: SchemeModeSchema,
  mixRatio: z.number().min(0).max(100),
  includeSlang: z.boolean(),
  includeHalfRhymes: z.boolean(),
  cleanOnly: z.boolean(),
  theme: z.union([WordThemeSchema, z.literal('all')]),
  showDevanagari: z.boolean(),
  showMeaning: z.boolean(),
  showSyllables: z.boolean(),
  lockFamily: z.boolean(),
  wordSource: WordSourceModeSchema,
  vowelFilter: z.union([VowelSoundSchema, z.literal('all')]),
});

export const UiPrefsSchema = z.object({
  uiMode: UiModeSchema.default('simple'),
  freestyleSettings: FreestyleSettingsSchema.default(DEFAULT_FREESTYLE_SETTINGS),
  friends: z.array(z.string().min(1).max(24)).min(1).max(6).default(['You', 'Kabir', 'Priya']),
  barsPerTurn: z.union([z.literal(4), z.literal(8)]).default(4),
});
export type UiPrefs = z.infer<typeof UiPrefsSchema>;

export const SessionDraftSchema = z.object({
  presetId: z.string(),
  savedAt: z.number(),
  pattern: PatternStateSchema,
});
export type SessionDraft = z.infer<typeof SessionDraftSchema>;

export function loadSavedBeats(): SavedBeat[] {
  try {
    const raw = localStorage.getItem(CRATE_KEY);
    if (!raw) return [];
    const parsed = z.array(SavedBeatSchema).safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : [];
  } catch {
    return [];
  }
}

export function saveBeatToCrate(pattern: PatternState, customName?: string): SavedBeat[] {
  const existing = loadSavedBeats();
  const name = (customName ?? pattern.name).trim() || 'Untitled Musings Beat';
  const entry: SavedBeat = {
    id: `beat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name,
    savedAt: Date.now(),
    pattern: { ...pattern, name },
  };
  const next = [entry, ...existing].slice(0, 40);
  try {
    localStorage.setItem(CRATE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function deleteBeatFromCrate(id: string): SavedBeat[] {
  const next = loadSavedBeats().filter((b) => b.id !== id);
  try {
    localStorage.setItem(CRATE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function loadCustomWords(): RhymeWord[] {
  try {
    const raw = localStorage.getItem(CUSTOM_WORDS_KEY);
    if (!raw) return [];
    const parsed = z.array(RhymeWordSchema).safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : [];
  } catch {
    return [];
  }
}

export function saveCustomWordsList(words: RhymeWord[]): void {
  try {
    localStorage.setItem(CUSTOM_WORDS_KEY, JSON.stringify(words.slice(0, 500)));
  } catch {
    // ignore
  }
}

export function addCustomWord(word: Omit<RhymeWord, 'id' | 'isCustom'>): RhymeWord[] {
  const existing = loadCustomWords();
  const entry: RhymeWord = {
    ...word,
    id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    isCustom: true,
  };
  const next = [entry, ...existing].slice(0, 500);
  saveCustomWordsList(next);
  return next;
}

export function removeCustomWord(id: string): RhymeWord[] {
  const next = loadCustomWords().filter((w) => w.id !== id);
  saveCustomWordsList(next);
  return next;
}

export function loadUiPrefs(): UiPrefs {
  const fallback: UiPrefs = {
    uiMode: 'simple',
    freestyleSettings: DEFAULT_FREESTYLE_SETTINGS,
    friends: ['You', 'Kabir', 'Priya'],
    barsPerTurn: 4,
  };
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return fallback;
    const parsed = UiPrefsSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : fallback;
  } catch {
    return fallback;
  }
}

export function saveUiPrefs(prefs: Partial<UiPrefs> & { freestyleSettings?: FreestyleSettings }): void {
  try {
    const current = loadUiPrefs();
    const merged: UiPrefs = { ...current, ...prefs };
    localStorage.setItem(PREFS_KEY, JSON.stringify(merged));
  } catch {
    // ignore
  }
}

export function loadSessionDraft(): SessionDraft | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = SessionDraftSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function saveSessionDraft(pattern: PatternState, presetId: string): void {
  try {
    const payload: SessionDraft = { presetId, savedAt: Date.now(), pattern };
    localStorage.setItem(SESSION_KEY, JSON.stringify(payload));
  } catch {
    // ignore
  }
}
