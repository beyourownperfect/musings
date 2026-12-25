import type { ClapVariant, PercVariant, TrackId } from '../domain/beat.ts';
import { midiToFreq } from '../domain/musicTheory.ts';
import type { StudioBus } from './bus.ts';
import type { DrumSampleKey, LoadedSampleBank } from './sampleBank.ts';

export interface DrumTriggerOpts {
  time: number;
  velocity: number; // 0..1
  gain: number;
  pitch: number; // semitones -12..12
  decay: number; // 0.2..2.0
  tone: number;  // 0.2..1.0
  clapVariant: ClapVariant;
  percVariant: PercVariant;
  rootKey: number;
  bassMidi?: number;
  bassSlide?: boolean;
  bassDurationSec?: number;
  sidechainDuck?: number;
  kitStyle?: 'vintage' | 'bounce' | 'trap';
}

export interface DrumSynth {
  trigger: (trackId: TrackId, opts: DrumTriggerOpts) => void;
  reset: () => void;
}

/**
 * Natural hybrid drum & Desi percussion engine.
 * Prioritizes real CC0 recorded vintage/MPC WAVs with velocity-shaped low-pass warmth
 * and subtle human micro-pitch drift (±4 cents), falling back seamlessly to DSP synth
 * (and always modeling organic Tabla/Dholak tones tuned to the active key).
 */
export function createDrumSynth(
  ctx: BaseAudioContext,
  bus: StudioBus,
  sampleBank?: LoadedSampleBank
): DrumSynth {
  let activeOpenHatGain: GainNode | null = null;
  let activeBassGain: GainNode | null = null;
  let activeBassNode: AudioScheduledSourceNode | null = null;
  let activeBassSubOsc: OscillatorNode | null = null;
  let lastBassFreq: number | null = null;
  let percToggle = 0;

  const semiRatio = (semi: number) => Math.pow(2, semi / 12);

  function chokeOpenHat(time: number): void {
    if (!activeOpenHatGain) return;
    try {
      const g = activeOpenHatGain.gain;
      g.cancelScheduledValues(time);
      g.setValueAtTime(Math.max(0.0001, g.value), time);
      g.linearRampToValueAtTime(0.0001, time + 0.01);
    } catch {
      // safe ignore
    }
    activeOpenHatGain = null;
  }

  function playSampleBuffer(
    key: DrumSampleKey,
    opts: DrumTriggerOpts,
    extra: {
      level: number;
      maxDur?: number;
      reverbAmt?: number;
      isOpenHat?: boolean;
      humanCents?: number;
    }
  ): boolean {
    const buf = sampleBank?.drums.get(key);
    if (!buf) return false;

    const t = opts.time;
    const src = ctx.createBufferSource();
    src.buffer = buf;

    // Gentle human variance so repeated hits never sound machine-gunned!
    const jitterCents = ((Math.random() - 0.5) * 2) * (extra.humanCents ?? 4);
    const rate = semiRatio(opts.pitch + jitterCents / 100);
    src.playbackRate.setValueAtTime(rate, t);

    // Velocity-mapped low-pass warmth: soft ghost hits sit naturally darker & tucked back
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    const maxCutoff = 3200 + opts.tone * 14500;
    const velCurve = 0.28 + Math.pow(opts.velocity, 0.85) * 0.72;
    lp.frequency.setValueAtTime(Math.min(19000, maxCutoff * velCurve), t);

    const env = ctx.createGain();
    const peak = Math.max(0.0001, opts.velocity * opts.gain * extra.level);
    env.gain.setValueAtTime(peak, t);

    const baseDur = extra.maxDur ? Math.min(buf.duration / rate, extra.maxDur * opts.decay) : buf.duration / rate;
    if (extra.maxDur && baseDur < buf.duration / rate) {
      env.gain.setValueAtTime(peak, t + Math.max(0.02, baseDur * 0.55));
      env.gain.exponentialRampToValueAtTime(0.0001, t + baseDur);
    }

    src.connect(lp);
    lp.connect(env);
    env.connect(bus.drumsInput);

    if (extra.reverbAmt && extra.reverbAmt > 0) {
      const rSend = ctx.createGain();
      rSend.gain.value = extra.reverbAmt;
      env.connect(rSend);
      rSend.connect(bus.reverbSend);
    }

    if (extra.isOpenHat) {
      chokeOpenHat(t);
      activeOpenHatGain = env;
    }

    src.start(t);
    src.stop(t + baseDur + 0.04);
    return true;
  }

  function triggerKick(opts: DrumTriggerOpts): void {
    const kit = opts.kitStyle ?? 'vintage';
    const key: DrumSampleKey =
      kit === 'trap' ? 'kick-trap' : kit === 'bounce' ? 'kick-punch' : 'kick-vintage';

    if (playSampleBuffer(key, opts, { level: 1.05, humanCents: 3, maxDur: 0.55 })) {
      if (opts.sidechainDuck && opts.sidechainDuck > 0.01) {
        bus.triggerSidechain(opts.time, opts.sidechainDuck * opts.velocity);
      }
      return;
    }

    // Warm procedural fallback
    const t = opts.time;
    const vol = opts.velocity * opts.gain;
    const pitchMult = semiRatio(opts.pitch);
    const dur = 0.44 * opts.decay;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(148 * pitchMult, t);
    osc.frequency.exponentialRampToValueAtTime(56 * pitchMult, t + 0.055);
    osc.frequency.exponentialRampToValueAtTime(44 * pitchMult, t + dur * 0.85);
    const bodyGain = ctx.createGain();
    bodyGain.gain.setValueAtTime(0.0001, t);
    bodyGain.gain.linearRampToValueAtTime(vol * 1.1, t + 0.004);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(bodyGain);
    bodyGain.connect(bus.drumsInput);
    osc.start(t);
    osc.stop(t + dur + 0.02);

    if (opts.sidechainDuck && opts.sidechainDuck > 0.01) {
      bus.triggerSidechain(t, opts.sidechainDuck * opts.velocity);
    }
  }

  function triggerSnare(opts: DrumTriggerOpts): void {
    const kit = opts.kitStyle ?? 'vintage';
    const key: DrumSampleKey = kit === 'bounce' ? 'snare-bounce' : 'snare-vintage';
    if (playSampleBuffer(key, opts, { level: 0.96, reverbAmt: 0.22, humanCents: 5 })) {
      return;
    }

    // Fallback warm shell + noise wire
    const t = opts.time;
    const vol = opts.velocity * opts.gain;
    const pitchMult = semiRatio(opts.pitch);
    const dur = 0.21 * opts.decay;
    const shell = ctx.createOscillator();
    shell.type = 'triangle';
    shell.frequency.setValueAtTime(205 * pitchMult, t);
    shell.frequency.exponentialRampToValueAtTime(112 * pitchMult, t + 0.06);
    const shellGain = ctx.createGain();
    shellGain.gain.setValueAtTime(vol * 0.65, t);
    shellGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.12 * opts.decay);
    const wire = ctx.createBufferSource();
    wire.buffer = bus.noiseBuffer;
    const lp = ctx.createBiquadFilter();
    lp.type = 'bandpass';
    lp.frequency.value = 2600;
    lp.Q.value = 0.7;
    const wireGain = ctx.createGain();
    wireGain.gain.setValueAtTime(vol * 0.72, t);
    wireGain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    shell.connect(shellGain);
    shellGain.connect(bus.drumsInput);
    wire.connect(lp);
    lp.connect(wireGain);
    wireGain.connect(bus.drumsInput);
    wireGain.connect(bus.reverbSend);
    shell.start(t);
    shell.stop(t + 0.14 * opts.decay);
    wire.start(t, Math.random() * 0.4);
    wire.stop(t + dur + 0.02);
  }

  function triggerClapOrRim(opts: DrumTriggerOpts): void {
    const key: DrumSampleKey =
      opts.clapVariant === 'rim'
        ? 'rim'
        : opts.kitStyle === 'trap'
          ? 'clap-tight'
          : 'clap-vintage';
    if (playSampleBuffer(key, opts, { level: 0.88, reverbAmt: 0.28, humanCents: 6 })) {
      return;
    }

    // Fallback
    const t = opts.time;
    const vol = opts.velocity * opts.gain;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = opts.clapVariant === 'rim' ? 1450 : 1280;
    bp.Q.value = 1.6;
    bp.connect(bus.drumsInput);
    bp.connect(bus.reverbSend);
    const bursts = opts.clapVariant === 'rim' ? [0] : [0, 0.011, 0.022, 0.034];
    bursts.forEach((off, i) => {
      const src = ctx.createBufferSource();
      src.buffer = bus.noiseBuffer;
      const g = ctx.createGain();
      const d = i === bursts.length - 1 ? 0.16 * opts.decay : 0.018;
      g.gain.setValueAtTime(vol * 0.55, t + off);
      g.gain.exponentialRampToValueAtTime(0.0001, t + off + d);
      src.connect(g);
      g.connect(bp);
      src.start(t + off, Math.random() * 0.4);
      src.stop(t + off + d + 0.02);
    });
  }

  function triggerClosedHat(opts: DrumTriggerOpts): void {
    chokeOpenHat(opts.time);
    if (playSampleBuffer('chh-lofi', opts, { level: 0.82, maxDur: 0.095, humanCents: 9 })) {
      return;
    }
    const t = opts.time;
    const src = ctx.createBufferSource();
    src.buffer = bus.noiseBuffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 6200;
    const env = ctx.createGain();
    env.gain.setValueAtTime(opts.velocity * opts.gain * 0.55, t);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 0.055 * opts.decay);
    src.connect(hp);
    hp.connect(env);
    env.connect(bus.drumsInput);
    src.start(t, Math.random() * 0.4);
    src.stop(t + 0.07 * opts.decay);
  }

  function triggerOpenHat(opts: DrumTriggerOpts): void {
    if (
      playSampleBuffer('ohh-lofi', opts, {
        level: 0.72,
        maxDur: 0.42,
        reverbAmt: 0.18,
        isOpenHat: true,
        humanCents: 6,
      })
    ) {
      return;
    }
    chokeOpenHat(opts.time);
    const t = opts.time;
    const src = ctx.createBufferSource();
    src.buffer = bus.noiseBuffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 5400;
    const env = ctx.createGain();
    env.gain.setValueAtTime(opts.velocity * opts.gain * 0.46, t);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 0.34 * opts.decay);
    src.connect(hp);
    hp.connect(env);
    env.connect(bus.drumsInput);
    env.connect(bus.reverbSend);
    activeOpenHatGain = env;
    src.start(t, Math.random() * 0.4);
    src.stop(t + 0.36 * opts.decay);
  }

  function triggerPerc(opts: DrumTriggerOpts): void {
    const t = opts.time;
    const vol = opts.velocity * opts.gain;
    const pitchMult = semiRatio(opts.pitch);
    const variant = opts.percVariant;

    if (variant === 'shaker') {
      if (playSampleBuffer('maraca', opts, { level: 0.85, humanCents: 10 })) return;
    }
    if (variant === 'cowbell') {
      if (playSampleBuffer('cowbell', opts, { level: 0.7, humanCents: 3 })) return;
    }

    // Tabla / Dholak — alternate warm low bayan swoop & soft tuned dayan/tom
    const isLowHit = percToggle++ % 2 === 0;
    if (variant === 'dholak' && isLowHit && playSampleBuffer('low-tom', opts, { level: 0.75, humanCents: 6 })) {
      return;
    }

    const baseKeyFreq = midiToFreq(48 + (opts.rootKey % 12));
    if (variant === 'tabla' || variant === 'dholak') {
      if (isLowHit) {
        // Warm skin bayan pitch bend
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        const f = Math.max(82, Math.min(126, baseKeyFreq * 0.72)) * pitchMult;
        osc.frequency.setValueAtTime(f * 0.92, t);
        osc.frequency.exponentialRampToValueAtTime(f * 1.32, t + 0.048);
        osc.frequency.exponentialRampToValueAtTime(f * 0.95, t + 0.25 * opts.decay);
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 520;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(vol * 0.76, t + 0.009);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3 * opts.decay);
        osc.connect(lp);
        lp.connect(g);
        g.connect(bus.drumsInput);
        osc.start(t);
        osc.stop(t + 0.34 * opts.decay);
      } else {
        // Soft resonant wooden dayan harmonic + organic palm slap
        const f = Math.max(240, Math.min(370, baseKeyFreq * 2)) * pitchMult;
        for (const [mult, amp, d] of [
          [1, 0.5, 0.24],
          [1.59, 0.2, 0.14],
          [2.14, 0.08, 0.08],
        ] as const) {
          const osc = ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(f * mult, t);
          osc.frequency.exponentialRampToValueAtTime(f * mult * 0.985, t + d * opts.decay);
          const g = ctx.createGain();
          g.gain.setValueAtTime(vol * amp, t);
          g.gain.exponentialRampToValueAtTime(0.0001, t + d * opts.decay);
          osc.connect(g);
          g.connect(bus.drumsInput);
          g.connect(bus.reverbSend);
          osc.start(t);
          osc.stop(t + d * opts.decay + 0.02);
        }
        const slap = ctx.createBufferSource();
        slap.buffer = bus.noiseBuffer;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1800;
        bp.Q.value = 1.6;
        const sg = ctx.createGain();
        sg.gain.setValueAtTime(vol * 0.24, t);
        sg.gain.exponentialRampToValueAtTime(0.0001, t + 0.026);
        slap.connect(bp);
        bp.connect(sg);
        sg.connect(bus.drumsInput);
        slap.start(t, Math.random() * 0.5);
        slap.stop(t + 0.032);
      }
      return;
    }

    // Fallback shaker/cowbell
    const src = ctx.createBufferSource();
    src.buffer = bus.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 4800;
    bp.Q.value = 1.6;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol * 0.45, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.08 * opts.decay);
    src.connect(bp);
    bp.connect(g);
    g.connect(bus.drumsInput);
    src.start(t, Math.random() * 0.5);
    src.stop(t + 0.09 * opts.decay);
  }

  function triggerChop(opts: DrumTriggerOpts): void {
    // Organic vinyl-filtered minor chord stab
    const t = opts.time;
    const vol = opts.velocity * opts.gain;
    const dur = 0.26 * opts.decay;
    const rootMidi = 57 + (opts.rootKey % 12) + Math.round(opts.pitch);
    const chord = [rootMidi, rootMidi + 3, rootMidi + 7];

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1600 * (0.6 + opts.tone * 0.6), t);
    lp.frequency.exponentialRampToValueAtTime(340, t + dur);
    lp.Q.value = 1.2;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(vol * 0.3, t + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    for (const m of chord) {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = midiToFreq(m);
      osc.detune.value = (Math.random() - 0.5) * 10;
      osc.connect(lp);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    }

    lp.connect(env);
    env.connect(bus.keysInput);
    env.connect(bus.reverbSend);
    env.connect(bus.delaySend);
  }

  function triggerBass808(opts: DrumTriggerOpts): void {
    const t = opts.time;
    const vol = opts.velocity * opts.gain;
    const targetMidi = (opts.bassMidi ?? 36 + opts.rootKey) + Math.round(opts.pitch);
    const targetFreq = midiToFreq(Math.max(28, Math.min(58, targetMidi)));
    const dur = Math.max(0.32, (opts.bassDurationSec ?? 0.72) * opts.decay);

    // De-click previous bass voice gently
    if (activeBassGain && activeBassNode) {
      try {
        activeBassGain.gain.cancelScheduledValues(t);
        activeBassGain.gain.setValueAtTime(Math.max(0.0001, activeBassGain.gain.value), t);
        activeBassGain.gain.linearRampToValueAtTime(0.0001, t + 0.016);
        activeBassNode.stop(t + 0.022);
        activeBassSubOsc?.stop(t + 0.022);
      } catch {
        // safe ignore
      }
      activeBassSubOsc = null;
    }

    // Use real lo-fi 808 sample when not performing a drill pitch glide!
    const lofi808 = !opts.bassSlide ? sampleBank?.drums.get('bass-lofi') : undefined;
    if (lofi808) {
      const src = ctx.createBufferSource();
      src.buffer = lofi808;
      // Tune relative to C2 (36)
      src.playbackRate.setValueAtTime(targetFreq / midiToFreq(36), t);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(280 + opts.tone * 360, t);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(vol * 0.9, t + 0.008);
      env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(lp);
      lp.connect(env);
      env.connect(bus.bassDuckInput);
      src.start(t);
      src.stop(t + dur + 0.04);
      activeBassNode = src;
      activeBassGain = env;
      lastBassFreq = targetFreq;
      return;
    }

    // Warm smooth sub with glide
    const shouldSlide = Boolean(opts.bassSlide && lastBassFreq !== null);
    const startFreq = shouldSlide && lastBassFreq ? lastBassFreq : targetFreq * 1.4;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startFreq, t);
    osc.frequency.exponentialRampToValueAtTime(targetFreq, t + (shouldSlide ? 0.09 : 0.036));

    const subOsc = ctx.createOscillator();
    subOsc.type = 'triangle';
    subOsc.frequency.setValueAtTime(startFreq * 2, t);
    subOsc.frequency.exponentialRampToValueAtTime(targetFreq * 2, t + (shouldSlide ? 0.09 : 0.036));

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(280 + opts.tone * 420, t);
    lp.frequency.exponentialRampToValueAtTime(140 + opts.tone * 140, t + dur * 0.65);

    const subMix = ctx.createGain();
    subMix.gain.value = 0.14 * opts.tone;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(vol * 0.92, t + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    osc.connect(lp);
    subOsc.connect(subMix);
    subMix.connect(lp);
    lp.connect(env);
    env.connect(bus.bassDuckInput);

    osc.start(t);
    subOsc.start(t);
    osc.stop(t + dur + 0.04);
    subOsc.stop(t + dur + 0.04);

    activeBassNode = osc;
    activeBassSubOsc = subOsc;
    activeBassGain = env;
    lastBassFreq = targetFreq;
  }

  return {
    trigger(trackId: TrackId, opts: DrumTriggerOpts) {
      if (opts.velocity <= 0.001) return;
      switch (trackId) {
        case 'kick':
          triggerKick(opts);
          break;
        case 'snare':
          triggerSnare(opts);
          break;
        case 'clap':
          triggerClapOrRim(opts);
          break;
        case 'chh':
          triggerClosedHat(opts);
          break;
        case 'ohh':
          triggerOpenHat(opts);
          break;
        case 'perc':
          triggerPerc(opts);
          break;
        case 'chop':
          triggerChop(opts);
          break;
        case 'bass':
          triggerBass808(opts);
          break;
      }
    },
    reset() {
      activeOpenHatGain = null;
      activeBassGain = null;
      activeBassNode = null;
      activeBassSubOsc = null;
      lastBassFreq = null;
    },
  };
}
