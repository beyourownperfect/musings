import type { InstrumentVoice } from '../domain/beat.ts';
import { midiToFreq } from '../domain/musicTheory.ts';
import type { StudioBus } from './bus.ts';
import { findNearestSample, type LoadedSampleBank } from './sampleBank.ts';

const MAX_POLYPHONY = 24;

interface ActiveVoice {
  id: string;
  midi: number;
  stop: (time: number) => void;
  kill: (time: number) => void;
}

export interface InstrumentSynth {
  noteOn: (
    midi: number,
    voice: InstrumentVoice,
    velocity?: number,
    time?: number,
    voiceId?: string
  ) => void;
  noteOff: (midi: number, voiceId?: string, time?: number) => void;
  playTimedNote: (
    midi: number,
    voice: InstrumentVoice,
    velocity: number,
    startTime: number,
    durationSec: number
  ) => void;
  allNotesOff: (time?: number) => void;
}

/**
 * Natural acoustic instrument engine (max 24 voices, zero-click voice stealing).
 * Voices:
 * - `grand`  -> Real Salamander Yamaha C5 Grand Piano (CC BY 3.0)
 * - `felt`   -> Warm cloth-damped late-night Yamaha C5 Felt Piano
 * - `guitar` -> Real Nylon Acoustic Guitar (FluidR3 GM)
 */
export function createInstrumentSynth(
  ctx: BaseAudioContext,
  bus: StudioBus,
  sampleBank?: LoadedSampleBank
): InstrumentSynth {
  const activeVoices: ActiveVoice[] = [];

  function registerVoice(v: ActiveVoice, time: number): void {
    while (activeVoices.length >= MAX_POLYPHONY) {
      const oldest = activeVoices.shift();
      oldest?.kill(time);
    }
    activeVoices.push(v);
  }

  function removeVoice(v: ActiveVoice): void {
    const idx = activeVoices.indexOf(v);
    if (idx !== -1) activeVoices.splice(idx, 1);
  }

  function buildSampledVoice(
    midi: number,
    vel: number,
    t: number,
    id: string,
    mode: 'grand' | 'felt' | 'guitar'
  ): ActiveVoice | null {
    if (!sampleBank) return null;
    const map = mode === 'guitar' ? sampleBank.guitar : sampleBank.piano;
    const hit = findNearestSample(map, midi);
    if (!hit) return null;

    const src = ctx.createBufferSource();
    src.buffer = hit.buffer;
    src.playbackRate.setValueAtTime(hit.playbackRate, t);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    if (mode === 'felt') {
      lp.frequency.setValueAtTime(760 + vel * 2100, t);
      lp.Q.value = 0.45;
    } else if (mode === 'guitar') {
      lp.frequency.setValueAtTime(1900 + vel * 5800, t);
      lp.Q.value = 0.4;
    } else {
      lp.frequency.setValueAtTime(1800 + vel * 8400, t);
      lp.Q.value = 0.4;
    }

    const outEnv = ctx.createGain();
    const peak =
      mode === 'guitar'
        ? vel * 1.4
        : mode === 'felt'
          ? vel * 1.32
          : vel * 1.36;
    outEnv.gain.setValueAtTime(0.0001, t);
    outEnv.gain.linearRampToValueAtTime(peak, t + (mode === 'felt' ? 0.01 : 0.004));

    src.connect(lp);
    lp.connect(outEnv);
    outEnv.connect(bus.keysInput);
    outEnv.connect(bus.reverbSend);
    if (mode === 'guitar' || mode === 'felt') {
      outEnv.connect(bus.delaySend);
    }

    src.start(t);

    let stopped = false;
    const cleanup = (endTime: number, relSec: number) => {
      if (stopped) return;
      stopped = true;
      const g = outEnv.gain;
      g.cancelScheduledValues(endTime);
      g.setValueAtTime(Math.max(0.0001, g.value), endTime);
      g.exponentialRampToValueAtTime(0.0001, endTime + relSec);
      try {
        src.stop(endTime + relSec + 0.04);
      } catch {
        // ignore
      }
      removeVoice(voice);
    };

    const voice: ActiveVoice = {
      id,
      midi,
      stop: (time) => cleanup(time, mode === 'guitar' ? 0.65 : 0.55),
      kill: (time) => cleanup(time, 0.03),
    };
    return voice;
  }

  function buildNaturalFallback(
    midi: number,
    vel: number,
    t: number,
    id: string
  ): ActiveVoice {
    const freq = midiToFreq(midi);
    const outEnv = ctx.createGain();
    outEnv.gain.setValueAtTime(0.0001, t);
    outEnv.gain.linearRampToValueAtTime(vel * 0.68, t + 0.008);
    const decaySec = Math.max(1.1, 3.4 - (midi - 36) * 0.045);
    outEnv.gain.exponentialRampToValueAtTime(0.0001, t + decaySec);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(Math.min(5000, freq * (3 + vel * 4)), t);
    lp.frequency.exponentialRampToValueAtTime(Math.max(360, freq * 1.8), t + decaySec * 0.45);

    const oscs: OscillatorNode[] = [];
    for (const p of [
      { type: 'triangle' as OscillatorType, ratio: 1, detune: -3, amp: 0.54 },
      { type: 'sine' as OscillatorType, ratio: 1, detune: 3.5, amp: 0.48 },
      { type: 'sine' as OscillatorType, ratio: 2.001, detune: 0, amp: 0.16 },
    ]) {
      const osc = ctx.createOscillator();
      osc.type = p.type;
      osc.frequency.setValueAtTime(freq * p.ratio, t);
      osc.detune.value = p.detune;
      const g = ctx.createGain();
      g.gain.value = p.amp;
      osc.connect(g);
      g.connect(lp);
      osc.start(t);
      oscs.push(osc);
    }

    lp.connect(outEnv);
    outEnv.connect(bus.keysInput);
    outEnv.connect(bus.reverbSend);

    let stopped = false;
    const cleanup = (endTime: number, relSec: number) => {
      if (stopped) return;
      stopped = true;
      const g = outEnv.gain;
      g.cancelScheduledValues(endTime);
      g.setValueAtTime(Math.max(0.0001, g.value), endTime);
      g.exponentialRampToValueAtTime(0.0001, endTime + relSec);
      for (const osc of oscs) {
        try {
          osc.stop(endTime + relSec + 0.02);
        } catch {
          // ignore
        }
      }
      removeVoice(voice);
    };

    const voice: ActiveVoice = {
      id,
      midi,
      stop: (time) => cleanup(time, 0.34),
      kill: (time) => cleanup(time, 0.02),
    };
    return voice;
  }

  function createVoice(
    midi: number,
    voiceType: InstrumentVoice,
    vel: number,
    t: number,
    id: string
  ): ActiveVoice {
    return (
      buildSampledVoice(midi, vel, t, id, voiceType) ??
      buildNaturalFallback(midi, vel, t, id)
    );
  }

  return {
    noteOn(midi, voiceType, velocity = 0.78, time, voiceId) {
      const t = time ?? ctx.currentTime;
      const id = voiceId ?? `${midi}-${Math.random().toString(36).slice(2, 7)}`;
      const v = createVoice(midi, voiceType, Math.max(0.08, Math.min(1, velocity)), t, id);
      registerVoice(v, t);
    },
    noteOff(midi, voiceId, time) {
      const t = time ?? ctx.currentTime;
      const matches = activeVoices.filter((v) =>
        voiceId ? v.id === voiceId : v.midi === midi
      );
      for (const v of matches) {
        v.stop(t);
      }
    },
    playTimedNote(midi, voiceType, velocity, startTime, durationSec) {
      const id = `seq-${midi}-${startTime.toFixed(4)}`;
      const v = createVoice(
        midi,
        voiceType,
        Math.max(0.08, Math.min(1, velocity)),
        startTime,
        id
      );
      registerVoice(v, startTime);
      v.stop(startTime + Math.max(0.14, durationSec));
    },
    allNotesOff(time) {
      const t = time ?? ctx.currentTime;
      const copy = [...activeVoices];
      for (const v of copy) v.kill(t);
    },
  };
}
