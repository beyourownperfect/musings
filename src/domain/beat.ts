import { z } from 'zod';

export const TRACK_IDS = [
  'kick',
  'snare',
  'clap',
  'chh',
  'ohh',
  'perc',
  'chop',
  'bass',
] as const;

export type TrackId = (typeof TRACK_IDS)[number];

export const PERC_VARIANTS = ['tabla', 'dholak', 'shaker', 'cowbell'] as const;
export type PercVariant = (typeof PERC_VARIANTS)[number];

export const CLAP_VARIANTS = ['clap', 'rim'] as const;
export type ClapVariant = (typeof CLAP_VARIANTS)[number];

export const INSTRUMENT_VOICES = ['grand', 'felt', 'guitar'] as const;
export type InstrumentVoice = (typeof INSTRUMENT_VOICES)[number];

export const SCALE_IDS = ['major', 'minor'] as const;
export type ScaleId = (typeof SCALE_IDS)[number];

export const MAX_BARS = 4;
export const STEPS_PER_BAR = 16;
export const MAX_STEPS = MAX_BARS * STEPS_PER_BAR;

export const StepVelocitySchema = z.union([
  z.literal(0),
  z.literal(1),
  z.literal(2),
  z.literal(3),
]);
export type StepVelocity = z.infer<typeof StepVelocitySchema>;

export const StepRatchetSchema = z.union([
  z.literal(1),
  z.literal(2),
  z.literal(3),
  z.literal(4),
]);
export type StepRatchet = z.infer<typeof StepRatchetSchema>;

export const StepDataSchema = z.object({
  vel: StepVelocitySchema,
  ratchet: StepRatchetSchema,
  noteOffset: z.number().int().min(-12).max(24).optional(),
  slide: z.boolean().optional(),
});
export type StepData = z.infer<typeof StepDataSchema>;

export const TrackConfigSchema = z.object({
  id: z.enum(TRACK_IDS),
  name: z.string(),
  shortLabel: z.string(),
  color: z.string(),
  muted: z.boolean(),
  solo: z.boolean(),
  gain: z.number().min(0).max(1.5),
  pitch: z.number().min(-12).max(12),
  decay: z.number().min(0.2).max(2.0),
  tone: z.number().min(0.2).max(1.0),
  steps: z.array(StepDataSchema).length(MAX_STEPS),
});
export type TrackConfig = z.infer<typeof TrackConfigSchema>;

export const PianoEventSchema = z.object({
  id: z.string(),
  midi: z.number().int().min(24).max(108),
  startStep: z.number().min(0).max(MAX_STEPS),
  durationSteps: z.number().min(0.25).max(MAX_STEPS),
  velocity: z.number().min(0.05).max(1),
});
export type PianoEvent = z.infer<typeof PianoEventSchema>;

export const PatternStateSchema = z.object({
  name: z.string().min(1).max(60),
  bpm: z.number().int().min(60).max(175),
  swing: z.number().min(50).max(68),
  humanizeMs: z.number().min(0).max(14),
  bars: z.union([z.literal(1), z.literal(2), z.literal(4)]),
  rootKey: z.number().int().min(0).max(11),
  scale: z.enum(SCALE_IDS),
  voice: z.enum(INSTRUMENT_VOICES),
  clapVariant: z.enum(CLAP_VARIANTS),
  percVariant: z.enum(PERC_VARIANTS),
  sidechainDuck: z.number().min(0).max(1),
  reverbMix: z.number().min(0).max(0.85),
  delayMix: z.number().min(0).max(0.75),
  drive: z.number().min(0).max(1),
  vinylCrackle: z.number().min(0).max(0.6),
  djFilter: z.number().min(0).max(1),
  masterVolume: z.number().min(0).max(1),
  tracks: z.array(TrackConfigSchema).length(TRACK_IDS.length),
  pianoEvents: z.array(PianoEventSchema),
});
export type PatternState = z.infer<typeof PatternStateSchema>;

export const VELOCITY_GAIN: Record<StepVelocity, number> = {
  0: 0,
  1: 0.36, // ghost note
  2: 0.78, // pocket hit
  3: 1.0,  // accent
};

export interface TrackMeta {
  id: TrackId;
  name: string;
  shortLabel: string;
  color: string;
  defaultGain: number;
  defaultDecay: number;
  defaultTone: number;
  defaultPitch: number;
  shortcut: string;
  hint: string;
}

export const TRACK_META: Record<TrackId, TrackMeta> = {
  kick: {
    id: 'kick',
    name: '808 Kick',
    shortLabel: 'KICK',
    color: '#FF5A26',
    defaultGain: 0.96,
    defaultDecay: 1.0,
    defaultTone: 0.85,
    defaultPitch: 0,
    shortcut: 'Z',
    hint: 'Anchor beat 1 and weave syncopated kicks around the snare.',
  },
  snare: {
    id: 'snare',
    name: 'Snare',
    shortLabel: 'SNR',
    color: '#F5B041',
    defaultGain: 0.88,
    defaultDecay: 0.92,
    defaultTone: 0.8,
    defaultPitch: 0,
    shortcut: 'X',
    hint: 'Steps 5 & 13 give classic hip-hop backbeat; quiet hits add bounce.',
  },
  clap: {
    id: 'clap',
    name: 'Clap / Rim',
    shortLabel: 'CLP',
    color: '#F7C96B',
    defaultGain: 0.76,
    defaultDecay: 1.0,
    defaultTone: 0.85,
    defaultPitch: 0,
    shortcut: 'C',
    hint: 'Stack with snare for wide clap crack or switch to Rim for Lo-Fi.',
  },
  chh: {
    id: 'chh',
    name: 'Closed Hat',
    shortLabel: 'CHH',
    color: '#2ED3B7',
    defaultGain: 0.62,
    defaultDecay: 0.85,
    defaultTone: 0.88,
    defaultPitch: 0,
    shortcut: 'A',
    hint: 'Alternate accents and ghosts; right-click or hold Roll for 3x/4x trap hats.',
  },
  ohh: {
    id: 'ohh',
    name: 'Open Hat',
    shortLabel: 'OHH',
    color: '#5CE6CF',
    defaultGain: 0.56,
    defaultDecay: 1.0,
    defaultTone: 0.9,
    defaultPitch: 0,
    shortcut: 'S',
    hint: 'Choked automatically by Closed Hat just like a real MPC.',
  },
  perc: {
    id: 'perc',
    name: 'Desi Perc',
    shortLabel: 'PERC',
    color: '#E07A5F',
    defaultGain: 0.72,
    defaultDecay: 1.0,
    defaultTone: 0.82,
    defaultPitch: 0,
    shortcut: 'D',
    hint: 'Swap between Tabla, Dholak, Shaker, or Cowbell for instant Desi flavor.',
  },
  chop: {
    id: 'chop',
    name: 'Stab / Chop',
    shortLabel: 'CHOP',
    color: '#8EA2FF',
    defaultGain: 0.6,
    defaultDecay: 0.9,
    defaultTone: 0.78,
    defaultPitch: 0,
    shortcut: 'Q',
    hint: 'Short harmonic vinyl stab tuned to your active key.',
  },
  bass: {
    id: 'bass',
    name: '808 Sub',
    shortLabel: '808',
    color: '#FF7D4D',
    defaultGain: 0.92,
    defaultDecay: 1.15,
    defaultTone: 0.72,
    defaultPitch: 0,
    shortcut: 'W',
    hint: 'Follows your scale root. Use Glide for Drill/Trap pitch slides.',
  },
};

export function createEmptySteps(): StepData[] {
  return Array.from({ length: MAX_STEPS }, () => ({
    vel: 0 as StepVelocity,
    ratchet: 1 as StepRatchet,
    noteOffset: 0,
    slide: false,
  }));
}

export function createEmptyTracks(): TrackConfig[] {
  return TRACK_IDS.map((id) => {
    const meta = TRACK_META[id];
    return {
      id,
      name: meta.name,
      shortLabel: meta.shortLabel,
      color: meta.color,
      muted: false,
      solo: false,
      gain: meta.defaultGain,
      pitch: meta.defaultPitch,
      decay: meta.defaultDecay,
      tone: meta.defaultTone,
      steps: createEmptySteps(),
    };
  });
}

/** Duration in seconds of one 16th-note step at the given BPM. */
export function getStepDurationSec(bpm: number): number {
  const safeBpm = Math.max(40, Math.min(240, bpm));
  return 60 / safeBpm / 4;
}

/**
 * Returns the swing timing delay (in seconds) applied to a given 16th-note step.
 * Even-numbered 1-based steps (0-based odd indices: 1, 3, 5, ...) are pushed late
 * based on standard MPC swing percentage (50% = straight, 66.7% = triplet swing).
 */
export function getSwingOffsetSec(
  stepIndex: number,
  bpm: number,
  swingPct: number
): number {
  if (stepIndex % 2 === 0) return 0;
  const clamped = Math.max(50, Math.min(68, swingPct));
  const stepSec = getStepDurationSec(bpm);
  // At 50%, offset is 0. At 66.67%, odd step moves forward by 1/3 of a beat (2/3 of a step).
  const ratio = (clamped - 50) / 50; // 0 .. 0.36
  return stepSec * ratio * 1.0;
}

/** Returns deterministic tiny pseudo-random jitter in seconds for humanize mode. */
export function getHumanizeOffsetSec(
  stepIndex: number,
  trackIndex: number,
  humanizeMs: number
): number {
  if (humanizeMs <= 0) return 0;
  const seed = Math.sin((stepIndex + 1) * 12.9898 + (trackIndex + 1) * 78.233) * 43758.5453;
  const normalized = (seed - Math.floor(seed)) * 2 - 1; // -1 .. 1
  // Never nudge kick off the grid as aggressively as hats/perc.
  const scale = trackIndex === 0 ? 0.35 : 1.0;
  return (normalized * humanizeMs * scale) / 1000;
}

/**
 * Returns true if the given track should be audible considering solo/mute state.
 */
export function isTrackAudible(tracks: readonly TrackConfig[], trackId: TrackId): boolean {
  const anySolo = tracks.some((t) => t.solo);
  const target = tracks.find((t) => t.id === trackId);
  if (!target) return false;
  if (anySolo) return target.solo;
  return !target.muted;
}

/** Crisp ON/OFF default toggle for intuitive drum programming (0 <-> 2). */
export function toggleStepVelocity(current: StepVelocity): StepVelocity {
  return current > 0 ? 0 : 2;
}

/** Cycles step velocity smoothly for Studio fine-tuning: 0 -> 2 -> 3 -> 1 -> 0 */
export function nextStepVelocity(current: StepVelocity): StepVelocity {
  if (current === 0) return 2;
  if (current === 2) return 3;
  if (current === 3) return 1;
  return 0;
}

export const MAX_HISTORY = 20;

export interface HistoryStack<T> {
  past: T[];
  future: T[];
}

export function createHistoryStack<T>(): HistoryStack<T> {
  return { past: [], future: [] };
}

export function pushHistory<T>(
  stack: HistoryStack<T>,
  snapshot: T,
  max = MAX_HISTORY
): HistoryStack<T> {
  const past = [...stack.past, snapshot];
  return {
    past: past.length > max ? past.slice(past.length - max) : past,
    future: [],
  };
}

export function popUndo<T>(
  stack: HistoryStack<T>,
  current: T
): { next: T | null; stack: HistoryStack<T> } {
  if (stack.past.length === 0) return { next: null, stack };
  const prev = stack.past[stack.past.length - 1]!;
  return {
    next: prev,
    stack: {
      past: stack.past.slice(0, -1),
      future: [current, ...stack.future].slice(0, MAX_HISTORY),
    },
  };
}

export function popRedo<T>(
  stack: HistoryStack<T>,
  current: T
): { next: T | null; stack: HistoryStack<T> } {
  if (stack.future.length === 0) return { next: null, stack };
  const restored = stack.future[0]!;
  return {
    next: restored,
    stack: {
      past: [...stack.past, current].slice(-MAX_HISTORY),
      future: stack.future.slice(1),
    },
  };
}

/** Clamps a MIDI note to safe bass range (C1..C3) based on root key and semitone offset. */
export function getBassMidi(rootKey: number, noteOffset = 0): number {
  const base = 36 + (rootKey % 12); // C2..B2
  return Math.max(28, Math.min(55, base + noteOffset));
}

/** Mutates active hi-hat/perc/kick groove subtly while preserving backbeat pocket. */
export function mutatePattern(pattern: PatternState): PatternState {
  const totalSteps = pattern.bars * STEPS_PER_BAR;
  const nextTracks = pattern.tracks.map((track) => {
    const nextSteps = track.steps.map((s) => ({ ...s }));
    if (track.id === 'snare' || track.id === 'clap') {
      // Keep beats 2 & 4 (steps 4 & 12 inside each bar) sacred; add occasional ghost snare!
      for (let i = 0; i < totalSteps; i++) {
        const local = i % 16;
        if (local === 4 || local === 12) continue;
        if (track.id === 'snare' && (local === 7 || local === 9 || local === 15)) {
          if (Math.random() < 0.22) {
            nextSteps[i] = {
              vel: nextSteps[i]?.vel ? 0 : 1,
              ratchet: 1,
              noteOffset: 0,
            };
          }
        }
      }
    } else if (track.id === 'chh') {
      for (let i = 0; i < totalSteps; i++) {
        const current = nextSteps[i];
        if (!current) continue;
        if (current.vel > 0 && Math.random() < 0.16) {
          current.ratchet = Math.random() < 0.45 ? 2 : Math.random() < 0.5 ? 3 : 1;
        } else if (current.vel === 0 && i % 2 === 1 && Math.random() < 0.18) {
          current.vel = 1;
          current.ratchet = 1;
        }
      }
    } else if (track.id === 'perc') {
      for (let i = 0; i < totalSteps; i++) {
        const local = i % 16;
        if (local === 0 || local === 4 || local === 12) continue;
        if (Math.random() < 0.14) {
          const cur = nextSteps[i];
          if (cur) {
            cur.vel = cur.vel > 0 ? 0 : (Math.random() < 0.5 ? 1 : 2);
          }
        }
      }
    } else if (track.id === 'kick') {
      for (let i = 0; i < totalSteps; i++) {
        const local = i % 16;
        if (local === 0 || local === 4 || local === 12) continue;
        if (Math.random() < 0.1) {
          const cur = nextSteps[i];
          if (cur) {
            cur.vel = cur.vel > 0 ? 0 : 2;
          }
        }
      }
    }
    return { ...track, steps: nextSteps };
  });

  return { ...pattern, tracks: nextTracks };
}
