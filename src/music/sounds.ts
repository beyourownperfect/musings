export const INSTRUMENT_IDS = [
  'piano',
  'acoustic',
  'ep',
  'sitar',
  'flute',
  'sax',
  'harmonium',
  'strings',
] as const;
export type InstrumentId = (typeof INSTRUMENT_IDS)[number];

export interface Instrument {
  name: string;
  /** Midi notes that were recorded. Others are pitched from the nearest one. */
  recorded: readonly number[];
  gain: number;
  attack?: number;
  /** Seconds for the sound to die away once the key is let go. */
  release: number;
  /** Quiet notes use a second set of recordings. */
  hasSoftLayer?: boolean;
}

const every = (from: number, to: number, by: number): number[] =>
  Array.from({ length: Math.floor((to - from) / by) + 1 }, (_, i) => from + i * by);

export const INSTRUMENTS: Record<InstrumentId, Instrument> = {
  piano: { name: 'Piano', recorded: every(36, 84, 3), gain: 1, release: 0.13, hasSoftLayer: true },
  acoustic: { name: 'Acoustic guitar', recorded: every(40, 73, 3), gain: 1, release: 0.3 },
  ep: { name: 'Electric piano', recorded: every(48, 83, 5), gain: 0.85, release: 0.13 },
  sitar: { name: 'Sitar', recorded: every(48, 83, 5), gain: 0.75, release: 0.3 },
  flute: { name: 'Flute', recorded: [60, 64, 69, 72, 76, 81], gain: 0.65, attack: 0.03, release: 0.13 },
  sax: { name: 'Saxophone', recorded: every(52, 76, 4), gain: 0.6, attack: 0.015, release: 0.13 },
  harmonium: { name: 'Harmonium', recorded: [48, 52, 55, 58, 61, 64, 67, 70, 73], gain: 0.5, attack: 0.04, release: 0.13 },
  strings: { name: 'Strings', recorded: every(48, 83, 5), gain: 0.6, attack: 0.08, release: 0.13 },
};

export const BASS_IDS = ['round', 'sub', 'moog', 'upright', 'ebass'] as const;
export type BassId = (typeof BASS_IDS)[number];

/** `gain` is a sensible level when the player swaps basses in the studio. */
export const BASSES: Record<BassId, { name: string; gain: number; recorded?: readonly number[] }> = {
  round: { name: 'Round synth', gain: 1 },
  sub: { name: 'Deep 808', gain: 1 },
  moog: { name: 'Funk synth', gain: 2 },
  upright: { name: 'Upright bass', gain: 1.6, recorded: [31, 34, 38, 42, 45] },
  ebass: { name: 'Electric bass', gain: 1.3, recorded: [28, 31, 34, 37, 40, 43] },
};

export const KIT_IDS = ['dusty', 'hard', 'west', 'gully', 'soft', 'cinema'] as const;
export type KitId = (typeof KIT_IDS)[number];

/** [sample, gain, playback rate]. The sample "h" picks one of three hat recordings. */
type DrumSound = readonly [sample: string, gain: number, rate: number];

interface Kit {
  name: string;
  kick: DrumSound;
  snare: DrumSound;
  hat: DrumSound;
  openHat: DrumSound;
  clap: DrumSound;
  percHigh: DrumSound;
  percLow: DrumSound;
}

export const KITS: Record<KitId, Kit> = {
  dusty: {
    name: 'Dusty record',
    kick: ['k1', 1.15, 1],
    snare: ['s1', 0.85, 1],
    hat: ['h', 0.42, 1],
    openHat: ['o1', 0.32, 1],
    clap: ['tb', 0.3, 1],
    percHigh: ['sh', 0.3, 1],
    percLow: ['g1', 0.4, 1],
  },
  hard: {
    name: 'Hard and dry',
    kick: ['k2', 1.1, 1],
    snare: ['s2', 0.9, 1],
    hat: ['h', 0.4, 1.08],
    openHat: ['o1', 0.36, 1.05],
    clap: ['cl', 0.5, 1],
    percHigh: ['sh', 0.3, 1.1],
    percLow: ['g1', 0.45, 1.1],
  },
  west: {
    name: 'West coast',
    kick: ['k2', 1, 0.94],
    snare: ['s3', 0.8, 1],
    hat: ['h', 0.36, 1.15],
    openHat: ['o1', 0.34, 1.1],
    clap: ['sh', 0.3, 1],
    percHigh: ['tb', 0.3, 1.05],
    percLow: ['g1', 0.4, 1.1],
  },
  gully: {
    name: 'Dhol and tasha',
    kick: ['k3', 1.05, 1.05],
    snare: ['s2', 0.8, 1.04],
    hat: ['sh', 0.28, 1],
    openHat: ['o1', 0.3, 1],
    clap: ['dh', 0.45, 1],
    percHigh: ['ta', 0.36, 1],
    percLow: ['dl', 0.52, 1],
  },
  soft: {
    name: 'Soft and close',
    kick: ['k4', 1.15, 1],
    snare: ['s4', 0.75, 1],
    hat: ['h', 0.26, 0.9],
    openHat: ['rd', 0.2, 1],
    clap: ['tb', 0.22, 1],
    percHigh: ['sh', 0.26, 0.95],
    percLow: ['g1', 0.32, 0.95],
  },
  cinema: {
    name: 'Big and wide',
    kick: ['k3', 0.95, 0.95],
    snare: ['s3', 0.85, 0.94],
    hat: ['h', 0.3, 1.1],
    openHat: ['rd', 0.26, 1],
    clap: ['sh', 0.26, 1],
    percHigh: ['ta', 0.42, 1.1],
    percLow: ['tk', 0.5, 1],
  },
};
