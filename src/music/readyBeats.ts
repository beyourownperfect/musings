import { BeatSchema, type Beat, type BeatInput, type Chord } from './beat.ts';
import { LOOPS, type LoopId } from './loops.ts';
import { voiceChord } from './theory.ts';

type LoopBeat = Pick<BeatInput, 'style' | 'mood' | 'root' | 'mode' | 'kit'> & {
  /** One chord for each of four bars, heard from the recording. */
  chords: [Chord, Chord, Chord, Chord];
};

const NO_DRUMS = { kick: '', snare: '', hat: '', openHat: '', clap: '', percHigh: '', percLow: '' };

/** A beat whose drums, bass and melody are one finished recording. */
const loopBeat = (loop: LoopId, beat: LoopBeat): BeatInput => ({
  ...beat,
  id: `jmhbm-${loop}`,
  name: LOOPS[loop].title,
  bpm: Math.round(LOOPS[loop].bpm),
  swing: 50,
  drums: NO_DRUMS,
  fill: false,
  loop,
  recordGain: LOOP_GAIN,
  bass: 'round',
  trim: 1,
});

/** Brings the recordings to the loudness of the other beats. */
const LOOP_GAIN = 1.5;

const beats: BeatInput[] = [
  {
    id: 'westside',
    name: 'Bandra Westside',
    style: 'West coast bounce',
    mood: 'Whistling synth, funk bass, a sitar that answers',
    bpm: 94,
    swing: 55,
    root: 4,
    mode: 'dorian',
    kit: 'west',
    drums: {
      kick: '30000002003000003002000200200000',
      snare: '00003000000030000000300000003000',
      hat: '20112010201120102011201020112010',
      openHat: '00000000000000200000000000000000',
      clap: '',
      percHigh: '00102010001020100010201000102010',
      percLow: '00000000000000010000000000000001',
    },
    push: { snare: 0.004, hat: 0, percHigh: -0.004 },
    record: 'westside',
    recordGain: 0.75,
    chords: [
      { root: 4, kind: 'm9', notes: [55, 59, 62, 66], bass: 40 },
      { root: 9, kind: '13', notes: [55, 59, 61, 66], bass: 45 },
      { root: 4, kind: 'm9', notes: [55, 59, 62, 66], bass: 40 },
      { root: 9, kind: '13', notes: [55, 59, 61, 66], bass: 45 },
    ],
    bass: 'moog',
    bassGain: 2.3,
    bassLine: [
      { bar: 0, step: 0, midi: 40, length: 3 },
      { bar: 0, step: 3, midi: 52, length: 1 },
      { bar: 0, step: 6, midi: 50, length: 1 },
      { bar: 0, step: 7, midi: 52, length: 2 },
      { bar: 0, step: 10, midi: 47, length: 2 },
      { bar: 0, step: 13, midi: 50, length: 1 },
      { bar: 0, step: 14, midi: 52, length: 2, slideFrom: 50 },
      { bar: 1, step: 0, midi: 45, length: 4 },
      { bar: 1, step: 5, midi: 45, length: 1 },
      { bar: 1, step: 7, midi: 57, length: 1 },
      { bar: 1, step: 8, midi: 55, length: 2 },
      { bar: 1, step: 11, midi: 52, length: 1 },
      { bar: 1, step: 12, midi: 49, length: 2 },
      { bar: 1, step: 14, midi: 47, length: 2, slideFrom: 49 },
      { bar: 2, step: 0, midi: 40, length: 3 },
      { bar: 2, step: 3, midi: 52, length: 1 },
      { bar: 2, step: 6, midi: 50, length: 1 },
      { bar: 2, step: 7, midi: 52, length: 2 },
      { bar: 2, step: 10, midi: 47, length: 2 },
      { bar: 2, step: 13, midi: 43, length: 1 },
      { bar: 2, step: 14, midi: 44, length: 2 },
      { bar: 3, step: 0, midi: 45, length: 5 },
      { bar: 3, step: 7, midi: 45, length: 1 },
      { bar: 3, step: 8, midi: 43, length: 2 },
      { bar: 3, step: 10, midi: 42, length: 2 },
      { bar: 3, step: 12, midi: 47, length: 4, slideFrom: 42 },
    ],
    trim: 0.9,
  },
  loopBeat('influence', {
    style: 'West Coast',
    mood: 'Dark, early 2000s Los Angeles bounce, by JMHBM',
    root: 9,
    mode: 'minor',
    kit: 'west',
    chords: [voiceChord(9, 'm7'), voiceChord(9, 'm7'), voiceChord(9, 'm7'), voiceChord(9, 'm7')],
  }),
  loopBeat('shizznit', {
    style: 'West Coast',
    mood: 'Laid back Westside throwback, by JMHBM',
    root: 9,
    mode: 'minor',
    kit: 'west',
    chords: [voiceChord(7, ''), voiceChord(5, 'maj7'), voiceChord(9, 'm'), voiceChord(9, 'm')],
  }),
  loopBeat('nightcity', {
    style: 'Boom bap',
    mood: '90s boom bap for a night drive, by JMHBM',
    root: 10,
    mode: 'minor',
    kit: 'dusty',
    chords: [voiceChord(3, 'm'), voiceChord(3, 'm'), voiceChord(10, 'm'), voiceChord(10, 'm')],
  }),
  loopBeat('heavyweights', {
    style: 'Boom bap',
    mood: 'Old school and heavy, by JMHBM',
    root: 11,
    mode: 'minor',
    kit: 'dusty',
    chords: [voiceChord(11, 'm'), voiceChord(11, 'm'), voiceChord(4, ''), voiceChord(11, 'm')],
  }),
  loopBeat('enough', {
    style: 'Boom bap',
    mood: 'Throwback with a lot of space for your voice, by JMHBM',
    root: 0,
    mode: 'minor',
    kit: 'dusty',
    chords: [voiceChord(0, 'm7'), voiceChord(0, 'm7'), voiceChord(0, 'm7'), voiceChord(7, 'm')],
  }),
  loopBeat('homies', {
    style: 'Raw lofi',
    mood: 'Dark and raw, straight from the block, by JMHBM',
    root: 10,
    mode: 'minor',
    kit: 'dusty',
    chords: [voiceChord(10, 'm'), voiceChord(10, 'm'), voiceChord(10, 'm'), voiceChord(10, 'm')],
  }),
  loopBeat('cityline', {
    style: 'Jazzy lofi',
    mood: 'Jazz chords over dusty drums, by JMHBM',
    root: 1,
    mode: 'minor',
    kit: 'soft',
    chords: [voiceChord(9, 'maj7'), voiceChord(8, ''), voiceChord(1, ''), voiceChord(1, '')],
  }),
  loopBeat('bookstore', {
    style: 'Lofi',
    mood: 'Warm and slow, by JMHBM',
    root: 0,
    mode: 'minor',
    kit: 'soft',
    chords: [voiceChord(7, 'm7'), voiceChord(0, 'm7'), voiceChord(8, ''), voiceChord(0, 'm7')],
  }),
  loopBeat('footsteps', {
    style: 'Lofi',
    mood: 'Mellow and late at night, by JMHBM',
    root: 8,
    mode: 'major',
    kit: 'soft',
    chords: [voiceChord(8, 'maj7'), voiceChord(1, 'maj9'), voiceChord(8, 'maj7'), voiceChord(1, 'maj9')],
  }),
];

/** The beats that come with the app. To drop one, delete its entry above. */
export const READY_BEATS: Beat[] = beats.map((beat) => BeatSchema.parse(beat));
