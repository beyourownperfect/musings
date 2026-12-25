import {
  createEmptyTracks,
  type PatternState,
  type PianoEvent,
  type StepRatchet,
  type StepVelocity,
  type TrackId,
} from './beat.ts';

export interface CoachGuideStep {
  id: string;
  title: string;
  explanation: string;
  track: TrackId;
  steps: number[]; // 0-indexed within bar 0..15 (highlighted on current bar too)
  suggestedVel: StepVelocity;
}

export interface BeatPreset {
  id: string;
  name: string;
  genre: string;
  mood: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Pro';
  pattern: PatternState;
  coachSummary: string;
  coachSteps: CoachGuideStep[];
}

type StepSpec = Array<
  | number
  | {
      s: number;
      v?: StepVelocity;
      r?: StepRatchet;
      n?: number;
      slide?: boolean;
    }
>;

function applyTrack(
  tracks: PatternState['tracks'],
  id: TrackId,
  specs: StepSpec
): void {
  const track = tracks.find((t) => t.id === id);
  if (!track) return;
  for (const item of specs) {
    if (typeof item === 'number') {
      const slot = track.steps[item];
      if (slot) {
        slot.vel = 2;
        slot.ratchet = 1;
      }
    } else {
      const slot = track.steps[item.s];
      if (slot) {
        slot.vel = item.v ?? 2;
        slot.ratchet = item.r ?? 1;
        if (item.n !== undefined) slot.noteOffset = item.n;
        if (item.slide !== undefined) slot.slide = item.slide;
      }
    }
  }
}

function makeChordEvents(
  specs: Array<{ step: number; dur: number; notes: number[]; vel?: number; strum?: number }>
): PianoEvent[] {
  const out: PianoEvent[] = [];
  let idx = 0;
  for (const spec of specs) {
    const strum = spec.strum ?? 0.08;
    spec.notes.forEach((midi, ni) => {
      out.push({
        id: `p-${idx++}`,
        midi,
        startStep: spec.step + ni * strum,
        durationSteps: Math.max(0.5, spec.dur - ni * strum),
        velocity: (spec.vel ?? 0.62) * (0.92 + (ni % 2) * 0.08),
      });
    });
  }
  return out;
}

function buildBoomBap(): BeatPreset {
  const tracks = createEmptyTracks();
  // 2 bars = 32 steps
  applyTrack(tracks, 'kick', [
    { s: 0, v: 3 }, { s: 7, v: 1 }, { s: 10, v: 3 },
    { s: 16, v: 3 }, { s: 19, v: 2 }, { s: 26, v: 3 }, { s: 29, v: 1 },
  ]);
  applyTrack(tracks, 'snare', [
    { s: 4, v: 3 }, { s: 9, v: 1 }, { s: 12, v: 3 },
    { s: 20, v: 3 }, { s: 23, v: 1 }, { s: 28, v: 3 }, { s: 31, v: 1 },
  ]);
  applyTrack(tracks, 'clap', [
    { s: 12, v: 2 }, { s: 28, v: 2 },
  ]);
  applyTrack(tracks, 'chh', [
    { s: 0, v: 2 }, { s: 2, v: 1 }, { s: 4, v: 2 }, { s: 6, v: 1 },
    { s: 8, v: 2 }, { s: 10, v: 1 }, { s: 12, v: 2 }, { s: 14, v: 1 },
    { s: 16, v: 2 }, { s: 18, v: 1 }, { s: 20, v: 2 }, { s: 22, v: 1 },
    { s: 24, v: 2 }, { s: 26, v: 1 }, { s: 28, v: 2 }, { s: 30, v: 2, r: 2 },
  ]);
  applyTrack(tracks, 'ohh', [{ s: 14, v: 1 }, { s: 30, v: 2 }]);
  applyTrack(tracks, 'perc', [
    { s: 2, v: 1 }, { s: 11, v: 2 }, { s: 18, v: 1 }, { s: 27, v: 2 }, { s: 31, v: 1 },
  ]);
  applyTrack(tracks, 'chop', [
    { s: 0, v: 2 }, { s: 16, v: 2 }, { s: 26, v: 1 },
  ]);
  applyTrack(tracks, 'bass', [
    { s: 0, v: 3, n: 0 }, { s: 10, v: 2, n: -4 },
    { s: 16, v: 3, n: -5 }, { s: 26, v: 2, n: -2 },
  ]);

  return {
    id: 'boom-bap',
    name: '90s Boom Bap',
    genre: 'Boom Bap',
    mood: 'Head-nod golden era',
    difficulty: 'Beginner',
    coachSummary:
      'Classic 88–94 BPM pocket: snare slams steps 5 & 13, kick bounces off 1 & 11, swing sits at 59%.',
    coachSteps: [
      {
        id: 'bb-1',
        title: 'Anchor Kick on 1 & 11',
        explanation: 'Beat 1 grounds your verse; step 11 creates the iconic boom-bap lean into beat 4.',
        track: 'kick',
        steps: [0, 10],
        suggestedVel: 3,
      },
      {
        id: 'bb-2',
        title: 'Drop Snare Backbeat (5 & 13)',
        explanation: 'In hip-hop, beats 2 and 4 are sacred — your rhyme lands right on step 13!',
        track: 'snare',
        steps: [4, 12],
        suggestedVel: 3,
      },
      {
        id: 'bb-3',
        title: 'Add Ghost Snare Pocket (10)',
        explanation: 'Soft 30% velocity hits between main drums make programmers sound like real drummers.',
        track: 'snare',
        steps: [9],
        suggestedVel: 1,
      },
      {
        id: 'bb-4',
        title: 'Ride Eighth-Note Hi-Hats',
        explanation: 'Hit odd steps (1, 3, 5, 7, 9, 11, 13, 15) and dial Swing up to ~59%.',
        track: 'chh',
        steps: [0, 2, 4, 6, 8, 10, 12, 14],
        suggestedVel: 2,
      },
    ],
    pattern: {
      name: '90s Boom Bap',
      bpm: 90,
      swing: 59,
      humanizeMs: 5,
      bars: 2,
      rootKey: 0, // C
      scale: 'minor',
      voice: 'felt',
      clapVariant: 'rim',
      percVariant: 'tabla',
      sidechainDuck: 0.45,
      reverbMix: 0.24,
      delayMix: 0.16,
      drive: 0.28,
      vinylCrackle: 0.14,
      djFilter: 1,
      masterVolume: 0.82,
      tracks,
      pianoEvents: makeChordEvents([
        { step: 0, dur: 11, notes: [48, 55, 58, 63], vel: 0.54 }, // Cm7
        { step: 16, dur: 11, notes: [44, 51, 55, 60], vel: 0.52 }, // Abmaj7
      ]),
    },
  };
}

function buildDelhiTrap(): BeatPreset {
  const tracks = createEmptyTracks();
  applyTrack(tracks, 'kick', [
    { s: 0, v: 3 }, { s: 10, v: 2 },
    { s: 16, v: 3 }, { s: 22, v: 2 }, { s: 26, v: 3 },
  ]);
  // Half-time snare lands on Beat 3 (step 8) of each bar!
  applyTrack(tracks, 'snare', [
    { s: 8, v: 3 }, { s: 24, v: 3 },
  ]);
  applyTrack(tracks, 'clap', [
    { s: 8, v: 3 }, { s: 15, v: 1 }, { s: 24, v: 3 }, { s: 30, v: 1 },
  ]);
  applyTrack(tracks, 'chh', [
    { s: 0, v: 2 }, { s: 2, v: 1 }, { s: 4, v: 2 }, { s: 6, v: 2, r: 3 },
    { s: 8, v: 2 }, { s: 10, v: 1 }, { s: 12, v: 2 }, { s: 14, v: 3, r: 4 },
    { s: 16, v: 2 }, { s: 18, v: 1 }, { s: 20, v: 2 }, { s: 22, v: 2, r: 2 },
    { s: 24, v: 2 }, { s: 26, v: 1 }, { s: 28, v: 3, r: 3 }, { s: 30, v: 2, r: 4 },
  ]);
  applyTrack(tracks, 'ohh', [{ s: 4, v: 2 }, { s: 20, v: 2 }]);
  applyTrack(tracks, 'perc', [{ s: 6, v: 1 }, { s: 14, v: 2 }, { s: 22, v: 1 }, { s: 29, v: 2 }]);
  applyTrack(tracks, 'bass', [
    { s: 0, v: 3, n: 0 }, { s: 6, v: 2, n: 0 }, { s: 10, v: 3, n: 1, slide: true },
    { s: 16, v: 3, n: 0 }, { s: 22, v: 2, n: 3 }, { s: 26, v: 3, n: 1, slide: true },
  ]);

  return {
    id: 'delhi-trap',
    name: 'Delhi Trap',
    genre: 'Trap',
    mood: '808 bounce & crisp rolls',
    difficulty: 'Intermediate',
    coachSummary:
      'Half-time feel at 138 BPM: snare moves to Beat 3 (step 9), hi-hat rolls build tension, Phrygian 808 slides dark.',
    coachSteps: [
      {
        id: 'dt-1',
        title: 'Place Half-Time Snare (Step 9)',
        explanation: 'At 138 BPM, snare on beat 3 cuts the perceived tempo in half — wide space for fast flows!',
        track: 'snare',
        steps: [8],
        suggestedVel: 3,
      },
      {
        id: 'dt-2',
        title: 'Stack Clap for Width',
        explanation: 'Layering Clap on step 9 adds crisp stereo snap without crowding vocals.',
        track: 'clap',
        steps: [8],
        suggestedVel: 3,
      },
      {
        id: 'dt-3',
        title: 'Trigger Trap Hat Rolls',
        explanation: 'Set ratchet 3x or 4x on steps 7 & 15 right before transitions.',
        track: 'chh',
        steps: [6, 14],
        suggestedVel: 3,
      },
      {
        id: 'dt-4',
        title: 'Leave 808 Space + Slide',
        explanation: 'Only 3–4 bass hits per bar. The Phrygian +1 semitone slide hits menacing.',
        track: 'bass',
        steps: [0, 10],
        suggestedVel: 3,
      },
    ],
    pattern: {
      name: 'Delhi Trap',
      bpm: 138,
      swing: 52,
      humanizeMs: 2,
      bars: 2,
      rootKey: 5, // F Phrygian
      scale: 'minor',
      voice: 'grand',
      clapVariant: 'clap',
      percVariant: 'dholak',
      sidechainDuck: 0.65,
      reverbMix: 0.28,
      delayMix: 0.24,
      drive: 0.34,
      vinylCrackle: 0,
      djFilter: 1,
      masterVolume: 0.82,
      tracks,
      pianoEvents: makeChordEvents([
        { step: 0, dur: 2, notes: [65], vel: 0.62 },
        { step: 3, dur: 2, notes: [72], vel: 0.56 },
        { step: 6, dur: 2, notes: [66], vel: 0.6 },
        { step: 10, dur: 3, notes: [68], vel: 0.58 },
        { step: 16, dur: 2, notes: [65], vel: 0.62 },
        { step: 19, dur: 2, notes: [73], vel: 0.56 },
        { step: 22, dur: 2, notes: [72], vel: 0.6 },
        { step: 26, dur: 3, notes: [66], vel: 0.64 },
      ]),
    },
  };
}

function buildMumbaiGully(): BeatPreset {
  const tracks = createEmptyTracks();
  applyTrack(tracks, 'kick', [
    { s: 0, v: 3 }, { s: 3, v: 2 }, { s: 6, v: 2 }, { s: 10, v: 3 },
    { s: 16, v: 3 }, { s: 22, v: 2 }, { s: 24, v: 2 }, { s: 27, v: 2 }, { s: 30, v: 1 },
  ]);
  applyTrack(tracks, 'snare', [
    { s: 4, v: 3 }, { s: 12, v: 3 }, { s: 15, v: 1 },
    { s: 20, v: 3 }, { s: 28, v: 3 }, { s: 31, v: 2 },
  ]);
  applyTrack(tracks, 'clap', [{ s: 4, v: 2 }, { s: 12, v: 3 }, { s: 20, v: 2 }, { s: 28, v: 3 }]);
  applyTrack(tracks, 'chh', [
    { s: 0, v: 2 }, { s: 2, v: 1 }, { s: 4, v: 2 }, { s: 6, v: 1 },
    { s: 8, v: 3 }, { s: 10, v: 1 }, { s: 12, v: 2 }, { s: 14, v: 2, r: 2 },
    { s: 16, v: 2 }, { s: 18, v: 1 }, { s: 20, v: 2 }, { s: 22, v: 1 },
    { s: 24, v: 3 }, { s: 26, v: 1 }, { s: 28, v: 2 }, { s: 30, v: 2, r: 3 },
  ]);
  applyTrack(tracks, 'perc', [
    { s: 0, v: 2 }, { s: 3, v: 2 }, { s: 6, v: 3 }, { s: 9, v: 1 }, { s: 11, v: 2 }, { s: 14, v: 2 },
    { s: 16, v: 2 }, { s: 19, v: 2 }, { s: 22, v: 3 }, { s: 25, v: 1 }, { s: 27, v: 2 }, { s: 30, v: 2 },
  ]);
  applyTrack(tracks, 'chop', [{ s: 0, v: 2 }, { s: 10, v: 2 }, { s: 16, v: 2 }, { s: 26, v: 2 }]);
  applyTrack(tracks, 'bass', [
    { s: 0, v: 3, n: 0 }, { s: 6, v: 2, n: 0 }, { s: 10, v: 3, n: -2 },
    { s: 16, v: 3, n: -4 }, { s: 24, v: 2, n: -2 }, { s: 27, v: 2, n: -5 },
  ]);

  return {
    id: 'mumbai-gully',
    name: 'Mumbai Gully',
    genre: 'Desi Hip-Hop',
    mood: 'Dholak bounce & street grit',
    difficulty: 'Beginner',
    coachSummary:
      '96 BPM street bounce: syncopated Tabla/Dholak pattern weaves right through crisp snares for classic Hinglish cyphers.',
    coachSteps: [
      {
        id: 'mg-1',
        title: 'Build the Gully Kick Syncopation',
        explanation: 'Adding kick on step 4 & 7 creates forward street momentum.',
        track: 'kick',
        steps: [0, 3, 6, 10],
        suggestedVel: 3,
      },
      {
        id: 'mg-2',
        title: 'Weave the Desi Perc Pocket',
        explanation: 'Dholak/Tabla hits on 4, 7, 12, 15 interlock with the snare without clashing.',
        track: 'perc',
        steps: [3, 6, 11, 14],
        suggestedVel: 2,
      },
      {
        id: 'mg-3',
        title: 'Punch the Snare + Clap',
        explanation: 'Stack both on steps 5 & 13 so your cypher stays locked on the bar.',
        track: 'clap',
        steps: [4, 12],
        suggestedVel: 3,
      },
    ],
    pattern: {
      name: 'Mumbai Gully',
      bpm: 96,
      swing: 56,
      humanizeMs: 4,
      bars: 2,
      rootKey: 2, // D
      scale: 'minor',
      voice: 'guitar',
      clapVariant: 'clap',
      percVariant: 'dholak',
      sidechainDuck: 0.5,
      reverbMix: 0.22,
      delayMix: 0.14,
      drive: 0.36,
      vinylCrackle: 0.08,
      djFilter: 1,
      masterVolume: 0.82,
      tracks,
      pianoEvents: makeChordEvents([
        { step: 0, dur: 6, notes: [50, 53, 57], vel: 0.58 },
        { step: 10, dur: 5, notes: [49, 52, 57], vel: 0.54 },
        { step: 16, dur: 6, notes: [46, 50, 53], vel: 0.58 },
        { step: 26, dur: 5, notes: [45, 49, 52, 55], vel: 0.56 },
      ]),
    },
  };
}

function buildChaiLofi(): BeatPreset {
  const tracks = createEmptyTracks();
  applyTrack(tracks, 'kick', [
    { s: 0, v: 3 }, { s: 10, v: 2 }, { s: 11, v: 1 },
    { s: 16, v: 3 }, { s: 25, v: 2 },
  ]);
  applyTrack(tracks, 'snare', [{ s: 4, v: 2 }, { s: 12, v: 2 }, { s: 20, v: 2 }, { s: 28, v: 2 }]);
  applyTrack(tracks, 'clap', [{ s: 4, v: 1 }, { s: 12, v: 1 }, { s: 20, v: 1 }, { s: 28, v: 1 }]);
  applyTrack(tracks, 'chh', [
    { s: 0, v: 1 }, { s: 2, v: 1 }, { s: 4, v: 2 }, { s: 6, v: 1 },
    { s: 8, v: 1 }, { s: 10, v: 1 }, { s: 12, v: 2 }, { s: 14, v: 1 },
    { s: 16, v: 1 }, { s: 18, v: 1 }, { s: 20, v: 2 }, { s: 22, v: 1 },
    { s: 24, v: 1 }, { s: 26, v: 1 }, { s: 28, v: 2 }, { s: 30, v: 1 },
  ]);
  applyTrack(tracks, 'perc', [{ s: 2, v: 1 }, { s: 6, v: 1 }, { s: 10, v: 1 }, { s: 14, v: 1 }, { s: 18, v: 1 }, { s: 22, v: 1 }, { s: 26, v: 1 }, { s: 30, v: 1 }]);
  applyTrack(tracks, 'bass', [{ s: 0, v: 2, n: 0 }, { s: 16, v: 2, n: 5 }]);

  return {
    id: 'chai-lofi',
    name: 'Chai Lo-Fi',
    genre: 'Lo-Fi',
    mood: 'Late-night rain & Rhodes',
    difficulty: 'Beginner',
    coachSummary:
      '78 BPM lazy swing (63%): Rimshot replaces Clap, Dusty Rhodes plays soft 7th chords, subtle vinyl hiss warms the room.',
    coachSteps: [
      {
        id: 'cl-1',
        title: 'Dial Lazy 63% Swing',
        explanation: 'High swing and ±9ms humanize makes the beat breathe like late-night tape.',
        track: 'chh',
        steps: [2, 6, 10, 14],
        suggestedVel: 1,
      },
      {
        id: 'cl-2',
        title: 'Keep Drums Soft & Warm',
        explanation: 'Use medium velocity snares + rimshot for intimate storytelling lyrics.',
        track: 'snare',
        steps: [4, 12],
        suggestedVel: 2,
      },
    ],
    pattern: {
      name: 'Chai Lo-Fi',
      bpm: 78,
      swing: 63,
      humanizeMs: 9,
      bars: 2,
      rootKey: 9, // A Dorian
      scale: 'major',
      voice: 'felt',
      clapVariant: 'rim',
      percVariant: 'shaker',
      sidechainDuck: 0.35,
      reverbMix: 0.38,
      delayMix: 0.24,
      drive: 0.2,
      vinylCrackle: 0.32,
      djFilter: 0.86,
      masterVolume: 0.8,
      tracks,
      pianoEvents: makeChordEvents([
        { step: 0, dur: 14, notes: [57, 60, 64, 67, 71], vel: 0.44, strum: 0.14 },
        { step: 16, dur: 14, notes: [50, 57, 60, 64, 66], vel: 0.44, strum: 0.14 },
      ]),
    },
  };
}

function buildDesiDrill(): BeatPreset {
  const tracks = createEmptyTracks();
  applyTrack(tracks, 'kick', [
    { s: 0, v: 3 }, { s: 10, v: 3 }, { s: 14, v: 2 },
    { s: 16, v: 3 }, { s: 25, v: 2 }, { s: 28, v: 3 },
  ]);
  // Signature UK/Desi Drill snare displacement: beat 3 + offset step 15!
  applyTrack(tracks, 'snare', [
    { s: 8, v: 3 }, { s: 15, v: 2 },
    { s: 24, v: 3 }, { s: 30, v: 2 },
  ]);
  applyTrack(tracks, 'clap', [{ s: 8, v: 2 }, { s: 24, v: 2 }]);
  // Signature tresillo (3-3-2) hi-hat pulse!
  applyTrack(tracks, 'chh', [
    { s: 0, v: 2 }, { s: 3, v: 2 }, { s: 6, v: 1 }, { s: 9, v: 2 }, { s: 12, v: 2, r: 2 }, { s: 14, v: 2, r: 3 },
    { s: 16, v: 2 }, { s: 19, v: 2 }, { s: 22, v: 1 }, { s: 25, v: 2 }, { s: 28, v: 2, r: 3 }, { s: 31, v: 2 },
  ]);
  applyTrack(tracks, 'perc', [{ s: 6, v: 2 }, { s: 11, v: 1 }, { s: 22, v: 2 }, { s: 29, v: 2 }]);
  applyTrack(tracks, 'bass', [
    { s: 0, v: 3, n: 0 }, { s: 6, v: 2, n: 12, slide: true }, { s: 10, v: 3, n: 1, slide: true },
    { s: 16, v: 3, n: 0 }, { s: 22, v: 2, n: 7, slide: true }, { s: 26, v: 3, n: 12, slide: true },
  ]);

  return {
    id: 'desi-drill',
    name: 'Desi Drill',
    genre: 'Drill',
    mood: 'Sliding 808s & tresillo hats',
    difficulty: 'Pro',
    coachSummary:
      '142 BPM Drill secrets: tresillo hi-hats (steps 1-4-7), delayed snare on step 16, and soaring octave-glide 808s.',
    coachSteps: [
      {
        id: 'dd-1',
        title: 'Tresillo Hi-Hat Bounce (1, 4, 7)',
        explanation: 'Every 3rd step instead of every 2nd step gives Drill its instantly recognizable sprint.',
        track: 'chh',
        steps: [0, 3, 6, 9],
        suggestedVel: 2,
      },
      {
        id: 'dd-2',
        title: 'Displaced Snare (9 & 16)',
        explanation: 'Skipping standard beat 4 for step 16 pushes the energy straight into the next bar.',
        track: 'snare',
        steps: [8, 15],
        suggestedVel: 3,
      },
      {
        id: 'dd-3',
        title: 'Octave Glide 808s',
        explanation: 'Slide +12 semitones up right before the snare drops.',
        track: 'bass',
        steps: [6, 10],
        suggestedVel: 3,
      },
    ],
    pattern: {
      name: 'Desi Drill',
      bpm: 142,
      swing: 50,
      humanizeMs: 1,
      bars: 2,
      rootKey: 7, // G
      scale: 'minor',
      voice: 'guitar',
      clapVariant: 'rim',
      percVariant: 'tabla',
      sidechainDuck: 0.72,
      reverbMix: 0.3,
      delayMix: 0.2,
      drive: 0.42,
      vinylCrackle: 0,
      djFilter: 1,
      masterVolume: 0.82,
      tracks,
      pianoEvents: makeChordEvents([
        { step: 0, dur: 12, notes: [55, 62, 67, 68], vel: 0.52 },
        { step: 16, dur: 12, notes: [56, 62, 67, 70], vel: 0.52 },
      ]),
    },
  };
}

function buildHalftimeBanger(): BeatPreset {
  const tracks = createEmptyTracks();
  applyTrack(tracks, 'kick', [
    { s: 0, v: 3 }, { s: 6, v: 2 }, { s: 10, v: 3 }, { s: 13, v: 1 },
    { s: 16, v: 3 }, { s: 26, v: 3 },
  ]);
  applyTrack(tracks, 'snare', [{ s: 4, v: 3 }, { s: 12, v: 3 }, { s: 20, v: 3 }, { s: 28, v: 3 }]);
  applyTrack(tracks, 'clap', [{ s: 4, v: 3 }, { s: 12, v: 3 }, { s: 20, v: 3 }, { s: 28, v: 3 }]);
  applyTrack(tracks, 'chh', [
    { s: 0, v: 2 }, { s: 1, v: 1 }, { s: 2, v: 2 }, { s: 3, v: 1 },
    { s: 4, v: 2 }, { s: 6, v: 2, r: 2 }, { s: 8, v: 2 }, { s: 10, v: 1 },
    { s: 12, v: 2 }, { s: 14, v: 3, r: 3 },
    { s: 16, v: 2 }, { s: 18, v: 1 }, { s: 20, v: 2 }, { s: 22, v: 1 },
    { s: 24, v: 2 }, { s: 26, v: 2, r: 2 }, { s: 28, v: 2 }, { s: 30, v: 3, r: 4 },
  ]);
  applyTrack(tracks, 'ohh', [{ s: 8, v: 2 }, { s: 24, v: 2 }]);
  applyTrack(tracks, 'perc', [{ s: 7, v: 2 }, { s: 15, v: 2 }, { s: 23, v: 2 }, { s: 31, v: 2 }]);
  applyTrack(tracks, 'bass', [
    { s: 0, v: 3, n: 0 }, { s: 10, v: 3, n: 3 }, { s: 16, v: 3, n: -4 }, { s: 26, v: 3, n: -2 },
  ]);

  return {
    id: 'midnight-pad',
    name: 'Midnight Cypher',
    genre: 'Modern Rap',
    mood: 'Deep pad & spacious pocket',
    difficulty: 'Intermediate',
    coachSummary:
      '84 BPM cinematic groove built for introspective Hindi/Urdu storytelling and multi-syllabic rhyme schemes.',
    coachSteps: [
      {
        id: 'mc-1',
        title: 'Lock Heavy Downbeat Kick',
        explanation: 'Keep beats sparse so your voice carries the rhythm effortlessly.',
        track: 'kick',
        steps: [0, 10],
        suggestedVel: 3,
      },
      {
        id: 'mc-2',
        title: 'Accent Turnaround Perc',
        explanation: 'A subtle hit on step 16 signals listeners that your next rhyme is dropping.',
        track: 'perc',
        steps: [7, 15],
        suggestedVel: 2,
      },
    ],
    pattern: {
      name: 'Midnight Cypher',
      bpm: 84,
      swing: 55,
      humanizeMs: 4,
      bars: 2,
      rootKey: 4, // E minor
      scale: 'minor',
      voice: 'felt',
      clapVariant: 'clap',
      percVariant: 'cowbell',
      sidechainDuck: 0.55,
      reverbMix: 0.42,
      delayMix: 0.28,
      drive: 0.25,
      vinylCrackle: 0.06,
      djFilter: 1,
      masterVolume: 0.82,
      tracks,
      pianoEvents: makeChordEvents([
        { step: 0, dur: 15, notes: [52, 55, 59, 62], vel: 0.46 },
        { step: 16, dur: 15, notes: [48, 52, 55, 59], vel: 0.46 },
      ]),
    },
  };
}

function buildBlankCanvas(): BeatPreset {
  const tracks = createEmptyTracks();
  return {
    id: 'blank',
    name: 'Blank Canvas',
    genre: 'Custom',
    mood: 'Start from scratch',
    difficulty: 'Beginner',
    coachSummary:
      'Start clean: Kick on 1 & 11, Snare on 5 & 13, Closed Hats on odd steps — then bend the rules!',
    coachSteps: [
      {
        id: 'bc-1',
        title: 'Kick on 1 & 11',
        explanation: 'Click step 1 and step 11 on the orange KICK row.',
        track: 'kick',
        steps: [0, 10],
        suggestedVel: 3,
      },
      {
        id: 'bc-2',
        title: 'Snare on 5 & 13',
        explanation: 'Beats 2 and 4 give you the head-nod backbeat.',
        track: 'snare',
        steps: [4, 12],
        suggestedVel: 3,
      },
      {
        id: 'bc-3',
        title: 'Closed Hats on Odds',
        explanation: 'Tap 1, 3, 5, 7, 9, 11, 13, 15 on the mint CHH row.',
        track: 'chh',
        steps: [0, 2, 4, 6, 8, 10, 12, 14],
        suggestedVel: 2,
      },
    ],
    pattern: {
      name: 'My Musings Beat',
      bpm: 92,
      swing: 57,
      humanizeMs: 4,
      bars: 2,
      rootKey: 0,
      scale: 'minor',
      voice: 'felt',
      clapVariant: 'clap',
      percVariant: 'tabla',
      sidechainDuck: 0.45,
      reverbMix: 0.25,
      delayMix: 0.16,
      drive: 0.24,
      vinylCrackle: 0.05,
      djFilter: 1,
      masterVolume: 0.82,
      tracks,
      pianoEvents: [],
    },
  };
}

export const BEAT_PRESETS: BeatPreset[] = [
  buildBoomBap(),
  buildMumbaiGully(),
  buildDelhiTrap(),
  buildChaiLofi(),
  buildDesiDrill(),
  buildHalftimeBanger(),
  buildBlankCanvas(),
];

export function clonePresetPattern(presetId: string): PatternState {
  const found = BEAT_PRESETS.find((p) => p.id === presetId) ?? BEAT_PRESETS[0]!;
  return JSON.parse(JSON.stringify(found.pattern)) as PatternState;
}
