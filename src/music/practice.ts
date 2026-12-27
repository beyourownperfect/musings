import type { Beat } from './beat.ts';
import { chordsInKey, PROGRESSIONS } from './theory.ts';

export interface PracticeKey {
  root: number;
  minor: boolean;
  /** Which chord order the band plays. */
  progression: number;
}

/** Stands in for the drums of a loop, which cannot be split from its melody. */
const PLAIN_DRUMS: Beat['drums'] = {
  kick: '30000000003000003000000200300000',
  snare: '00003000000030000000300000003000',
  hat: '20102010201020102010201020102010',
  openHat: '',
  clap: '',
  percHigh: '',
  percLow: '',
};

/** Keeps a beat's drums and gives it a simple guitar and bass in the key you want to practise. */
export function practiceBeat(beat: Beat, { root, minor, progression }: PracticeKey): Beat {
  const mode = minor ? 'minor' : 'major';
  const orders = PROGRESSIONS[mode];
  const order = orders[progression % orders.length]!;
  const chords = chordsInKey(root, minor);
  return {
    ...beat,
    drums: beat.loop ? PLAIN_DRUMS : beat.drums,
    loop: null,
    record: null,
    bassLine: [],
    lead: [],
    shift: 0,
    root,
    mode,
    chords: order.map((i) => chords[i]!),
    bassPattern: [[0, 0, 4], [6, 0, 3], [10, 0, 4]],
    chordRhythm: [[0, 7], [8, 6]],
    chordInstrument: 'acoustic',
    strum: 0.02,
    volume: { ...beat.volume, chords: 0.8 },
  };
}
