import { keyShiftOf } from './loops.ts';
import type { Beat, Chord, ChordKind, Mode } from './beat.ts';

const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLAT_NAMES = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
const FLAT_MAJOR_KEYS = [5, 10, 3, 8, 1];
const FLAT_DORIAN_KEYS = [0, 3, 5, 7, 10];
const FLAT_MINOR_KEYS = [2, 7, 0, 5, 10, 3];

const MODE_NAMES: Record<Mode, string> = {
  major: 'major',
  minor: 'minor',
  harmonic: 'minor',
  dorian: 'minor',
  phrygian: 'minor (dark)',
  hijaz: 'major (filmi)',
};

export const CHORD_KIND_NAMES: Record<ChordKind, string> = {
  '': 'major',
  m: 'minor',
  m7: 'minor 7',
  m9: 'minor 9',
  maj7: 'major 7',
  maj9: 'major 9',
  '7': 'major, with a 7',
  '13': 'major, with a 13',
  add9: 'major add 9',
};

export const pitchClass = (n: number): number => ((n % 12) + 12) % 12;
export const isMinorKind = (kind: ChordKind): boolean => kind.startsWith('m') && !kind.startsWith('maj');

export interface Key {
  root: number;
  mode: Mode;
  isMajor: boolean;
  usesFlats: boolean;
  /** For example "G major". */
  name: string;
}

export function keyOf(beat: Pick<Beat, 'root' | 'mode' | 'shift' | 'loop' | 'bpm'>): Key {
  const root = pitchClass(beat.root + keyShiftOf(beat));
  const { mode } = beat;
  const isMajor = mode === 'major' || mode === 'hijaz';
  const usesFlats =
    mode === 'hijaz' ||
    mode === 'phrygian' ||
    (mode === 'dorian' ? FLAT_DORIAN_KEYS : isMajor ? FLAT_MAJOR_KEYS : FLAT_MINOR_KEYS).includes(root);
  return { root, mode, isMajor, usesFlats, name: `${noteName(root, usesFlats)} ${MODE_NAMES[mode]}` };
}

export function noteName(note: number, flats: boolean): string {
  return (flats ? FLAT_NAMES : SHARP_NAMES)[pitchClass(note)]!;
}

export function transposeChord(chord: Chord, semitones: number): Chord {
  return {
    ...chord,
    root: pitchClass(chord.root + semitones),
    notes: chord.notes.map((n) => n + semitones),
    bass: chord.bass + semitones,
  };
}

/** Five or six notes that sound right over any chord in the key. */
export function safeNotes({ root, mode, isMajor }: Key): number[] {
  const steps = mode === 'hijaz' ? [0, 1, 4, 5, 7, 10] : isMajor ? [0, 2, 4, 7, 9] : [0, 3, 5, 7, 10];
  return steps.map((n) => pitchClass(root + n));
}

const MAJOR_CHORDS: ReadonlyArray<readonly [number, ChordKind]> = [[0, ''], [2, 'm'], [4, 'm'], [5, ''], [7, ''], [9, 'm']];
const MINOR_CHORDS: ReadonlyArray<readonly [number, ChordKind]> = [[0, 'm'], [3, ''], [5, 'm'], [7, 'm'], [8, ''], [10, '']];

const CHORD_INTERVALS: Record<ChordKind, readonly number[]> = {
  '': [0, 4, 7],
  m: [0, 3, 7],
  '7': [0, 4, 7, 10],
  '13': [4, 9, 10, 2],
  add9: [0, 4, 7, 2],
  m7: [0, 3, 7, 10],
  m9: [3, 7, 10, 2],
  maj7: [0, 4, 7, 11],
  maj9: [4, 7, 11, 2],
};

/** A chord with its notes close together around middle C. */
export function voiceChord(root: number, kind: ChordKind): Chord {
  const notes = CHORD_INTERVALS[kind].map((interval) => 55 + pitchClass(root + interval - 55)).sort((a, b) => a - b);
  return { root, kind, notes, bass: root < 10 ? 36 + root : 24 + root };
}

/** The six everyday chords of a key. */
export const chordsInKey = (root: number, minor: boolean): Chord[] =>
  (minor ? MINOR_CHORDS : MAJOR_CHORDS).map(([degree, kind]) => voiceChord(pitchClass(root + degree), kind));

/** Four-bar chord orders, as positions in chordsInKey. */
export const PROGRESSIONS: Record<'major' | 'minor', ReadonlyArray<readonly [number, number, number, number]>> = {
  major: [[0, 4, 5, 3], [0, 5, 3, 4], [0, 3, 4, 0], [1, 4, 0, 5]],
  minor: [[0, 4, 1, 5], [0, 5, 4, 5], [0, 2, 3, 0], [0, 4, 5, 0]],
};

/** Open strings from low E to high e. */
export const GUITAR_STRINGS = [40, 45, 50, 55, 59, 64] as const;
export const STRING_NAMES = ['E', 'A', 'D', 'G', 'B', 'e'] as const;

/** One fret for each string, low E first. null means the string is not played. */
export type GuitarShape = ReadonlyArray<number | null>;

/** The shapes most guitarists learn first. "x" means the string is not played. */
const OPEN_SHAPES: Record<string, string> = {
  C: 'x32010',
  D: 'xx0232',
  Dm: 'xx0231',
  E: '022100',
  Em: '022000',
  F: '133211',
  G: '320003',
  A: 'x02220',
  Am: 'x02210',
  Bm: 'x24432',
};

export function guitarShape(root: number, minor: boolean): GuitarShape {
  const open = OPEN_SHAPES[noteName(root, false) + (minor ? 'm' : '')];
  if (open) return [...open].map((c) => (c === 'x' ? null : Number(c)));

  // Otherwise slide the A or E shape up as a barre chord, whichever stays lower on the neck.
  const onA = pitchClass(root - 9);
  const onE = pitchClass(root - 4);
  if (onA > 0 && onA < 7) {
    const f = onA;
    return minor ? [null, f, f + 2, f + 2, f + 1, f] : [null, f, f + 2, f + 2, f + 2, f];
  }
  const f = onE;
  return minor ? [f, f + 2, f + 2, f, f, f] : [f, f + 2, f + 2, f + 1, f, f];
}
