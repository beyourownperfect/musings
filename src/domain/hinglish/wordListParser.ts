import { VowelSoundSchema, type RhymeWord, type VowelSound } from './schema.ts';

/** Rough vowel-cluster syllable estimator for plain uploaded .txt word lists. */
export function estimateSyllables(word: string): number {
  const clean = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!clean) return 1;
  const groups = clean.match(/[aeiouy]+/g);
  const count = groups ? groups.length : 1;
  return Math.max(1, Math.min(6, count));
}

/** Rough dominant vowel sound guess so imported lists can be filtered immediately. */
export function guessVowelSound(word: string): VowelSound {
  const w = word.toLowerCase();
  if (/aa|ar|at|an|am|al|ab|ad|ag|ak|as|az/.test(w)) return 'aa';
  if (/ee|ea|ie|y$|i$/.test(w)) return 'ee';
  if (/oo|uu|ou/.test(w)) return 'oo';
  if (/ai|ay|igh|ie/.test(w)) return 'ai';
  if (/ey|eh|e$/.test(w)) return 'e';
  if (/o|aw/.test(w)) return 'o';
  if (/i/.test(w)) return 'i';
  if (/u/.test(w)) return 'u';
  return 'a';
}

function normalizeVowel(raw?: string): VowelSound | null {
  if (!raw) return null;
  const lower = raw.trim().toLowerCase();
  const parsed = VowelSoundSchema.safeParse(lower);
  if (parsed.success) return parsed.data;
  if (lower === 'ā' || lower === 'ah') return 'aa';
  if (lower === 'ī' || lower === 'iy') return 'ee';
  if (lower === 'ū' || lower === 'uh') return 'oo';
  return null;
}

/**
 * Parses a user-uploaded `.txt` word list.
 * Supports:
 * - One word per line (`raftaar`)
 * - Comma-separated words (`sapna, khwaab, yaar`)
 * - Optional inline metadata (`raftaar | 2 | aa` or `zindagi, 3, ee`)
 */
export function parseWordListText(rawText: string): RhymeWord[] {
  const lines = rawText.split(/\r?\n/);
  const seen = new Set<string>();
  const out: RhymeWord[] = [];

  for (let li = 0; li < lines.length; li++) {
    const line = (lines[li] ?? '').trim();
    if (!line || line.startsWith('#')) continue;

    // Detect pipe-tagged or single tagged CSV line: word | syl | vowel
    const pipeParts = line.split('|').map((s) => s.trim());
    if (pipeParts.length >= 2) {
      const word = pipeParts[0] ?? '';
      if (!word || seen.has(word.toLowerCase())) continue;
      seen.add(word.toLowerCase());
      const sylRaw = Number(pipeParts[1]);
      const syllables =
        Number.isFinite(sylRaw) && sylRaw >= 1 && sylRaw <= 6
          ? Math.round(sylRaw)
          : estimateSyllables(word);
      const vowelSound = normalizeVowel(pipeParts[2]) ?? guessVowelSound(word);
      out.push({
        id: `txt-${Date.now()}-${out.length}-${word.toLowerCase().replace(/[^a-z0-9]/g, '')}`,
        word: word.slice(0, 36),
        syllables,
        stress: word.toUpperCase(),
        lang: 'hi',
        rhymeKey: vowelSound.toUpperCase(),
        vowelSound,
        rhymeTier: 'exact',
        themes: ['street', 'desi'],
        clean: true,
        isCustom: true,
      });
      continue;
    }

    // Otherwise split bare words by commas or semicolons
    const chunks = line.split(/[,;]+/).map((s) => s.trim()).filter(Boolean);
    for (const word of chunks) {
      const key = word.toLowerCase();
      if (seen.has(key) || word.length > 36) continue;
      seen.add(key);
      const vowelSound = guessVowelSound(word);
      out.push({
        id: `txt-${Date.now()}-${out.length}-${key.replace(/[^a-z0-9]/g, '')}`,
        word,
        syllables: estimateSyllables(word),
        stress: word.toUpperCase(),
        lang: 'hi',
        rhymeKey: vowelSound.toUpperCase(),
        vowelSound,
        rhymeTier: 'exact',
        themes: ['street', 'desi'],
        clean: true,
        isCustom: true,
      });
    }
  }

  return out.slice(0, 500);
}

export function exportWordListToTxt(words: RhymeWord[]): string {
  return [
    '# Musings Freestyle Word List (format: word | syllables | vowel)',
    ...words.map(
      (w) => `${w.word} | ${w.syllables} | ${w.vowelSound ?? 'a'}`
    ),
  ].join('\n');
}
