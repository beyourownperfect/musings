import { BeatSchema, PATTERN_STEPS, type Beat, type Chord, type Lane, type Mode, type Note } from './beat.ts';
import type { BassId, InstrumentId, KitId } from './sounds.ts';

/** The three drums a beginner places by hand. Pads are the eight half-beats of a bar. */
export const PAD_LANES = ['kick', 'snare', 'hat'] as const satisfies readonly Lane[];
export type PadLane = (typeof PAD_LANES)[number];

interface Feel {
  name: string;
  say: string;
  bpm: number;
  swing: number;
  kit: KitId;
  chordInstrument: InstrumentId;
  chordRhythm: Array<[number, number]>;
  strum: number;
  bass: BassId;
  bassGain: number;
  room: number;
  echo: number;
  push: Partial<Record<Lane, number>>;
  /** The pads the lesson asks for. */
  goal: Record<PadLane, number[]>;
}

export const FEELS: readonly Feel[] = [
  {
    name: 'Boom bap',
    say: 'Classic 90s head-nod',
    bpm: 90,
    swing: 58,
    kit: 'dusty',
    chordInstrument: 'piano',
    chordRhythm: [[0, 5], [7, 2], [10, 4]],
    strum: 0.009,
    bass: 'upright',
    bassGain: 1.5,
    room: 0.12,
    echo: 0,
    push: { snare: 0.009, hat: -0.004 },
    goal: { kick: [0, 3, 5], snare: [2, 6], hat: [0, 1, 2, 3, 4, 5, 6, 7] },
  },
  {
    name: 'West coast',
    say: 'Funk bass and big claps',
    bpm: 94,
    swing: 55,
    kit: 'west',
    chordInstrument: 'ep',
    chordRhythm: [[0, 6], [10, 2], [14, 2]],
    strum: 0.009,
    bass: 'moog',
    bassGain: 2,
    room: 0.16,
    echo: 0.1,
    push: { snare: 0.004 },
    goal: { kick: [0, 5], snare: [2, 6], hat: [0, 1, 2, 3, 4, 5, 6, 7] },
  },
  {
    name: 'Acoustic lofi',
    say: 'Soft guitar, soft drums',
    bpm: 82,
    swing: 60,
    kit: 'soft',
    chordInstrument: 'acoustic',
    chordRhythm: [[0, 9], [10, 5]],
    strum: 0.022,
    bass: 'ebass',
    bassGain: 1.3,
    room: 0.25,
    echo: 0.08,
    push: { snare: 0.014, hat: 0.004 },
    goal: { kick: [0, 4], snare: [2, 6], hat: [0, 2, 4, 6] },
  },
];

export const PAD_IDEAS: Record<PadLane, ReadonlyArray<{ say: string; pads: number[] }>> = {
  kick: [
    { say: 'A little push before the second half', pads: [0, 3, 4] },
    { say: 'Double knock at the start', pads: [0, 1, 5] },
    { say: 'Lots of space, great for rapping', pads: [0] },
  ],
  snare: [
    { say: 'An extra bap to restart the loop', pads: [2, 6, 7] },
    { say: 'Only one bap, very laid back', pads: [4] },
  ],
  hat: [
    { say: 'Only on the counts, more air', pads: [0, 2, 4, 6] },
    { say: 'Only between the counts, more bounce', pads: [1, 3, 5, 7] },
  ],
};

interface Mood {
  name: string;
  say: string;
  root: number;
  mode: Mode;
  chords: Chord[];
}

export const MOODS: readonly Mood[] = [
  {
    name: 'Happy',
    say: 'Easy to sing over',
    root: 7,
    mode: 'major',
    chords: [
      { root: 7, kind: '', notes: [55, 59, 62], bass: 43 },
      { root: 2, kind: '', notes: [57, 62, 66], bass: 38 },
      { root: 4, kind: 'm', notes: [55, 59, 64], bass: 40 },
      { root: 0, kind: 'add9', notes: [55, 60, 62, 64], bass: 36 },
    ],
  },
  {
    name: 'Moody',
    say: 'Serious, a bit tough',
    root: 2,
    mode: 'minor',
    chords: [
      { root: 2, kind: 'm', notes: [57, 62, 65], bass: 38 },
      { root: 0, kind: '', notes: [55, 60, 64], bass: 36 },
      { root: 10, kind: '', notes: [58, 62, 65], bass: 34 },
      { root: 9, kind: '', notes: [57, 61, 64], bass: 45 },
    ],
  },
  {
    name: 'Night drive',
    say: 'Dreamy and calm',
    root: 4,
    mode: 'minor',
    chords: [
      { root: 0, kind: 'maj7', notes: [55, 59, 60, 64], bass: 36 },
      { root: 11, kind: 'm7', notes: [57, 59, 62, 66], bass: 35 },
      { root: 4, kind: 'm7', notes: [55, 59, 62, 64], bass: 40 },
      { root: 7, kind: 'maj7', notes: [54, 59, 62, 67], bass: 43 },
    ],
  },
  {
    name: 'Soulful',
    say: 'Like an old record',
    root: 0,
    mode: 'minor',
    chords: [
      { root: 0, kind: 'm9', notes: [58, 62, 63, 67], bass: 36 },
      { root: 5, kind: 'm9', notes: [56, 60, 63, 67], bass: 41 },
      { root: 10, kind: '7', notes: [56, 58, 62, 65], bass: 46 },
      { root: 3, kind: 'maj7', notes: [58, 62, 63, 67], bass: 39 },
    ],
  },
];

export const BASS_MOVES: ReadonlyArray<{ name: string; say: string; pattern: Beat['bassPattern'] }> = [
  { name: 'Hold', say: 'One long note per bar', pattern: [[0, 0, 12]] },
  { name: 'Bounce', say: 'Follows the boom', pattern: [[0, 0, 4], [6, 0, 3], [10, 0, 4]] },
  { name: 'Walk', say: 'Climbs up and comes home', pattern: [[0, 0, 3], [4, 7, 3], [8, 12, 3], [12, 7, 3]] },
];

export const TUNE_VOICES: ReadonlyArray<{ instrument: InstrumentId | null; name: string; say: string }> = [
  { instrument: 'sitar', name: 'Sitar', say: 'Instant old Bombay' },
  { instrument: 'flute', name: 'Flute', say: 'Light and airy' },
  { instrument: 'sax', name: 'Saxophone', say: 'Late night and smooth' },
  { instrument: 'harmonium', name: 'Harmonium', say: 'Desi and warm' },
  { instrument: null, name: 'No tune', say: 'Leave room for a busy verse' },
];

/** Tunes as [bar, step, which note of the bar's chord, length], so they fit any chords. */
export const PHRASES: ReadonlyArray<{ name: string; notes: ReadonlyArray<readonly [number, number, number, number]> }> = [
  { name: 'Call and answer', notes: [[1, 8, 3, 3], [1, 12, 2, 4], [3, 4, 3, 2], [3, 6, 2, 2], [3, 8, 1, 7]] },
  { name: 'Long, slow notes', notes: [[0, 4, 3, 10], [2, 4, 2, 10]] },
  { name: 'Quick and playful', notes: [[1, 4, 2, 1], [1, 6, 3, 2], [1, 10, 2, 1], [1, 12, 1, 3], [3, 4, 2, 1], [3, 6, 3, 2], [3, 10, 1, 5]] },
];

export type StageId = 'feel' | PadLane | 'chords' | 'bass' | 'tune' | 'finish';

interface Stage {
  id: StageId;
  tab: string;
  title: string;
  text: string;
  tip: string;
}

export const STAGES: readonly Stage[] = [
  {
    id: 'feel',
    tab: 'Feel',
    title: 'What should it feel like?',
    text: 'Each one comes with its own drums and instruments. You can change them later.',
    tip: 'All three sit between 75 and 100 BPM. That leaves you time to think of the next line.',
  },
  {
    id: 'kick',
    tab: 'Boom',
    title: 'Start with the boom',
    text: 'This is the kick drum. It is where your head goes down. Tap the ringed pads.',
    tip: 'The first boom always goes on 1. Everyone in the room needs to know where the bar starts.',
  },
  {
    id: 'snare',
    tab: 'Bap',
    title: 'Now the bap',
    text: 'This is the snare. It lands on 2 and 4, where people clap. Tap the ringed pads.',
    tip: 'Say "boom, bap, boom, bap" out loud while it plays. If you can say it, the beat works.',
  },
  {
    id: 'hat',
    tab: 'Tick',
    title: 'Add the tick',
    text: 'This is the hi-hat. It keeps time so the rapper never gets lost.',
    tip: 'If it feels crowded, take ticks away. Empty space is where the rapper goes.',
  },
  {
    id: 'chords',
    tab: 'Keys',
    title: 'Give it a mood',
    text: 'Four chords, one for each bar, then round again. The key is written on each one.',
    tip: 'Hum over it before you decide. If a tune comes to you, that is the right mood.',
  },
  {
    id: 'bass',
    tab: 'Bass',
    title: 'Put a bass under it',
    text: 'The bass follows the chords. Pick how much it moves.',
    tip: 'Rapping a lot of words? Choose Hold. A busy bass fights with a busy verse.',
  },
  {
    id: 'tune',
    tab: 'Tune',
    title: 'Add a tune on top',
    text: 'One instrument, a few notes. Press Another idea for a different tune.',
    tip: 'A good tune leaves gaps. The rapper answers in those gaps.',
  },
  {
    id: 'finish',
    tab: 'Finish',
    title: 'Make it yours',
    text: 'Name it and save it.',
    tip: 'Old hip hop drums land a tiny bit late. Around 58 to 62 gets that feel. Want more control? Open it in the studio.',
  },
];

/** What a beginner has chosen so far. null means not chosen yet. */
export interface Draft {
  stage: number;
  feel: number;
  bpm: number;
  swing: number;
  pads: Record<PadLane, number[]>;
  /** The idea shown by "Another idea"; null while following the lesson. */
  idea: Record<PadLane, number | null>;
  mood: number | null;
  bassMove: number | null;
  voice: number | null;
  phrase: number;
  vinyl: boolean;
  name: string;
}

export function newDraft(name: string): Draft {
  const { bpm, swing } = FEELS[0]!;
  return {
    stage: 0,
    feel: 0,
    bpm,
    swing,
    pads: { kick: [], snare: [], hat: [] },
    idea: { kick: null, snare: null, hat: null },
    mood: null,
    bassMove: null,
    voice: null,
    phrase: 0,
    vinyl: true,
    name,
  };
}

export const isPadStage = (id: StageId): id is PadLane => (PAD_LANES as readonly string[]).includes(id);

/** The pads to ring on screen: the lesson's own, or those of the idea being shown. */
export function targetPads(draft: Draft, lane: PadLane): number[] {
  const idea = draft.idea[lane];
  return idea === null ? FEELS[draft.feel]!.goal[lane] : PAD_IDEAS[lane][idea]!.pads;
}

export function isStageDone(draft: Draft): boolean {
  const { id } = STAGES[draft.stage]!;
  if (isPadStage(id)) {
    const placed = draft.pads[id];
    return placed.length > 0 && targetPads(draft, id).every((pad) => placed.includes(pad));
  }
  if (id === 'chords') return draft.mood !== null;
  if (id === 'bass') return draft.bassMove !== null;
  if (id === 'tune') return draft.voice !== null;
  return true;
}

function lanePattern(pads: number[], onCount: number, offCount: number): string {
  let pattern = '';
  for (let i = 0; i < PATTERN_STEPS; i++) {
    const half = (i % 16) / 2;
    pattern += pads.includes(half) ? (half % 2 === 0 ? onCount : offCount) : 0;
  }
  return pattern;
}

/** Fits a phrase to four chords and plays it twice, in the two halves of eight bars. */
export function tuneFor(chords: readonly Chord[], phrase: number): Note[] {
  return [0, 4].flatMap((offset) =>
    PHRASES[phrase]!.notes.map(([bar, step, degree, length]): Note => {
      const notes = [...chords[bar]!.notes].sort((a, b) => a - b);
      const midi = notes[Math.min(degree, notes.length - 1)]!;
      return [bar + offset, step, midi < 64 ? midi + 12 : midi, length];
    })
  );
}

export function beatFromDraft(draft: Draft, id = 'draft'): Beat {
  const feel = FEELS[draft.feel]!;
  const mood = draft.mood === null ? null : MOODS[draft.mood]!;
  const voice = draft.voice === null ? null : TUNE_VOICES[draft.voice]!.instrument;
  return BeatSchema.parse({
    id,
    name: draft.name.trim() || 'Untitled beat',
    style: feel.name,
    mood: 'Made by you',
    bpm: draft.bpm,
    swing: draft.swing,
    root: mood?.root ?? 0,
    mode: mood?.mode ?? 'major',
    kit: feel.kit,
    drums: {
      kick: lanePattern(draft.pads.kick, 3, 2),
      snare: lanePattern(draft.pads.snare, 3, 2),
      hat: lanePattern(draft.pads.hat, 2, 2),
      openHat: '',
      clap: '',
      percHigh: '',
      percLow: '',
    },
    push: feel.push,
    chords: mood?.chords ?? null,
    chordRhythm: feel.chordRhythm,
    chordInstrument: feel.chordInstrument,
    strum: feel.strum,
    bass: feel.bass,
    bassGain: feel.bassGain,
    bassPattern: draft.bassMove === null ? [] : BASS_MOVES[draft.bassMove]!.pattern,
    leadInstrument: voice ?? 'flute',
    lead: mood && voice ? tuneFor(mood.chords, draft.phrase) : [],
    room: feel.room,
    echo: feel.echo,
    vinyl: draft.vinyl ? 0.8 : 0,
  });
}
