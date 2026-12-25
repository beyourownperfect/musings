import type { ScaleId } from './beat.ts';

export const NOTE_NAMES = [
  'C',
  'C#',
  'D',
  'D#',
  'E',
  'F',
  'F#',
  'G',
  'G#',
  'A',
  'A#',
  'B',
] as const;

export const BLACK_KEY_PC = new Set([1, 3, 6, 8, 10]);

export interface ScaleDefinition {
  id: ScaleId;
  name: string;
  vibe: string;
  intervals: readonly number[];
}

export const SCALES: Record<ScaleId, ScaleDefinition> = {
  major: {
    id: 'major',
    name: 'Major',
    vibe: 'Bright, hopeful & feel-good songs',
    intervals: [0, 2, 4, 5, 7, 9, 11],
  },
  minor: {
    id: 'minor',
    name: 'Minor',
    vibe: 'Emotional, soulful & classic hip-hop',
    intervals: [0, 2, 3, 5, 7, 8, 10],
  },
};

export interface ChordPadDef {
  degree: number;
  roman: string;
  name: string;
  quality: 'maj' | 'min' | 'dim';
  midiNotes: number[];
}

export function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function midiToName(midi: number): string {
  const pc = ((midi % 12) + 12) % 12;
  const oct = Math.floor(midi / 12) - 1;
  return `${NOTE_NAMES[pc] ?? 'C'}${oct}`;
}

export function isBlackKey(midi: number): boolean {
  const pc = ((midi % 12) + 12) % 12;
  return BLACK_KEY_PC.has(pc);
}

export function isNoteInScale(midi: number, rootKey: number, scaleId: ScaleId): boolean {
  const pc = ((midi % 12) + 12) % 12;
  const rel = (pc - ((rootKey % 12) + 12) % 12 + 12) % 12;
  return SCALES[scaleId].intervals.includes(rel);
}

export function getScaleMidiRange(
  rootKey: number,
  scaleId: ScaleId,
  minMidi: number,
  maxMidi: number
): number[] {
  const out: number[] = [];
  for (let m = minMidi; m <= maxMidi; m++) {
    if (isNoteInScale(m, rootKey, scaleId)) {
      out.push(m);
    }
  }
  return out;
}

const ROMAN_UPPER = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'] as const;
const ROMAN_LOWER = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii'] as const;

/**
 * Builds the 7 pure diatonic Major/Minor triads for any key & scale.
 * Example:
 * - C Major -> C, Dm, Em, F, G, Am, Bdim
 * - C Minor -> Cm, Ddim, D#, Fm, Gm, G#, A#
 */
export function buildChordPads(rootKey: number, scaleId: ScaleId): ChordPadDef[] {
  const intervals = SCALES[scaleId].intervals;
  const n = intervals.length;
  const baseOctaveMidi = 48 + ((rootKey % 12) + 12) % 12; // C3..B3

  const scaleMidiAt = (degreeIdx: number): number => {
    const octShift = Math.floor(degreeIdx / n);
    const wrapped = ((degreeIdx % n) + n) % n;
    return baseOctaveMidi + (intervals[wrapped] ?? 0) + octShift * 12;
  };

  const pads: ChordPadDef[] = [];
  for (let deg = 0; deg < 7; deg++) {
    const rootMidi = scaleMidiAt(deg);
    const thirdMidi = scaleMidiAt(deg + 2);
    const fifthMidi = scaleMidiAt(deg + 4);

    const thirdDist = thirdMidi - rootMidi;
    const fifthDist = fifthMidi - rootMidi;
    const quality: 'maj' | 'min' | 'dim' =
      fifthDist <= 6 ? 'dim' : thirdDist === 4 ? 'maj' : 'min';

    const rootName = NOTE_NAMES[rootMidi % 12] ?? 'C';
    const roman =
      quality === 'maj'
        ? (ROMAN_UPPER[deg] ?? 'I')
        : `${ROMAN_LOWER[deg] ?? 'i'}${quality === 'dim' ? '°' : ''}`;
    const suffix = quality === 'min' ? 'm' : quality === 'dim' ? 'dim' : '';

    // Keep notes in the warm mid-register (40..76)
    const notes = [rootMidi, thirdMidi, fifthMidi]
      .map((m) => (m > 76 ? m - 12 : m < 40 ? m + 12 : m))
      .sort((a, b) => a - b);

    pads.push({
      degree: deg,
      roman,
      name: `${rootName}${suffix}`,
      quality,
      midiNotes: notes,
    });
  }
  return pads;
}

export interface ProgressionRecipe {
  id: string;
  name: string;
  scale: ScaleId;
  degrees: number[];
  mood: string;
  tip: string;
}

export const PROGRESSION_RECIPES: ProgressionRecipe[] = [
  {
    id: 'feel-good-major',
    name: 'Feel-Good Song',
    scale: 'major',
    degrees: [0, 4, 5, 3],
    mood: 'I → V → vi → IV',
    tip: 'Used in thousands of hit pop and indie songs. Hold each chord for 1 bar!',
  },
  {
    id: 'sunny-acoustic',
    name: 'Sunny Acoustic',
    scale: 'major',
    degrees: [0, 3, 4, 3],
    mood: 'I → IV → V → IV',
    tip: 'Switch to Acoustic Guitar and tap softly for warm Sunday strumming.',
  },
  {
    id: 'anthem-major',
    name: 'Big Hook',
    scale: 'major',
    degrees: [5, 3, 0, 4],
    mood: 'vi → IV → I → V',
    tip: 'Starts emotional, then lifts brightly on the 3rd chord.',
  },
  {
    id: 'classic-hiphop-minor',
    name: 'Classic Hip-Hop',
    scale: 'minor',
    degrees: [0, 5, 2, 6],
    mood: 'i → VI → III → VII',
    tip: 'Timeless moody loop. Leaves huge open space for Hinglish bars.',
  },
  {
    id: 'late-night-minor',
    name: 'Late-Night Story',
    scale: 'minor',
    degrees: [0, 3, 4, 0],
    mood: 'i → iv → v → i',
    tip: 'Simple 3-chord story cycle — sounds great on Felt Piano.',
  },
  {
    id: 'emotional-desi',
    name: 'Emotional Desi',
    scale: 'minor',
    degrees: [0, 6, 5, 4],
    mood: 'i → VII → VI → v',
    tip: 'Smooth descending motion that gives instant hook emotion.',
  },
];

export const QWERTY_PIANO_MAP: Record<string, number> = {
  KeyA: 0,
  KeyW: 1,
  KeyS: 2,
  KeyE: 3,
  KeyD: 4,
  KeyF: 5,
  KeyT: 6,
  KeyG: 7,
  KeyY: 8,
  KeyH: 9,
  KeyU: 10,
  KeyJ: 11,
  KeyK: 12,
  KeyO: 13,
  KeyL: 14,
  KeyP: 15,
  Semicolon: 16,
};

/** Inverse lookup: semitone offset (0..16) -> laptop keycap legend ('A', 'W', 'S', ..., ';') */
export const OFFSET_TO_KEYCAP: Record<number, string> = {
  0: 'A',
  1: 'W',
  2: 'S',
  3: 'E',
  4: 'D',
  5: 'F',
  6: 'T',
  7: 'G',
  8: 'Y',
  9: 'H',
  10: 'U',
  11: 'J',
  12: 'K',
  13: 'O',
  14: 'L',
  15: 'P',
  16: ';',
};
