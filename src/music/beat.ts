import { z } from 'zod';
import { LOOP_IDS } from './loops.ts';
import { BASS_IDS, INSTRUMENT_IDS, KIT_IDS } from './sounds.ts';

/** Drum lanes, in the order the studio shows them. */
export const LANES = ['kick', 'snare', 'hat', 'openHat', 'clap', 'percHigh', 'percLow'] as const;
export type Lane = (typeof LANES)[number];

/** Everything that can be muted or have its own volume. */
export type Part = Lane | 'drums' | 'record' | 'chords' | 'bass' | 'lead' | 'tune';

export const STEPS_PER_BAR = 16;
export const PATTERN_STEPS = 32;

const midi = z.number().int().min(12).max(108);
const step = z.number().int().min(0).max(15);
const length = z.number().min(0.5).max(64);

/** [bar, step, midi note, length in steps] */
const NoteSchema = z.tuple([z.number().int().min(0).max(7), step, midi, length]);
export type Note = z.infer<typeof NoteSchema>;

/** A note that can slide up or down from another one. */
const BassNoteSchema = z.object({
  bar: z.number().int().min(0).max(3),
  step,
  midi,
  length,
  slideFrom: midi.optional(),
});
export type BassNote = z.infer<typeof BassNoteSchema>;

export const CHORD_KINDS = ['', 'm', '7', '13', 'add9', 'm7', 'm9', 'maj7', 'maj9'] as const;
export type ChordKind = (typeof CHORD_KINDS)[number];

const ChordSchema = z.object({
  /** Pitch class of the root, 0 for C. */
  root: z.number().int().min(0).max(11),
  kind: z.enum(CHORD_KINDS),
  notes: z.array(midi).min(1).max(6),
  bass: midi,
});
export type Chord = z.infer<typeof ChordSchema>;

export const ModeSchema = z.enum(['major', 'minor', 'harmonic', 'dorian', 'phrygian', 'hijaz']);
export type Mode = z.infer<typeof ModeSchema>;

export const RECORDS = ['cassette', 'talkies', 'westside', 'nashik', 'carter', 'karwaan', 'lowrider', 'showdown'] as const;
export type RecordId = (typeof RECORDS)[number];
/** The speed each record was made at. It is cut into quarter notes, so it can follow any tempo. */
export const RECORD_BPM: Record<RecordId, number> = {
  cassette: 94,
  talkies: 88,
  westside: 94,
  nashik: 92,
  carter: 84,
  karwaan: 78,
  lowrider: 96,
  showdown: 90,
};

/**
 * 32 characters, one for each sixteenth note over two bars.
 * 0 silent, 1 soft, 2 normal, 3 loud, 4 double roll, 5 triple roll.
 */
const LanePatternSchema = z.string().regex(/^([0-5]{32})?$/);
const amount = z.number().min(0).max(2);
const partial = <T extends z.ZodTypeAny>(value: T) => z.record(z.string(), value);

export const BeatSchema = z.object({
  id: z.string().min(1).max(60),
  name: z.string().min(1).max(60),
  style: z.string().max(60),
  mood: z.string().max(120),
  bpm: z.number().min(60).max(100),
  /** 50 is straight; higher makes every second sixteenth late. */
  swing: z.number().min(50).max(68),
  /** Pitch class of the key, 0 for C. */
  root: z.number().int().min(0).max(11),
  mode: ModeSchema,
  /** Whole beat moved up or down, in semitones. */
  shift: z.number().int().min(-5).max(6).default(0),

  kit: z.enum(KIT_IDS),
  drums: z.object({
    kick: LanePatternSchema,
    snare: LanePatternSchema,
    hat: LanePatternSchema,
    openHat: LanePatternSchema,
    clap: LanePatternSchema,
    percHigh: LanePatternSchema,
    percLow: LanePatternSchema,
  }),
  /** Seconds each lane plays early or late. This is the human part of the groove. */
  push: partial(z.number().min(-0.05).max(0.05)).default({}),
  /** Bars, out of eight, in which a lane rests. */
  rests: partial(z.array(z.number().int().min(0).max(7)).max(8)).default({}),
  /** Drums drop out for a short fill at the end of every eighth bar. */
  fill: z.boolean().default(true),

  /** A finished recording that plays as the whole beat. Anything else is added on top. */
  loop: z.enum(LOOP_IDS).nullable().default(null),

  /** The "old record" this beat chops up, recorded for this app. */
  record: z.enum(RECORDS).nullable().default(null),
  recordGain: amount.default(1),
  /** 0 is clear, 1 is dark. */
  recordTone: z.number().min(0).max(1).default(0),

  chords: z.array(ChordSchema).length(4).nullable().default(null),
  /** When the chords are played, as [step, length]. */
  chordRhythm: z.array(z.tuple([step, length])).max(16).default([]),
  chordInstrument: z.enum(INSTRUMENT_IDS).default('piano'),
  /** Seconds between the notes of a chord. */
  strum: z.number().min(0).max(0.06).default(0.009),

  bass: z.enum(BASS_IDS),
  bassGain: z.number().min(0).max(4).default(1),
  bassLine: z.array(BassNoteSchema).max(64).default([]),
  /** Used when there is no bass line: [step, semitones above the chord's bass, length]. */
  bassPattern: z.array(z.tuple([step, z.number().int().min(-24).max(24), length])).max(16).default([]),

  leadInstrument: z.enum(INSTRUMENT_IDS).default('flute'),
  lead: z.array(NoteSchema).max(128).default([]),
  /** Four bars played in by hand on the Keys screen. */
  tune: z
    .object({ instrument: z.enum(INSTRUMENT_IDS), notes: z.array(NoteSchema).max(256) })
    .nullable()
    .default(null),

  loose: z.number().min(0).max(1).default(0),
  room: z.number().min(0).max(1).default(0.1),
  echo: z.number().min(0).max(0.6).default(0),
  muffle: z.number().min(0).max(1).default(0),
  vinyl: z.number().min(0).max(1.5).default(0),
  trim: z.number().min(0).max(1.2).default(0.85),
  volume: partial(z.number().min(0).max(1.5)).default({}),
  muted: partial(z.boolean()).default({}),
});
export type Beat = z.infer<typeof BeatSchema>;
/** A beat as written by hand, where anything with a default can be left out. */
export type BeatInput = z.input<typeof BeatSchema>;

export const volumeOf = (beat: Beat, part: Part): number => beat.volume[part] ?? 1;
export const isMuted = (beat: Beat, part: Part): boolean => beat.muted[part] ?? false;

export function stepLevel(pattern: string, index: number): number {
  return Number(pattern[index] ?? 0);
}

export function withStep(pattern: string, index: number, level: number): string {
  const steps = pattern.padEnd(PATTERN_STEPS, '0').split('');
  steps[index] = String(level);
  return steps.join('');
}
