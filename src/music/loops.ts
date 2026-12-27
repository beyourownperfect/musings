export const LOOP_IDS = [
  'influence',
  'shizznit',
  'nightcity',
  'heavyweights',
  'enough',
  'homies',
  'bookstore',
  'cityline',
  'footsteps',
] as const;
export type LoopId = (typeof LOOP_IDS)[number];

export interface Loop {
  title: string;
  /** The page the recording came from, for the credits. */
  page: string;
  /** The exact speed of the recording. */
  bpm: number;
  bars: number;
}

/** Every file has this much extra sound before and after the loop, so its cuts can cross-fade. */
export const LOOP_LEAD_SECONDS = 0.1;

export const LOOP_ARTIST = 'JMHBM (Beat Mekanik)';

const page = (slug: string): string => `https://freemusicarchive.org/music/beat-mekanik/single/${slug}/`;

/** Finished recordings by JMHBM, CC BY 4.0, each cut to a loop. The drums, bass and melody are in one file. */
export const LOOPS: Record<LoopId, Loop> = {
  influence: { title: 'Influence', page: page('influence'), bpm: 90, bars: 32 },
  shizznit: { title: 'This That Shizznit', page: page('this-that-shizznit'), bpm: 86.96, bars: 32 },
  nightcity: { title: 'Night City', page: page('night-city'), bpm: 90, bars: 32 },
  heavyweights: { title: 'Heavyweights', page: page('heavyweights'), bpm: 91, bars: 32 },
  enough: { title: 'Enough Said', page: page('enough-said'), bpm: 90, bars: 16 },
  homies: { title: 'Homies', page: page('homies-1'), bpm: 85, bars: 16 },
  bookstore: { title: 'Bookstore', page: page('bookstore'), bpm: 80, bars: 16 },
  cityline: { title: 'City Line', page: page('city-line'), bpm: 88, bars: 16 },
  footsteps: { title: 'Footsteps', page: page('footsteps'), bpm: 80, bars: 16 },
};

interface Playing {
  loop: LoopId | null;
  bpm: number;
  shift: number;
}

/**
 * How far a beat sounds from its written key, in semitones.
 * A loop is sped up like a record, so its pitch moves with its speed.
 */
export const pitchOf = ({ loop, bpm, shift }: Playing): number =>
  loop ? 12 * Math.log2(bpm / LOOPS[loop].bpm) : shift;

/** The same, to the nearest key on a piano. */
export const keyShiftOf = (beat: Playing): number => Math.round(pitchOf(beat));

/** Slowest and fastest speed. A loop only goes as far as it still sounds natural. */
export function speedRange(beat: Pick<Playing, 'loop'>): [min: number, max: number] {
  if (!beat.loop) return [60, 100];
  const { bpm } = LOOPS[beat.loop];
  return [Math.ceil(bpm * 0.88), Math.min(100, Math.floor(bpm * 1.12))];
}
