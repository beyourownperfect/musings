import {
  isMuted,
  LANES,
  RECORD_BPM,
  STEPS_PER_BAR,
  stepLevel,
  volumeOf,
  type Beat,
  type Part,
} from '../music/beat.ts';
import { LOOP_LEAD_SECONDS, LOOPS, pitchOf } from '../music/loops.ts';
import type { Mixer } from './mixer.ts';
import type { SampleBank } from './samples.ts';
import { playBass, playDrum, playNote } from './voices.ts';

/** Extra parts to silence, on top of what the beat itself has muted. */
export type MutedParts = Partial<Record<Part, boolean>>;

/** Loudness of each step level: silent, soft, normal, loud, double roll, triple roll. */
const LEVEL_GAIN = [0, 0.34, 0.72, 1, 0.72, 0.72];
const LOOP_FADE_SECONDS = 0.004;
const FILL_LEVELS = [0.4, 0.55, 0.8];

export const stepSeconds = (bpm: number): number => 15 / bpm;

interface Studio {
  ctx: BaseAudioContext;
  mixer: Mixer;
  bank: SampleBank;
}

/** Schedules one sixteenth note of a beat. `n` counts steps from the start; `start` is on the grid. */
export function playStep(studio: Studio, beat: Beat, n: number, start: number, extraMutes: MutedParts = {}): void {
  const six = stepSeconds(beat.bpm);
  const swingDelay = n % 2 === 1 ? (six * (beat.swing - 50)) / 50 : 0;
  const position: Position = {
    six,
    start,
    time: start + swingDelay,
    step: n % STEPS_PER_BAR,
    bar: Math.floor(n / STEPS_PER_BAR) % 8,
    patternStep: n % 32,
  };
  const off = (part: Part): boolean => isMuted(beat, part) || extraMutes[part] === true;

  moveControls(studio.mixer, beat, position);
  if (!off('drums')) playDrums(studio, beat, position, off);
  // The band cannot leave a loop's record out, because its drums are in there too.
  if (beat.loop && !isMuted(beat, 'record')) playLoop(studio, beat, n, position);
  if (beat.record && !off('record')) playRecord(studio, beat, position);
  if (!off('chords')) playChords(studio, beat, position);
  if (!off('bass')) playBassPart(studio, beat, position);
  if (!off('lead')) playMelody(studio, beat, position);
  if (!off('tune')) playTune(studio, beat, position);
  if (beat.vinyl > 0 && position.step === 0) playCrackle(studio, beat, position);
}

interface Position {
  /** Length of a step in seconds. */
  six: number;
  /** When the step falls on the grid. */
  start: number;
  /** The same, with swing. */
  time: number;
  step: number;
  /** 0 to 7. Chords and bass repeat every four bars; fills and leads every eight. */
  bar: number;
  patternStep: number;
}

function moveControls(mixer: Mixer, beat: Beat, { six, start }: Position): void {
  mixer.master.gain.setValueAtTime(0.8 * beat.trim, start);
  mixer.record.frequency.setValueAtTime(18000 * Math.pow(0.05, beat.recordTone), start);
  mixer.roomSend.gain.setValueAtTime(beat.room * 0.5, start);
  mixer.echoSend.gain.setValueAtTime(beat.echo, start);
  mixer.echoDelay.delayTime.setValueAtTime(six * 3, start);
  mixer.muffle.frequency.setValueAtTime(18000 * Math.pow(0.035, beat.muffle), start);
}

function playDrums(
  { ctx, mixer, bank }: Studio,
  beat: Beat,
  { six, start, time, step, bar, patternStep }: Position,
  off: (part: Part) => boolean
): void {
  const inFill = beat.fill && bar === 7 && step >= 12;
  const wobble = 0.002 + beat.loose * 0.014;
  const drumVolume = volumeOf(beat, 'drums');

  for (const lane of LANES) {
    const level = stepLevel(beat.drums[lane], patternStep);
    if (level === 0 || off(lane)) continue;
    if (inFill && (lane === 'kick' || lane === 'hat')) continue;
    if (beat.rests[lane]?.includes(bar)) continue;
    const gain = LEVEL_GAIN[level]! * volumeOf(beat, lane) * drumVolume;
    const at = Math.max(start, time + (beat.push[lane] ?? 0) + Math.random() * wobble);
    const hits = level > 3 ? level - 2 : 1;
    for (let hit = 0; hit < hits; hit++) {
      playDrum(ctx, mixer, bank, beat.kit, lane, at + (hit * six) / hits, hit === 0 ? gain : gain * 0.75);
    }
  }

  if (inFill && step > 12 && beat.drums.snare && !off('snare')) {
    const lane = beat.kit === 'gully' ? 'clap' : 'snare';
    playDrum(ctx, mixer, bank, beat.kit, lane, time, FILL_LEVELS[step - 13]! * drumVolume);
  }
}

/** Plays the record one quarter note at a time, so it stays in time at any tempo. */
function playRecord({ ctx, mixer, bank }: Studio, beat: Beat, { start, step, bar }: Position): void {
  const buffer = beat.record && bank.get(`bed_${beat.record}`);
  if (!beat.record || !buffer || step % 4 !== 0) return;
  const quarter = 60 / beat.bpm;
  const offset = ((bar * 4 + step / 4) * 60) / RECORD_BPM[beat.record];
  const level = beat.recordGain * volumeOf(beat, 'record');
  const source = ctx.createBufferSource();
  const gain = ctx.createGain();
  source.buffer = buffer;
  source.playbackRate.value = Math.pow(2, beat.shift / 12);
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(level, start + 0.005);
  gain.gain.setValueAtTime(level, start + quarter);
  gain.gain.linearRampToValueAtTime(0, start + quarter + 0.005);
  source.connect(gain).connect(mixer.record);
  source.start(start, Math.min(offset, buffer.duration - 0.05));
  source.stop(start + quarter + 0.01);
}

/**
 * Plays the loop one quarter note at a time, so a new speed is heard at once.
 * Each piece fades in just before its beat while the last one fades out, so the drum hits stay whole.
 */
function playLoop({ ctx, mixer, bank }: Studio, beat: Beat, n: number, { start, step }: Position): void {
  const buffer = beat.loop && bank.get(`loop_${beat.loop}`);
  if (!beat.loop || !buffer || step % 4 !== 0) return;
  const { bpm, bars } = LOOPS[beat.loop];
  const rate = beat.bpm / bpm;
  const quarter = 60 / beat.bpm;
  const offset = LOOP_LEAD_SECONDS + ((n % (bars * STEPS_PER_BAR)) / 4) * (60 / bpm);
  const level = beat.recordGain * volumeOf(beat, 'record');
  const from = Math.max(ctx.currentTime, start - LOOP_FADE_SECONDS);
  const source = ctx.createBufferSource();
  const gain = ctx.createGain();
  source.buffer = buffer;
  source.playbackRate.value = rate;
  gain.gain.setValueAtTime(0, from);
  gain.gain.linearRampToValueAtTime(level, start);
  gain.gain.setValueAtTime(level, start + quarter - LOOP_FADE_SECONDS);
  gain.gain.linearRampToValueAtTime(0, start + quarter);
  source.connect(gain).connect(mixer.record);
  source.start(from, offset - (start - from) * rate);
  source.stop(start + quarter + 0.01);
}

function playChords({ ctx, mixer, bank }: Studio, beat: Beat, { six, time, step, bar }: Position): void {
  const chord = beat.chords?.[bar % 4];
  if (!chord) return;
  beat.chordRhythm.forEach(([at, length], hit) => {
    if (at !== step) return;
    chord.notes.forEach((midi, i) => {
      playNote(ctx, mixer.chords, bank, {
        instrument: beat.chordInstrument,
        midi: midi + pitchOf(beat),
        time: time + i * beat.strum,
        loudness: (hit === 0 ? 0.72 : 0.55) * volumeOf(beat, 'chords'),
        duration: length * six,
      });
    });
  });
}

function playBassPart({ ctx, mixer, bank }: Studio, beat: Beat, { six, time, step, bar }: Position): void {
  const volume = volumeOf(beat, 'bass') * beat.bassGain;
  if (beat.bassLine.length > 0) {
    for (const note of beat.bassLine) {
      if (note.bar !== bar % 4 || note.step !== step) continue;
      playBass(ctx, mixer, bank, {
        bass: beat.bass,
        midi: note.midi + beat.shift,
        time: time + 0.003,
        level: 0.19 * volume,
        duration: note.length * six * 0.94,
        slideFrom: note.slideFrom === undefined ? undefined : note.slideFrom + beat.shift,
      });
    }
    return;
  }
  const chord = beat.chords?.[bar % 4];
  if (!chord) return;
  for (const [at, interval, length] of beat.bassPattern) {
    if (at !== step) continue;
    const midi = chord.bass + interval;
    playBass(ctx, mixer, bank, {
      bass: beat.bass,
      midi: (midi > 48 ? midi - 12 : midi) + beat.shift,
      time,
      level: 0.18 * volume,
      duration: length * six * 0.92,
    });
  }
}

function playMelody({ ctx, mixer, bank }: Studio, beat: Beat, { six, time, step, bar }: Position): void {
  for (const [atBar, atStep, midi, length] of beat.lead) {
    if (atBar !== bar || atStep !== step) continue;
    playNote(ctx, mixer.lead, bank, {
      instrument: beat.leadInstrument,
      midi: midi + beat.shift,
      time,
      loudness: 0.72 * volumeOf(beat, 'lead'),
      duration: length * six * 0.95,
    });
  }
}

function playTune({ ctx, mixer, bank }: Studio, beat: Beat, { six, time, step, bar }: Position): void {
  if (!beat.tune) return;
  for (const [atBar, atStep, midi, length] of beat.tune.notes) {
    if (atBar !== bar % 4 || atStep !== step) continue;
    playNote(ctx, mixer.live, bank, {
      instrument: beat.tune.instrument,
      midi: midi + (beat.loop ? pitchOf(beat) : 0),
      time,
      loudness: 0.75 * volumeOf(beat, 'tune'),
      duration: length * six,
    });
  }
}

function playCrackle({ ctx, mixer }: Studio, beat: Beat, { six, start }: Position): void {
  const source = ctx.createBufferSource();
  const gain = ctx.createGain();
  source.buffer = mixer.crackle;
  gain.gain.value = beat.vinyl * 0.5;
  source.connect(gain).connect(mixer.master);
  source.start(start, 0, Math.min(3, six * STEPS_PER_BAR));
}
