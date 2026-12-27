import type { Lane } from '../music/beat.ts';
import { BASSES, INSTRUMENTS, KITS, type BassId, type InstrumentId, type KitId } from '../music/sounds.ts';
import type { Mixer } from './mixer.ts';
import type { SampleBank } from './samples.ts';

/** A note that is still sounding. Pass it to endVoice to let it go. */
export interface Voice {
  source: AudioBufferSourceNode;
  gain: AudioParam;
  level: number;
}

interface SampleOptions {
  time: number;
  level: number;
  rate?: number;
  /** Seconds. Leave out to ring until endVoice is called. */
  duration?: number;
  attack?: number;
}

const nearest = (notes: readonly number[], midi: number): number =>
  notes.reduce((a, b) => (Math.abs(b - midi) < Math.abs(a - midi) ? b : a));

const pitchRate = (semitones: number): number => Math.pow(2, semitones / 12);
const frequencyOf = (midi: number): number => 440 * pitchRate(midi - 69);

function playSample(
  ctx: BaseAudioContext,
  out: AudioNode,
  buffer: AudioBuffer | undefined,
  { time, level, rate = 1, duration, attack = 0 }: SampleOptions
): Voice | null {
  if (!buffer) return null;
  const source = ctx.createBufferSource();
  const gain = ctx.createGain();
  source.buffer = buffer;
  source.playbackRate.value = rate;
  if (attack > 0) {
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(level, time + attack);
  } else {
    gain.gain.setValueAtTime(level, time);
  }
  source.connect(gain).connect(out);
  source.start(time);
  const voice = { source, gain: gain.gain, level };
  if (duration !== undefined) endVoice(voice, time + Math.max(duration, attack), 0.09);
  return voice;
}

/** Fades a note out from `time`; `release` is how slowly. */
export function endVoice(voice: Voice | null | undefined, time: number, release: number): void {
  if (!voice) return;
  const { gain, level, source } = voice;
  // Firefox has no cancelAndHoldAtTime. Holding the full level there is close enough.
  if (typeof gain.cancelAndHoldAtTime === 'function') gain.cancelAndHoldAtTime(time);
  else gain.setValueAtTime(level, time);
  gain.setTargetAtTime(0.0001, time, release);
  source.stop(time + release * 7);
}

export interface NoteOptions {
  instrument: InstrumentId;
  midi: number;
  time: number;
  /** 0 to 1. */
  loudness: number;
  /** Seconds. Leave out to ring until endVoice is called. */
  duration?: number;
}

export function playNote(
  ctx: BaseAudioContext,
  out: AudioNode,
  bank: SampleBank,
  { instrument, midi, time, loudness, duration }: NoteOptions
): Voice | null {
  const { recorded, gain, attack, hasSoftLayer } = INSTRUMENTS[instrument];
  const from = nearest(recorded, midi);
  const soft = hasSoftLayer === true && loudness < 0.6;
  return playSample(ctx, out, bank.get(`${soft ? 'soft' : instrument}_${from}`), {
    time,
    level: Math.pow(loudness, 1.3) * gain * (soft ? 1.25 : 1),
    rate: pitchRate(midi - from),
    duration,
    attack,
  });
}

export function playDrum(
  ctx: BaseAudioContext,
  mixer: Mixer,
  bank: SampleBank,
  kit: KitId,
  lane: Lane,
  time: number,
  level: number
): void {
  const [sample, gain, rate] = KITS[kit][lane];
  const name = sample === 'h' ? `h${1 + Math.floor(Math.random() * 3)}` : sample;
  playSample(ctx, mixer.lanes[lane], bank.get(`d_${name}`), {
    time,
    level: gain * level * (0.93 + Math.random() * 0.14),
    rate: rate * (0.99 + Math.random() * 0.02),
  });
  if (lane === 'kick') {
    const duck = mixer.duck.gain;
    duck.setValueAtTime(1, time);
    duck.linearRampToValueAtTime(1 - 0.34 * level, time + 0.012);
    duck.setTargetAtTime(1, time + 0.05, 0.07);
  }
}

export interface BassOptions {
  bass: BassId;
  midi: number;
  time: number;
  level: number;
  duration: number;
  slideFrom?: number;
}

export function playBass(ctx: BaseAudioContext, mixer: Mixer, bank: SampleBank, options: BassOptions): void {
  const { bass, time, level, duration } = options;
  const { recorded } = BASSES[bass];
  if (!recorded) {
    playSynthBass(ctx, mixer.bass, options);
    return;
  }
  let { midi } = options;
  while (midi > 46) midi -= 12;
  const from = nearest(recorded, midi);
  playSample(ctx, mixer.bass, bank.get(`${bass}_${from}`), {
    time,
    level: level * (bass === 'upright' ? 4.4 : 3.8),
    rate: pitchRate(midi - from),
    duration,
    attack: 0.004,
  });
}

function playSynthBass(
  ctx: BaseAudioContext,
  out: AudioNode,
  { bass, midi, time, level, duration, slideFrom }: BassOptions
): void {
  const isSub = bass === 'sub';
  const isFunk = bass === 'moog';
  const target = frequencyOf(midi);

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = isSub ? 420 : 650;
  if (isFunk) {
    filter.Q.value = 5;
    filter.frequency.setValueAtTime(1500, time);
    filter.frequency.setTargetAtTime(320, time, 0.09);
  }

  const peak = isFunk ? level * 0.62 : level;
  const envelope = ctx.createGain();
  envelope.gain.setValueAtTime(0.0001, time);
  envelope.gain.linearRampToValueAtTime(peak, time + 0.008);
  envelope.gain.setTargetAtTime(peak * (isSub || isFunk ? 0.7 : 0.55), time + 0.03, 0.25);
  envelope.gain.setTargetAtTime(0.0001, time + duration, isSub ? 0.09 : 0.035);
  filter.connect(envelope).connect(out);

  const layers: Array<{ type: OscillatorType; gain: number; octave: number }> = isFunk
    ? [{ type: 'sawtooth', gain: 0.55, octave: 1 }, { type: 'square', gain: 0.35, octave: 0.5 }]
    : isSub
      ? [{ type: 'sine', gain: 0.9, octave: 1 }, { type: 'triangle', gain: 0.35, octave: 1 }]
      : [{ type: 'triangle', gain: 0.9, octave: 1 }, { type: 'sine', gain: 0.5, octave: 1 }];
  const start = slideFrom !== undefined ? frequencyOf(slideFrom) : isSub ? target * 1.45 : target;
  const glide = slideFrom !== undefined ? 0.11 : 0.045;

  for (const { type, gain, octave } of layers) {
    const oscillator = ctx.createOscillator();
    const layerGain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(start * octave, time);
    if (start !== target) oscillator.frequency.exponentialRampToValueAtTime(target * octave, time + glide);
    layerGain.gain.value = gain;
    oscillator.connect(layerGain).connect(filter);
    oscillator.start(time);
    oscillator.stop(time + duration + 0.6);
  }
}
